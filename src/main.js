import "./core.js";
import "./textures.js";
import "./materials.js";
import "./house.js";
import "./world.js";
import "./post.js";
import "./time.js";
import "./player.js";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { camera, params, renderer, scene } from "./core.js";
import { HX, HZ0, HZ1, VH, mirror } from "./house.js";
import { MUSEUM_EXHIBITS } from "./museumDisplays.js";
import { PARTS, VIEWS, partAt } from "./parts.js";
import { composer } from "./post.js";
import { PRESETS, applyTime, cur, presetName, setTime, snapTime } from "./time.js";
import { controls, endTour, keys, mode, player, setMode, startTour, teleport, tour, walk } from "./player.js";

// ---------- UI ----------
const overlay = document.getElementById("overlay"),
  cross = document.getElementById("cross");

// ---------- Museum Exhibit Proximity & Side-Card ----------
const promptEl = document.getElementById("exhibit-prompt"),
  promptNameEl = document.getElementById("exhibit-prompt-name"),
  cardEl = document.getElementById("exhibit-card"),
  cardCategoryEl = document.getElementById("exhibit-category"),
  cardTitleEl = document.getElementById("exhibit-title"),
  cardDescEl = document.getElementById("exhibit-desc");

const PROXIMITY_RADIUS = 2.0;
const CLOSE_RADIUS = 2.5;
const CLICK_MAX_DIST = 3.2;
const exhibitRay = new THREE.Raycaster();
const CENTER_NDC = new THREE.Vector2(0, 0);
const exhibitObjects = MUSEUM_EXHIBITS.map((ex) => ex.object);

let nearbyExhibit = null;
let activeExhibit = null;

function openExhibitCard(exhibit) {
  if (!exhibit) return;
  activeExhibit = exhibit;
  cardCategoryEl.textContent = exhibit.category;
  cardTitleEl.textContent = exhibit.title;
  cardDescEl.textContent = exhibit.description;
  cardEl.classList.add("visible");
  cardEl.setAttribute("aria-hidden", "false");
  promptEl.classList.remove("visible");
}

function closeExhibitCard() {
  if (!activeExhibit) return;
  activeExhibit = null;
  cardEl.classList.remove("visible");
  cardEl.setAttribute("aria-hidden", "true");
}

// the cinematic tour presents each piece itself
addEventListener("tourexhibit", (e) =>
  e.detail ? openExhibitCard(e.detail) : closeExhibitCard(),
);
function updateExhibitProximity() {
  if (mode === "tour") return;
  if (mode !== "walk" || !overlay.classList.contains("hidden")) {
    if (activeExhibit) closeExhibitCard();
    nearbyExhibit = null;
    promptEl.classList.remove("visible");
    return;
  }

  const px = camera.position.x;
  const pz = camera.position.z;
  const py = player.pos.y;

  if (activeExhibit) {
    const distActive = Math.hypot(px - activeExhibit.x, pz - activeExhibit.z);
    if (distActive > CLOSE_RADIUS || Math.abs(py - activeExhibit.y) > 1.5) {
      closeExhibitCard();
    }
  }

  let nearest = null;
  let minDist = PROXIMITY_RADIUS;
  for (const ex of MUSEUM_EXHIBITS) {
    if (Math.abs(py - ex.y) > 1.5) continue;
    const d = Math.hypot(px - ex.x, pz - ex.z);
    if (d <= minDist) {
      minDist = d;
      nearest = ex;
    }
  }

  nearbyExhibit = nearest;

  if (!activeExhibit && nearbyExhibit) {
    if (promptNameEl.textContent !== nearbyExhibit.title) {
      promptNameEl.textContent = nearbyExhibit.title;
    }
    promptEl.classList.add("visible");
  } else {
    promptEl.classList.remove("visible");
  }
}
// ---------- Architecture guide: draggable orbit + explanation card ----------
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enabled = false;
orbit.enableDamping = true;
orbit.dampingFactor = 0.08;
orbit.minDistance = 2;
orbit.maxDistance = 90;
orbit.maxPolarAngle = Math.PI * 0.49; // stay above the ground
orbit.screenSpacePanning = true;
const hudEl = document.getElementById("hud"),
  HUD_TEXT = hudEl.textContent,
  guideCard = document.getElementById("guide-card"),
  guideDetail = guideCard.querySelector(".guide-detail"),
  GUIDE_INTRO = {
    eyebrow: "Panduan",
    title: "Pilih bagian rumah",
    desc: "Klik bagian pada model atau pilih dari daftar di atas. Seret untuk memutar, gulir untuk zoom, klik kanan untuk menggeser.",
  };
