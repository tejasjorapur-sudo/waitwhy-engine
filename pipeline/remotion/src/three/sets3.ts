// Detailed sets for "how super glue was invented": a 1940s/50s chemistry lab,
// a 1959 TV studio, and a night-blue molecule macro. Everything is procedural.
import * as THREE from "three";
import { dust, inked, lightBeam, toon } from "./engine";
import type { SetBuild } from "./sets";
import { box, ceilingLamp, checkerTex, cyl, faces, interiorLights, noiseFill, plant, plasterTex, put, rand, sign, tex, wallClock, windowWall, woodTex } from "./sets2";

type P = Record<string, any>;

// ------------------------------------------------------------- lab props

function glassMat(tint = "#d8eef5", op = 0.42) {
  const m = toon(tint); m.transparent = true; m.opacity = op; m.depthWrite = false; return m;
}
function liquidMat(c: string) { const m = toon(c); m.transparent = true; m.opacity = 0.88; return m; }

function lathe(pts: [number, number][], seg = 24) { return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg); }

/** Erlenmeyer flask with liquid (fill 0..1). */
function flask(parent: THREE.Object3D, x: number, y: number, z: number, liquid: string, s = 1, fill = 0.45) {
  const g = new THREE.Group();
  const prof: [number, number][] = [[0, 0], [0.062, 0], [0.066, 0.008], [0.064, 0.025], [0.022, 0.125], [0.02, 0.165], [0.025, 0.17]];
  const glass = new THREE.Mesh(lathe(prof.map(([a, b]) => [a * s, b * s])), glassMat()); g.add(glass);
  const h = 0.125 * fill;
  const r = (yy: number) => 0.064 - (0.042 * yy) / 0.125;
  g.add(new THREE.Mesh(lathe([[0, 0.004], [0.058, 0.004], [r(h) * 0.93, h], [0, h]].map(([a, b]) => [a * s, b * s]) as any), liquidMat(liquid)));
  put(g, inked(new THREE.TorusGeometry(0.024 * s, 0.004 * s, 6, 18).rotateX(Math.PI / 2), glassMat("#eef8fb", 0.7), 1.2), 0, 0.17 * s, 0);
  put(parent, g, x, y, z);
  return g;
}

const gradTex = () => tex("grad", 128, 256, (c) => {
  c.clearRect(0, 0, 128, 256); c.fillStyle = "rgba(255,255,255,0.0)"; c.fillRect(0, 0, 128, 256);
  c.strokeStyle = "rgba(30,40,60,0.85)"; c.fillStyle = "rgba(30,40,60,0.9)"; c.font = "bold 18px sans-serif";
  for (let i = 0; i < 10; i++) { const y = 230 - i * 22; c.lineWidth = 2; c.beginPath(); c.moveTo(8, y); c.lineTo(i % 2 ? 26 : 40, y); c.stroke(); if (i % 2 === 0) c.fillText(String(i * 50), 44, y + 6); }
});

function beaker(parent: THREE.Object3D, x: number, y: number, z: number, liquid: string, s = 1, fill = 0.5) {
  const g = new THREE.Group();
  const H = 0.13 * s, R = 0.05 * s;
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 24, 1, true).translate(0, H / 2, 0), glassMat()));
  const gm = new THREE.MeshBasicMaterial({ map: gradTex(), transparent: true, depthWrite: false });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(R * 1.01, R * 1.01, H, 24, 1, true, -0.6, 1.2).translate(0, H / 2, 0), gm));
  put(g, new THREE.Mesh(cyl(R * 0.94, R * 0.94, H * fill, 20), liquidMat(liquid)), 0, (H * fill) / 2 + 0.003, 0);
  put(g, inked(new THREE.TorusGeometry(R, 0.003, 6, 24).rotateX(Math.PI / 2), glassMat("#eef8fb", 0.8), 1.0), 0, H, 0);
  put(parent, g, x, y, z);
  return g;
}

function tubeRack(parent: THREE.Object3D, x: number, y: number, z: number, colors: string[]) {
  const g = new THREE.Group();
  const wood = toon("#fff", { map: woodTex("#c08a52", "rack") });
  put(g, inked(box(0.34, 0.02, 0.09), wood, 1.6), 0, 0.01, 0);
  put(g, inked(box(0.34, 0.015, 0.09), wood, 1.6), 0, 0.09, 0);
  for (const sx of [-0.16, 0.16]) put(g, inked(box(0.015, 0.1, 0.09), wood, 1.4), sx, 0.05, 0);
  colors.forEach((c, i) => {
    const tx = -0.13 + i * (0.26 / Math.max(1, colors.length - 1));
    put(g, new THREE.Mesh(cyl(0.012, 0.012, 0.15, 10), glassMat()), tx, 0.09, 0);
    put(g, new THREE.Mesh(cyl(0.0105, 0.0105, 0.07, 10), liquidMat(c)), tx, 0.05, 0);
  });
  put(parent, g, x, y, z);
}

function bunsen(parent: THREE.Object3D, x: number, y: number, z: number, lit = true) {
  const g = new THREE.Group();
  put(g, inked(cyl(0.045, 0.05, 0.015, 20), toon("#2d3436"), 1.6), 0, 0.008, 0);
  put(g, inked(cyl(0.011, 0.011, 0.13, 12), toon("#b8b8b8"), 1.4), 0, 0.08, 0);
  put(g, inked(cyl(0.016, 0.016, 0.02, 12), toon("#8d8d8d"), 1.2), 0, 0.04, 0);
  put(g, inked(cyl(0.006, 0.006, 0.08, 8).rotateZ(Math.PI / 2), toon("#c0392b"), 1.2), -0.05, 0.03, 0);
  if (lit) {
    put(g, new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.09, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color("#4aa3ff").multiplyScalar(1.5), transparent: true, opacity: 0.75 })), 0, 0.19, 0);
    put(g, new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.045, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color("#cfeaff").multiplyScalar(1.8) })), 0, 0.17, 0);
  }
  g.traverse((o) => (o.userData.noCollide = true));
  put(parent, g, x, y, z);
}

function ringStand(parent: THREE.Object3D, x: number, y: number, z: number, liquid: string) {
  const g = new THREE.Group();
  const steel = toon("#9aa3a8");
  put(g, inked(box(0.16, 0.015, 0.11), toon("#33393d"), 1.6), 0, 0.008, 0);
  put(g, inked(cyl(0.006, 0.006, 0.5, 8), steel, 1.2), -0.05, 0.25, 0);
  put(g, inked(cyl(0.006, 0.006, 0.08, 8).rotateZ(Math.PI / 2), steel, 1.0), -0.01, 0.3, 0);
  put(g, inked(new THREE.TorusGeometry(0.045, 0.005, 6, 20).rotateX(Math.PI / 2), steel, 1.0), 0.03, 0.3, 0);
  const fl = new THREE.Group();
  fl.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 20, 14), glassMat()));
  put(fl, new THREE.Mesh(cyl(0.013, 0.013, 0.12, 10), glassMat()), 0, 0.08, 0);
  const liq = new THREE.Mesh(new THREE.SphereGeometry(0.046, 20, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), liquidMat(liquid)); fl.add(liq);
  put(g, fl, 0.03, 0.345, 0);
  put(parent, g, x, y, z);
}

