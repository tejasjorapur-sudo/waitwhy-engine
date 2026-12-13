"""Real-3D toon renderer in pure Python: moderngl on a headless EGL context
(Mesa llvmpipe software GL, no GPU or browser needed).

Look: flat toon bands, warm key light with cool shadow tint, shadow maps,
painted procedural surface noise, ink outlines from a depth+normal edge pass,
atmospheric fog, cartoon sky with clouds, depth of field, grade + vignette.
2D characters are Pillow-drawn rigs uploaded each frame as textured billboards
that cast and receive shadows.
"""
import math
import os
import numpy as np
import moderngl

# ------------------------------------------------------------------ math
def perspective(fovy_deg, aspect, near, far):
    f = 1.0 / math.tan(math.radians(fovy_deg) / 2)
    m = np.zeros((4, 4), "f4")
    m[0, 0] = f / aspect
    m[1, 1] = f
    m[2, 2] = (far + near) / (near - far)
    m[2, 3] = 2 * far * near / (near - far)
    m[3, 2] = -1
    return m


def ortho(l, r, b, t, n, f):
    m = np.eye(4, dtype="f4")
    m[0, 0] = 2 / (r - l); m[1, 1] = 2 / (t - b); m[2, 2] = -2 / (f - n)
    m[0, 3] = -(r + l) / (r - l); m[1, 3] = -(t + b) / (t - b); m[2, 3] = -(f + n) / (f - n)
    return m


def normalize(v):
    v = np.asarray(v, "f8")
    return v / (np.linalg.norm(v) + 1e-12)


def look_at(eye, target, up=(0, 1, 0)):
    eye, target = np.asarray(eye, "f8"), np.asarray(target, "f8")
    f = normalize(target - eye)
    s = normalize(np.cross(f, up))
    u = np.cross(s, f)
    m = np.eye(4, dtype="f4")
    m[0, :3], m[1, :3], m[2, :3] = s, u, -f
    m[0, 3], m[1, 3], m[2, 3] = -s @ eye, -u @ eye, f @ eye
    return m


def T(x=0, y=0, z=0):
    m = np.eye(4, dtype="f4"); m[:3, 3] = (x, y, z); return m


def S(x=1, y=None, z=None):
    y = x if y is None else y; z = x if z is None else z
    return np.diag([x, y, z, 1]).astype("f4")


def RX(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0, 0], [0, c, -s, 0], [0, s, c, 0], [0, 0, 0, 1]], "f4")


def RY(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s, 0], [0, 1, 0, 0], [-s, 0, c, 0], [0, 0, 0, 1]], "f4")


def RZ(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0, 0], [s, c, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]], "f4")


def M(*ms):
    out = np.eye(4, dtype="f4")
    for m in ms:
        out = out @ m
    return out


def gl(m):
    return np.ascontiguousarray(np.asarray(m, "f4").T).tobytes()


# ------------------------------------------------------------------ mesh building
MAT = dict(solid=0, water=1, emissive=2, sawdust=3, wood=4, stucco=5, leaf=6, ice=7, cloth=8, metal=9, brick=10, stone=11, tile=12)


def _flat_normals(p):
    a, b, c = p[0::3], p[1::3], p[2::3]
    n = np.cross(b - a, c - a)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    return np.repeat(n, 3, axis=0)


def prim_box(sx=1, sy=1, sz=1):
    x, y, z = sx / 2, sy / 2, sz / 2
    v = np.array([[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]], "f4")
    f = [(4, 5, 6), (4, 6, 7), (1, 0, 3), (1, 3, 2), (5, 1, 2), (5, 2, 6), (0, 4, 7), (0, 7, 3), (3, 7, 6), (3, 6, 2), (0, 1, 5), (0, 5, 4)]
    p = v[np.array(f).ravel()]
    return p, _flat_normals(p)


def prim_cyl(r0=0.5, r1=None, h=1.0, seg=16, caps=True, smooth=True):
    r1 = r0 if r1 is None else r1
    a = np.linspace(0, 2 * math.pi, seg + 1)
    P, N = [], []
    slope = (r0 - r1) / max(h, 1e-6)
    for i in range(seg):
        a0, a1 = a[i], a[i + 1]
        p00 = (r0 * math.cos(a0), 0, r0 * math.sin(a0)); p01 = (r0 * math.cos(a1), 0, r0 * math.sin(a1))
        p10 = (r1 * math.cos(a0), h, r1 * math.sin(a0)); p11 = (r1 * math.cos(a1), h, r1 * math.sin(a1))
        n0 = normalize((math.cos(a0), slope, math.sin(a0))); n1 = normalize((math.cos(a1), slope, math.sin(a1)))
        if not smooth:
            n0 = n1 = normalize((math.cos((a0 + a1) / 2), slope, math.sin((a0 + a1) / 2)))
        P += [p00, p11, p01, p00, p10, p11]; N += [n0, n1, n1, n0, n0, n1]
        if caps:
            if r1 > 0:
                P += [(0, h, 0), p11, p10]; N += [(0, 1, 0)] * 3
            if r0 > 0:
                P += [(0, 0, 0), p00, p01]; N += [(0, -1, 0)] * 3
    return np.array(P, "f4"), np.array(N, "f4")


def prim_sphere(r=0.5, seg=18, rings=10, hemi=False, squash=1.0):
    P, N = [], []
    top = math.pi / 2
    bot = 0.0 if hemi else -math.pi / 2
    th = np.linspace(bot, top, rings + 1)
    ph = np.linspace(0, 2 * math.pi, seg + 1)

    def pt(t, p):
        n = np.array([math.cos(t) * math.cos(p), math.sin(t), math.cos(t) * math.sin(p)])
        return n * r * np.array([1, squash, 1]), normalize(n / np.array([1, squash, 1]))
    for i in range(rings):
        for j in range(seg):
            a, na = pt(th[i], ph[j]); b, nb = pt(th[i], ph[j + 1]); c, nc = pt(th[i + 1], ph[j + 1]); d, nd = pt(th[i + 1], ph[j])
            P += [a, c, b, a, d, c]; N += [na, nc, nb, na, nd, nc]
    return np.array(P, "f4"), np.array(N, "f4")


