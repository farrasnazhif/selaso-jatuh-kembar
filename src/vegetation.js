import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { V3, rnd, scene, setSeed } from "./core.js";
import { ctex } from "./textures.js";
import { alphaDepth, block, std } from "./materials.js";
import { PARTS, VIEWS } from "./parts.js";

// ---------- procedural, branching trees + grass tufts + shrubs ----------
setSeed(4242);

// a leafy spray on a transparent card: many small leaves, denser in the middle
const leafTex = ctex(256, 256, (g, w, h) => {
  for (let i = 0; i < 340; i++) {
    const a = rnd() * Math.PI * 2,
      d = Math.pow(rnd(), 0.7) * w * 0.43,
      x = w / 2 + Math.cos(a) * d,
      y = h / 2 + Math.sin(a) * d,
      L = 9 + rnd() * 8,
      l = 34 + rnd() * 28;
    g.save();
    g.translate(x, y);
    g.rotate(a + (rnd() - 0.5) * 1.4);
    g.fillStyle = `hsl(${88 + rnd() * 26},${36 + rnd() * 22}%,${l}%)`;
    g.beginPath();
    g.ellipse(0, 0, L, L * 0.42, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = `hsla(80,30%,${l + 14}%,0.45)`;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-L, 0);
    g.lineTo(L, 0);
    g.stroke();
    g.restore();
  }
});
leafTex.wrapS = leafTex.wrapT = THREE.ClampToEdgeWrapping;

const barkTex = ctex(128, 256, (g, w, h) => {
  g.fillStyle = "#5b4a3b";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = `hsl(${22 + rnd() * 14},${12 + rnd() * 14}%,${14 + rnd() * 30}%)`;
    g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 8 + rnd() * 40);
  }
});

const tuftTex = ctex(128, 128, (g, w, h) => {
  for (let i = 0; i < 46; i++) {
    const x = w * (0.2 + rnd() * 0.6),
      top = h * (0.05 + rnd() * 0.5),
      bend = (rnd() - 0.5) * 50;
    g.strokeStyle = `hsl(${78 + rnd() * 30},${40 + rnd() * 20}%,${26 + rnd() * 24}%)`;
    g.lineWidth = 2 + rnd() * 2;
    g.beginPath();
    g.moveTo(x, h);
    g.quadraticCurveTo(x + bend * 0.3, (h + top) / 2, x + bend, top);
    g.stroke();
  }
});
tuftTex.wrapS = tuftTex.wrapT = THREE.ClampToEdgeWrapping;

// foliage cards carry hand-made "crown" normals; stop three from flipping them on back faces
function keepNormals(mat) {
  mat.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      THREE.ShaderChunk.normal_fragment_begin.split("normal *= faceDirection;").join(""),
    );
  };
  return mat;
}
const leafMat = keepNormals(
  std({ map: leafTex, vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.85 }),
);
const leafDepth = alphaDepth(leafTex);
const barkMat = std({ map: barkTex, roughness: 0.95 });

// ---------- geometry builders ----------
const UP = new V3(0, 1, 0),
  X = new V3(1, 0, 0);
function seg(a, b, r0, r1, radial) {
  const len = a.distanceTo(b),
    g = new THREE.CylinderGeometry(r1, r0, len * 1.06, radial, 1, true);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}

const wood = [];
const leaf = { pos: [], nrm: [], uv: [], col: [], idx: [] };
const col = new THREE.Color(),
  quat = new THREE.Quaternion(),
  eul = new THREE.Euler();