function notebook(parent: THREE.Object3D, x: number, y: number, z: number, ry = 0, lines = ["Expt. 910", "too sticky!", "stuck to glass", "and tools"]) {
  const t = tex("nb" + lines.join("|"), 512, 360, (c) => {
    c.fillStyle = "#fbf7ea"; c.fillRect(0, 0, 512, 360);
    c.strokeStyle = "#9cc3e6"; c.lineWidth = 2; for (let i = 1; i < 12; i++) { c.beginPath(); c.moveTo(0, i * 30); c.lineTo(512, i * 30); c.stroke(); }
    c.strokeStyle = "#e3a1a1"; c.beginPath(); c.moveTo(256, 0); c.lineTo(256, 360); c.stroke();
    c.fillStyle = "#1d3557"; c.font = "italic 30px serif";
    lines.forEach((l, i) => c.fillText(l, i < 2 ? 20 : 276, 56 + (i % 2) * 60 + (i >= 2 ? 0 : 0)));
    c.strokeStyle = "#1d3557"; c.lineWidth = 3; c.beginPath(); c.moveTo(30, 200); c.bezierCurveTo(90, 150, 150, 250, 210, 190); c.stroke();
  });
  const m = new THREE.Mesh(box(0.3, 0.012, 0.21), faces(toon("#8b2e2e"), toon("#8b2e2e"), toon("#fff", { map: t })));
  m.receiveShadow = true;
  put(parent, m, x, y + 0.006, z, ry);
}

/** The glue sample: a small dropper bottle with a hand-written label. */
export function glueBottle(parent: THREE.Object3D, x: number, y: number, z: number, s = 1, dusty = false) {
  const g = new THREE.Group();
  const lbl = tex("glue910" + dusty, 256, 128, (c) => {
    c.fillStyle = dusty ? "#d8d0b8" : "#fffdf2"; c.fillRect(0, 0, 256, 128); c.strokeStyle = "#7a1f1f"; c.lineWidth = 6; c.strokeRect(6, 6, 244, 116);
    c.fillStyle = "#7a1f1f"; c.font = "bold 44px serif"; c.textAlign = "center"; c.fillText("SAMPLE", 128, 56); c.fillText("No. 910", 128, 104);
    if (dusty) noiseFill(c, 256, 128, 900, "#6b6256", 0.08, 0.22, 3, 5);
  });
  put(g, inked(cyl(0.034 * s, 0.036 * s, 0.1 * s, 18), glassMat("#c99a5b", 0.75), 1.6), 0, 0.05 * s, 0);
  put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.0365 * s, 0.0365 * s, 0.05 * s, 18, 1, true), toon("#fff", { map: lbl })), 0, 0.05 * s, 0);
  put(g, new THREE.Mesh(cyl(0.03 * s, 0.03 * s, 0.03 * s, 16), liquidMat("#f1e7b0")), 0, 0.02 * s, 0);
  put(g, inked(cyl(0.018 * s, 0.02 * s, 0.03 * s, 14), toon("#1b1b1b"), 1.4), 0, 0.115 * s, 0);
  put(g, inked(new THREE.SphereGeometry(0.02 * s, 12, 8).scale(1, 1.3, 1), toon(dusty ? "#8a7f70" : "#c0392b"), 1.4), 0, 0.142 * s, 0);
  put(parent, g, x, y, z);
  return g;
}