def prim_grid(w, d, nx, nz):
    xs = np.linspace(-w / 2, w / 2, nx + 1); zs = np.linspace(-d / 2, d / 2, nz + 1)
    P = []
    for i in range(nx):
        for j in range(nz):
            a = (xs[i], 0, zs[j]); b = (xs[i + 1], 0, zs[j]); c = (xs[i + 1], 0, zs[j + 1]); e = (xs[i], 0, zs[j + 1])
            P += [a, c, b, a, e, c]
    P = np.array(P, "f4")
    return P, np.tile(np.array([[0, 1, 0]], "f4"), (len(P), 1))


def prim_loft(sections, closed_ends=True):
    """sections: list of (k,3) point rings (same k), connected in order."""
    P = []
    for s0, s1 in zip(sections, sections[1:]):
        k = len(s0)
        for i in range(k - 1):
            P += [s0[i], s1[i + 1], s1[i], s0[i], s0[i + 1], s1[i + 1]]
    if closed_ends:
        for s in (sections[0], sections[-1]):
            c = np.mean(s, axis=0)
            for i in range(len(s) - 1):
                P += [c, s[i], s[i + 1]]
    P = np.array(P, "f4")
    return P, _flat_normals(P)


def _ear_clip(pts):
    pts = [tuple(p) for p in pts]
    area = sum(pts[i][0] * pts[(i + 1) % len(pts)][1] - pts[(i + 1) % len(pts)][0] * pts[i][1] for i in range(len(pts)))
    if area < 0:
        pts = pts[::-1]
    idx = list(range(len(pts)))
    tris = []

    def inside(p, a, b, c):
        def s(p1, p2, p3):
            return (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1])
        d1, d2, d3 = s(p, a, b), s(p, b, c), s(p, c, a)
        return not ((d1 < 0 or d2 < 0 or d3 < 0) and (d1 > 0 or d2 > 0 or d3 > 0))
    guard = 0
    while len(idx) > 3 and guard < 10000:
        guard += 1
        for k in range(len(idx)):
            i0, i1, i2 = idx[k - 1], idx[k], idx[(k + 1) % len(idx)]
            a, b, c = pts[i0], pts[i1], pts[i2]
            if (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 0:
                continue
            if any(inside(pts[j], a, b, c) for j in idx if j not in (i0, i1, i2)):
                continue
            tris.append((i0, i1, i2)); idx.pop(k); break
    tris.append(tuple(idx))
    return pts, tris


def prim_extrude(poly2d, depth=0.1):
    """Extrude a 2D polygon (x,y) along z, centered."""
    pts, tris = _ear_clip(poly2d)
    z = depth / 2
    P = []
    for a, b, c in tris:
        P += [(*pts[a], z), (*pts[b], z), (*pts[c], z)]
        P += [(*pts[a], -z), (*pts[c], -z), (*pts[b], -z)]
    n = len(pts)
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]
        P += [(*a, -z), (*b, -z), (*b, z), (*a, -z), (*b, z), (*a, z)]
    P = np.array(P, "f4")
    return P, _flat_normals(P)


class Mesh:
    """Triangle soup builder: add primitives with color, material and transform."""

    def __init__(self):
        self.parts = []

    def add(self, prim, color, mat="solid", xf=None):
        p, n = prim
        if xf is not None:
            xf = np.asarray(xf, "f4")
            p = (np.c_[p, np.ones(len(p), "f4")] @ xf.T)[:, :3]
            nm = np.linalg.inv(xf[:3, :3]).T
            n = n @ nm.T
            n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        c = np.tile(np.asarray(color, "f4")[None, :3] / (255.0 if max(color) > 1.0 else 1.0), (len(p), 1))
        m = np.full((len(p), 1), float(MAT[mat] if isinstance(mat, str) else mat), "f4")
        self.parts.append(np.c_[p, n, c, m].astype("f4"))
        return self

    def box(self, c, size, color, mat="solid", xf=None):
        return self.add(prim_box(*size), color, mat, M(xf if xf is not None else np.eye(4), T(*c)))

    def data(self):
        return np.concatenate(self.parts) if self.parts else np.zeros((0, 10), "f4")


# ------------------------------------------------------------------ shaders
_COMMON = """
float hash(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i+vec3(0,0,0)),hash(i+vec3(1,0,0)),f.x), mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x), mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*noise(p); p*=2.03; a*=0.5;} return s; }
vec3 displace(vec3 p, float mat, float time){
  if (abs(mat-1.0)<0.5){ p.y += 0.10*sin(p.x*0.9+time*1.4) + 0.07*sin(p.z*1.3+time*1.1+p.x*0.4); }
  if (abs(mat-6.0)<0.5){ float h = max(p.y-1.0, 0.0); p.x += 0.05*h*sin(time*1.7+p.z*0.5); p.z += 0.04*h*sin(time*1.3+p.x*0.5); }
  if (abs(mat-8.0)<0.5){ p += vec3(0.0, 0.0, 0.06*sin(time*2.0+p.y*1.5+p.x)); }
  return p;
}
"""

MAIN_VS = """#version 330
uniform mat4 model; uniform mat4 vp; uniform float time;
in vec3 in_pos; in vec3 in_nrm; in vec3 in_col; in float in_mat;
out vec3 v_wpos; out vec3 v_nrm; out vec3 v_col; flat out float v_mat; out vec3 v_lpos;
""" + _COMMON + """
void main(){
  vec4 w = model * vec4(in_pos,1.0);
  w.xyz = displace(w.xyz, in_mat, time);
  v_wpos = w.xyz; v_nrm = mat3(model) * in_nrm; v_col = in_col; v_mat = in_mat; v_lpos = in_pos;
  gl_Position = vp * w;
}
"""