const CORNERS = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
// one leaf card; normal points out of the crown so the canopy shades like a volume
function card(c, size, centre, radius, tint) {
  quat.setFromEuler(eul.set(rnd() * 6.28, rnd() * 6.28, rnd() * 6.28));
  const out = c.clone().sub(centre),
    d = out.length() / radius,
    n = out.normalize().multiplyScalar(0.8).add(new V3(0, 0.45, 0)).normalize(),
    shade = (0.5 + 0.55 * Math.min(1, d)) * (0.85 + rnd() * 0.3); // darker inside: fake occlusion
  col.copy(tint).multiplyScalar(shade);
  const base = leaf.pos.length / 3;
  for (const [u, v] of CORNERS) {
    const p = new V3(u * size, v * size, 0).applyQuaternion(quat).add(c);
    leaf.pos.push(p.x, p.y, p.z);
    leaf.nrm.push(n.x, n.y, n.z);
    leaf.uv.push(u + 0.5, v + 0.5);
    leaf.col.push(col.r, col.g, col.b);
  }
  leaf.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function grow(p, dir, len, r, depth, sp, tips) {
  const n = depth === sp.depth ? 3 + ((rnd() * 2) | 0) : 2 + (rnd() < 0.45 ? 1 : 0),
    side = new V3().crossVectors(dir, Math.abs(dir.y) < 0.9 ? UP : X).normalize();
  for (let i = 0; i < n; i++) {
    const nd = dir
      .clone()
      .applyAxisAngle(side, sp.spread * (0.6 + rnd() * 0.55))
      .applyAxisAngle(dir, (i / n) * Math.PI * 2 + rnd() * 0.9);
    nd.y += sp.lift;
    nd.normalize();
    const q = p.clone().addScaledVector(nd, len * (0.75 + rnd() * 0.45)),
      r1 = r * 0.62;
    wood.push(seg(p, q, r * 0.82, r1, depth > 1 ? 6 : 4));
    if (depth > 1) grow(q, nd, len * 0.72, r1, depth - 1, sp, tips);
    else tips.push(q);
    if (depth <= 2) tips.push(p.clone().lerp(q, 0.55));
  }
}

const SPECIES = [
  // trembesi-like: short trunk, wide umbrella crown
  { h: [9, 13], spread: 0.95, lift: -0.08, trunk: 0.3, girth: 1.3, leaf: 2.3, cards: 4, tint: "#cbdcb0" },
  // mango-like: round dense crown
  { h: [7, 10], spread: 0.62, lift: 0.12, trunk: 0.34, girth: 1.0, leaf: 1.9, cards: 4, tint: "#b4cc9a" },
  // tall upright tree
  { h: [12, 16], spread: 0.45, lift: 0.3, trunk: 0.42, girth: 0.9, leaf: 1.9, cards: 3, tint: "#d4e0b8" },
];

function tree(x, z, sp, far) {
  const h = sp.h[0] + rnd() * (sp.h[1] - sp.h[0]),
    tint = new THREE.Color(sp.tint).offsetHSL((rnd() - 0.5) * 0.04, 0, (rnd() - 0.5) * 0.08),
    trunkH = h * (sp.trunk + rnd() * 0.08),
    tips = [];
  let p = new V3(x, -0.3, z),
    dir = new V3((rnd() - 0.5) * 0.18, 1, (rnd() - 0.5) * 0.18).normalize(),
    r = h * 0.028 * sp.girth;
  for (let i = 0; i < 3; i++) {
    const q = p.clone().addScaledVector(dir, trunkH / 3 + (i ? 0 : 0.3));
    wood.push(seg(p, q, r * (i ? 1 : 1.35), r * 0.9, 8));
    p = q;
    r *= 0.9;
    dir.add(new V3((rnd() - 0.5) * 0.22, 0, (rnd() - 0.5) * 0.22)).normalize();
  }
  sp.depth = 3;
  grow(p, dir, h * 0.24, r, 3, sp, tips);
  const centre = tips.reduce((a, t) => a.add(t), new V3()).divideScalar(tips.length);
  const radius = Math.max(...tips.map((t) => t.distanceTo(centre)));
  const per = far ? 2 : sp.cards;
  for (const t of tips)
    for (let k = 0; k < per; k++) {
      const s = sp.leaf * (0.75 + rnd() * 0.6);
      card(t.clone().add(new V3(rnd() - 0.5, rnd() - 0.4, rnd() - 0.5).multiplyScalar(s * 0.7)), s, centre, radius, tint);
    }
  if (!far) block(x - 0.4, x + 0.4, 0, 3, z - 0.4, z + 0.4);
}

// a ball of leaf cards (shrubs, hedges)
function leafBall(centre, r, tint, cards = 14) {
  const t = new THREE.Color(tint).offsetHSL((rnd() - 0.5) * 0.05, 0, (rnd() - 0.5) * 0.1);
  for (let k = 0; k < cards; k++) {
    const c = centre.clone().add(new V3(rnd() - 0.5, (rnd() - 0.5) * 0.7, rnd() - 0.5).multiplyScalar(r * 1.3));
    c.y = Math.max(c.y, 0.2);
    card(c, r * (0.8 + rnd() * 0.5), centre, r, t);
  }
}
const shrub = (x, z, s) => leafBall(new V3(x, s * 0.45, z), s, "#a9cc8c");

// ---------- placement: natural clusters, never on the paving or in the camera paths ----------
const PAVE = { x: 24, z0: -18, z1: 42 };
const padOut = (x, z) => Math.max(Math.abs(x) - PAVE.x, PAVE.z0 - z, z - PAVE.z1); // >0 = outside paving
const camShots = [...Object.values(VIEWS), ...PARTS.map((p) => p.cam)];
// ground distance from (x,z) to the line of sight camera -> target
function toSight(x, z, [[ax, , az], [bx, , bz]]) {
  const dx = bx - ax,
    dz = bz - az,
    t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}
const placed = [];
function ok(x, z, minGap, margin) {
  if (padOut(x, z) < margin) return false;
  const r = Math.hypot(x, z - 4);
  if (Math.abs(r - 42) < 7.5) return false; // ring the intro camera orbits on
  if (z > PAVE.z1 && Math.abs(x) < 30) return false; // keep the front approach open
  if (camShots.some((c) => toSight(x, z, c) < 9)) return false; // keep every preset view clear
  return placed.every(([px, pz]) => Math.hypot(px - x, pz - z) >= minGap);
}
function scatter(count, rMin, rMax, minGap, margin, far) {
  for (let tries = 0, n = 0; n < count && tries < 4000; tries++) {
    // grow in small groups: pick a seed spot, then 1-3 neighbours around it
    const a = rnd() * Math.PI * 2,
      r = rMin + rnd() * (rMax - rMin),
      sx = Math.cos(a) * r,
      sz = 6 + Math.sin(a) * r,
      group = 1 + ((rnd() * 3) | 0);
    for (let k = 0; k < group && n < count; k++) {
      const x = sx + (k ? (rnd() - 0.5) * minGap * 3 : 0),
        z = sz + (k ? (rnd() - 0.5) * minGap * 3 : 0);
      if (!ok(x, z, minGap, margin)) continue;
      placed.push([x, z]);
      tree(x, z, SPECIES[(rnd() * 3) | 0], far);
      n++;
    }
  }
}
scatter(22, 26, 48, 6.5, 3.5, false); // around the block
scatter(40, 55, 150, 12, 20, true); // sparse trees fading into the haze

for (let n = 0, tries = 0; n < 26 && tries < 2000; tries++) {
  const [tx, tz] = placed[(rnd() * placed.length) | 0],
    x = tx + (rnd() - 0.5) * 9,
    z = tz + (rnd() - 0.5) * 9;
  if (padOut(x, z) < 1.5 || Math.hypot(x, z) > 70) continue;
  shrub(x, z, 0.7 + rnd() * 0.7);
  n++;
}

// ---------- meshes ----------
{
  const trunks = new THREE.Mesh(mergeGeometries(wood), barkMat);
  trunks.castShadow = trunks.receiveShadow = true;
  scene.add(trunks);
  flushLeaves();
}
// turn the leaf cards collected so far into one mesh
function flushLeaves() {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(leaf.pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(leaf.nrm, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(leaf.uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(leaf.col, 3));
  g.setIndex(leaf.idx);
  const leaves = new THREE.Mesh(g, leafMat);
  leaves.customDepthMaterial = leafDepth;
  leaves.castShadow = leaves.receiveShadow = true;
  scene.add(leaves);
  for (const k in leaf) leaf[k] = [];
}

// grass tufts: three crossed cards, instanced over the lawn (normals up, like the ground)
{
  const quads = [0, 1, 2].map((i) => {
    const q = new THREE.PlaneGeometry(0.7, 0.5);
    q.translate(0, 0.25, 0);
    q.rotateY((i / 3) * Math.PI);
    return q;
  });
  const geo = mergeGeometries(quads),
    nrm = geo.attributes.normal;
  for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
  const N = 5000,
    im = new THREE.InstancedMesh(
      geo,
      keepNormals(std({ map: tuftTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 })),
      N,
    ),
    m = new THREE.Matrix4(),
    tint = new THREE.Color();
  let n = 0;
  for (let tries = 0; n < N && tries < N * 4; tries++) {
    const r = 6 + Math.pow(rnd(), 1.6) * 80,
      a = rnd() * Math.PI * 2,
      x = Math.cos(a) * r,
      z = 10 + Math.sin(a) * r;
    if (padOut(x, z) < 0.6) continue;
    const s = 0.6 + rnd() * 0.9;
    m.compose(new V3(x, 0, z), quat.setFromAxisAngle(UP, rnd() * 6.28), new V3(s, s * (0.8 + rnd() * 0.5), s));
    im.setMatrixAt(n, m);
    im.setColorAt(n, tint.setHSL(0.22 + rnd() * 0.06, 0.25 + rnd() * 0.2, 0.75 + rnd() * 0.25));
    n++;
  }
  im.count = n;
  im.receiveShadow = true;
  scene.add(im);
}

export { flushLeaves, leafBall };
