// Shared Three.js engine: one WebGL renderer reused across shots, toon materials,
// ink outlines (inverted hull with constant pixel width) and a post stack:
//   pass 1: depth-based ink edges + warm grade + vignette
//   pass 2: depth of field (gather blur driven by circle of confusion)
import * as THREE from "three";
import { mergeVertices, mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

let _gradient: THREE.DataTexture | null = null;
export function toonGradient() {
  if (_gradient) return _gradient;
  // 4 soft bands: shadow, mid, lit, highlight
  const v = LOOK.hardShadows ? [92, 150, 215, 255] : [120, 175, 225, 255]; // hard sun = deeper, crisper bands
  const data = new Uint8Array(v.flatMap((x) => [x, x, x, 255]));
  _gradient = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  _gradient.minFilter = THREE.NearestFilter;
  _gradient.magFilter = THREE.NearestFilter;
  _gradient.needsUpdate = true;
  return _gradient;
}

const matCache = new Map<string, THREE.MeshToonMaterial>();
export function toon(color: string | number, opts: { map?: THREE.Texture; emissive?: number } = {}) {
  const key = `${color}|${opts.map?.uuid ?? ""}|${opts.emissive ?? 0}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color: new THREE.Color(color as any), gradientMap: toonGradient(), map: opts.map ?? null });
    if (opts.emissive) { m.emissive = new THREE.Color(color as any); m.emissiveIntensity = opts.emissive; }
    matCache.set(key, m);
  }
  return m;
}

// ---------------------------------------------------------------- outlines

const outlineMats = new Map<number, THREE.ShaderMaterial>();
const LOOK_INK = () => LOOK.inkColor;
export function outlineMaterial(px = 3.2) {
  let m = outlineMats.get(px);
  if (m) return m;
  m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { thickness: { value: px }, resolution: { value: new THREE.Vector2(1080, 1920) }, inkColor: { value: new THREE.Color(LOOK_INK()) } }]),
    vertexShader: `
      attribute vec3 smoothNormal;
      uniform float thickness; uniform vec2 resolution;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vec4 clip = projectionMatrix * mvPosition;
        vec3 n = normalize(normalMatrix * smoothNormal);
        vec4 clipN = projectionMatrix * vec4(n, 0.0);
        vec2 dir = normalize(clipN.xy + 1e-6);
        clip.xy += dir * thickness * 2.0 / resolution * clip.w;
        clip.z += 0.0004 * clip.w;
        gl_Position = clip;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <fog_pars_fragment>
      uniform vec3 inkColor;
      void main(){ gl_FragColor = vec4(inkColor, 1.0);
        #include <fog_fragment>
      }`,
    side: THREE.BackSide,
    fog: true,
  });
  outlineMats.set(px, m);
  return m;
}

const smoothCache = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
function withSmoothNormals(g: THREE.BufferGeometry) {
  let out = smoothCache.get(g);
  if (out) return out;
  const tmp = new THREE.BufferGeometry();
  tmp.setAttribute("position", g.getAttribute("position"));
  if (g.index) tmp.setIndex(g.index);
  const merged = mergeVertices(tmp.index ? tmp : tmp, 1e-3);
  merged.computeVertexNormals();
  out = merged.clone();
  out.setAttribute("smoothNormal", merged.getAttribute("normal"));
  smoothCache.set(g, out);
  return out;
}

/** Mesh with toon material + ink outline child. */
export function inked(geo: THREE.BufferGeometry, mat: THREE.Material, px = 3.2, shadows = true) {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = shadows;
  mesh.receiveShadow = true;
  if (px > 0) {
    const ol = new THREE.Mesh(withSmoothNormals(geo), outlineMaterial(px));
    ol.castShadow = false;
    ol.receiveShadow = false;
    mesh.add(ol);
  }
  return mesh;
}

export function setOutlineResolution(w: number, h: number) {
  for (const m of outlineMats.values()) m.uniforms.resolution.value.set(w, h);
}

// ------------------------------------------------------------- look

/** Global look settings, chosen per project (meta.look). */
export interface Look { ao: number; bloom: number; inkColor: string; hardShadows: boolean; dof: number; saturation: number; }
export const LOOK: Look = { ao: 0, bloom: 0, inkColor: "#121214", hardShadows: false, dof: 0.55, saturation: 1 };
export function setLook(l: Partial<Look>) {
  Object.assign(LOOK, l);
  const c = new THREE.Color(LOOK.inkColor);
  for (const m of outlineMats.values()) m.uniforms.inkColor.value.copy(c);
}

// ------------------------------------------------------------- renderer

interface Engine {
  renderer: THREE.WebGLRenderer; rtScene: THREE.WebGLRenderTarget; rtInk: THREE.WebGLRenderTarget;
  rtB1: THREE.WebGLRenderTarget; rtB2: THREE.WebGLRenderTarget;
  inkPass: THREE.ShaderMaterial; dofPass: THREE.ShaderMaterial; brightPass: THREE.ShaderMaterial; blurPass: THREE.ShaderMaterial;
  quadScene: THREE.Scene; quadCam: THREE.OrthographicCamera; quad: THREE.Mesh;
  w: number; h: number;
  /** half-res linear view depth (metres) of the last frame, for occluding the 2D characters */
  rtDepth: THREE.WebGLRenderTarget; depthPass: THREE.ShaderMaterial; depthBytes: Uint8Array; depth: Float32Array; dw: number; dh: number;
}
let engine: Engine | null = null;

export function getEngine(w: number, h: number): Engine {
  if (engine && engine.w === w && engine.h === h) return engine;
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  canvas.style.width = "100%"; canvas.style.height = "100%"; canvas.style.display = "block";
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = LOOK.hardShadows ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  const depthTexture = new THREE.DepthTexture(w, h);
  depthTexture.type = THREE.UnsignedIntType;
  const rtScene = new THREE.WebGLRenderTarget(w, h, { samples: 4, depthTexture, type: THREE.HalfFloatType });
  rtScene.texture.colorSpace = THREE.LinearSRGBColorSpace;
  const rtInk = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
  const bw = Math.round(w / 4), bh = Math.round(h / 4);
  const rtB1 = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType });
  const rtB2 = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType });
  const common = () => ({ tColor: { value: null }, tDepth: { value: null }, near: { value: 0.1 }, far: { value: 400 }, res: { value: new THREE.Vector2(w, h) } });
  const vert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
  const depthFns = `
    uniform sampler2D tDepth; uniform float near; uniform float far;
    float lin(vec2 uv){ float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }`;
  const inkPass = new THREE.ShaderMaterial({
    uniforms: { ...common(), inkStrength: { value: 1.0 }, grade: { value: new THREE.Vector3(1, 1, 1) }, vignette: { value: 0.32 },
      inkColor: { value: new THREE.Color("#121214") }, aoStrength: { value: 0 }, projScale: { value: 1000 }, saturation: { value: 1 } },
    vertexShader: vert,
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D tColor; uniform vec2 res; uniform float inkStrength; uniform vec3 grade; uniform float vignette;
      uniform vec3 inkColor; uniform float aoStrength; uniform float projScale; uniform float saturation;
      ${depthFns}
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec2 px = 1.0 / res;
        float c = lin(vUv);
        float l = lin(vUv - vec2(px.x*1.5, 0.0)), r = lin(vUv + vec2(px.x*1.5, 0.0));
        float u = lin(vUv + vec2(0.0, px.y*1.5)), d = lin(vUv - vec2(0.0, px.y*1.5));
        float sil = max(max(abs(l-c), abs(r-c)), max(abs(u-c), abs(d-c))) / c;
        float crease = (abs(l + r - 2.0*c) + abs(u + d - 2.0*c)) / c;
        float edge = smoothstep(0.035, 0.08, sil) + smoothstep(0.012, 0.03, crease) * 0.7;
        edge *= inkStrength * (1.0 - smoothstep(60.0, 160.0, c));
        vec3 col = texture2D(tColor, vUv).rgb;
        // screen-space ambient occlusion from depth only (12 spiral taps, ~0.35 m radius)
        if (aoStrength > 0.0) {
          float rad = min(0.35 * projScale / c, 60.0);
          float occ = 0.0;
          float rot = hash(vUv * res) * 6.283;
          // local depth slope (per pixel) so flat surfaces seen at an angle do not self-occlude
          float gx = (r - l) / 3.0, gy = (u - d) / 3.0;
          if (abs(r - c) > 0.15 * c || abs(l - c) > 0.15 * c) gx = 0.0;
          if (abs(u - c) > 0.15 * c || abs(d - c) > 0.15 * c) gy = 0.0;
          for (int i = 0; i < 12; i++) {
            float fi = float(i) + 0.5;
            float a = fi * 2.39996 + rot;
            vec2 offPx = vec2(cos(a), sin(a)) * sqrt(fi / 12.0) * rad;
            float ds = lin(vUv + offPx * px);
            float predicted = c + gx * offPx.x + gy * offPx.y;
            float diff = predicted - ds;
            occ += smoothstep(0.02, 0.09, diff) * (1.0 - smoothstep(0.45, 1.0, diff));
          }
          float ao = 1.0 - aoStrength * occ / 12.0;
          col *= clamp(ao, 0.0, 1.0);
        }
        col *= grade;
        float luma = dot(col, vec3(0.299, 0.587, 0.114));
        col = max(vec3(0.0), mix(vec3(luma), col, saturation));
        vec3 cl = clamp(col, 0.0, 1.0);
        col += (cl*cl*(3.0-2.0*cl) - cl) * 0.25; // S-curve only inside 0..1 so HDR highlights keep their hue
        col += vec3(0.02, 0.014, 0.0);
        col = mix(col, inkColor, clamp(edge, 0.0, 0.92));
        vec2 q = vUv - 0.5; q.x *= res.x/res.y;
        col *= 1.0 - vignette * smoothstep(0.35, 0.95, length(q)*1.25);
        gl_FragColor = vec4(col, c);
      }`,
  });
  const brightPass = new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, threshold: { value: 1.02 } },
    vertexShader: vert,
    fragmentShader: `varying vec2 vUv; uniform sampler2D tColor; uniform float threshold;
      void main(){ vec3 c = texture2D(tColor, vUv).rgb; float b = max(c.r, max(c.g, c.b));
        gl_FragColor = vec4(c * smoothstep(threshold, threshold + 0.35, b), 1.0); }`,
  });
  const blurPass = new THREE.ShaderMaterial({
    uniforms: { tColor: { value: null }, dir: { value: new THREE.Vector2(1, 0) }, res: { value: new THREE.Vector2(bw, bh) } },
    vertexShader: vert,
    fragmentShader: `varying vec2 vUv; uniform sampler2D tColor; uniform vec2 dir; uniform vec2 res;
      void main(){ vec3 a = vec3(0.0); float ws = 0.0;
        for (int i = -8; i <= 8; i++) { float fi = float(i); float w = exp(-fi*fi/22.0); a += texture2D(tColor, vUv + dir * fi * 1.6 / res).rgb * w; ws += w; }
        gl_FragColor = vec4(a / ws, 1.0); }`,
  });
  const dofPass = new THREE.ShaderMaterial({
    uniforms: { ...common(), focus: { value: 6 }, aperture: { value: 1 }, maxR: { value: 14 }, tBloom: { value: null }, bloom: { value: 0 } },
    vertexShader: vert,
    fragmentShader: `
      varying vec2 vUv; uniform sampler2D tColor; uniform vec2 res; uniform float focus; uniform float aperture; uniform float maxR;
      uniform sampler2D tBloom; uniform float bloom;
      float coc(float z){ return clamp(abs(z - focus) / z * aperture * 38.0, 0.0, maxR); }
      void main(){
        vec4 cc = texture2D(tColor, vUv);
        float rc = coc(cc.a);
        vec3 acc = cc.rgb; float wsum = 1.0;
        if (rc > 0.6) {
          const float GA = 2.39996323;
          for (int i = 1; i < 40; i++) {
            float fi = float(i);
            float rr = sqrt(fi / 40.0) * rc;
            vec2 off = vec2(cos(fi*GA), sin(fi*GA)) * rr / res;
            vec4 s = texture2D(tColor, vUv + off);
            float rs = coc(s.a);
            float w = (s.a > cc.a) ? 1.0 : smoothstep(rr - 1.0, rr + 1.0, rs);
            acc += s.rgb * w; wsum += w;
          }
        }
        vec3 col = acc / wsum;
        if (bloom > 0.0) col += texture2D(tBloom, vUv).rgb * bloom;
        col = col / (1.0 + max(vec3(0.0), col - 1.0)); // soft shoulder so blooms never clip hard
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), inkPass);
  quad.frustumCulled = false;
  quadScene.add(quad);
  setOutlineResolution(w, h);
  // depth readback: min linear depth of each 2x2 block, packed into RG (metres / 128, 16 bit)
  const dw = Math.round(w / 2), dh = Math.round(h / 2);
  const rtDepth = new THREE.WebGLRenderTarget(dw, dh, { type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const depthPass = new THREE.ShaderMaterial({
    uniforms: { ...common() }, vertexShader: vert,
    fragmentShader: `varying vec2 vUv; uniform vec2 res; ${depthFns}
      void main(){
        vec2 px = 1.0 / res;
        float d = min(min(lin(vUv + vec2(-0.5, -0.5) * px), lin(vUv + vec2(0.5, -0.5) * px)), min(lin(vUv + vec2(-0.5, 0.5) * px), lin(vUv + vec2(0.5, 0.5) * px)));
        float v = clamp(d / 128.0, 0.0, 0.99998) * 65535.0;
        float hi = floor(v / 256.0); float lo = v - hi * 256.0;
        gl_FragColor = vec4(hi / 255.0, lo / 255.0, 0.0, 1.0);
      }`,
  });
  engine = { renderer, rtScene, rtInk, rtB1, rtB2, inkPass, dofPass, brightPass, blurPass, quadScene, quadCam, quad, w, h,
    rtDepth, depthPass, depthBytes: new Uint8Array(dw * dh * 4), depth: new Float32Array(dw * dh), dw, dh };
  return engine;
}

function pass(e: Engine, mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
  e.quad.material = mat;
  e.renderer.setRenderTarget(target);
  e.renderer.render(e.quadScene, e.quadCam);
}

export function renderFrame(e: Engine, scene: THREE.Scene, cam: THREE.PerspectiveCamera, focus: number, aperture: number, grade?: [number, number, number]) {
  const { renderer } = e;
  renderer.shadowMap.type = LOOK.hardShadows ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.setRenderTarget(e.rtScene);
  renderer.render(scene, cam);
  const ink = e.inkPass.uniforms;
  ink.tColor.value = e.rtScene.texture;
  ink.tDepth.value = e.rtScene.depthTexture;
  ink.near.value = cam.near; ink.far.value = cam.far;
  ink.inkColor.value.set(LOOK.inkColor);
  ink.aoStrength.value = LOOK.ao;
  ink.saturation.value = LOOK.saturation;
  ink.projScale.value = e.h / (2 * Math.tan((cam.fov * Math.PI) / 360));
  if (grade) ink.grade.value.set(...grade); else ink.grade.value.set(1, 1, 1);
  pass(e, e.inkPass, e.rtInk);
  if (LOOK.bloom > 0) {
    e.brightPass.uniforms.tColor.value = e.rtInk.texture;
    pass(e, e.brightPass, e.rtB1);
    for (let k = 0; k < 2; k++) {
      e.blurPass.uniforms.tColor.value = e.rtB1.texture; e.blurPass.uniforms.dir.value.set(1 + k, 0); pass(e, e.blurPass, e.rtB2);
      e.blurPass.uniforms.tColor.value = e.rtB2.texture; e.blurPass.uniforms.dir.value.set(0, 1 + k); pass(e, e.blurPass, e.rtB1);
    }
  }
  const dof = e.dofPass.uniforms;
  dof.tColor.value = e.rtInk.texture;
  dof.focus.value = focus;
  dof.aperture.value = aperture;
  dof.tBloom.value = e.rtB1.texture;
  dof.bloom.value = LOOK.bloom;
  pass(e, e.dofPass, null);
}

/** Read back the last frame's linear depth at half resolution into e.depth (row 0 = top). */
export function readDepth(e: Engine, cam: THREE.PerspectiveCamera) {
  const u = e.depthPass.uniforms;
  u.tDepth.value = e.rtScene.depthTexture; u.near.value = cam.near; u.far.value = cam.far;
  pass(e, e.depthPass, e.rtDepth);
  e.renderer.readRenderTargetPixels(e.rtDepth, 0, 0, e.dw, e.dh, e.depthBytes);
  e.renderer.setRenderTarget(null);
  const { dw, dh, depthBytes: b, depth } = e;
  for (let y = 0; y < dh; y++) {
    const src = (dh - 1 - y) * dw * 4, dst = y * dw;
    for (let x = 0; x < dw; x++) { const i = src + x * 4; depth[dst + x] = ((b[i] * 256 + b[i + 1]) / 65535) * 128; }
  }
  return e.depth;
}

// ------------------------------------------------------- light effects

/** Volumetric-looking light shaft: an additive box stretched along the light
 *  direction, soft at its edges, fading with distance, optionally striped by
 *  blinds or bars (stripes = count across its width). */
export function lightBeam(from: THREE.Vector3, dir: THREE.Vector3, width: number, height: number, length: number,
  opts: { color?: string; intensity?: number; stripes?: number; stripeAxis?: "x" | "y" } = {}) {
  // Volume look: stacked soft sheets inside the beam's box (a plain box shades to 0 on its own faces).
  const N = 7, sheets: THREE.BufferGeometry[] = [];
  for (let i = 0; i < N; i++) {
    const f = (i + 0.5) / N - 0.5;
    const a = new THREE.PlaneGeometry(length, height, 1, 1); a.rotateY(-Math.PI / 2); a.translate(f * width, 0, length / 2); sheets.push(a);
    const b = new THREE.PlaneGeometry(width, length, 1, 1); b.rotateX(-Math.PI / 2); b.translate(0, f * height, length / 2); sheets.push(b);
  }
  const geo = mergeGeometries(sheets);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(opts.color ?? "#fff2cf") }, uIntensity: { value: (opts.intensity ?? 0.16) / 4 },
      uSize: { value: new THREE.Vector3(width, height, length) }, uStripes: { value: opts.stripes ?? 0 }, uAxisY: { value: opts.stripeAxis === "y" ? 1 : 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vP; uniform vec3 uColor; uniform float uIntensity; uniform vec3 uSize; uniform float uStripes; uniform float uAxisY; uniform float uTime;
      void main(){
        vec3 n = vP / (uSize * 0.5); n.z = vP.z / uSize.z;
        float edge = (1.0 - smoothstep(0.55, 1.0, abs(n.x))) * (1.0 - smoothstep(0.55, 1.0, abs(n.y)));
        float fade = smoothstep(0.0, 0.08, n.z) * (1.0 - smoothstep(0.35, 1.0, n.z));
        float s = 1.0;
        if (uStripes > 0.0) { float coord = uAxisY > 0.5 ? n.y : n.x; s = smoothstep(0.15, 0.45, abs(fract(coord * uStripes * 0.5) - 0.5) * 2.0); }
        float flick = 0.9 + 0.1 * sin(vP.z * 3.0 + uTime * 0.7);
        gl_FragColor = vec4(uColor * uIntensity * edge * fade * s * flick, 1.0);
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(from);
  m.lookAt(from.clone().add(dir));
  m.renderOrder = 10;
  return m;
}

/** Dust motes drifting in a box; brighter inside beams via additive blend. */
export function dust(center: THREE.Vector3, size: THREE.Vector3, count = 220, seed = 7) {
  let s = seed;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const base = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { base[i * 3] = (r() - 0.5) * size.x; base[i * 3 + 1] = (r() - 0.5) * size.y; base[i * 3 + 2] = (r() - 0.5) * size.z; }
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(base);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: "#fff6dd", size: 0.014, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat);
  pts.position.copy(center);
  const update = (t: number) => {
    for (let i = 0; i < count; i++) {
      pos[i * 3] = base[i * 3] + Math.sin(t * 0.3 + i) * 0.08;
      pos[i * 3 + 1] = ((base[i * 3 + 1] + size.y / 2 - t * 0.03 * (1 + (i % 5) * 0.2)) % size.y + size.y) % size.y - size.y / 2;
      pos[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.25 + i * 1.3) * 0.08;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return { points: pts, update };
}