function reagentShelf(parent: THREE.Object3D, x: number, y: number, z: number, w: number, seed: number, labels: string[]) {
  const g = new THREE.Group();
  put(g, inked(box(w, 0.035, 0.3), toon("#fff", { map: woodTex("#9b6b3d", "shelf") }), 2.2), 0, 0, 0);
  for (const sx of [-w / 2 + 0.05, w / 2 - 0.05]) put(g, inked(box(0.03, 0.12, 0.22), toon("#55575a"), 1.4), sx, -0.07, -0.02);
  const r = rand(seed);
  let cx = -w / 2 + 0.1;
  let k = 0;
  while (cx < w / 2 - 0.1) {
    const brown = r() < 0.55, hgt = 0.14 + r() * 0.1, rad = 0.035 + r() * 0.025;
    const bg = new THREE.Group();
    put(bg, inked(new THREE.CylinderGeometry(rad, rad, hgt, 16), glassMat(brown ? "#8a5a2b" : "#d9eef3", brown ? 0.88 : 0.55), 1.5), 0, hgt / 2, 0);
    put(bg, inked(cyl(rad * 0.45, rad * 0.5, 0.035, 12), toon(r() < 0.5 ? "#1f1f1f" : "#e9e2d0"), 1.2), 0, hgt + 0.017, 0);
    const name = labels[k % labels.length];
    const lt = tex("rl" + name, 256, 128, (c) => {
      c.fillStyle = "#fbf6e6"; c.fillRect(0, 0, 256, 128); c.strokeStyle = "#333"; c.lineWidth = 5; c.strokeRect(5, 5, 246, 118);
      c.fillStyle = "#1a1a1a"; c.font = `bold ${name.length > 6 ? 38 : 50}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(name, 128, 66);
    });
    put(bg, new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.01, rad * 1.01, hgt * 0.4, 16, 1, true, -0.9, 1.8), toon("#fff", { map: lt })), 0, hgt * 0.45, 0);
    put(g, bg, cx + rad, 0.018, (r() - 0.5) * 0.08);
    cx += rad * 2 + 0.03 + r() * 0.04;
    k++;
  }
  put(parent, g, x, y, z);
  return g;
}

function periodicPoster(parent: THREE.Object3D, x: number, y: number, z: number, w = 1.3) {
  const el = "H,,,,,,,,,,,,,,,,,He|Li,Be,,,,,,,,,,,B,C,N,O,F,Ne|Na,Mg,,,,,,,,,,,Al,Si,P,S,Cl,Ar|K,Ca,Sc,Ti,V,Cr,Mn,Fe,Co,Ni,Cu,Zn,Ga,Ge,As,Se,Br,Kr|Rb,Sr,Y,Zr,Nb,Mo,Tc,Ru,Rh,Pd,Ag,Cd,In,Sn,Sb,Te,I,Xe|Cs,Ba,La,Hf,Ta,W,Re,Os,Ir,Pt,Au,Hg,Tl,Pb,Bi,Po,At,Rn".split("|").map((r) => r.split(","));
  const col = (c: number, r: number) => (c < 2 ? "#f4a261" : c > 11 ? (c === 17 ? "#8ecae6" : "#a8dadc") : r > 2 ? "#e9c46a" : "#e9c46a");
  const t = tex("ptable", 1024, 640, (c) => {
    c.fillStyle = "#fdf8ea"; c.fillRect(0, 0, 1024, 640);
    c.fillStyle = "#1d3557"; c.font = "bold 46px serif"; c.textAlign = "center"; c.fillText("PERIODIC TABLE OF THE ELEMENTS", 512, 58);
    const cw = 54, ch = 82, ox = (1024 - 18 * cw) / 2, oy = 90;
    el.forEach((row, r) => row.forEach((sym, cI) => {
      if (!sym) return;
      c.fillStyle = col(cI, r); c.fillRect(ox + cI * cw + 2, oy + r * ch + 2, cw - 4, ch - 4);
      c.strokeStyle = "#333"; c.lineWidth = 2; c.strokeRect(ox + cI * cw + 2, oy + r * ch + 2, cw - 4, ch - 4);
      c.fillStyle = "#111"; c.font = "bold 28px sans-serif"; c.fillText(sym, ox + cI * cw + cw / 2, oy + r * ch + 52);
    }));
  });
  const h = w * 0.625;
  put(parent, inked(box(w + 0.05, h + 0.05, 0.02), faces(toon("#5a3d22"), toon("#fff", { map: t })), 2), x, y, z);
}

function chalkboard(parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number) {
  const t = tex("chalk910", 1024, 512, (c) => {
    c.fillStyle = "#2f4a3a"; c.fillRect(0, 0, 1024, 512); noiseFill(c, 1024, 512, 6000, "#ffffff", 0.01, 0.05, 3, 11);
    c.strokeStyle = "rgba(240,240,230,0.9)"; c.fillStyle = "rgba(240,240,230,0.92)"; c.lineWidth = 5; c.font = "bold 56px sans-serif";
    c.fillText("CH₂ = C", 70, 140); c.fillText("CN", 330, 70); c.fillText("COOR", 330, 230);
    c.beginPath(); c.moveTo(300, 115); c.lineTo(325, 85); c.moveTo(300, 135); c.lineTo(325, 200); c.stroke();
    c.font = "bold 44px sans-serif"; c.fillText("+ H₂O  →  chain!", 520, 150);
    c.beginPath(); for (let i = 0; i < 7; i++) { c.moveTo(90 + i * 120, 360); c.arc(90 + i * 120, 360, 30, 0, Math.PI * 2); if (i < 6) { c.moveTo(120 + i * 120, 360); c.lineTo(180 + i * 120, 360); } } c.stroke();
    c.font = "italic 38px serif"; c.fillText("sets in seconds?", 600, 470);
  });
  put(parent, inked(box(w + 0.08, h + 0.08, 0.04), faces(toon("#6b4a2b"), toon("#fff", { map: t })), 2.4), x, y, z);
  put(parent, inked(box(w, 0.04, 0.07), toon("#6b4a2b"), 1.6), x, y - h / 2 - 0.04, z + 0.04);
}

function poster(parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, key: string, draw: (c: CanvasRenderingContext2D) => void) {
  const t = tex("pos" + key, 512, Math.round((512 * h) / w), draw);
  put(parent, new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon("#fff", { map: t })), x, y, z);
}

function gunSight(parent: THREE.Object3D, x: number, y: number, z: number, ry = 0) {
  const g = new THREE.Group();
  const metal = toon("#5b6b3a");
  put(g, inked(box(0.1, 0.02, 0.05), toon("#5b4636"), 1.4), -0.08, 0.01, 0);
  put(g, inked(box(0.1, 0.02, 0.05), toon("#5b4636"), 1.4), 0.08, 0.01, 0);
  put(g, inked(cyl(0.028, 0.028, 0.3, 20).rotateZ(Math.PI / 2), metal, 2), 0, 0.05, 0);
  put(g, inked(cyl(0.04, 0.03, 0.06, 20).rotateZ(Math.PI / 2), toon("#c9a227"), 2), 0.17, 0.05, 0);
  put(g, inked(cyl(0.034, 0.028, 0.05, 20).rotateZ(Math.PI / 2), metal, 2), -0.17, 0.05, 0);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.036, 24).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color("#bfe8ff").multiplyScalar(1.3) }));
  put(g, lens, 0.201, 0.05, 0);
  const ct = tex("cross", 128, 128, (c) => { c.clearRect(0, 0, 128, 128); c.strokeStyle = "#111"; c.lineWidth = 4; c.beginPath(); c.moveTo(64, 8); c.lineTo(64, 120); c.moveTo(8, 64); c.lineTo(120, 64); c.stroke(); c.beginPath(); c.arc(64, 64, 20, 0, 7); c.stroke(); });
  put(g, new THREE.Mesh(new THREE.CircleGeometry(0.034, 24).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: ct, transparent: true })), 0.203, 0.05, 0);
  put(g, inked(box(0.03, 0.03, 0.03), metal, 1.2), 0, 0.09, 0);
  put(parent, g, x, y, z, ry);
}

/** Lab refractometer: two hinged glass prisms on an angled body (glued shut if "glued"). */
function refractometer(parent: THREE.Object3D, x: number, y: number, z: number, ry = 0, glued = false) {
  const g = new THREE.Group();
  const body = toon("#d9d4c7"), dark = toon("#2f3437");
  put(g, inked(box(0.34, 0.05, 0.24), dark, 2), 0, 0.025, 0);
  put(g, inked(box(0.07, 0.22, 0.07), body, 2), -0.1, 0.16, 0);
  const arm = new THREE.Group();
  put(arm, inked(cyl(0.035, 0.035, 0.32, 20).rotateZ(Math.PI / 2), body, 2), 0, 0, 0);
  put(arm, inked(cyl(0.02, 0.026, 0.08, 16).rotateZ(Math.PI / 2), dark, 1.6), -0.2, 0, 0);
  put(arm, inked(cyl(0.028, 0.028, 0.02, 16).rotateZ(Math.PI / 2), toon("#111"), 1.4), -0.245, 0, 0);
  put(arm, inked(cyl(0.03, 0.03, 0.05, 16), dark, 1.6), 0.03, 0.04, 0); // focus knob
  arm.rotation.z = 0.5; put(g, arm, -0.06, 0.29, 0);
  // prism block on the right
  const pm = glassMat("#a7dcf0", 0.75);
  put(g, inked(box(0.1, 0.05, 0.08), dark, 1.6), 0.11, 0.08, 0);
  put(g, inked(box(0.085, 0.035, 0.065), pm, 1.4), 0.11, 0.122, 0);
  const lid = new THREE.Group();
  put(lid, inked(box(0.085, 0.035, 0.065), pm, 1.4), 0.04, 0.018, 0);
  put(lid, inked(box(0.1, 0.02, 0.08), dark, 1.6), 0.04, 0.045, 0);
  lid.position.set(0.07, 0.14, 0); lid.rotation.z = glued ? 0 : 0.9; g.add(lid);
  if (glued) put(g, new THREE.Mesh(box(0.088, 0.004, 0.068), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe27a").multiplyScalar(1.3) })), 0.11, 0.141, 0);
  const plate = tex("refr", 256, 64, (c) => { c.fillStyle = "#c9a227"; c.fillRect(0, 0, 256, 64); c.fillStyle = "#222"; c.font = "bold 34px sans-serif"; c.textAlign = "center"; c.fillText("REFRACTOMETER", 128, 44); });
  put(g, new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.05), toon("#fff", { map: plate })), 0, 0.025, 0.121);
  put(parent, g, x, y, z, ry);
}

function stool(parent: THREE.Object3D, x: number, z: number) {
  const g = new THREE.Group();
  put(g, inked(cyl(0.17, 0.17, 0.05, 20), toon("#2f3437"), 2), 0, 0.68, 0);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const l = inked(cyl(0.012, 0.012, 0.7, 8), toon("#a0a7ad"), 1.4); l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); put(g, l, Math.cos(a) * 0.1, 0.34, Math.sin(a) * 0.1); }
  put(g, inked(new THREE.TorusGeometry(0.15, 0.008, 6, 24).rotateX(Math.PI / 2), toon("#a0a7ad"), 1.2), 0, 0.25, 0);
  put(parent, g, x, 0, z);
}

function cobweb(parent: THREE.Object3D, x: number, y: number, z: number, s = 0.25, ry = 0) {
  const t = tex("web", 256, 256, (c) => {
    c.clearRect(0, 0, 256, 256); c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 1.6;
    for (let i = 0; i < 7; i++) { const a = (i / 6) * (Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); c.stroke(); }
    for (let r = 30; r < 250; r += 32) { c.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); const rr = r + Math.sin(i * 2.1) * 6; i ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.stroke(); }
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  m.geometry.translate(s / 2, -s / 2, 0); m.rotation.z = 0;
  put(parent, m, x, y, z, ry);
}

const tileTex = () => tex("subway", 512, 512, (c) => {
  c.fillStyle = "#9fb3ad"; c.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) for (let k = -1; k < 9; k++) {
    const x = k * 64 + (r % 2) * 32, y = r * 32;
    c.fillStyle = "#f4f6f1"; c.fillRect(x + 2, y + 2, 60, 28);
    c.fillStyle = "rgba(255,255,255,0.6)"; c.fillRect(x + 4, y + 4, 56, 5);
  }
  noiseFill(c, 512, 512, 2500, "#5d6b66", 0.02, 0.07, 2, 21);
}, [8, 2.2]);

// ================================================================== lab

/** 1940s/50s chemistry lab. sp.year (1942 | 1951) swaps the project props;
 *  sp.shelved puts the glue sample on a dusty shelf; sp.product adds the 1958 product tray. */
export function lab(sp: P): SetBuild {
  const scene = new THREE.Scene();
  const y1951 = sp.year === 1951;
  scene.background = new THREE.Color("#e6ece8");
  const sunDir = new THREE.Vector3(1, -0.55, 0.2).normalize();
  const warm = sp.tint === "golden";
  interiorLights(scene, sunDir, new THREE.Vector3(-0.8, 0.9, -1.2), { sunI: warm ? 3.6 : 3.2, sun: warm ? "#ffd8a0" : "#fff3d8", hemi: 1.1 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), toon("#fff", { map: checkerTex("#e7e2d6", "#a9b8b0") }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const paint = toon("#fff", { map: plasterTex(y1951 ? "#d9e4d6" : "#e4e0cf") });
  const back = new THREE.Mesh(box(12, 3.3, 0.2), paint); back.position.set(1, 1.65, -2.75); back.receiveShadow = true; back.castShadow = true; scene.add(back);
  const tiles = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.35), toon("#fff", { map: tileTex() })); tiles.position.set(1, 0.675, -2.64); tiles.receiveShadow = true; scene.add(tiles);
  put(scene, inked(box(12, 0.05, 0.06), toon("#4f6f66"), 1.6), 1, 1.37, -2.62);
  windowWall(scene, { axis: "x", at: -3.4, from: -4, to: 4, height: 3.3, win: [-2.3, -0.1, 1.05, 2.65], wallMat: paint, bars: 5, glass: "#eaf6ff" });
  const sideTiles = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.0), toon("#fff", { map: tileTex() })); sideTiles.rotation.y = Math.PI / 2; sideTiles.position.set(-3.29, 0.5, 0); scene.add(sideTiles);
  const ceil = new THREE.Mesh(box(8.8, 0.15, 10), toon("#f4f1e8")); ceil.position.set(1.0, 3.35, 1.2); ceil.castShadow = true; scene.add(ceil);
  ceilingLamp(scene, -1.0, 2.75, -0.9); ceilingLamp(scene, 1.7, 2.75, -0.9);
  const winC = new THREE.Vector3(-3.4, 1.85, -1.2);
  scene.add(lightBeam(winC, sunDir, 2.0, 1.5, 6, { stripes: 5, stripeAxis: "x", intensity: 0.45 }));
  const motes = dust(new THREE.Vector3(-2.0, 1.4, -1.1), new THREE.Vector3(2.2, 1.6, 1.8), 100, 9); scene.add(motes.points);

  // ---- main bench (black epoxy top, painted steel cabinets)
  const bench = new THREE.Group();
  const benchTop = tex("benchtop", 512, 256, (c) => {
    c.fillStyle = "#8fa39b"; c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 3 ? "#e9efe9" : "#dfe8e2"; c.fillRect(i * 32 + 1.5, j * 32 + 1.5, 29, 29); }
    noiseFill(c, 512, 256, 1800, "#4b5a55", 0.03, 0.1, 2, 13);
  }, [3, 1]);
  put(bench, inked(box(3.0, 0.05, 0.85), [toon("#3c4a45"), toon("#3c4a45"), toon("#fff", { map: benchTop }), toon("#3c4a45"), toon("#3c4a45"), toon("#3c4a45")] as any, 2.6), 0, 0.925, 0);
  put(bench, inked(box(2.92, 0.86, 0.78), toon("#7f958c"), 2.6), 0, 0.45, -0.02);
  for (let i = 0; i < 6; i++) {
    const dx = -1.22 + i * 0.49;
    put(bench, inked(box(0.44, 0.34, 0.02), toon("#8da398"), 1.6), dx, 0.7, 0.38);
    put(bench, inked(box(0.44, 0.4, 0.02), toon("#8da398"), 1.6), dx, 0.3, 0.38);
    put(bench, inked(box(0.12, 0.02, 0.03), toon("#d4d8dc"), 1.2), dx, 0.76, 0.4);
    put(bench, inked(box(0.02, 0.12, 0.03), toon("#d4d8dc"), 1.2), dx + 0.16, 0.3, 0.4);
  }
  put(bench, new THREE.Mesh(box(2.92, 0.06, 0.7), toon("#2f3437")), 0, 0.03, -0.05);
  const top = 0.95;
  flask(bench, -1.18, top, 0.08, "#3a86ff", 1.1, 0.5);
  flask(bench, -0.95, top, -0.18, "#ff9f1c", 0.95, 0.4);
  beaker(bench, -0.7, top, 0.15, "#2ec4b6", 1, 0.55);
  beaker(bench, -0.52, top, -0.12, "#e9f5f2", 1.25, 0.35);
  tubeRack(bench, -0.15, top, -0.22, ["#ef476f", "#ffd166", "#06d6a0", "#118ab2", "#f78c6b", "#c77dff"]);
  bunsen(bench, 0.22, top, 0.05, true);
  ringStand(bench, 0.4, top, -0.2, "#7bd389");
  notebook(bench, -0.25, top, 0.18, 0.12, y1951 ? ["Jet canopy", "test 14", "prisms STUCK", "!!"] : ["Expt. 910", "too sticky!", "stuck to glass", "and tools"]);
  if (!sp.shelved) glueBottle(bench, 0.72, top, 0.12, 1.1);
  if (y1951) refractometer(bench, 1.05, top, -0.08, -0.25, !!sp.glued);
  else gunSight(bench, 1.05, top, 0.02, -0.3);
  if (sp.product) {
    const tray = new THREE.Group();
    put(tray, inked(box(0.42, 0.05, 0.26), toon("#fff", { map: woodTex("#d9b98b", "tray") }), 1.6), 0, 0.025, 0);
    for (let i = 0; i < 8; i++) glueBottle(tray, -0.15 + (i % 4) * 0.1, 0.05, i < 4 ? -0.06 : 0.06, 0.7);
    const card = tex("card910", 512, 160, (c) => { c.fillStyle = "#c1121f"; c.fillRect(0, 0, 512, 160); c.fillStyle = "#fff"; c.font = "bold 62px sans-serif"; c.textAlign = "center"; c.fillText("No. 910", 256, 72); c.font = "bold 40px sans-serif"; c.fillText("ADHESIVE  •  1958", 256, 132); });
    const cm = inked(box(0.4, 0.13, 0.015), faces(toon("#c1121f"), toon("#fff", { map: card })), 1.4); cm.rotation.x = -0.25;
    put(tray, cm, 0, 0.12, -0.15);
    put(bench, tray, 0.72, top, 0.05);
  }
  put(scene, bench, -0.7, 0, -1.55);

  // ---- wall: reagent shelves, clock, periodic table, chalkboard, posters, calendar
  const labels = ["ACETONE", "ETHANOL", "BENZENE", "NaCl", "HCl", "ETHER", "H₂SO₄", "NaOH", "IODINE", "TOLUENE"];
  reagentShelf(scene, -1.5, 1.6, -2.48, 2.2, 5, labels);
  reagentShelf(scene, -1.5, 2.08, -2.48, 2.2, 8, labels.slice(3).concat(labels.slice(0, 3)));
  if (sp.shelved) {
    glueBottle(scene, -0.62, 1.618, -2.43, 1.1, true);
    cobweb(scene, -0.42, 2.04, -2.4, 0.3, 0);
    cobweb(scene, -2.58, 1.58, -2.4, 0.22, 0);
  }
  const clk = wallClock(scene, -1.5, 2.72, -2.62);
  periodicPoster(scene, 0.55, 2.0, -2.63, 1.25);
  chalkboard(scene, 2.25, 1.95, -2.62, 1.6, 0.9);
  const year = y1951 ? 1951 : 1942;
  poster(scene, -2.75, 2.2, -2.63, 0.4, 0.5, "cal" + year, (c) => {
    c.fillStyle = "#fffdf6"; c.fillRect(0, 0, 512, 640); c.fillStyle = "#b5171e"; c.fillRect(0, 0, 512, 170);
    c.fillStyle = "#fff"; c.font = "bold 96px sans-serif"; c.textAlign = "center"; c.fillText(String(year), 256, 125);
    c.fillStyle = "#333"; c.font = "bold 34px sans-serif"; c.fillText(y1951 ? "JUNE" : "MAY", 256, 220);
    c.font = "28px sans-serif"; for (let i = 0; i < 30; i++) c.fillText(String(i + 1), 60 + (i % 7) * 66, 290 + Math.floor(i / 7) * 70);
  });
  const sidePoster = (key: string, draw: (c: CanvasRenderingContext2D) => void) => { const t = tex("pos" + key, 512, 702, draw); const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.85), toon("#fff", { map: t })); m.rotation.y = Math.PI / 2; put(scene, m, -3.28, 1.95, 0.9, Math.PI / 2); };
  if (y1951) sidePoster("jet", (c) => {
    c.fillStyle = "#14213d"; c.fillRect(0, 0, 512, 702); c.fillStyle = "#fca311"; c.font = "bold 54px sans-serif"; c.textAlign = "center"; c.fillText("JET CANOPY", 256, 90); c.fillText("PROJECT", 256, 150);
    c.fillStyle = "#e5e5e5"; c.beginPath(); c.moveTo(256, 230); c.lineTo(290, 420); c.lineTo(450, 500); c.lineTo(450, 530); c.lineTo(290, 500); c.lineTo(280, 600); c.lineTo(330, 640); c.lineTo(182, 640); c.lineTo(232, 600); c.lineTo(222, 500); c.lineTo(62, 530); c.lineTo(62, 500); c.lineTo(222, 420); c.closePath(); c.fill();
    c.fillStyle = "#8ecae6"; c.beginPath(); c.ellipse(256, 330, 14, 40, 0, 0, 7); c.fill();
  });
  else sidePoster("bonds", (c) => {
    c.fillStyle = "#f1e3c6"; c.fillRect(0, 0, 512, 702); c.fillStyle = "#1d3557"; c.fillRect(0, 0, 512, 200);
    c.fillStyle = "#fff"; c.font = "bold 64px serif"; c.textAlign = "center"; c.fillText("BUY WAR", 256, 90); c.fillText("BONDS", 256, 165);
    c.fillStyle = "#c1121f"; for (let i = 0; i < 5; i++) c.fillRect(60, 260 + i * 70, 392, 34);
    c.fillStyle = "#1d3557"; c.font = "bold 44px serif"; c.fillText("1942", 256, 660);
  });
  sign(scene, 0.55, 2.86, -2.63, 1.4, 0.3, y1951 ? "POLYMER LAB 4" : "RESEARCH LAB 2", "#1f3b33", "#f1ead2", 0, "bold 58px sans-serif");
  // fume hood + sink side
  const hood = new THREE.Group();
  put(hood, inked(box(1.2, 0.9, 0.8), toon("#7f958c"), 2.4), 0, 0.45, 0);
  put(hood, inked(box(1.25, 0.05, 0.85), toon("#23272b"), 2), 0, 0.92, 0);
  put(hood, inked(box(1.2, 1.1, 0.06), toon("#c9d2cf"), 2), 0, 1.5, -0.38);
  for (const sx of [-0.58, 0.58]) put(hood, inked(box(0.05, 1.3, 0.8), toon("#c9d2cf"), 2), sx, 1.6, 0);
  put(hood, inked(box(1.2, 0.3, 0.8), toon("#c9d2cf"), 2), 0, 2.2, 0);
  const sash = new THREE.Mesh(box(1.1, 0.7, 0.02), glassMat("#cfe7ef", 0.3)); put(hood, sash, 0, 1.65, 0.38);
  flask(hood, -0.2, 0.95, -0.1, "#c77dff", 1); beaker(hood, 0.2, 0.95, 0.05, "#ffd166", 1.1, 0.45);
  put(scene, hood, 3.05, 0, -2.1);
  stool(scene, -2.2, -0.45);
  plant(scene, -3.0, 0, 1.4, 1.1);
  // waste bin with a crumpled page
  put(scene, inked(cyl(0.16, 0.13, 0.4, 18), toon("#5b6e66"), 2), 1.55, 0.2, -2.25);
  put(scene, inked(new THREE.IcosahedronGeometry(0.06, 0), toon("#fbf7ea"), 1.4), 1.55, 0.42, -2.25);

  const shadowGroup = new THREE.Group(); scene.add(shadowGroup);
  return { scene, shadowGroup, update: (t) => { clk(t); motes.update(t); }, grade: warm ? [1.06, 1.0, 0.9] : [1.0, 1.0, 0.99] };
}

// ================================================================== studio

function tvCamera(parent: THREE.Object3D, x: number, z: number, ry: number, label: string, onAir: boolean) {
  const g = new THREE.Group();
  const grey = toon("#5d6670"), dark = toon("#2b3036"), chrome = toon("#b9c0c6");
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = inked(box(0.06, 0.05, 0.55), dark, 1.6); leg.rotation.y = a; put(g, leg, Math.sin(a) * 0.25, 0.08, Math.cos(a) * 0.25, a);
    put(g, inked(new THREE.SphereGeometry(0.05, 10, 8), toon("#111"), 1.2), Math.sin(a) * 0.5, 0.05, Math.cos(a) * 0.5);
  }
  put(g, inked(cyl(0.07, 0.09, 1.0, 16), chrome, 2), 0, 0.6, 0);
  put(g, inked(new THREE.TorusGeometry(0.22, 0.015, 8, 24).rotateX(Math.PI / 2), chrome, 1.4), 0, 0.85, 0);
  const head = new THREE.Group();
  put(head, inked(box(0.42, 0.36, 0.62), grey, 2.4), 0, 0, 0);
  put(head, inked(box(0.36, 0.22, 0.2), dark, 2), 0, 0.06, -0.38); // viewfinder hood
  put(head, inked(cyl(0.15, 0.15, 0.05, 24).rotateX(Math.PI / 2), dark, 2), 0, 0, 0.33); // turret
  [[0.08, 0.08, 0.18], [-0.08, 0.08, 0.12], [0.08, -0.08, 0.1], [-0.08, -0.08, 0.14]].forEach(([lx, ly, ll]) => {
    put(head, inked(cyl(0.045, 0.05, ll, 16).rotateX(Math.PI / 2), toon("#1a1d21"), 1.6), lx, ly, 0.36 + ll / 2);
    put(head, new THREE.Mesh(new THREE.CircleGeometry(0.035, 16), new THREE.MeshBasicMaterial({ color: "#6fa8dc" })), lx, ly, 0.36 + ll + 0.002);
  });
  put(head, new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(onAir ? "#ff2a2a" : "#552222").multiplyScalar(onAir ? 2.2 : 1) })), 0, 0.2, 0.25);
  for (const sx of [-0.28, 0.28]) put(head, inked(cyl(0.015, 0.015, 0.5, 8).rotateX(Math.PI / 2.4), chrome, 1.2), sx, -0.05, -0.5);
  const lt = tex("cam" + label, 256, 96, (c) => { c.fillStyle = "#5d6670"; c.fillRect(0, 0, 256, 96); c.fillStyle = "#fff"; c.font = "bold 54px sans-serif"; c.textAlign = "center"; c.fillText(label, 128, 68); });
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.11), toon("#fff", { map: lt })); p.rotation.y = (sx * Math.PI) / 2; put(head, p, sx * 0.212, 0.0, 0.05); }
  put(g, head, 0, 1.25, 0);
  put(parent, g, x, 0, z, ry);
  return head;
}

function spotCan(parent: THREE.Object3D, pos: THREE.Vector3, aim: THREE.Vector3) {
  const g = new THREE.Group();
  put(g, inked(cyl(0.12, 0.15, 0.32, 18).rotateX(Math.PI / 2), toon("#22262b"), 2), 0, 0, 0);
  put(g, new THREE.Mesh(new THREE.CircleGeometry(0.12, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff4d6").multiplyScalar(2.4) })), 0, 0, 0.165);
  put(g, inked(new THREE.TorusGeometry(0.17, 0.012, 6, 18, Math.PI).rotateZ(Math.PI), toon("#555"), 1.2), 0, 0, 0);
  g.position.copy(pos); g.lookAt(aim);
  parent.add(g);
}

/** 1959 TV studio with the glue-lift rig. sp.gripY = height of the handle (m). */
export function studio(sp: P): SetBuild {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#141821");
  scene.add(new THREE.HemisphereLight("#d7deff", "#3b3040", 0.95));
  const key = new THREE.SpotLight("#fff1d6", 60, 18, 0.55, 0.45, 1.6);
  key.position.set(1.6, 6.2, 3.2); key.target.position.set(0, 0.8, -1.0);
  key.castShadow = !(globalThis as any).__noShadow; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight("#9fb6ff", 0.6); fill.position.set(-4, 3, 4); scene.add(fill);
  // floor + stage circle
  const ft = tex("stagefloor", 1024, 1024, (c) => {
    c.fillStyle = "#2b3140"; c.fillRect(0, 0, 1024, 1024); noiseFill(c, 1024, 1024, 9000, "#000", 0.03, 0.09, 3, 7);
    c.strokeStyle = "rgba(255,255,255,0.05)"; c.lineWidth = 2; for (let i = 0; i < 1024; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 1024); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(1024, i); c.stroke(); }
    c.fillStyle = "#c9a227"; c.beginPath(); c.arc(512, 440, 250, 0, 7); c.fill(); c.fillStyle = "#38405a"; c.beginPath(); c.arc(512, 440, 236, 0, 7); c.fill();
    c.fillStyle = "#e9c46a"; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.beginPath(); c.arc(512 + Math.cos(a) * 243, 440 + Math.sin(a) * 243, 9, 0, 7); c.fill(); }
    c.fillStyle = "#c1121f"; c.fillRect(490, 700, 44, 8); c.fillRect(508, 682, 8, 44);
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), toon("#fff", { map: ft }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -0.3); floor.receiveShadow = true; scene.add(floor);
  // curtain backdrop
  const curtT = tex("curtain", 1024, 256, (c) => {
    const g2 = c.createLinearGradient(0, 0, 1024, 0);
    for (let i = 0; i <= 24; i++) { g2.addColorStop(i / 24, i % 2 ? "#1d5f69" : "#2c8a94"); }
    c.fillStyle = g2; c.fillRect(0, 0, 1024, 256);
  });
  const cg = new THREE.PlaneGeometry(12, 4.6, 120, 1);
  const pa = cg.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 6.3) * 0.08);
  cg.computeVertexNormals();
  const curtain = new THREE.Mesh(cg, toon("#fff", { map: curtT })); curtain.position.set(0, 2.3, -3.3); curtain.receiveShadow = true; scene.add(curtain);
  put(scene, inked(box(12, 0.5, 0.2), toon("#7a1a26"), 2), 0, 4.45, -3.1);
  // show sign with bulb border
  const showT = tex("showsign", 1024, 256, (c) => {
    c.fillStyle = "#14213d"; c.fillRect(0, 0, 1024, 256); c.fillStyle = "#ffd166"; c.font = "bold 128px serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("SHOW & TELL", 512, 136);
  });
  const signG = new THREE.Group();
  put(signG, inked(box(3.2, 0.8, 0.12), faces(toon("#0d1730"), toon("#fff", { map: showT })), 2.6), 0, 0, 0);
  const bulbM = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe1a1").multiplyScalar(2.3) });
  const bulb = new THREE.SphereGeometry(0.035, 10, 8);
  for (let i = 0; i <= 20; i++) { const bx = -1.55 + (i * 3.1) / 20; put(signG, new THREE.Mesh(bulb, bulbM), bx, 0.44, 0.07); put(signG, new THREE.Mesh(bulb, bulbM), bx, -0.44, 0.07); }
  for (let i = 1; i < 5; i++) { const by = -0.44 + (i * 0.88) / 5; put(signG, new THREE.Mesh(bulb, bulbM), -1.64, by, 0.07); put(signG, new THREE.Mesh(bulb, bulbM), 1.64, by, 0.07); }
  put(scene, signG, 0, 3.45, -3.05);
  // applause + on-air boxes (glow)
  const glowSign = (txt: string, color: string, x: number, y: number, w: number) => {
    const t = tex("glow" + txt, 512, 128, (c) => { c.fillStyle = "#1a0a0a"; c.fillRect(0, 0, 512, 128); c.fillStyle = color; c.font = "bold 84px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, 256, 70); });
    put(scene, inked(box(w + 0.06, w / 4 + 0.06, 0.12), toon("#222"), 2), x, y, -3.0);
    const m = new THREE.MeshBasicMaterial({ map: t }); m.color.setScalar(1.6);
    put(scene, new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), m), x, y, -2.93);
  };
  glowSign("APPLAUSE", "#ff3b3b", 2.9, 2.6, 1.2);
  glowSign("ON AIR", "#ff5a36", -2.9, 2.6, 1.0);
  // overhead truss with spot cans + beams
  const trussY = 4.2;
  put(scene, inked(box(7, 0.08, 0.08), toon("#3b3f45"), 1.6), 0, trussY, 0.6);
  put(scene, inked(box(7, 0.08, 0.08), toon("#3b3f45"), 1.6), 0, trussY - 0.3, 0.6);
  const aim = new THREE.Vector3(0, 0.6, -1.0);
  for (const sx of [-1.8, 0, 1.8]) {
    const p = new THREE.Vector3(sx, trussY - 0.25, 0.6);
    spotCan(scene, p, aim);
    const dir = aim.clone().sub(p).normalize();
    scene.add(lightBeam(p.clone().add(dir.clone().multiplyScalar(0.2)), dir, 0.55, 0.55, 4.6, { intensity: 0.32, color: "#fff2d2" }));
  }
  const motes = dust(new THREE.Vector3(0, 2.0, -0.6), new THREE.Vector3(3.5, 3, 2.5), 140, 4); scene.add(motes.points);

  // ---- the lift rig: gantry, two glued steel pucks, T-handle
  const rig = new THREE.Group();
  const steel = toon("#aab3ba"), dark = toon("#30363c");
  for (const sx of [-0.95, 0.95]) {
    put(rig, inked(cyl(0.045, 0.045, 2.75, 14), steel, 2), sx, 1.375, 0);
    put(rig, inked(box(0.5, 0.05, 0.5), dark, 2), sx, 0.025, 0);
  }
  put(rig, inked(cyl(0.05, 0.05, 2.0, 14).rotateZ(Math.PI / 2), steel, 2.2), 0, 2.75, 0);
  const gripY = sp.gripY ?? 1.98;
  put(rig, inked(cyl(0.07, 0.07, 0.09, 20), dark, 2), 0, 2.66, 0);          // top puck, bolted to the bar
  put(rig, new THREE.Mesh(cyl(0.072, 0.072, 0.008, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe066").multiplyScalar(1.6) })), 0, 2.613, 0); // the drop
  put(rig, inked(cyl(0.07, 0.07, 0.09, 20), dark, 2), 0, 2.565, 0);         // glued puck
  put(rig, inked(cyl(0.014, 0.014, 2.52 - gripY, 10), steel, 1.4), 0, (2.52 + gripY) / 2, 0);
  put(rig, inked(cyl(0.022, 0.022, 0.92, 12).rotateZ(Math.PI / 2), toon("#c1121f"), 1.8), 0, gripY, 0);
  const tag = tex("onedrop", 256, 96, (c) => { c.fillStyle = "#fffdf2"; c.fillRect(0, 0, 256, 96); c.fillStyle = "#c1121f"; c.font = "bold 48px sans-serif"; c.textAlign = "center"; c.fillText("1 DROP", 128, 64); });
  put(rig, inked(box(0.36, 0.13, 0.02), faces(toon("#fffdf2"), toon("#fff", { map: tag })), 1.4), 0.5, 2.6, 0.03);
  rig.traverse((o) => (o.userData.noCollide = true));
  put(scene, rig, 0, 0, -1.0);
  // panel desk with name cards
  const desk = new THREE.Group();
  put(desk, inked(box(1.8, 0.75, 0.6), toon("#7a4b2a"), 2.4), 0, 0.375, 0);
  put(desk, inked(box(1.9, 0.05, 0.7), toon("#5a341c"), 2), 0, 0.77, 0);
  ["PANEL", "PANEL", "GUEST"].forEach((n, i) => {
    const t = tex("nc" + n + i, 256, 96, (c) => { c.fillStyle = "#fffdf2"; c.fillRect(0, 0, 256, 96); c.fillStyle = "#14213d"; c.font = "bold 50px serif"; c.textAlign = "center"; c.fillText(n, 128, 66); });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.11), toon("#fff", { map: t })); put(desk, card, -0.6 + i * 0.6, 0.84, 0.31);
    put(desk, inked(cyl(0.025, 0.03, 0.1, 10), toon("#333"), 1.2), -0.6 + i * 0.6, 0.85, 0.05); // mic stand
    put(desk, inked(new THREE.SphereGeometry(0.035, 10, 8), toon("#888"), 1.2), -0.6 + i * 0.6, 0.92, 0.07);
  });
  put(scene, desk, -2.4, 0, -2.0, 0.35);
  tvCamera(scene, -2.2, 1.0, 0.6, "1", true);
  tvCamera(scene, 2.4, 1.2, -0.55, "2", false);
  // boom mic
  put(scene, inked(cyl(0.02, 0.02, 3.2, 8).rotateZ(Math.PI / 2 - 0.18), toon("#555"), 1.4), 1.6, 3.3, -0.6);
  put(scene, inked(cyl(0.06, 0.06, 0.22, 12).rotateZ(Math.PI / 2), toon("#222"), 1.6), 0.15, 3.03, -0.6);
  // audience rows (foreground) with heads
  const r = rand(17);
  const hairs = ["#2b2b2b", "#6b3a22", "#e9c46a", "#8d99ae", "#3d2817", "#b5651d"];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) {
    const ax = -3.6 + i * 0.9 + row * 0.45, az = 3.0 + row * 0.8;
    put(scene, inked(box(0.7, 0.9, 0.12), toon("#7a1a26"), 2), ax, 0.45, az + 0.25);
    if (r() < 0.85) {
      put(scene, inked(new THREE.SphereGeometry(0.17, 16, 12), toon("#f4f1ec"), 2.4), ax, 1.12, az + 0.1);
      put(scene, inked(new THREE.SphereGeometry(0.175, 16, 12, 0, Math.PI * 2, 0, 1.2), toon(hairs[Math.floor(r() * hairs.length)]), 2.2), ax, 1.14, az + 0.12);
    }
  }
  const shadowGroup = new THREE.Group(); scene.add(shadowGroup);
  return { scene, shadowGroup, update: (t) => motes.update(t), grade: [1.04, 0.99, 0.95] };
}

// ================================================================ molecules

/** Night-blue macro: a surface with a film of water; glue units snap into a chain from linkAt. */
export function molecules(sp: P): SetBuild {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0f1d2e");
  scene.add(new THREE.HemisphereLight("#b9d4ff", "#1a2335", 1.1));
  const sun = new THREE.DirectionalLight("#e8f1ff", 1.6); sun.position.set(2, 6, 4); sun.castShadow = !(globalThis as any).__noShadow;
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun);
  const rim = new THREE.DirectionalLight("#6fb7ff", 0.9); rim.position.set(-3, 2, -5); scene.add(rim);
  const st = tex("glassslab", 1024, 1024, (c) => {
    c.fillStyle = "#9fb3c8"; c.fillRect(0, 0, 1024, 1024); noiseFill(c, 1024, 1024, 12000, "#4b5e73", 0.03, 0.1, 3, 3);
    c.strokeStyle = "rgba(255,255,255,0.12)"; c.lineWidth = 3; for (let i = 0; i < 30; i++) { c.beginPath(); c.moveTo(Math.random() * 1024, 0); c.lineTo(Math.random() * 1024, 1024); c.stroke(); }
  });
  const slab = new THREE.Mesh(box(14, 0.6, 8), [toon("#7f93a8"), toon("#7f93a8"), toon("#fff", { map: st }), toon("#7f93a8"), toon("#7f93a8"), toon("#7f93a8")] as any);
  slab.position.set(0, -0.3, 0); slab.receiveShadow = true; scene.add(slab);
  const film = new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshBasicMaterial({ color: "#7fd3ff", transparent: true, opacity: 0.22, depthWrite: false }));
  film.rotation.x = -Math.PI / 2; film.position.y = 0.06; scene.add(film);
  // water molecules: O (red) + 2 H (white), jiggling
  const N = 140, r = rand(31);
  const oM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 14, 10), toon("#ef476f"), N);
  const hM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.034, 10, 8), toon("#f4f8ff"), N * 2);
  oM.castShadow = hM.castShadow = true;
  const wpos = Array.from({ length: N }, () => [(r() - 0.5) * 9, 0.05 + r() * 0.03, (r() - 0.5) * 5, r() * 6] as number[]);
  scene.add(oM, hM);
  // glue units: chain links that fly in one after another (a conga line)
  const K = 14;
  const unitG = new THREE.SphereGeometry(0.15, 20, 14), knobG = new THREE.SphereGeometry(0.075, 14, 10);
  const units: THREE.Group[] = [];
  const start: THREE.Vector3[] = [], end: THREE.Vector3[] = [];
  for (let i = 0; i < K; i++) {
    const u = new THREE.Group();
    u.add(inked(unitG, toon("#ffd166"), 2.4));
    put(u, inked(knobG, toon("#4cc9f0"), 1.8), 0.12, 0.1, 0.05);
    put(u, inked(knobG, toon("#ef476f"), 1.8), -0.1, 0.12, -0.06);
    u.traverse((o) => { (o as THREE.Mesh).castShadow = true; });
    scene.add(u); units.push(u);
    start.push(new THREE.Vector3((r() - 0.5) * 5, 0.6 + r() * 1.2, (r() - 0.5) * 3));
    const s = i / (K - 1);
    end.push(new THREE.Vector3(-2.6 + s * 5.2, 0.22, Math.sin(s * Math.PI * 2.2) * 0.55));
  }
  const bondM = toon("#ffe8a3");
  const bonds: THREE.Mesh[] = [];
  for (let i = 0; i < K - 1; i++) { const b = new THREE.Mesh(cyl(0.035, 0.035, 1, 10), bondM); b.geometry.translate(0, 0.5, 0); scene.add(b); bonds.push(b); }
  const linkAt = sp.linkAt as number | undefined;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const shadowGroup = new THREE.Group(); scene.add(shadowGroup);
  const update = (t: number) => {
    for (let i = 0; i < N; i++) {
      const [x, y, z, ph] = wpos[i];
      const jx = Math.sin(t * 7 + ph) * 0.02, jz = Math.cos(t * 6 + ph * 1.3) * 0.02;
      v.set(x + jx, y, z + jz); m4.compose(v, q.identity(), one); oM.setMatrixAt(i, m4);
      const a = ph + Math.sin(t * 9 + ph) * 0.4;
      for (let k = 0; k < 2; k++) {
        const ang = a + (k ? 0.91 : -0.91);
        v.set(x + jx + Math.cos(ang) * 0.075, y + 0.015, z + jz + Math.sin(ang) * 0.075); m4.compose(v, q.identity(), one); hM.setMatrixAt(i * 2 + k, m4);
      }
    }
    oM.instanceMatrix.needsUpdate = hM.instanceMatrix.needsUpdate = true;
    const tl = linkAt === undefined ? (sp.linked ? 99 : -99) : t - linkAt;
    units.forEach((u, i) => {
      const k = Math.min(1, Math.max(0, (tl - i * 0.16) / 0.38));
      const e = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 3) : 1;
      const p = start[i].clone().lerp(end[i], e);
      if (k <= 0) p.y += Math.sin(t * 1.7 + i) * 0.08;
      u.position.copy(p); u.rotation.set(t * 0.6 + i, t * 0.4 + i * 2, 0);
      if (k >= 1) u.rotation.set(0, i * 0.4, 0);
    });
    bonds.forEach((b, i) => {
      const k = Math.min(1, Math.max(0, (tl - (i + 1) * 0.16 - 0.3) / 0.15));
      b.visible = k > 0;
      if (!b.visible) return;
      const a = units[i].position, c2 = units[i + 1].position;
      const d = c2.clone().sub(a);
      b.position.copy(a); b.scale.set(1, d.length() * k, 1); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    });
  };
  update(0);
  return { scene, shadowGroup, update, grade: [0.96, 1.0, 1.06] };
}