let guide = false,
  activePart = null,
  fly = null;

function flyTo([pos, target], dur = 1.2) {
  fly = { p0: camera.position.clone(), t0: orbit.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target), start: performance.now(), dur };
}
// wall-clock based so the move still takes `dur` on slow GPUs (dt is clamped)
function stepFly() {
  if (!fly) return;
  const k = Math.min(1, (performance.now() - fly.start) / (fly.dur * 1000)),
    e = k * k * (3 - 2 * k);
  camera.position.lerpVectors(fly.p0, fly.p1, e);
  orbit.target.lerpVectors(fly.t0, fly.t1, e);
  if (k === 1) fly = null;
}
orbit.addEventListener("start", () => (fly = null));

// shift the projection centre right so the house isn't hidden behind the card
function fitView() {
  camera.aspect = innerWidth / innerHeight;
  if (guide && innerWidth > 760) {
    const shift = (guideCard.offsetWidth + 28) / 2;
    camera.setViewOffset(innerWidth, innerHeight, -shift, 0, innerWidth, innerHeight);
  } else {
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
}

const viewBtns = document.querySelectorAll("#views button");
function setView(v) {
  viewBtns.forEach((b) => b.classList.toggle("on", b.dataset.v === v));
  if (v) flyTo(VIEWS[v]);
}
viewBtns.forEach((b) => (b.onclick = () => setView(b.dataset.v)));

function showGuideInfo(eyebrow, title, desc) {
  document.getElementById("guide-category").textContent = eyebrow;
  document.getElementById("guide-title").textContent = title;
  document.getElementById("guide-desc").textContent = desc;
  guideDetail.classList.remove("flash");
  void guideDetail.offsetWidth; // restart the animation
  guideDetail.classList.add("flash");
}
function markPart(id) {
  activePart = id;
  partBtns.forEach((b) => b.classList.toggle("on", b.dataset.id === id));
}
function selectPart(id, flyThere) {
  markPart(id);
  const p = PARTS.find((x) => x.id === id) || GUIDE_INTRO;
  showGuideInfo(p.eyebrow, p.title, p.desc);
  if (flyThere && p.cam) {
    setView(null);
    flyTo(p.cam);
  }
}
const partBtns = PARTS.map((p) => {
  const b = document.createElement("button");
  b.textContent = p.label;
  b.dataset.id = p.id;
  b.onclick = () => selectPart(p.id, true);
  document.getElementById("guide-parts").append(b);
  return b;
});

function enterGuide() {
  guide = true;
  setMode("orbit");
  overlay.classList.add("hidden");
  document.body.classList.add("guide");
  guideCard.setAttribute("aria-hidden", "false");
  hudEl.textContent = "Seret untuk memutar · Gulir untuk zoom · Klik bagian rumah untuk penjelasan";
  orbit.target.set(0, 8, 0);
  orbit.enabled = true;
  selectPart(activePart, false);
  setView("depan");
  fitView();
}
function exitGuide() {
  guide = false;
  fly = null;
  orbit.enabled = false;
  overlay.classList.remove("hidden");
  document.body.classList.remove("guide");
  guideCard.setAttribute("aria-hidden", "true");
  hudEl.textContent = HUD_TEXT;
  fitView();
}
document.getElementById("guide").onclick = enterGuide;
document.getElementById("guide-back").onclick = exitGuide;

// click (not drag) on the model -> explain that part
const pickRay = new THREE.Raycaster(),
  pickNdc = new THREE.Vector2();
let downAt = null;
renderer.domElement.addEventListener("pointerdown", (e) => (downAt = [e.clientX, e.clientY]));
renderer.domElement.addEventListener("pointerup", (e) => {
  if (!guide || e.button !== 0 || !downAt) return;
  if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  pickNdc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  pickRay.setFromCamera(pickNdc, camera);
  const hit = pickRay
    .intersectObjects(scene.children, true)
    .find((h) => h.distance < 200 && h.object.isMesh && h.object.visible);
  if (!hit) return;
  const ex = MUSEUM_EXHIBITS.find((x) => x.id === hit.object.userData.exhibitId);
  if (ex) {
    markPart("pelaminan");
    return showGuideInfo(ex.category, ex.title, ex.description);
  }
  const id = partAt(hit.point);
  if (id) selectPart(id, false);
});
// Pointer Lock is refused in embedded frames (e.g. an in-app browser pane): fall back to drag-to-look
let dragLook = false,
  dragFrom = null;
const looking = () => controls.isLocked || dragLook;
// shortcut: relies on three r170's private handler name; we report the failure ourselves instead
document.removeEventListener("pointerlockerror", controls._onPointerlockError);
function startDragLook() {
  if (mode !== "walk" || dragLook) return;
  dragLook = true;
  overlay.classList.add("hidden");
  cross.style.display = "block";
}
function stopDragLook() {
  dragLook = false;
  dragFrom = null;
  cross.style.display = "none";
  closeExhibitCard();
  overlay.classList.remove("hidden");
  document.getElementById("explore").textContent = "Resume";
}
document.addEventListener("pointerlockerror", startDragLook);
renderer.domElement.addEventListener("pointerdown", (e) => {
  if (dragLook) dragFrom = [e.clientX, e.clientY];
});
addEventListener("pointermove", (e) => {
  if (!dragLook || !dragFrom) return;
  camera.rotation.y -= (e.clientX - dragFrom[0]) * 0.004;
  camera.rotation.x = THREE.MathUtils.clamp(
    camera.rotation.x - (e.clientY - dragFrom[1]) * 0.004,
    -1.5,
    1.5,
  );
  dragFrom = [e.clientX, e.clientY];
});
addEventListener("pointerup", () => (dragFrom = null));

document.getElementById("explore").onclick = () => {
  if (mode !== "walk") {
    setMode("walk");
    teleport(0);
  }
  Promise.resolve(controls.domElement.requestPointerLock()).catch(startDragLook);
};
document.getElementById("tour").onclick = () => startTour();
document.querySelectorAll("#time button").forEach(
  (b) =>
    (b.onclick = (e) => {
      e.stopPropagation();
      setTime(b.dataset.t);
    }),
);
controls.addEventListener("lock", () => {
  overlay.classList.add("hidden");
  cross.style.display = "block";
});
controls.addEventListener("unlock", () => {
  cross.style.display = "none";
  closeExhibitCard();
  if (mode === "walk") {
    overlay.classList.remove("hidden");
    document.getElementById("explore").textContent = "Resume";
  }
});
addEventListener("mousedown", (e) => {
  if (e.button !== 0 || mode !== "walk" || !looking()) return;
  exhibitRay.setFromCamera(CENTER_NDC, camera);
  exhibitRay.far = CLICK_MAX_DIST;
  const hits = exhibitRay.intersectObjects(exhibitObjects, true);
  if (!hits.length) return;
  const id = hits[0].object.userData.exhibitId;
  if (!id) return;
  const exhibit = MUSEUM_EXHIBITS.find((ex) => ex.id === id);
  if (!exhibit) return;
  const dist = Math.hypot(
    camera.position.x - exhibit.x,
    camera.position.z - exhibit.z,
  );
  if (dist <= CLOSE_RADIUS) openExhibitCard(exhibit);
});
addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "KeyN")
    setTime({ day: "golden", golden: "night", night: "day" }[presetName]);
  if (e.code === "KeyE" && !e.repeat && mode === "walk") {
    if (activeExhibit) closeExhibitCard();
    else if (nearbyExhibit) openExhibitCard(nearbyExhibit);
  }
  if (e.code === "Escape" && activeExhibit) closeExhibitCard();
  else if (e.code === "Escape" && dragLook) stopDragLook();
  if (e.code === "Escape" && guide) exitGuide();
  if (mode === "walk" && /^Digit[1-4]$/.test(e.code)) {
    closeExhibitCard();
    teleport(+e.code.slice(5) - 1);
  }
  if (mode === "tour" && e.code === "Escape") endTour();
});
addEventListener("keyup", (e) => (keys[e.code] = false));
addEventListener("blur", () => {
  for (const k in keys) keys[k] = false;
});
addEventListener("resize", () => {
  fitView();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

// ---------- loop ----------
const startTime = params.get("time");
snapTime(PRESETS[startTime] ? startTime : "day");
if (params.has("shot")) overlay.style.display = "none";
if (params.has("spot")) {
  setMode("walk");
  teleport(+params.get("spot") - 1);
  overlay.classList.add("hidden");
}
if (params.has("tour")) {
  startTour(+params.get("tour"));
}

const clock = new THREE.Clock();
let frame = 0,
  inside = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  frame++;
  if (mode === "orbit" && guide) {
    stepFly();
    orbit.update(dt);
  } else if (mode === "orbit") {
    const a = clock.elapsedTime * 0.06 + 0.5;
    camera.position.set(
      Math.sin(a) * 42,
      13 + Math.sin(a * 0.7) * 3,
      Math.cos(a) * 42 + 4,
    );
    camera.lookAt(0, 8, 0);
  } else if (mode === "tour") tour(dt);
  else if (looking()) walk(dt);
  updateExhibitProximity();
  applyTime(dt, frame);
  const c = camera.position,
    isIn =
      c.x > -HX - 1 &&
      c.x < HX + 1 &&
      c.z > HZ0 - 1 &&
      c.z < HZ1 + 3 &&
      c.y > VH;
  inside += ((isIn ? 1 : 0) - inside) * Math.min(1, dt * 3);
  mirror.visible =
    c.x > -HX && c.x < HX && c.z > HZ0 && c.z < HZ1 + 5 && c.y > VH; // skip the mirror pass outside
  scene.environmentIntensity = cur.env * (1 - 0.72 * inside);
  composer.render(dt);
});

// headless self-check: walk straight in from the plaza (should end on the dais, stopped by the throne)
// and walk into the house at x=6 (should stop at the platform edge, z≈10.25, y=0)
if (params.has("selftest")) {
  scene.updateMatrixWorld(true);
  const run = (x) => {
    setMode("walk");
    teleport(0);
    player.pos.x = x;
    keys.KeyW = true;
    for (let i = 0; i < 1800; i++) walk(1 / 60);
    keys.KeyW = false;
    return player.pos
      .toArray()
      .map((v) => v.toFixed(2))
      .join(",");
  };
  document.title = "SELFTEST " + run(0) + " | " + run(6);
  // part classifier sanity check: roof, veranda, stairs, piers, hall, dais
  const probe = [[0, 12, 0], [-12, 3, 0], [0, 1, 11], [5, 1, 5], [10, 5, 0], [0, 3.5, -7]]
    .map((p) => partAt(new THREE.Vector3(...p)))
    .join(",");
  console.assert(probe === "atap,selaso,tangga,kolong,balai,pelaminan", probe);
  document.title += " | parts " + probe;
}