MAIN_FS = """#version 330
uniform vec3 sun_dir; uniform vec3 sun_col; uniform vec3 amb_col; uniform vec3 shade_col;
uniform sampler2DShadow shadow_map; uniform mat4 light_vp; uniform float shadow_on;
uniform vec3 cam_pos; uniform vec3 fog_col; uniform float fog_near; uniform float fog_far;
uniform vec3 pl_pos; uniform vec3 pl_col; uniform float pl_rad; uniform float time; uniform mat4 view; uniform float soft;
uniform sampler2D tx_brick; uniform sampler2D tx_wood; uniform sampler2D tx_plaster; uniform sampler2D tx_stone; uniform float tex_on;
in vec3 v_wpos; in vec3 v_nrm; in vec3 v_col; flat in float v_mat; in vec3 v_lpos;
layout(location=0) out vec4 f_col; layout(location=1) out vec4 f_nd;
""" + _COMMON + """
float shadowAt(vec3 wp, vec3 n){
  if (shadow_on < 0.5) return 1.0;
  vec4 lp = light_vp * vec4(wp + n*0.04, 1.0);
  vec3 c = lp.xyz/lp.w*0.5+0.5;
  if (c.x<0.0||c.x>1.0||c.y<0.0||c.y>1.0||c.z>1.0) return 1.0;
  float s = 0.0; vec2 tx = 1.0/vec2(textureSize(shadow_map,0));
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s += texture(shadow_map, vec3(c.xy+vec2(i,j)*tx*1.2, c.z-0.0015));
  return s/9.0;
}
// photo texture used as painted detail: its variation (divided by its mean colour) modulates our own colour,
// so the palette stays ours. Planar mapping picked by face direction; walls can turn the image a quarter turn.
vec3 detail(sampler2D tx, vec3 n, float tile, bool rot){
  vec3 an = abs(n); vec2 uv;
  if (an.y > 0.5) uv = v_wpos.xz;
  else { float hh = an.z > an.x ? v_wpos.x : v_wpos.z; uv = rot ? vec2(v_wpos.y, hh) : vec2(hh, v_wpos.y); }
  vec3 c = texture(tx, uv/tile).rgb;
  vec3 m = textureLod(tx, vec2(0.5), 12.0).rgb;
  return c / max(m, vec3(0.05));
}
void main(){
  vec3 n = normalize(v_nrm); if(!gl_FrontFacing) n = -n;
  vec3 V = normalize(cam_pos - v_wpos);
  vec3 base = v_col;
  int mat = int(v_mat+0.5);
  float spec = 0.0;
  // painted surface variation
  float nz = fbm(v_wpos*1.7);
  base *= 0.93 + 0.14*nz;
  if (mat==4){ // wood planks along x and z
    float g = fbm(vec3(v_wpos.x*0.6, v_wpos.y*8.0, v_wpos.z*14.0));
    base *= 0.85 + 0.25*g;
    float seam = smoothstep(0.035, 0.0, abs(fract(v_lpos.z*3.2)-0.5)-0.465);
    base *= 1.0 - 0.28*seam*step(0.5, abs(n.y));
  }
  // painted materials (DETAIL_GAP phase 2): world-space patterns picked by the face direction, with dark painted seams
  vec3 an = abs(n);
  float hu = an.z > an.x ? v_wpos.x : v_wpos.z;      // horizontal coordinate along a wall
  if (mat==4 && an.y < 0.5){                          // wooden walls: vertical boards
    float bx = hu*4.0; float id = floor(bx);
    base *= 0.88 + 0.22*hash(vec3(id, 3.0, 1.0)) + 0.1*fbm(vec3(id, v_wpos.y*6.0, 2.0));
    base *= 1.0 - 0.45*smoothstep(0.06, 0.0, min(fract(bx), 1.0-fract(bx)));
  }
  if (mat==10){                                       // brick
    if (an.y < 0.5){
      float row = floor(v_wpos.y/0.22); float bx = hu/0.48 + 0.5*mod(row, 2.0);
      vec2 f2 = vec2(fract(bx), fract(v_wpos.y/0.22));
      float id = hash(vec3(floor(bx), row, 7.0));
      base *= 0.82 + 0.3*id;
      base *= 0.92 + 0.12*fbm(v_wpos*9.0);
      float mortar = max(smoothstep(0.07, 0.0, min(f2.y, 1.0-f2.y)), smoothstep(0.035, 0.0, min(f2.x, 1.0-f2.x)));
      base = mix(base, base*0.42 + vec3(0.05,0.04,0.04), mortar*0.85);
      base *= 1.0 - 0.18*smoothstep(0.55, 0.85, fbm(v_wpos*0.9+1.0));   // soot / weathering
    } else { base *= 0.9 + 0.15*fbm(v_wpos*2.0); }
  }
  if (mat==11){                                       // stone: cobbles on the ground, blocks on walls
    vec2 q = an.y > 0.5 ? v_wpos.xz/vec2(0.42, 0.3) : vec2(hu/0.7, v_wpos.y/0.38);
    float row = floor(q.y); q.x += 0.5*mod(row, 2.0) + 0.15*(hash(vec3(row, 3.0, 11.0))-0.5);
    vec2 f2 = abs(fract(q) - 0.5); float id = hash(vec3(floor(q), 11.0));
    float r = max(f2.x, f2.y) + 0.06*noise(v_wpos*9.0);
    base *= 0.86 + 0.22*id; base *= 0.92 + 0.12*fbm(v_wpos*5.0);
    float seam = smoothstep(0.43, 0.49, r);
    base = mix(base, base*0.5, seam*0.75);
  }
  if (mat==12){                                       // roof tiles: rows up the slope, a shadow line under each row
    float row = floor(v_wpos.y/0.2); float tx = hu/0.32 + 0.5*mod(row, 2.0);
    float fy = fract(v_wpos.y/0.2); float fx = fract(tx);
    base *= 0.84 + 0.26*hash(vec3(floor(tx), row, 12.0));
    base *= 1.0 - 0.5*smoothstep(0.22, 0.0, fy) - 0.3*smoothstep(0.06, 0.0, min(fx, 1.0-fx));
    base *= 0.92 + 0.12*fbm(v_wpos*4.0);
  }
  if (tex_on > 0.5){
    if (mat==10) base *= mix(vec3(1.0), detail(tx_brick, n, 4.5, false), 0.55);
    if (mat==4)  base *= mix(vec3(1.0), detail(tx_wood, n, 2.8, an.y < 0.5), 0.5);
    if (mat==5)  base *= mix(vec3(1.0), detail(tx_plaster, n, 3.0, false), 0.6);
    if (mat==11) base *= mix(vec3(1.0), detail(tx_stone, n, 3.0, false), 0.5);
  }
  if (mat==3){ float sp = hash(floor(v_wpos*40.0)); base *= 0.8 + 0.4*sp; base *= 0.9+0.2*fbm(v_wpos*6.0); }
  if (mat==5){ base *= 0.9 + 0.18*fbm(v_wpos*0.8 + 3.0); base *= 1.0 - 0.1*smoothstep(0.6,0.9,fbm(v_wpos*3.0)); }
  if (mat==1){
    float w1 = sin(v_wpos.x*1.1 + time*1.3 + 2.0*sin(v_wpos.z*0.35+time*0.4));
    float w2 = noise(vec3(v_wpos.x*0.7, v_wpos.z*2.2 - time*0.6, time*0.3));
    base = mix(base, base*1.25+vec3(0.05,0.08,0.08), smoothstep(0.55,0.9,w2)*0.6);
    float streak = smoothstep(0.86, 0.95, w2*0.6 + 0.4*(0.5+0.5*w1));
    base = mix(base, vec3(0.96,0.98,1.0), streak*0.85);
    spec = 0.6;
  }
  if (mat==7){ base = mix(base, vec3(0.92,0.98,1.0), 0.35*smoothstep(0.3,0.8,fbm(v_lpos*3.0))); spec = 1.0; }
  if (mat==9){ spec = 0.8; }
  if (mat==2){ f_col = vec4(base*1.25, 1.0); f_nd = vec4(n*0.5+0.5, -(view*vec4(v_wpos,1.0)).z); return; }

  float ndl = dot(n, sun_dir);
  float sh = shadowAt(v_wpos, n);
  float lit_t = smoothstep(-0.02, 0.10, ndl);
  float lit_s = smoothstep(-0.35, 0.75, ndl);
  float lit = mix(lit_t, lit_s, soft) * sh;
  vec3 shade = mix(amb_col * shade_col, sun_col, lit);
  shade *= mix(0.92, 1.05, smoothstep(0.25, 0.85, ndl) * lit);
  // soft mode: sky fill from above, so faces turned up read lighter (cheap hemisphere light)
  shade += soft * amb_col * 0.18 * (0.5 + 0.5*n.y);
  vec3 col = base * shade;
  // point light (lantern)
  if (pl_rad > 0.0){
    vec3 L = pl_pos - v_wpos; float d = length(L); L /= d;
    float att = clamp(1.0 - d/pl_rad, 0.0, 1.0); att *= att;
    float pl = smoothstep(0.0, 0.15, dot(n,L)) * att;
    pl = mix(floor(pl*4.0+0.5)/4.0*0.75 + pl*0.25, pl, soft);
    col += base * pl_col * pl;
  }
  // toon spec + rim
  vec3 H = normalize(sun_dir + V);
  col += sun_col * spec * smoothstep(0.93, 0.97, dot(n,H)) * lit * 0.6;
  float rim = pow(1.0 - max(dot(n,V),0.0), 3.0);
  col += sun_col * rim * 0.12 * lit;
  // fog / aerial perspective
  float dist = length(v_wpos - cam_pos);
  float fg = smoothstep(fog_near, fog_far, dist);
  col = mix(col, fog_col, fg);
  f_col = vec4(col, 1.0);
  f_nd = vec4(n*0.5+0.5, -(view*vec4(v_wpos,1.0)).z);
}
"""

