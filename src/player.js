import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { V3, camera, colliders, walkables } from "./core.js";
import { FH, VH } from "./house.js";
import { MUSEUM_EXHIBITS } from "./museumDisplays.js";

// ---------- player / controls ----------
const overlay = document.getElementById("overlay");
const setMode = (m) => (mode = m);
const controls = new PointerLockControls(camera, document.body);
const keys = {};
const player = { pos: new V3(0, 0, 36), vy: 0, bob: 0 };
const R = 0.25,
  EYE = 1.65,
  ray = new THREE.Raycaster(),
  DOWN = new V3(0, -1, 0);
function blocked(x, z, feet) {
  for (const b of colliders)
    if (
      x > b.min.x - R &&
      x < b.max.x + R &&
      z > b.min.z - R &&
      z < b.max.z + R &&
      feet + 0.45 < b.max.y &&
      feet + 1.75 > b.min.y
    )
      return true;
  return false;
}
function groundAt(x, z, fromY) {
  ray.set(new V3(x, fromY, z), DOWN);
  ray.far = 50;
  const h = ray.intersectObjects(walkables, false)[0];
  return h ? h.point.y : 0;
}
function tryMove(dx, dz) {
  const p = player.pos,
    nx = p.x + dx,
    nz = p.z + dz;
  if (blocked(nx, nz, p.y)) return false;
  if (groundAt(nx, nz, p.y + 0.6) - p.y > 0.5) return false;
  p.x = THREE.MathUtils.clamp(nx, -120, 120);
  p.z = THREE.MathUtils.clamp(nz, -120, 120);
  return true;
}
function walk(dt) {
  const f = new V3();
  camera.getWorldDirection(f);
  f.y = 0;
  f.normalize();
  const r = new V3(-f.z, 0, f.x);
  const mv = new V3()
    .addScaledVector(
      f,
      (keys.KeyW || keys.ArrowUp ? 1 : 0) -
        (keys.KeyS || keys.ArrowDown ? 1 : 0),
    )
    .addScaledVector(
      r,
      (keys.KeyD || keys.ArrowRight ? 1 : 0) -
        (keys.KeyA || keys.ArrowLeft ? 1 : 0),
    );
  const moving = mv.lengthSq() > 0;
  if (moving) {
    mv.normalize().multiplyScalar(
      (keys.ShiftLeft || keys.ShiftRight ? 6.5 : 3.2) * dt,
    );
    tryMove(mv.x, 0);
    tryMove(0, mv.z);
  }
  const p = player.pos,
    g = groundAt(p.x, p.z, p.y + 0.6);
  if (g > p.y) {
    p.y += (g - p.y) * Math.min(1, dt * 18);
    player.vy = 0;
  } else {
    player.vy -= 22 * dt;
    p.y = Math.max(g, p.y + player.vy * dt);
    if (p.y === g) player.vy = 0;
  }
  if (keys.Space && p.y - g < 0.02) player.vy = 5.5;
  player.bob +=
    moving && p.y - g < 0.05 ? dt * (keys.ShiftLeft ? 14 : 9) : 0;
  camera.position.set(p.x, p.y + EYE + Math.sin(player.bob) * 0.045, p.z);
}

const SPOTS = [
  { p: [0, 0, 29], yaw: 0, name: "The plaza" },
  {
    p: [-11.6, VH, 8.6],
    yaw: -Math.PI / 2 - 0.35,
    name: "Selaso, the lower veranda",
  },
  { p: [0, FH, 4.6], yaw: 0, name: "Balai, the main hall" },
  { p: [1.5, FH, -3.2], yaw: 0.25, name: "Pelaminan, the royal dais" },
];
function teleport(i) {
  const s = SPOTS[i];
  player.pos.set(...s.p);
  player.vy = 0;
  camera.rotation.set(-0.04, s.yaw, 0);
  camera.position.set(s.p[0], s.p[1] + EYE, s.p[2]);
  caption(s.name);
}
const capEl = document.getElementById("caption");
let capTimer;
function caption(text) {
  capEl.textContent = text;
  capEl.style.opacity = 1;
  clearTimeout(capTimer);
  capTimer = setTimeout(() => (capEl.style.opacity = 0), 3200);
}

