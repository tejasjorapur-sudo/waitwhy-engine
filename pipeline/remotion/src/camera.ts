// Camera presets. A shot names a move and a subject; the preset turns that into
// a smooth eased path. Explicit from/to/lookFrom/lookTo override everything.
import * as THREE from "three";
import { CameraSpec, Vec3 } from "./types";

const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export interface CamFrame { pos: Vec3; look: Vec3; fov: number; focusDist: number; aperture: number; roll: number; }

/** t01 = progress through the shot (0..1). subjects = world points by actor id. */
export function cameraAt(spec: CameraSpec, t01: number, subjects: Record<string, Vec3>, seconds: number): CamFrame {
  const k = ease(t01 * 0.92 + 0.04); // a touch of motion already on frame 1 and at the cut
  const target: Vec3 = typeof spec.target === "string" ? (subjects[spec.target] ?? [0, 1.2, 0]) : (spec.target ?? [0, 1.2, 0]);
  const dist = spec.dist ?? 7;
  const h = spec.height ?? 1.4;
  const ang = ((spec.angle ?? 0) * Math.PI) / 180;
  const amt = spec.amount;
  const orbitPos = (a: number, d: number, hh: number): Vec3 => [target[0] + Math.sin(a) * d, target[1] + hh - 1.2 + 1.2, target[2] + Math.cos(a) * d];
  // camera height is absolute-ish: target y + (h - target y) keeps "height" meaning eye level above ground
  const at = (a: number, d: number, eye: number): Vec3 => { const p = orbitPos(a, d, 0); p[1] = eye; return p; };
  let pos0: Vec3, pos1: Vec3, look0: Vec3 = target, look1: Vec3 = target;
  const right: Vec3 = [Math.cos(ang), 0, -Math.sin(ang)];
  switch (spec.move ?? "static") {
    case "dollyIn": pos0 = at(ang, dist * 1.3, h); pos1 = at(ang, dist * 0.82, h); break;
    case "dollyOut": pos0 = at(ang, dist * 0.82, h); pos1 = at(ang, dist * 1.3, h); break;
    case "push": pos0 = at(ang, dist * 1.12, h - 0.15); pos1 = at(ang, dist * 0.9, h + 0.1); break;
    case "orbitLeft": { const a = ((amt ?? 20) * Math.PI) / 180; pos0 = at(ang + a / 2, dist, h); pos1 = at(ang - a / 2, dist, h); break; }
    case "orbitRight": { const a = ((amt ?? 20) * Math.PI) / 180; pos0 = at(ang - a / 2, dist, h); pos1 = at(ang + a / 2, dist, h); break; }
    case "trackRight": case "trackLeft": {
      const s = (amt ?? 2) * (spec.move === "trackRight" ? 1 : -1);
      const c = at(ang, dist, h);
      pos0 = [c[0] - right[0] * s / 2, c[1], c[2] - right[2] * s / 2];
      pos1 = [c[0] + right[0] * s / 2, c[1], c[2] + right[2] * s / 2];
      look0 = [target[0] - right[0] * s / 2, target[1], target[2] - right[2] * s / 2];
      look1 = [target[0] + right[0] * s / 2, target[1], target[2] + right[2] * s / 2];
      break;
    }
    case "craneUp": pos0 = at(ang, dist, h); pos1 = at(ang, dist * 1.05, h + (amt ?? 1.5)); break;
    case "topDown": {
      // overhead prop close-up: camera above the target, slowly rotating and descending
      const r = ((amt ?? 25) * Math.PI) / 180;
      pos0 = [target[0] + Math.sin(ang) * 0.02, target[1] + dist * 1.1, target[2] + 0.02];
      pos1 = [target[0] + Math.sin(ang + r) * 0.02, target[1] + dist * 0.85, target[2] + 0.03];
      break;
    }
    case "craneDown": pos0 = at(ang, dist * 1.05, h + (amt ?? 1.5)); pos1 = at(ang, dist, h); break;
    default: pos0 = at(ang, dist, h); pos1 = at(ang + 0.03, dist * 0.98, h); break;
  }
  if (spec.from) pos0 = spec.from;
  if (spec.to) pos1 = spec.to;
  if (spec.lookFrom) look0 = spec.lookFrom;
  if (spec.lookTo) look1 = spec.lookTo;
  const pos = lerp3(pos0, pos1, k);
  const look = lerp3(look0, look1, k);
  // gentle "handheld" drift so locked-off shots still breathe
  pos[0] += Math.sin(seconds * 0.9) * 0.025; pos[1] += Math.sin(seconds * 1.3 + 1) * 0.018;
  let focusPoint: Vec3 = look;
  if (typeof spec.focus === "string" && subjects[spec.focus]) focusPoint = subjects[spec.focus];
  const fd = typeof spec.focus === "number" ? spec.focus : Math.hypot(focusPoint[0] - pos[0], focusPoint[1] - pos[1], focusPoint[2] - pos[2]);
  const roll = (spec.roll ?? 0) + (spec.rollTo !== undefined ? (spec.rollTo - (spec.roll ?? 0)) * k : 0);
  return { pos, look, fov: spec.fov ?? 38, focusDist: fd, aperture: spec.aperture ?? 1, roll };
}

export function makeCamera(f: CamFrame, w: number, h: number) {
  const cam = new THREE.PerspectiveCamera(f.fov, w / h, 0.1, 400);
  cam.position.set(...f.pos);
  const d = new THREE.Vector3(...f.look).sub(cam.position).normalize();
  if (Math.abs(d.y) > 0.97) cam.up.set(0, 0, -1); // looking straight down
  cam.lookAt(new THREE.Vector3(...f.look));
  if (f.roll) cam.rotateZ((f.roll * Math.PI) / 180); // dutch angle
  cam.updateMatrixWorld(true);
  cam.updateProjectionMatrix();
  return cam;
}

/** World -> pixel coordinates (and depth) for the 2D overlay layer. */
export function project(cam: THREE.PerspectiveCamera, p: Vec3, w: number, h: number) {
  const v = new THREE.Vector3(...p).project(cam);
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, z: v.z, behind: v.z > 1 };
}

/** Pixels per metre at a world point (vertical). */
export function pxPerMetre(cam: THREE.PerspectiveCamera, p: Vec3, w: number, h: number) {
  const a = project(cam, p, w, h), b = project(cam, [p[0], p[1] + 1, p[2]], w, h);
  return Math.hypot(a.x - b.x, a.y - b.y);
}