SHADOW_VS = """#version 330
uniform mat4 model; uniform mat4 vp; uniform float time;
in vec3 in_pos; in float in_mat;
""" + _COMMON + """
void main(){ vec4 w = model*vec4(in_pos,1.0); w.xyz = displace(w.xyz, in_mat, time); gl_Position = vp*w; }
"""
SHADOW_FS = """#version 330
void main(){}
"""

# billboard sprite (2D character rig): quad in world space
SPRITE_VS = """#version 330
uniform vec3 center; uniform vec2 size; uniform vec3 right; uniform vec3 up; uniform mat4 vp;
in vec2 in_uv; out vec2 v_uv; out vec3 v_wpos;
void main(){
  vec3 p = center + right*(in_uv.x-0.5)*size.x + up*in_uv.y*size.y;
  v_uv = in_uv; v_wpos = p; gl_Position = vp*vec4(p,1.0);
}
"""
SPRITE_FS = """#version 330
uniform sampler2D tex; uniform vec3 sun_col; uniform vec3 amb_col; uniform vec3 shade_col; uniform float tint;
uniform sampler2DShadow shadow_map; uniform mat4 light_vp; uniform float shadow_on; uniform vec3 cam_pos; uniform mat4 view;
uniform vec3 fog_col; uniform float fog_near; uniform float fog_far; uniform vec3 pl_pos; uniform vec3 pl_col; uniform float pl_rad;
uniform float depth_only;
in vec2 v_uv; in vec3 v_wpos;
layout(location=0) out vec4 f_col; layout(location=1) out vec4 f_nd;
void main(){
  vec4 c = texture(tex, vec2(v_uv.x, 1.0-v_uv.y));
  if (c.a < 0.5) discard;
  if (depth_only > 0.5){ f_col = vec4(0.0); f_nd = vec4(0.0); return; }
  float sh = 1.0;
  if (shadow_on > 0.5){
    vec4 lp = light_vp*vec4(v_wpos,1.0); vec3 q = lp.xyz/lp.w*0.5+0.5;
    if (q.x>0.0&&q.x<1.0&&q.y>0.0&&q.y<1.0&&q.z<1.0){
      // sample near the feet column so the figure darkens only when standing in shade
      sh = texture(shadow_map, vec3(q.xy, q.z-0.004));
    }
  }
  vec3 light = mix(amb_col*shade_col, sun_col, sh);
  light = mix(vec3(1.0), light / max(max(sun_col.r, sun_col.g), sun_col.b), tint);
  vec3 col = c.rgb * light;
  if (pl_rad > 0.0){ float d = length(pl_pos - v_wpos); float att = clamp(1.0-d/pl_rad,0.0,1.0); col += c.rgb*pl_col*att*att*0.9; }
  float dist = length(v_wpos - cam_pos);
  col = mix(col, fog_col, smoothstep(fog_near, fog_far, dist));
  f_col = vec4(col, 1.0);
  // characters carry their own outlines: flag sprite pixels with a zero normal so the world ink skips them
  f_nd = vec4(0.5, 0.5, 0.5, -(view*vec4(v_wpos,1.0)).z);
}
"""
SPRITE_SHADOW_FS = """#version 330
uniform sampler2D tex; in vec2 v_uv; in vec3 v_wpos;
void main(){ if (texture(tex, vec2(v_uv.x, 1.0-v_uv.y)).a < 0.5) discard; }
"""