// ---------- cinematic tour ----------
// Keyframes: { dur: seconds to get here, p: camera, l: look-at, cap, ex, ease }.
// Outside flows on; inside the camera stops at every museum piece (ease in, slow push-in, move on).
const OUTSIDE = [
  [0, [36, 17, 48], [0, 9, 0], "Selaso Jatuh Kembar"],
  [7, [16, 9, 38], [0, 8.5, 0], "Selembayung: crossed horns crowning the gables"],
  [5.5, [3, 4, 27], [0, 7, 0]],
  [4, [0, 2.6, 19], [0, 6, 6]],
  [3, [0, 2.6, 15.2], [0, 4.6, 6]],
  [3.5, [0, 3.9, 11.4], [-8, 3.9, 9], 'Two lower verandas, the "twin fallen" selaso'],
  [3.5, [-2.5, 3.75, 9.0], [-12, 3.7, 7]],
  [3.5, [0, 4.05, 6.6], [0, 4, 0], "Balai, the main hall"],
  [3.5, [0, 4.1, 3.4], [0, 3.8, -7]],
];
// left side front-to-back, across the hall, right side back-to-front: keeps clear of pillars and cases
const SHOWCASE = ["tepak-sirih", "keris-melayu", "gambus-kompangan", null, "baju-kurung-tanjak", "gurindam-dua-belas", "cerana-kendi"];
const FOCUS = { "gambus-kompangan": { y: 0.75, d: 2.3, dz: -0.7 } };
const TRAVEL = 3.2,
  HOLD = 4.5,
  PUSH = 0.35;
function buildTour() {
  const kf = OUTSIDE.map(([dur, p, l, cap]) => ({ dur, p: new V3(...p), l: new V3(...l), cap }));
  for (const id of SHOWCASE) {
    const ex = MUSEUM_EXHIBITS.find((e) => e.id === id);
    if (!ex) {
      // mid-hall waypoint: the view sweeps across the hall instead of into a corner
      kf.push({ dur: 2.6, p: new V3(0, 4.3, -1.9), l: new V3(2, 3.9, -5.5), ease: false });
      continue;
    }
    // slightly raised 3/4 view; FOCUS tunes pieces that sit lower or need a closer look
    const side = Math.sign(ex.x),
      tall = Math.abs(ex.x) > 6,
      f = FOCUS[id] || (tall ? { y: 1.25, d: 3.0, dz: -0.8 } : { y: 1.15, d: 2.1, dz: 0.8 }),
      l = new V3(ex.x, FH + f.y, ex.z),
      p = new V3(ex.x - side * f.d, FH + f.y + 0.45, ex.z + f.dz);
    kf.push({ dur: TRAVEL, p, l, ease: true });
    kf.push({ dur: HOLD, p: p.clone().lerp(l, PUSH / p.distanceTo(l)), l, cap: ex.title, ex });
  }
  kf.push({ dur: 4, p: new V3(0, 4.2, 1.2), l: new V3(0, 3.9, -9.5), cap: "Pelaminan, the royal dais", ease: true });
  kf.push({ dur: 7, p: new V3(0.6, 4.2, -4.6), l: new V3(0, 3.9, -9.5), ease: true });
  let at = 0;
  for (const k of kf) k.at = at += k.dur;
  return {
    kf,
    total: at,
    pos: new THREE.CatmullRomCurve3(kf.map((k) => k.p), false, "centripetal"),
    look: new THREE.CatmullRomCurve3(kf.map((k) => k.l), false, "centripetal"),
  };
}
let mode = "orbit",
  tourT = 0,
  segIdx = -1,
  route = null;
const lookTmp = new V3();
const showExhibit = (ex) => dispatchEvent(new CustomEvent("tourexhibit", { detail: ex }));
function startTour(t0 = 0) {
  route ||= buildTour();
  mode = "tour";
  tourT = t0 * route.total;
  segIdx = -1;
  overlay.classList.add("hidden");
}
function endTour() {
  showExhibit(null);
  mode = "walk";
  player.pos.set(
    camera.position.x,
    groundAt(camera.position.x, camera.position.z, camera.position.y),
    camera.position.z,
  );
  overlay.classList.remove("hidden");
  document.getElementById("explore").textContent = "Explore on foot";
}
function tour(dt) {
  const { kf, total, pos, look } = route;
  tourT = Math.min(total, tourT + dt);
  let i = 1;
  while (i < kf.length - 1 && tourT > kf[i].at) i++;
  const a = kf[i - 1],
    b = kf[i];
  let u = THREE.MathUtils.clamp((tourT - a.at) / b.dur, 0, 1);
  if (b.ease) u = u * u * (3 - 2 * u);
  const s = (i - 1 + u) / (kf.length - 1);
  camera.position.copy(pos.getPoint(s));
  lookTmp.lerp(look.getPoint(s), segIdx < 0 ? 1 : Math.min(1, dt * 3));
  camera.lookAt(lookTmp);
  if (i !== segIdx) {
    segIdx = i;
    if (b.cap) caption(b.cap);
    showExhibit(b.ex || null);
  }
  if (tourT >= total) endTour();
}

export { controls, endTour, keys, mode, player, setMode, startTour, teleport, tour, walk };
