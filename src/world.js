import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { V3, rnd, scene, setSeed } from "./core.js";
import { M, block, boxAt, lampMats, std } from "./materials.js";
import { CH, FH } from "./house.js";
import { flushLeaves, leafBall } from "./vegetation.js";

// ---------- lights ----------
const sun = new THREE.DirectionalLight("#fff4e0", 3);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, {
  left: -36,
  right: 36,
  top: 36,
  bottom: -36,
  near: 1,
  far: 220,
});
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
sun.target.position.set(0, 4, 2);
scene.add(sun, sun.target);

const interior = new THREE.Group();
scene.add(interior);
for (const x of [-3, 3])
  for (const z of [3, -1.5, -5.5]) {
    const l = new THREE.PointLight("#ffe0b5", 16, 16, 2);
    l.position.set(x, CH - 1.3, z);
    interior.add(l);
    const bulb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.16, 0.14, 16),
      std({ color: "#fff", emissive: "#fff1d6", emissiveIntensity: 6 }),
    );
    bulb.position.set(x, CH - 0.07, z);
    interior.add(bulb);
  }
for (const x of [-4.5, 4.5]) {
  const s = new THREE.SpotLight("#ffd49a", 260, 18, 0.55, 0.6, 2);
  s.position.set(x, CH - 0.3, -2.5);
  s.target.position.set(x * 0.25, FH, -8.8);
  s.castShadow = true;
  s.shadow.mapSize.set(1024, 1024);
  s.shadow.bias = -0.0006;
  interior.add(s, s.target);
}
const nightLights = [];
function nightLight(x, y, z, max, color = "#ffb763", dist = 16) {
  const l = new THREE.PointLight(color, 0, dist, 2);
  l.position.set(x, y, z);
  scene.add(l);
  nightLights.push([l, max]);
}
nightLight(0, 5.4, 10.6, 30);
for (const s of [-1, 1]) {
  // ground floodlights washing the facade
  const f = new THREE.SpotLight("#ffc58a", 0, 45, 0.42, 0.7, 2);
  f.position.set(s * 10, 0.3, 22);
  f.target.position.set(s * 2, 11, 7);
  f.castShadow = s > 0;
  f.shadow.mapSize.set(1024, 1024);
  f.shadow.bias = -0.0005;
  scene.add(f, f.target);
  nightLights.push([f, 900]);
}
nightLight(-8, 4.4, 10.6, 14);
nightLight(8, 4.4, 10.6, 14);

// ---------- vegetation, lamps ----------
setSeed(99);
const flowers = [];
const HEDGE = ["#7fae62", "#93bf72", "#74a058"];
function bush(x, z, s) {
  for (let k = 0; k < 3; k++) {
    const r = s * (0.45 + rnd() * 0.35),
      c = new V3(x + (rnd() - 0.5) * s, r * 0.75, z + (rnd() - 0.5) * s * 0.6);
    leafBall(c, r, HEDGE[k], 9);
    for (let f = 0; f < 7; f++) {
      const d = new V3(rnd() - 0.5, rnd() * 0.9, rnd() - 0.5)
        .normalize()
        .multiplyScalar(r * 1.05);
      flowers.push(d.add(c));
    }
  }
}
for (let x = -12.5; x <= 12.5; x += 1.5)
  if (Math.abs(x) > 5.4) bush(x, 11.2 + rnd() * 0.4, 1 + rnd() * 0.4);
for (const x of [-3.9, 3.9]) bush(x, 14.5, 1.1);
for (let z = -9; z <= 9; z += 1.8) {
  bush(-14.2, z, 1 + rnd() * 0.3);
  bush(14.2, z, 1 + rnd() * 0.3);
}
flushLeaves();
{
  const im = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.07, 6, 4),
      std({ roughness: 0.6 }),
      flowers.length,
    ),
    mt = new THREE.Matrix4(),
    col = new THREE.Color();
  flowers.forEach((p, i) => {
    im.setMatrixAt(i, mt.makeTranslation(p.x, p.y, p.z));
    im.setColorAt(i, col.set(["#e2244a", "#ff6fa0", "#f2d23c"][i % 3]));
  });
  scene.add(im);
}
function lamp(x, z) {
  boxAt(x - 0.18, x + 0.18, 0, 0.3, z - 0.18, z + 0.18, M.white, {
    collide: true,
  });
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 3.6, 8),
    std({ color: "#25332a", roughness: 0.5, metalness: 0.6 }),
  );
  pole.position.set(x, 1.8, z);
  pole.castShadow = true;
  scene.add(pole);
  const mat = std({
    color: "#fff8ea",
    emissive: "#ffd59a",
    emissiveIntensity: 0,
    roughness: 0.2,
  });
  lampMats.push(mat);
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 20, 14),
    mat,
  );
  globe.position.set(x, 3.8, z);
  scene.add(globe);
  nightLight(x, 3.8, z, 22, "#ffd08a", 18);
}
for (const [x, z] of [
  [-7, 18],
  [7, 18],
  [-7, 28],
  [7, 28],
  [-17, 36],
  [17, 36],
])
  lamp(x, z);

// ---------- sky, stars, moon ----------
const sky = new Sky();
sky.scale.setScalar(1000);
scene.add(sky);
const stars = (() => {
  const p = [];
  for (let i = 0; i < 2000; i++) {
    const v = new V3(rnd() - 0.5, rnd() * 0.9 + 0.05, rnd() - 0.5)
      .normalize()
      .multiplyScalar(800);
    p.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  const s = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      size: 1.6,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    }),
  );
  scene.add(s);
  return s;
})();
const moon = new THREE.Mesh(
  new THREE.SphereGeometry(14, 32, 16),
  new THREE.MeshBasicMaterial({
    color: "#f6f1e0",
    fog: false,
    transparent: true,
    opacity: 0,
  }),
);
moon.position.setFromSphericalCoords(
  700,
  THREE.MathUtils.degToRad(52),
  THREE.MathUtils.degToRad(-35),
);
scene.add(moon);

export { moon, nightLights, sky, stars, sun };