FS_VS = """#version 330
in vec2 in_pos; out vec2 uv;
void main(){ uv = in_pos*0.5+0.5; gl_Position = vec4(in_pos,0.0,1.0); }
"""

SKY_FS = """#version 330
uniform mat4 inv_vp; uniform vec3 sky_top; uniform vec3 sky_hor; uniform vec3 sun_dir; uniform vec3 sun_col;
uniform float time; uniform float clouds; uniform vec3 cloud_col; uniform vec3 cloud_shade; uniform float stars;
in vec2 uv; layout(location=0) out vec4 f_col; layout(location=1) out vec4 f_nd;
""" + _COMMON + """
void main(){
  vec4 a = inv_vp*vec4(uv*2.0-1.0, -1.0, 1.0); vec4 b = inv_vp*vec4(uv*2.0-1.0, 1.0, 1.0);
  vec3 d = normalize(b.xyz/b.w - a.xyz/a.w);
  float h = clamp(d.y, -0.2, 1.0);
  vec3 col = mix(sky_hor, sky_top, smoothstep(-0.02, 0.55, h));
  float sd = max(dot(d, sun_dir), 0.0);
  col += sun_col * 0.25 * pow(sd, 8.0);
  col = mix(col, vec3(1.0,0.97,0.85)*max(sun_col,vec3(0.9)), smoothstep(0.9993, 0.9996, sd) * step(0.0, sun_dir.y));
  if (clouds > 0.0 && d.y > 0.0){
    vec2 p = d.xz / (d.y + 0.08) * 1.3 + vec2(time*0.03, 0.0);
    float c = fbm(vec3(p*0.9, 1.7)) + 0.5*fbm(vec3(p*2.5, 4.0)) - 0.25;
    float m = smoothstep(0.62-0.25*clouds, 0.66-0.25*clouds, c) * smoothstep(0.0, 0.12, d.y);
    float lit = smoothstep(0.55, 0.9, fbm(vec3(p*0.9 + sun_dir.xz*0.15, 1.7)) + 0.5*fbm(vec3(p*2.5, 4.0)) - 0.25 - c + 0.6);
    vec3 cc = mix(cloud_shade, cloud_col, lit);
    float edge = smoothstep(0.62-0.25*clouds, 0.635-0.25*clouds, c) - smoothstep(0.635-0.25*clouds, 0.655-0.25*clouds, c);
    col = mix(col, cc, m);
    col = mix(col, cloud_shade*0.75, edge*0.35*smoothstep(0.0,0.12,d.y));
  }
  if (stars > 0.0 && d.y > 0.0){ float s = hash(floor(d*420.0)); col += vec3(step(0.9975, s))*stars*smoothstep(0.0,0.3,d.y); }
  f_col = vec4(col,1.0); f_nd = vec4(0.5,0.5,0.5, 1e5);
}
"""

INK_FS = """#version 330
uniform sampler2D col_tex; uniform sampler2D nd_tex; uniform vec2 px; uniform vec2 line_w; uniform vec3 ink;
uniform float fog_far; uniform float ink_amt; uniform float crease_amt;
in vec2 uv; out vec4 f;
// world ink: near-black lines on silhouettes and depth jumps (ink_amt) and on creases sharper than ~35 deg (crease_amt).
// Line width runs from line_w.x px at 6 m to line_w.y px at 90 m. Character sprites (zero normal) get no world ink.
bool spr(vec4 q){ return q.a < 9e4 && length(q.xyz*2.0-1.0) < 0.2; }
void main(){
  vec4 c = texture(col_tex, uv);
  vec4 nd = texture(nd_tex, uv);
  float d = nd.a; vec3 n = nd.xyz*2.0-1.0;
  if (spr(nd)) { f = vec4(c.rgb, 1.0); return; }
  float lw = mix(line_w.x, line_w.y, smoothstep(6.0, 90.0, min(d, 1e4)));
  float e = 0.0;
  for (int k=0;k<8;k++){
    float ang = float(k)*0.785398;
    vec2 o = vec2(cos(ang), sin(ang)) * px * lw;
    vec4 q = texture(nd_tex, uv+o);
    if (spr(q)) continue;
    float dd = (q.a - d) / max(min(q.a,d), 0.05);
    float de = smoothstep(0.035, 0.08, abs(dd)) * ink_amt;
    vec3 qn = q.xyz*2.0-1.0;
    float ne = smoothstep(0.86, 0.78, dot(n, qn)) * crease_amt;
    if (d > 9e4 && q.a > 9e4) { de = 0.0; ne = 0.0; }
    e = max(e, max(de, ne*step(d, 400.0)));
  }
  float fade = 1.0 - 0.6*smoothstep(fog_far*0.35, fog_far*1.2, min(d, 1e4));
  f = vec4(mix(c.rgb, ink, clamp(e*fade, 0.0, 1.0)), 1.0);
}
"""

BLUR_FS = """#version 330
uniform sampler2D tex; uniform vec2 dir; in vec2 uv; out vec4 f;
void main(){
  float w[5] = float[](0.227, 0.194, 0.121, 0.054, 0.016);
  vec3 s = texture(tex, uv).rgb*w[0];
  for(int i=1;i<5;i++){ s += texture(tex, uv+dir*float(i)).rgb*w[i]; s += texture(tex, uv-dir*float(i)).rgb*w[i]; }
  f = vec4(s,1.0);
}
"""

FINAL_FS = """#version 330
uniform sampler2D sharp; uniform sampler2D blur; uniform sampler2D nd_tex;
uniform float focus; uniform float dof; uniform vec3 lift; uniform vec3 gain; uniform float sat; uniform float contrast;
uniform float vignette; uniform float time; uniform vec2 res; uniform float flash; uniform float ao; uniform float bloom;
in vec2 uv; out vec4 f;
""" + _COMMON + """
void main(){
  vec3 s = texture(sharp, uv).rgb;
  vec3 b = texture(blur, uv).rgb;
  float d = texture(nd_tex, uv).a;
  float coc = min(clamp(abs(d - focus) / (focus*dof + 0.001) - 0.2, 0.0, 1.0), 0.8);
  // also blur the neighbourhood of near-blurred pixels a little for softer fg edges
  vec3 c = mix(s, b, smoothstep(0.0, 1.0, coc));
  // screen-space ambient occlusion from the depth buffer: darken creases and contact areas
  if (ao > 0.0 && d < 400.0){
    float occ = 0.0; float rr = 0.018 / max(d*0.25, 0.4);
    for (int k=0;k<12;k++){
      float a = float(k)*2.39996 + hash(vec3(gl_FragCoord.xy,1.0))*6.28;
      float rad = rr*(0.35+0.65*fract(float(k)*0.618));
      vec2 o = vec2(cos(a), sin(a)*res.x/res.y)*rad;
      float q = texture(nd_tex, uv+o).a;
      float dd = d - q;
      occ += smoothstep(0.02, 0.25, dd) * (1.0 - smoothstep(0.6, 1.6, dd));
    }
    c *= 1.0 - ao*0.55*(occ/12.0);
  }
  // bloom: bright areas glow
  vec3 bb = max(b - 0.80, 0.0);
  c += bb * bloom * 2.2;
  // grade
  c = c*gain + lift*(1.0-c);
  float l = dot(c, vec3(0.299,0.587,0.114));
  c = mix(vec3(l), c, sat);
  c = (c-0.5)*contrast + 0.5;
  vec2 q = uv-0.5; q.x *= res.x/res.y;
  c *= 1.0 - vignette*smoothstep(0.35, 0.95, length(q)*1.35);
  c += (hash(vec3(gl_FragCoord.xy, floor(time*30.0)))-0.5)*0.025;
  c = mix(c, vec3(1.0), flash);
  f = vec4(clamp(c,0.0,1.0),1.0);
}
"""


# Global grade applied on top of each Light: the reference look is muted and slightly cool,
# with lifted shadows. Set to (1, 1, (1,1,1), 0) for the old punchy v2 grade.
# World ink (DETAIL_GAP phase 1): near-black lines, ~2.5 px near to ~1.6 px far (half-width at 1080 wide).
# WORLD_INK = 0 gives back the v3 ink-free world; characters keep their own outlines either way.
WORLD_INK = 1.0
USE_TEXTURES = True     # Poly Haven CC0 detail maps in assets/textures/polyhaven (brick, wood, plaster, stone)
INK_NEAR, INK_FAR = 2.5, 1.6
INK_COL = (0.03, 0.03, 0.04)
GRADE_SAT = 0.80
GRADE_CONTRAST = 0.93
GRADE_TINT = (0.96, 0.99, 1.04)
GRADE_LIFT = 0.025


class Light:
    def __init__(self, sun_dir=(0.4, 0.8, 0.35), sun=(1.0, 0.95, 0.85), amb=(0.55, 0.62, 0.85), shade=(0.78, 0.72, 0.95),
                 sky_top=(0.30, 0.58, 0.92), sky_hor=(0.80, 0.90, 0.98), fog=(0.78, 0.88, 0.97), fog_near=25, fog_far=140,
                 clouds=0.55, cloud=(1, 1, 1), cloud_shade=(0.72, 0.78, 0.92), stars=0.0,
                 lift=(0.0, 0.0, 0.02), gain=(1.0, 1.0, 1.0), sat=1.12, contrast=1.06, vignette=0.32,
                 pl_pos=(0, 0, 0), pl_col=(0, 0, 0), pl_rad=0.0, sprite_tint=0.35, soft=1.0, ink_amt=0.8, crease_amt=0.45, ao=1.0, bloom=0.35):
        self.__dict__.update(locals()); del self.__dict__["self"]
        self.sun_dir = tuple(normalize(sun_dir))

    def copy(self, **kw):
        d = dict(self.__dict__); d.update(kw)
        return Light(**d)


class Obj:
    def __init__(self, vao_main, vao_shadow, xf=None, cast=True):
        self.vm, self.vs, self.xf, self.cast = vao_main, vao_shadow, xf, cast

    def matrix(self, t):
        if self.xf is None:
            return np.eye(4, dtype="f4")
        return self.xf(t) if callable(self.xf) else self.xf


class Sprite:
    """A 2D character drawn by `draw(t) -> PIL RGBA` placed at a world position."""

    def __init__(self, renderer, w_px, h_px):
        self.tex = renderer.ctx.texture((w_px, h_px), 4)
        self.tex.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR)
        self.tex.repeat_x = self.tex.repeat_y = False

    def upload(self, img):
        self.tex.write(img.tobytes())
        self.tex.build_mipmaps()


class Renderer:
    def __init__(self, W=1080, H=1920, ss=1.5, shadow_res=2048):
        self.ctx = moderngl.create_standalone_context(backend="egl")
        ctx = self.ctx
        self.W, self.H = W, H
        self.RW, self.RH = int(W * ss), int(H * ss)
        self.ss = ss
        RW, RH = self.RW, self.RH
        self.main = ctx.program(vertex_shader=MAIN_VS, fragment_shader=MAIN_FS)
        self.tex = {}
        tdir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "textures", "polyhaven")
        for key, fn in (("tx_brick", "red_brick"), ("tx_wood", "wood_planks"), ("tx_plaster", "plaster_wall"), ("tx_stone", "concrete_floor")):
            f = os.path.join(tdir, fn + ".jpg")
            if os.path.exists(f) and USE_TEXTURES:
                from PIL import Image as _I
                im = _I.open(f).convert("RGB").resize((512, 512)).transpose(_I.FLIP_TOP_BOTTOM)
                tx = ctx.texture(im.size, 3, im.tobytes())
                tx.build_mipmaps(); tx.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR); tx.anisotropy = 4.0
                self.tex[key] = tx
        self.shadow = ctx.program(vertex_shader=SHADOW_VS, fragment_shader=SHADOW_FS)
        self.sprite = ctx.program(vertex_shader=SPRITE_VS, fragment_shader=SPRITE_FS)
        self.sprite_sh = ctx.program(vertex_shader=SPRITE_VS, fragment_shader=SPRITE_SHADOW_FS)
        self.sky = ctx.program(vertex_shader=FS_VS, fragment_shader=SKY_FS)
        self.ink = ctx.program(vertex_shader=FS_VS, fragment_shader=INK_FS)
        self.blur = ctx.program(vertex_shader=FS_VS, fragment_shader=BLUR_FS)
        self.final = ctx.program(vertex_shader=FS_VS, fragment_shader=FINAL_FS)
        fsq = ctx.buffer(np.array([-1, -1, 3, -1, -1, 3], "f4").tobytes())
        self.fs = {p: ctx.vertex_array(prog, [(fsq, "2f", "in_pos")]) for p, prog in
                   (("sky", self.sky), ("ink", self.ink), ("blur", self.blur), ("final", self.final))}
        quad = ctx.buffer(np.array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], "f4").tobytes())
        self.q_sprite = ctx.vertex_array(self.sprite, [(quad, "2f", "in_uv")])
        self.q_sprite_sh = ctx.vertex_array(self.sprite_sh, [(quad, "2f", "in_uv")])
        # targets
        self.t_col = ctx.texture((RW, RH), 4)
        self.t_nd = ctx.texture((RW, RH), 4, dtype="f4")
        self.t_nd.filter = (moderngl.NEAREST, moderngl.NEAREST)
        self.t_depth = ctx.depth_texture((RW, RH))
        self.fb_main = ctx.framebuffer([self.t_col, self.t_nd], self.t_depth)
        self.t_ink = ctx.texture((RW, RH), 4); self.t_ink.repeat_x = self.t_ink.repeat_y = False
        self.fb_ink = ctx.framebuffer([self.t_ink])
        bw, bh = RW // 4, RH // 4
        self.t_b1 = ctx.texture((bw, bh), 4); self.t_b2 = ctx.texture((bw, bh), 4)
        for t in (self.t_b1, self.t_b2, self.t_col):
            t.repeat_x = t.repeat_y = False
        self.fb_b1 = ctx.framebuffer([self.t_b1]); self.fb_b2 = ctx.framebuffer([self.t_b2])
        self.t_fin = ctx.texture((RW, RH), 4); self.t_fin.repeat_x = self.t_fin.repeat_y = False
        self.fb_fin = ctx.framebuffer([self.t_fin])
        self.t_out = ctx.texture((W, H), 4)
        self.fb_out = ctx.framebuffer([self.t_out])
        self.sm = ctx.depth_texture((shadow_res, shadow_res))
        self.sm.compare_func = "<="
        self.sm.repeat_x = self.sm.repeat_y = False
        self.sm.filter = (moderngl.LINEAR, moderngl.LINEAR)
        self.fb_sm = ctx.framebuffer(depth_attachment=self.sm)
        self.down = ctx.program(vertex_shader=FS_VS, fragment_shader="""#version 330
uniform sampler2D tex; uniform vec2 px; in vec2 uv; out vec4 f;
void main(){ vec3 s=vec3(0.0); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s += texture(tex, uv+vec2(i,j)*px*0.5).rgb*((i==0?2.0:1.0)*(j==0?2.0:1.0)); f=vec4(s/16.0,1.0);} """)
        self.fs["down"] = ctx.vertex_array(self.down, [(fsq, "2f", "in_pos")])

    def build(self, mesh, xf=None, cast=True):
        data = mesh.data() if isinstance(mesh, Mesh) else mesh
        vbo = self.ctx.buffer(data.astype("f4").tobytes())
        vm = self.ctx.vertex_array(self.main, [(vbo, "3f 3f 3f 1f", "in_pos", "in_nrm", "in_col", "in_mat")])
        vs = self.ctx.vertex_array(self.shadow, [(vbo, "3f 24x 1f", "in_pos", "in_mat")])
        return Obj(vm, vs, xf, cast)

    @staticmethod
    def _set(prog, **kw):
        for k, v in kw.items():
            if k not in prog:
                continue
            u = prog[k]
            if isinstance(v, np.ndarray) and v.shape == (4, 4):
                u.write(gl(v))
            elif isinstance(v, (tuple, list, np.ndarray)):
                u.value = tuple(float(x) for x in v)
            else:
                u.value = v

    def render(self, objs, sprites, cam, light, t, shadow_box=(0, 0, 0, 30), focus=None, dof=1.4, flash=0.0, blur_passes=1):
        """objs: list of Obj. sprites: list of dict(sprite, pos, h, w, face(optional)).
        cam: dict(eye, target, fov). shadow_box: (cx, cy, cz, radius)."""
        ctx = self.ctx
        eye = np.asarray(cam["eye"], "f8"); tgt = np.asarray(cam["target"], "f8")
        view = look_at(eye, tgt, cam.get("up", (0, 1, 0)))
        proj = perspective(cam.get("fov", 40), self.W / self.H, 0.1, 600)
        vp = proj @ view
        fwd = normalize(tgt - eye)
        right = normalize(np.cross(fwd, (0, 1, 0)))
        # --- shadow pass
        sd = np.asarray(light.sun_dir)
        cx, cy, cz, rad = shadow_box
        c = np.array([cx, cy, cz])
        lview = look_at(c + sd * 80, c, (0, 1, 0) if abs(sd[1]) < 0.99 else (0, 0, 1))
        lvp = ortho(-rad, rad, -rad, rad, 1, 200) @ lview
        self.fb_sm.use(); self.fb_sm.clear(depth=1.0)
        ctx.enable(moderngl.DEPTH_TEST); ctx.disable(moderngl.CULL_FACE)
        self._set(self.shadow, vp=lvp, time=t)
        for o in objs:
            if o.cast:
                self._set(self.shadow, model=o.matrix(t))
                o.vs.render()
        sun_h = normalize(np.array([sd[0], 0, sd[2]]) + 1e-6)
        sright = normalize(np.cross(sun_h, (0, 1, 0)))
        self._set(self.sprite_sh, vp=lvp)
        for s in sprites:
            if s.get("cast", True):
                s["sprite"].tex.use(0); self.sprite_sh["tex"] = 0
                self._set(self.sprite_sh, center=s["pos"], size=(s["w"], s["h"]), right=sright, up=(0, 1, 0))
                self.q_sprite_sh.render()
        # --- main pass
        self.fb_main.use()
        self.fb_main.clear(0, 0, 0, 1, depth=1.0)
        ctx.disable(moderngl.DEPTH_TEST)
        inv_vp = np.linalg.inv(vp.astype("f8")).astype("f4")
        L = light
        self._set(self.sky, inv_vp=inv_vp, sky_top=L.sky_top, sky_hor=L.sky_hor, sun_dir=L.sun_dir, sun_col=L.sun,
                  time=t, clouds=L.clouds, cloud_col=L.cloud, cloud_shade=L.cloud_shade, stars=L.stars)
        self.fs["sky"].render()
        ctx.enable(moderngl.DEPTH_TEST)
        self.sm.use(1)
        common = dict(sun_dir=L.sun_dir, sun_col=L.sun, amb_col=L.amb, shade_col=L.shade, light_vp=lvp, shadow_on=1.0,
                      cam_pos=eye, fog_col=L.fog, fog_near=L.fog_near, fog_far=L.fog_far, pl_pos=L.pl_pos, pl_col=L.pl_col,
                      pl_rad=L.pl_rad, time=t, view=view, vp=vp, soft=L.soft)
        self._set(self.main, **common)
        self.main["shadow_map"] = 1
        for k_, (key, tx) in enumerate(sorted(self.tex.items())):
            tx.use(4 + k_); self.main[key] = 4 + k_
        self._set(self.main, tex_on=1.0 if len(self.tex) == 4 else 0.0)
        for o in objs:
            self._set(self.main, model=o.matrix(t))
            o.vm.render()
        self._set(self.sprite, **common)
        self.sprite["shadow_map"] = 1
        self._set(self.sprite, tint=L.sprite_tint, depth_only=0.0)
        up = np.array([0, 1, 0])
        for s in sorted(sprites, key=lambda s: -np.linalg.norm(np.asarray(s["pos"]) - eye)):
            s["sprite"].tex.use(0); self.sprite["tex"] = 0
            r = s.get("right", right)
            self._set(self.sprite, tint=s.get("tint", L.sprite_tint))
            self._set(self.sprite, center=s["pos"], size=(s["w"], s["h"]), right=r, up=s.get("up", up))
            self.q_sprite.render()
        ctx.disable(moderngl.DEPTH_TEST)
        # --- ink
        self.fb_ink.use()
        self.t_col.use(0); self.t_nd.use(1)
        self.ink["col_tex"] = 0; self.ink["nd_tex"] = 1
        self._set(self.ink, px=(1 / self.RW, 1 / self.RH), line_w=(INK_NEAR * self.ss * self.W / 1080, INK_FAR * self.ss * self.W / 1080), ink=INK_COL,
                  fog_far=L.fog_far, ink_amt=L.ink_amt * WORLD_INK, crease_amt=L.crease_amt * WORLD_INK)
        self.fs["ink"].render()
        # --- blur for DOF (quarter res)
        self.fb_b1.use(); self.t_ink.use(0); self.down["tex"] = 0
        self._set(self.down, px=(4 / self.RW, 4 / self.RH)); self.fs["down"].render()
        bw, bh = self.RW // 4, self.RH // 4
        for _ in range(max(1, int(blur_passes))):
            self.fb_b2.use(); self.t_b1.use(0); self.blur["tex"] = 0; self._set(self.blur, dir=(1.6 / bw, 0)); self.fs["blur"].render()
            self.fb_b1.use(); self.t_b2.use(0); self._set(self.blur, dir=(0, 1.6 / bh)); self.fs["blur"].render()
        # --- final grade
        self.fb_fin.use()
        self.t_ink.use(0); self.t_b1.use(1); self.t_nd.use(2)
        self.final["sharp"] = 0; self.final["blur"] = 1; self.final["nd_tex"] = 2
        if focus is None:
            focus = float(np.linalg.norm(tgt - eye))
        self._set(self.final, focus=focus, dof=dof, lift=tuple(v + GRADE_LIFT for v in L.lift), gain=tuple(a * b for a, b in zip(L.gain, GRADE_TINT)),
                  sat=L.sat * GRADE_SAT, contrast=L.contrast * GRADE_CONTRAST,
                  vignette=L.vignette, time=t, res=(self.RW, self.RH), flash=flash, ao=L.ao, bloom=L.bloom)
        self.fs["final"].render()
        # --- downsample to output
        self.fb_out.use(); self.t_fin.use(0); self.down["tex"] = 0
        self._set(self.down, px=(1 / self.RW * self.ss, 1 / self.RH * self.ss)); self.fs["down"].render()
        raw = self.fb_out.read(components=3)
        img = np.frombuffer(raw, np.uint8).reshape(self.H, self.W, 3)[::-1]
        return img
