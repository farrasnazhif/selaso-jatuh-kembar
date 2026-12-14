import * as THREE from "three";
import { V2, V3, scene } from "./core.js";
import { ctex } from "./textures.js";
import { block, roomEnv, std } from "./materials.js";

// ---------- shared dimensions ----------
const TABLE_W = 1.1; // lebar tampak depan (sejajar karpet)
const TABLE_D = 0.72; // kedalaman meja (tegak lurus karpet)
const TABLE_H = 1.0; // tinggi pedestal (~1 meter)
const VELVET_H = 0.024;
const SURFACE_Y = TABLE_H + VELVET_H; // permukaan tempat artefak diletakkan
const CASE_W = TABLE_W - 0.06;
const CASE_D = TABLE_D - 0.06;
const CASE_H = 0.62;
const TOTAL_H = TABLE_H + CASE_H + 0.03;

// ---------- shared materials ----------
const woodDarkTex = ctex(256, 256, (g, w, h) => {
  g.fillStyle = "#3b1e0e";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(20, 8, 2, 0.28)";
  for (let i = 0; i < 42; i++) {
    const x = (i / 42) * w;
    g.lineWidth = 1 + (i % 3);
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + 4, h * 0.33, x - 4, h * 0.66, x + 2, h);
    g.stroke();
  }
  g.strokeStyle = "rgba(120, 68, 36, 0.12)";
  for (let i = 0; i < 24; i++) {
    const x = (i / 24) * w + 3;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, h);
    g.stroke();
  }
});

const DM = {
  wood: std({
    color: "#3b1e0e",
    map: woodDarkTex,
    roughness: 0.42,
    metalness: 0.08,
  }),
  woodWarm: std({
    color: "#522812",
    roughness: 0.36,
    metalness: 0.06,
  }),
  gold: std({
    color: "#d4af37",
    metalness: 0.88,
    roughness: 0.24,
    envMap: roomEnv,
    envMapIntensity: 0.85,
  }),
  brass: std({
    color: "#dfae3b",
    metalness: 0.85,
    roughness: 0.25,
    envMap: roomEnv,
    envMapIntensity: 0.9,
  }),
  steel: std({
    color: "#bcc3cc",
    metalness: 0.92,
    roughness: 0.22,
    envMap: roomEnv,
    envMapIntensity: 0.95,
  }),
  velvet: new THREE.MeshPhysicalMaterial({
    color: "#5c0d14",
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.85,
    sheenRoughness: 0.55,
    sheenColor: "#9c222e",
  }),
  glass: new THREE.MeshPhysicalMaterial({
    color: "#eaf6ff",
    transparent: true,
    opacity: 0.18,
    roughness: 0.1,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    depthWrite: false,
    envMap: roomEnv,
    envMapIntensity: 0.9,
  }),
  led: std({
    color: "#fff8e8",
    emissive: "#ffe4b5",
    emissiveIntensity: 1.15,
    roughness: 0.3,
  }),
  leaf: std({
    color: "#2c6b2f",
    roughness: 0.55,
    metalness: 0.02,
    side: THREE.DoubleSide,
  }),
  leather: std({
    color: "#431a10",
    roughness: 0.65,
    metalness: 0.05,
  }),
  parchmentEdge: std({
    color: "#e6d4a3",
    roughness: 0.88,
  }),
  soundboard: std({
    color: "#be864e",
    roughness: 0.46,
    metalness: 0.04,
  }),
  drumSkin: std({
    color: "#ead7b0",
    roughness: 0.78,
    metalness: 0.02,
  }),
  emeraldCloth: new THREE.MeshPhysicalMaterial({
    color: "#0f5c3a",
    roughness: 0.62,
    metalness: 0.08,
    sheen: 0.75,
    sheenRoughness: 0.42,
    sheenColor: "#58b882",
  }),
  mannequin: std({
    color: "#d9c7aa",
    roughness: 0.52,
    metalness: 0.04,
  }),
};

// ---------- procedural textures ----------
function plaqueTexture(title, subtitle) {
  const t = ctex(512, 256, (g, w, h) => {
    g.fillStyle = "#221109";
    g.fillRect(0, 0, w, h);

    // double gold border
    g.strokeStyle = "#d4af37";
    g.lineWidth = 8;
    g.strokeRect(12, 12, w - 24, h - 24);
    g.lineWidth = 2;
    g.strokeRect(24, 24, w - 48, h - 48);

    // corner diamond accents
    g.fillStyle = "#d4af37";
    for (const [cx, cy] of [
      [24, 24],
      [w - 24, 24],
      [24, h - 24],
      [w - 24, h - 24],
    ]) {
      g.beginPath();
      g.moveTo(cx, cy - 8);
      g.lineTo(cx + 8, cy);
      g.lineTo(cx, cy + 8);
      g.lineTo(cx - 8, cy);
      g.closePath();
      g.fill();
    }

    // title text
    g.fillStyle = "#f4d676";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 36px Georgia, serif";
    g.fillText(title, w / 2, h * 0.4);

    // divider line
    g.fillStyle = "#d4af37";
    g.fillRect(w * 0.25, h * 0.56, w * 0.5, 2);

    // subtitle text
    g.fillStyle = "#e8dcc4";
    g.font = "italic 22px Georgia, serif";
    g.fillText(subtitle, w / 2, h * 0.72);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

const songketTex = ctex(256, 256, (g, w, h) => {
  g.fillStyle = "#6e1018";
  g.fillRect(0, 0, w, h);

  // border bands
  g.fillStyle = "#d4af37";
  g.fillRect(0, 8, w, 6);
  g.fillRect(0, h - 14, w, 6);
  g.fillRect(8, 0, 6, h);
  g.fillRect(w - 14, 0, 6, h);

  g.fillStyle = "#1c5b3a";
  g.fillRect(16, 16, w - 32, 10);
  g.fillRect(16, h - 26, w - 32, 10);

  // pucuk rebung & geometric gold diamond weave
  g.strokeStyle = "#e2bc4b";
  g.fillStyle = "#d4af37";
  g.lineWidth = 2;
  for (let y = 44; y <= h - 44; y += 32) {
    for (let x = 36; x <= w - 36; x += 32) {
      g.beginPath();
      g.moveTo(x, y - 11);
      g.lineTo(x + 11, y);
      g.lineTo(x, y + 11);
      g.lineTo(x - 11, y);
      g.closePath();
      g.stroke();

      g.beginPath();
      g.arc(x, y, 3, 0, Math.PI * 2);
      g.fill();
    }
  }
});

const manuscriptTex = (() => {
  const t = ctex(512, 512, (g, w, h) => {
    // aged cream parchment background
    const bg = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.7);
    bg.addColorStop(0, "#f5e8c2");
    bg.addColorStop(0.7, "#ead6a2");
    bg.addColorStop(1, "#d5bc80");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // illumination border (Malay manuscript style)
    g.strokeStyle = "#9c2224";
    g.lineWidth = 8;
    g.strokeRect(24, 24, w - 48, h - 48);
    g.strokeStyle = "#c99a2e";
    g.lineWidth = 3;
    g.strokeRect(34, 34, w - 68, h - 68);

    // ornamental header cartouche
    g.fillStyle = "#c99a2e";
    g.fillRect(72, 56, w - 144, 42);
    g.fillStyle = "#3a1e10";
    g.font = "bold 22px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("GURINDAM DUA BELAS", w / 2, 77);

    // stylized classical lines of verse
    g.strokeStyle = "#3b2414";
    g.lineCap = "round";
    for (let row = 0; row < 12; row++) {
      const y = 132 + row * 28;
      g.lineWidth = 2.4;
      g.beginPath();
      const xStart = 66 + (row % 2) * 14;
      const xEnd = w - 66 - ((row + 1) % 2) * 18;
      g.moveTo(xStart, y);
      for (let x = xStart + 12; x < xEnd; x += 14) {
        const dy = Math.sin(x * 0.19 + row * 1.7) * 3.5;
        g.lineTo(x, y + dy);
      }
      g.stroke();

      // small red verse marker
      if (row % 2 === 0) {
        g.fillStyle = "#9c2224";
        g.beginPath();
        g.arc(xStart - 10, y, 3, 0, Math.PI * 2);
        g.fill();
      }
    }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
})();

const manuscriptMat = std({
  map: manuscriptTex,
  roughness: 0.85,
});

const songketMat = std({
  map: songketTex,
  roughness: 0.65,
  metalness: 0.25,
});

// ---------- helper builders ----------
function addBox(parent, w, h, d, x, y, z, mat, cast = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

/**
 * Membangun pedestal museum kayu gelap berlis emas, alas beludru merah marun,
 * plakat info miring di depan, vitrine kaca transparan berbingkai emas,
 * serta lampu halus di dalam vitrine.
 */
function createPedestal(title, subtitle) {
  const g = new THREE.Group();

  // 1. Plinth (kaki bawah berundak) + lis emas
  addBox(g, TABLE_W + 0.08, 0.1, TABLE_D + 0.08, 0, 0.05, 0, DM.wood);
  addBox(g, TABLE_W + 0.04, 0.02, TABLE_D + 0.04, 0, 0.11, 0, DM.gold);

  // 2. Badan utama meja
  const bodyW = TABLE_W - 0.04;
  const bodyD = TABLE_D - 0.04;
  const bodyH = 0.78;
  addBox(g, bodyW, bodyH, bodyD, 0, 0.12 + bodyH / 2, 0, DM.wood);

  // Panel lis emas dekoratif pada ke-4 sisi badan meja
  const frameT = 0.014;
  const panelY0 = 0.22;
  const panelY1 = 0.8;
  const panelYc = (panelY0 + panelY1) / 2;
  const panelH = panelY1 - panelY0;
  for (const s of [-1, 1]) {
    // sisi depan & belakang
    const zf = s * (bodyD / 2 + 0.005);
    const pw = bodyW - 0.18;
    addBox(g, pw, frameT, 0.01, 0, panelY0, zf, DM.gold, false);
    addBox(g, pw, frameT, 0.01, 0, panelY1, zf, DM.gold, false);
    addBox(g, frameT, panelH, 0.01, -pw / 2, panelYc, zf, DM.gold, false);
    addBox(g, frameT, panelH, 0.01, pw / 2, panelYc, zf, DM.gold, false);

    // sisi kiri & kanan
    const xf = s * (bodyW / 2 + 0.005);
    const pd = bodyD - 0.18;
    addBox(g, 0.01, frameT, pd, xf, panelY0, 0, DM.gold, false);
    addBox(g, 0.01, frameT, pd, xf, panelY1, 0, DM.gold, false);
    addBox(g, 0.01, panelH, frameT, xf, panelYc, -pd / 2, DM.gold, false);
    addBox(g, 0.01, panelH, frameT, xf, panelYc, pd / 2, DM.gold, false);
  }

  // 3. Cornice / leher atas meja + lis emas
  addBox(g, TABLE_W + 0.04, 0.09, TABLE_D + 0.04, 0, 0.945, 0, DM.wood);
  addBox(g, TABLE_W + 0.06, 0.018, TABLE_D + 0.06, 0, 0.999, 0, DM.gold);

  // 4. Alas kain beludru merah marun di permukaan atas
  addBox(
    g,
    TABLE_W - 0.08,
    VELVET_H,
    TABLE_D - 0.08,
    0,
    TABLE_H + VELVET_H / 2,
    0,
    DM.velvet,
    false,
  );

  // 5. Plakat info kecil miring di bagian depan (+Z lokal)
  const plaqueGroup = new THREE.Group();
  plaqueGroup.position.set(0, 0.94, TABLE_D / 2 + 0.065);
  plaqueGroup.rotation.x = -Math.PI / 5; // miring menghadap pengunjung
  // dudukan penyangga plakat
  addBox(plaqueGroup, 0.12, 0.018, 0.05, 0, -0.02, -0.025, DM.gold, false);
  // bingkai emas plakat
  addBox(plaqueGroup, 0.34, 0.175, 0.014, 0, 0, 0, DM.gold, false);
  // permukaan teks plakat
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.155),
    std({ map: plaqueTexture(title, subtitle), roughness: 0.45 }),
  );
  face.position.z = 0.008;
  plaqueGroup.add(face);
  g.add(plaqueGroup);

  // 6. Vitrine Kaca Transparan + Bingkai Lis Emas Tipis di Sudutnya
  const glassT = 0.008;
  const caseY0 = TABLE_H + 0.008;
  const caseYc = caseY0 + CASE_H / 2;

  const addGlassPane = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), DM.glass);
    m.position.set(x, y, z);
    m.castShadow = false;
    m.receiveShadow = false;
    g.add(m);
  };
  // 4 dinding kaca + 1 tutup atas kaca
  addGlassPane(CASE_W, CASE_H, glassT, 0, caseYc, CASE_D / 2);
  addGlassPane(CASE_W, CASE_H, glassT, 0, caseYc, -CASE_D / 2);
  addGlassPane(glassT, CASE_H, CASE_D, -CASE_W / 2, caseYc, 0);
  addGlassPane(glassT, CASE_H, CASE_D, CASE_W / 2, caseYc, 0);
  addGlassPane(CASE_W, glassT, CASE_D, 0, caseY0 + CASE_H, 0);

  // Bingkai lis emas tipis pada 4 sudut vertikal + tepi bawah & atas
  const trimT = 0.016;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(
        g,
        trimT,
        CASE_H + 0.01,
        trimT,
        (sx * CASE_W) / 2,
        caseYc,
        (sz * CASE_D) / 2,
        DM.gold,
        false,
      );
    }
  }
  for (const y of [caseY0 + 0.006, caseY0 + CASE_H + 0.004]) {
    for (const sz of [-1, 1]) {
      addBox(
        g,
        CASE_W + trimT,
        trimT,
        trimT,
        0,
        y,
        (sz * CASE_D) / 2,
        DM.gold,
        false,
      );
    }
    for (const sx of [-1, 1]) {
      addBox(
        g,
        trimT,
        trimT,
        CASE_D + trimT,
        (sx * CASE_W) / 2,
        y,
        0,
        DM.gold,
        false,
      );
    }
  }

  // Strip lampu LED hangat di langit-langit vitrine + PointLight halus
  addBox(g, CASE_W * 0.56, 0.01, 0.025, 0, caseY0 + CASE_H - 0.012, 0, DM.led, false);
  const spot = new THREE.PointLight("#ffecd0", 2.6, 2.8, 2);
  spot.position.set(0, caseY0 + CASE_H - 0.05, 0);
  g.add(spot);

  return g;
}

// ---------- Artefak 1: Tepak Sirih (Sisi Kiri Depan) ----------
function buildTepakSirih() {
  const g = new THREE.Group();
  const boxW = 0.46;
  const boxH = 0.125;
  const boxD = 0.25;
  const wallT = 0.016;

  // Alas bawah & lis emas bawah
  addBox(g, boxW + 0.02, 0.016, boxD + 0.02, 0, 0.008, 0, DM.gold);
  addBox(g, boxW, 0.018, boxD, 0, 0.024, 0, DM.wood);

  // 4 dinding kotak tepak sirih (terbuka di atas agar cembul terlihat)
  addBox(g, boxW, boxH, wallT, 0, 0.016 + boxH / 2, boxD / 2 - wallT / 2, DM.wood);
  addBox(g, boxW, boxH, wallT, 0, 0.016 + boxH / 2, -boxD / 2 + wallT / 2, DM.wood);
  addBox(g, wallT, boxH, boxD - wallT * 2, -boxW / 2 + wallT / 2, 0.016 + boxH / 2, 0, DM.wood);
  addBox(g, wallT, boxH, boxD - wallT * 2, boxW / 2 - wallT / 2, 0.016 + boxH / 2, 0, DM.wood);

  // Sekat pemisah bagian dalam antara wadah daun sirih (kiri) dan 4 cembul (kanan)
  addBox(g, 0.012, boxH - 0.02, boxD - wallT * 2, -0.05, 0.016 + (boxH - 0.02) / 2, 0, DM.wood);

  // Ukiran lis emas di bibir atas & sudut kotak
  const rimY = 0.016 + boxH + 0.005;
  addBox(g, boxW + 0.012, 0.012, 0.022, 0, rimY, boxD / 2 - wallT / 2, DM.gold, false);
  addBox(g, boxW + 0.012, 0.012, 0.022, 0, rimY, -boxD / 2 + wallT / 2, DM.gold, false);
  addBox(g, 0.022, 0.012, boxD + 0.012, -boxW / 2 + wallT / 2, rimY, 0, DM.gold, false);
  addBox(g, 0.022, 0.012, boxD + 0.012, boxW / 2 - wallT / 2, rimY, 0, DM.gold, false);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(
        g,
        0.022,
        boxH + 0.01,
        0.022,
        (sx * (boxW - 0.006)) / 2,
        0.016 + boxH / 2,
        (sz * (boxD - 0.006)) / 2,
        DM.gold,
        false,
      );
    }
  }
  // Medali ornamen emas di sisi depan kotak
  addBox(g, 0.14, 0.045, 0.008, 0, 0.016 + boxH / 2, boxD / 2 + 0.004, DM.gold, false);

  // 4 Cembul (wadah silinder kuningan kecil dengan tutup kubah & knop)
  const cembulProf = [
    [0.0, 0.0],
    [0.032, 0.0],
    [0.036, 0.012],
    [0.038, 0.055],
    [0.041, 0.062],
    [0.037, 0.068],
    [0.032, 0.088],
    [0.014, 0.102],
    [0.006, 0.11],
    [0.009, 0.118],
    [0.0, 0.126],
  ].map(([r, y]) => new V2(r, y));
  const cembulGeo = new THREE.LatheGeometry(cembulProf, 20);

  const cembulCoords = [
    [0.025, -0.052],
    [0.135, -0.052],
    [0.025, 0.052],
    [0.135, 0.052],
  ];
  for (const [cx, cz] of cembulCoords) {
    const c = new THREE.Mesh(cembulGeo, DM.brass);
    c.position.set(cx, 0.033, cz);
    c.castShadow = true;
    c.receiveShadow = true;
    g.add(c);
  }

  // Wadah daun sirih (kuningan) di sisi kiri kotak
  const holder = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.052, 0.095, 20, 1, false),
    DM.brass,
  );
  holder.position.set(-0.14, 0.08, 0);
  holder.castShadow = true;
  g.add(holder);

  // Tumpukan helai daun sirih hijau berbentuk hati menyembul dari wadah
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.05, 0.015, 0.055, 0.075, 0, 0.125);
  leafShape.bezierCurveTo(-0.055, 0.075, -0.05, 0.015, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.003,
    bevelEnabled: false,
  });

  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(leafGeo, DM.leaf);
    const angle = (i - 2.5) * 0.22;
    leaf.position.set(-0.14 + (i - 2.5) * 0.008, 0.1, (i - 2.5) * 0.014);
    leaf.rotation.set(-0.35 + (i % 2) * 0.15, angle * 0.8, angle);
    leaf.castShadow = true;
    g.add(leaf);
  }

  // Kacip pinang kecil (aksen logam kuningan di depan kotak)
  const kacip = new THREE.Group();
  addBox(kacip, 0.16, 0.01, 0.016, 0, 0.008, 0, DM.brass);
  addBox(kacip, 0.14, 0.01, 0.012, 0.01, 0.02, 0, DM.steel);
  kacip.position.set(0.05, 0, 0.185);
  kacip.rotation.y = -0.18;
  g.add(kacip);

  return g;
}

// ---------- Artefak 2: Keris Melayu (Sisi Kiri Belakang) ----------
function buildKerisMelayu() {
  const g = new THREE.Group();

  // 1. Dudukan kayu (stand) dua tiang
  addBox(g, 0.56, 0.024, 0.16, 0, 0.012, 0, DM.wood);
  addBox(g, 0.58, 0.008, 0.18, 0, 0.004, 0, DM.gold, false);

  // Dua tiang penyangga (kiri lebih rendah sedikit agar keris menanjak elegan)
  const posts = [
    [-0.17, 0.21],
    [0.17, 0.27],
  ];
  for (const [px, ph] of posts) {
    addBox(g, 0.032, ph, 0.04, px, 0.024 + ph / 2, 0, DM.wood);
    addBox(g, 0.042, 0.012, 0.05, px, 0.03, 0, DM.gold, false);
    // U-cradle di puncak tiang
    const topY = 0.024 + ph;
    addBox(g, 0.036, 0.012, 0.052, px, topY, 0, DM.gold, false);
    addBox(g, 0.014, 0.026, 0.052, px, topY + 0.016, 0.02, DM.wood, false);
    addBox(g, 0.014, 0.026, 0.052, px, topY + 0.016, -0.02, DM.wood, false);
  }

  // 2. Keris (bilah luk + ganjar emas + pendokok + hulu kayu menekuk)
  const keris = new THREE.Group();
  keris.position.set(0.0, 0.275, 0);
  keris.rotation.z = 0.16; // sedikit menanjak ke arah hulu

  // Bilah keris metalik berluk (luk 5) menggunakan ExtrudeGeometry
  const bladeLen = 0.44;
  const bladeShape = new THREE.Shape();
  const segs = 40;
  const topPts = [];
  const botPts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; // 0 = pangkal (kanan), 1 = ujung (kiri)
    const x = 0.17 - t * bladeLen;
    const wave = Math.sin(t * Math.PI * 5) * 0.013 * (1 - t * 0.45);
    const halfW = (1 - t) * 0.022 + 0.0025;
    topPts.push(new V2(x, wave + halfW));
    botPts.push(new V2(x, wave - halfW));
  }
  bladeShape.moveTo(topPts[0].x, topPts[0].y);
  for (let i = 1; i < topPts.length; i++) bladeShape.lineTo(topPts[i].x, topPts[i].y);
  for (let i = botPts.length - 1; i >= 0; i--) bladeShape.lineTo(botPts[i].x, botPts[i].y);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.003);
  const blade = new THREE.Mesh(bladeGeo, DM.steel);
  blade.castShadow = true;
  keris.add(blade);

  // Ganjar (ganja) emas asimetris di pangkal bilah
  const ganjaShape = new THREE.Shape([
    new V2(0.162, -0.044),
    new V2(0.186, -0.036),
    new V2(0.19, 0.038),
    new V2(0.168, 0.056),
    new V2(0.158, 0.028),
  ]);
  const ganjaGeo = new THREE.ExtrudeGeometry(ganjaShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 2,
  });
  ganjaGeo.translate(0, 0, -0.007);
  const ganja = new THREE.Mesh(ganjaGeo, DM.gold);
  ganja.castShadow = true;
  keris.add(ganja);

  // Pendokok (cincin emas berukir antara ganjar dan hulu)
  const pendokok = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.022, 0.02, 16),
    DM.gold,
  );
  pendokok.rotation.z = -Math.PI / 2;
  pendokok.position.set(0.198, 0, 0);
  pendokok.castShadow = true;
  keris.add(pendokok);

  // Hulu (gagang) kayu Melayu yang sedikit menekuk
  const hiltCurve = new THREE.CatmullRomCurve3([
    new V3(0.205, 0.0, 0),
    new V3(0.245, -0.006, 0),
    new V3(0.278, -0.034, 0),
    new V3(0.296, -0.072, 0),
  ]);
  const hilt = new THREE.Mesh(
    new THREE.TubeGeometry(hiltCurve, 20, 0.019, 14, false),
    DM.woodWarm,
  );
  hilt.castShadow = true;
  keris.add(hilt);

  // Ujung hulu membulat + aksen cincin emas
  const hiltCap = new THREE.Mesh(new THREE.SphereGeometry(0.021, 14, 12), DM.woodWarm);
  hiltCap.position.set(0.296, -0.072, 0);
  hiltCap.castShadow = true;
  keris.add(hiltCap);

  g.add(keris);

  // 3. Warangka / sarung keris diletakkan rapi di bagian depan alas
  const sheath = new THREE.Group();
  addBox(sheath, 0.42, 0.016, 0.034, -0.03, 0.032, 0.052, DM.woodWarm);
  addBox(sheath, 0.11, 0.02, 0.062, 0.17, 0.034, 0.052, DM.woodWarm);
  addBox(sheath, 0.14, 0.018, 0.038, -0.18, 0.032, 0.052, DM.gold);
  g.add(sheath);

  return g;
}

// ---------- Artefak 3: Cerana & Kendi Kuningan (Sisi Kanan Depan) ----------
function buildCeranaKendi() {
  const g = new THREE.Group();

  // 1. Alas kain songket kecil
  addBox(g, 0.72, 0.01, 0.44, 0, 0.005, 0, songketMat, false);
  // Rumbai emas tipis di tepi kiri & kanan kain songket
  addBox(g, 0.016, 0.006, 0.44, -0.368, 0.003, 0, DM.gold, false);
  addBox(g, 0.016, 0.006, 0.44, 0.368, 0.003, 0, DM.gold, false);

  // 2. Cerana (wadah berkaki tinggi khas Melayu) — LatheGeometry
  const ceranaProf = [
    [0.0, 0.0],
    [0.095, 0.0],
    [0.092, 0.014],
    [0.068, 0.026],
    [0.034, 0.05],
    [0.024, 0.088],
    [0.034, 0.105], // cincin tengah batang
    [0.024, 0.122],
    [0.03, 0.155],
    [0.075, 0.178],
    [0.142, 0.212], // mangkuk piringan melebar
    [0.158, 0.232], // bibir cerana
    [0.152, 0.236],
    [0.132, 0.215],
    [0.068, 0.19],
    [0.0, 0.182],
  ].map(([r, y]) => new V2(r, y));
  const cerana = new THREE.Mesh(
    new THREE.LatheGeometry(ceranaProf, 32),
    DM.brass,
  );
  cerana.position.set(-0.15, 0.01, 0);
  cerana.castShadow = true;
  cerana.receiveShadow = true;
  g.add(cerana);

  // 3. Kendi Air Kuningan — LatheGeometry + cerat (spout) TubeGeometry
  const kendiGroup = new THREE.Group();
  const kendiProf = [
    [0.0, 0.0],
    [0.068, 0.0],
    [0.072, 0.015],
    [0.058, 0.03],
    [0.098, 0.072],
    [0.115, 0.125], // perut kendi menggembung
    [0.105, 0.175],
    [0.065, 0.218],
    [0.034, 0.252], // pangkal leher
    [0.028, 0.305], // leher ramping
    [0.044, 0.328], // cincin leher
    [0.03, 0.342],
    [0.046, 0.368], // bibir mulut kendi
    [0.036, 0.378], // tutup kendi
    [0.022, 0.398],
    [0.008, 0.415],
    [0.0, 0.425], // knop puncak
  ].map(([r, y]) => new V2(r, y));
  const kendiBody = new THREE.Mesh(
    new THREE.LatheGeometry(kendiProf, 32),
    DM.brass,
  );
  kendiBody.castShadow = true;
  kendiBody.receiveShadow = true;
  kendiGroup.add(kendiBody);

  // Cerat (corong air) melengkung khas kendi Melayu
  const spoutCurve = new THREE.CatmullRomCurve3([
    new V3(0.088, 0.155, 0),
    new V3(0.142, 0.195, 0.01),
    new V3(0.168, 0.255, 0.015),
    new V3(0.178, 0.295, 0.015),
  ]);
  const spout = new THREE.Mesh(
    new THREE.TubeGeometry(spoutCurve, 18, 0.015, 12, false),
    DM.brass,
  );
  spout.castShadow = true;
  kendiGroup.add(spout);

  // Cincin ujung cerat
  const spoutRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.016, 0.004, 10, 16),
    DM.brass,
  );
  spoutRim.position.set(0.178, 0.295, 0.015);
  spoutRim.rotation.x = Math.PI / 2;
  spoutRim.rotation.y = 0.25;
  kendiGroup.add(spoutRim);

  kendiGroup.position.set(0.16, 0.01, -0.01);
  kendiGroup.rotation.y = -0.35; // sedikit menyerong agar cerat terlihat jelas dari depan
  g.add(kendiGroup);

  return g;
}

// ---------- Artefak 4: Manuskrip Gurindam Dua Belas (Sisi Kanan Belakang) ----------
function buildManuskripGurindam() {
  const g = new THREE.Group();

  // 1. Rehal (dudukan buku kayu bersilang)
  const boardLen = 0.36;
  const boardW = 0.28;
  const boardT = 0.016;
  const tilt = 0.56; // ~32 derajat dari horizontal
  const pivotY = 0.11;

  for (const s of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(0, pivotY, 0);
    leg.rotation.z = s * tilt;

    // Papan kayu utama rehal
    addBox(leg, boardLen, boardT, boardW, 0, 0, 0, DM.wood);
    // Lis emas di tepi depan & belakang papan rehal
    addBox(leg, boardLen + 0.004, boardT + 0.004, 0.012, 0, 0, boardW / 2 - 0.006, DM.gold, false);
    addBox(leg, boardLen + 0.004, boardT + 0.004, 0.012, 0, 0, -boardW / 2 + 0.006, DM.gold, false);
    // Kaki ujung dengan lis emas
    addBox(leg, 0.014, boardT + 0.004, boardW, (s * -boardLen) / 2, 0, 0, DM.gold, false);
    g.add(leg);
  }
  // Poros engsel emas di titik silang rehal
  const hinge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, boardW + 0.016, 14),
    DM.gold,
  );
  hinge.rotation.x = Math.PI / 2;
  hinge.position.set(0, pivotY, 0);
  g.add(hinge);

  // 2. Kitab kuno Gurindam Dua Belas yang terbuka di atas rehal
  const pageW = 0.2;
  const pageD = 0.26;
  const pageThick = 0.022;
  const openAngle = 0.42; // sudut buka halaman mengikuti rehal

  const bookGroup = new THREE.Group();
  bookGroup.position.set(0, pivotY + 0.022, 0);

  // Jilidan punggung kitab di tengah
  const spine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.016, pageD + 0.014, 14),
    DM.leather,
  );
  spine.rotation.x = Math.PI / 2;
  spine.position.set(0, -0.004, 0);
  bookGroup.add(spine);

  for (const s of [-1, 1]) {
    const side = new THREE.Group();
    side.rotation.z = s * openAngle;

    // Sampul kulit coklat tua berlis emas
    addBox(
      side,
      pageW + 0.016,
      0.008,
      pageD + 0.016,
      (s * (pageW + 0.016)) / 2,
      -0.004,
      0,
      DM.leather,
    );
    // Tumpukan lembaran kertas krem kekuningan
    addBox(
      side,
      pageW,
      pageThick,
      pageD,
      (s * pageW) / 2,
      pageThick / 2,
      0,
      DM.parchmentEdge,
    );
    // Permukaan atas halaman dengan teks manuskrip Gurindam Dua Belas
    const pageFace = new THREE.Mesh(
      new THREE.PlaneGeometry(pageW - 0.006, pageD - 0.006),
      manuscriptMat,
    );
    pageFace.rotation.x = -Math.PI / 2;
    pageFace.position.set((s * pageW) / 2, pageThick + 0.0012, 0);
    pageFace.receiveShadow = true;
    side.add(pageFace);

    bookGroup.add(side);
  }

  // Pita pembatas kitab merah marun menjuntai tipis di tengah
  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.014, 0.002, 0.16),
    DM.velvet,
  );
  ribbon.position.set(0, 0.014, pageD / 2 + 0.03);
  ribbon.rotation.x = 0.45;
  bookGroup.add(ribbon);

  g.add(bookGroup);

  return g;
}

// ---------- Display Tinggi 1 (Sisi Kiri Belakang-Tengah): Gambus & Kompangan ----------
function createLowStage(w, d, h, title, subtitle) {
  const g = new THREE.Group();
  const velvetH = 0.025;

  // Plinth bawah + badan panggung kayu gelap + lis emas
  addBox(g, w + 0.06, 0.04, d + 0.06, 0, 0.02, 0, DM.wood);
  addBox(g, w + 0.03, 0.014, d + 0.03, 0, 0.047, 0, DM.gold, false);
  addBox(g, w, h - 0.06, d, 0, 0.054 + (h - 0.06) / 2, 0, DM.wood);
  addBox(g, w + 0.04, 0.018, d + 0.04, 0, h - 0.004, 0, DM.gold, false);

  // Panel lis emas dekoratif di bagian depan & belakang panggung
  for (const s of [-1, 1]) {
    addBox(g, w - 0.16, 0.012, 0.008, 0, h * 0.52, s * (d / 2 + 0.004), DM.gold, false);
  }

  // Kain beludru merah marun di permukaan atas panggung
  addBox(g, w - 0.06, velvetH, d - 0.06, 0, h + velvetH / 2, 0, DM.velvet, false);

  // Plakat informasi miring di bagian depan (+Z lokal)
  const plaqueGroup = new THREE.Group();
  plaqueGroup.position.set(0, h * 0.76, d / 2 + 0.07);
  plaqueGroup.rotation.x = -Math.PI / 4.2;
  addBox(plaqueGroup, 0.14, 0.018, 0.06, 0, -0.02, -0.028, DM.gold, false);
  addBox(plaqueGroup, 0.42, 0.2, 0.014, 0, 0, 0, DM.gold, false);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.18),
    std({ map: plaqueTexture(title, subtitle), roughness: 0.45 }),
  );
  face.position.z = 0.008;
  plaqueGroup.add(face);
  g.add(plaqueGroup);

  return { group: g, surfaceY: h + velvetH };
}

function buildGambusAndKompangan() {
  const stageW = 1.4;
  const stageD = 0.8;
  const stageH = 0.25;
  const { group: root, surfaceY } = createLowStage(
    stageW,
    stageD,
    stageH,
    "Gambus & Kompangan",
    "Alat Musik Tradisional Melayu",
  );

  // ----- 1. Stand Kayu & Gambus (sisi kiri-tengah panggung) -----
  const gambusAnchor = new THREE.Group();
  gambusAnchor.position.set(-0.26, surfaceY, -0.04);

  // Stand kayu penyangga gambus
  addBox(gambusAnchor, 0.34, 0.024, 0.32, 0, 0.012, 0, DM.wood);
  addBox(gambusAnchor, 0.36, 0.008, 0.34, 0, 0.004, 0, DM.gold, false);
  for (const sx of [-0.11, 0.11]) {
    const leg = addBox(gambusAnchor, 0.026, 0.62, 0.03, sx, 0.31, -0.08, DM.wood);
    leg.rotation.x = -0.18;
    // kait penyangga bawah
    addBox(gambusAnchor, 0.026, 0.026, 0.12, sx, 0.09, 0.08, DM.wood);
    addBox(gambusAnchor, 0.028, 0.045, 0.022, sx, 0.11, 0.13, DM.gold, false);
  }
  addBox(gambusAnchor, 0.24, 0.024, 0.028, 0, 0.56, -0.12, DM.gold, false);

  // Instrumen Gambus bersandar miring
  const gambus = new THREE.Group();
  gambus.position.set(0, 0.12, 0.06);
  gambus.rotation.x = -0.22; // bersandar ke belakang pada stand
  gambus.rotation.y = 0.14; // sedikit menyerong menghadap pengunjung

  // Badan resonansi lonjong cembung (LatheGeometry dipipihkan di Z)
  const bodyProf = [
    [0.0, 0.0],
    [0.085, 0.02],
    [0.145, 0.085],
    [0.175, 0.17],
    [0.172, 0.26],
    [0.142, 0.36],
    [0.096, 0.46],
    [0.056, 0.54],
    [0.036, 0.59],
    [0.0, 0.6],
  ].map(([r, y]) => new V2(r, y));
  const bodyMesh = new THREE.Mesh(
    new THREE.LatheGeometry(bodyProf, 28),
    DM.woodWarm,
  );
  bodyMesh.scale.set(1.0, 1.0, 0.62);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  gambus.add(bodyMesh);

  // Papan suara (soundboard) depan berwarna kayu lebih hangat + rosette emas
  const topBoard = new THREE.Mesh(
    new THREE.CircleGeometry(0.155, 28),
    DM.soundboard,
  );
  topBoard.scale.set(0.96, 1.55, 1);
  topBoard.position.set(0, 0.25, 0.095);
  gambus.add(topBoard);

  // Lubang suara (soundhole) & bingkai rosette emas
  const hole = new THREE.Mesh(
    new THREE.CircleGeometry(0.042, 24),
    std({ color: "#190c06", roughness: 1 }),
  );
  hole.position.set(0, 0.3, 0.098);
  gambus.add(hole);
  const rosette = new THREE.Mesh(
    new THREE.TorusGeometry(0.046, 0.005, 10, 24),
    DM.gold,
  );
  rosette.position.set(0, 0.3, 0.099);
  gambus.add(rosette);

  // Bridge (penahan senar bawah)
  addBox(gambus, 0.11, 0.018, 0.018, 0, 0.14, 0.104, DM.wood);
  addBox(gambus, 0.115, 0.006, 0.012, 0, 0.145, 0.111, DM.gold, false);

  // Leher panjang (neck) & papan jari (fingerboard)
  const neckLen = 0.42;
  const neckY0 = 0.57;
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.036, neckLen, 16),
    DM.woodWarm,
  );
  neck.scale.set(1.0, 1.0, 0.68);
  neck.position.set(0, neckY0 + neckLen / 2, 0.025);
  neck.castShadow = true;
  gambus.add(neck);

  // Papan jari gelap di depan leher
  addBox(gambus, 0.048, neckLen + 0.06, 0.01, 0, neckY0 + neckLen / 2 - 0.02, 0.046, DM.wood, false);
  // Nut emas di puncak papan jari
  addBox(gambus, 0.052, 0.01, 0.014, 0, neckY0 + neckLen, 0.048, DM.gold, false);

  // Pegbox melengkung khas gambus (melengkung ke belakang seperti sabit)
  const pegCurve = new THREE.CatmullRomCurve3([
    new V3(0, neckY0 + neckLen, 0.03),
    new V3(0, neckY0 + neckLen + 0.075, -0.015),
    new V3(0, neckY0 + neckLen + 0.12, -0.09),
    new V3(0, neckY0 + neckLen + 0.11, -0.155),
  ]);
  const pegbox = new THREE.Mesh(
    new THREE.TubeGeometry(pegCurve, 18, 0.018, 12, false),
    DM.wood,
  );
  pegbox.castShadow = true;
  gambus.add(pegbox);

  // Ujung hiasan pegbox emas
  const pegFinial = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), DM.gold);
  pegFinial.position.set(0, neckY0 + neckLen + 0.11, -0.155);
  gambus.add(pegFinial);

  // Pasak penyetem (tuning pegs) di kiri & kanan pegbox
  for (let i = 0; i < 3; i++) {
    const t = 0.25 + i * 0.25;
    const pt = pegCurve.getPoint(t);
    for (const s of [-1, 1]) {
      const peg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.005, 0.004, 0.07, 8),
        DM.gold,
      );
      peg.rotation.z = Math.PI / 2;
      peg.position.set(s * 0.032, pt.y, pt.z);
      gambus.add(peg);
    }
  }

  // 6 Dawai tipis berwarna emas membentang dari bridge ke nut
  const strStartY = 0.145;
  const strEndY = neckY0 + neckLen;
  const strLen = strEndY - strStartY;
  for (let i = 0; i < 6; i++) {
    const f = (i - 2.5) / 2.5;
    const xBot = f * 0.032;
    const xTop = f * 0.017;
    const dx = xTop - xBot;
    const dz = 0.052 - 0.112;
    const len = Math.hypot(dx, strLen, dz);
    const str = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0017, 0.0017, len, 6),
      DM.gold,
    );
    str.position.set((xBot + xTop) / 2, (strStartY + strEndY) / 2, (0.112 + 0.052) / 2);
    str.rotation.z = -Math.atan2(dx, strLen);
    str.rotation.x = Math.atan2(dz, strLen);
    gambus.add(str);
  }

  gambusAnchor.add(gambus);
  root.add(gambusAnchor);

  // ----- 2. Dua Buah Kompangan bersandar di samping gambus -----
  function buildKompangan(radius, depth) {
    const k = new THREE.Group();

    // Bingkai silinder kayu cokelat
    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 0.92, depth, 32, 1, true),
      DM.woodWarm,
    );
    rim.rotation.x = Math.PI / 2;
    rim.castShadow = true;
    rim.receiveShadow = true;
    k.add(rim);

    // Dinding bagian dalam bingkai & bibir belakang
    const backRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.92, 0.009, 10, 32),
      DM.wood,
    );
    backRing.position.z = -depth / 2;
    k.add(backRing);

    // Permukaan kulit krem di sisi depan
    const skin = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.99, 32),
      DM.drumSkin,
    );
    skin.position.z = depth / 2 + 0.001;
    skin.receiveShadow = true;
    k.add(skin);

    // Pita tepi beludru/merah & cincin tepi
    const tape = new THREE.Mesh(
      new THREE.CylinderGeometry(radius + 0.002, radius + 0.001, 0.022, 32, 1, true),
      DM.velvet,
    );
    tape.rotation.x = Math.PI / 2;
    tape.position.z = depth / 2 - 0.011;
    k.add(tape);

    // Paku-paku kuningan kecil melingkar di sekeliling bingkai
    const tackGeo = new THREE.SphereGeometry(0.0055, 8, 6);
    const tackCount = 16;
    for (let i = 0; i < tackCount; i++) {
      const a = (i / tackCount) * Math.PI * 2;
      const tack = new THREE.Mesh(tackGeo, DM.brass);
      tack.position.set(
        Math.cos(a) * (radius + 0.002),
        Math.sin(a) * (radius + 0.002),
        depth / 2 - 0.012,
      );
      k.add(tack);
    }

    return k;
  }

  // Stand penyangga kecil belakang untuk kedua kompangan
  addBox(root, 0.54, 0.022, 0.24, 0.34, surfaceY + 0.011, -0.05, DM.wood);
  addBox(root, 0.56, 0.008, 0.26, 0.34, surfaceY + 0.004, -0.05, DM.gold, false);
  for (const cx of [0.22, 0.46]) {
    const prop = addBox(root, 0.024, 0.28, 0.024, cx, surfaceY + 0.14, -0.1, DM.wood);
    prop.rotation.x = -0.25;
  }

  // Kompangan 1 (sedikit lebih besar, di tengah-kanan)
  const komp1 = buildKompangan(0.185, 0.082);
  komp1.position.set(0.22, surfaceY + 0.195, -0.03);
  komp1.rotation.set(-0.24, -0.18, 0);
  root.add(komp1);

  // Kompangan 2 (sedikit lebih kecil, di kanan depan agak menyerong)
  const komp2 = buildKompangan(0.16, 0.074);
  komp2.position.set(0.47, surfaceY + 0.17, 0.07);
  komp2.rotation.set(-0.22, -0.35, 0);
  root.add(komp2);

  // Pencahayaan lembut di atas panggung alat musik agar detail kayu & dawai jelas
  const musicLight = new THREE.PointLight("#ffe8c4", 3.4, 4.2, 2);
  musicLight.position.set(0, 1.55, 0.38);
  root.add(musicLight);

  return {
    group: root,
    worldHalfX: (stageD + 0.12) / 2,
    worldHalfZ: (stageW + 0.08) / 2,
    colliderH: 1.65,
  };
}

// ---------- Display Tinggi 2 (Sisi Kanan Belakang-Tengah): Pakaian Adat Melayu Riau ----------
function buildPakaianAdat() {
  const stageW = 1.2;
  const stageD = 0.84;
  const stageH = 0.25;
  const caseH = 1.7;
  const caseW = stageW - 0.06;
  const caseD = stageD - 0.06;

  const { group: root, surfaceY } = createLowStage(
    stageW,
    stageD,
    stageH,
    "Baju Kurung & Tanjak",
    "Busana Adat Melayu Riau",
  );

  // ----- 1. Vitrine Kaca Tinggi (~1.7m) berbingkai sudut emas tipis -----
  const glassT = 0.008;
  const caseY0 = stageH + 0.008;
  const caseYc = caseY0 + caseH / 2;

  const addGlassPane = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), DM.glass);
    m.position.set(x, y, z);
    m.castShadow = false;
    m.receiveShadow = false;
    root.add(m);
  };
  addGlassPane(caseW, caseH, glassT, 0, caseYc, caseD / 2);
  addGlassPane(caseW, caseH, glassT, 0, caseYc, -caseD / 2);
  addGlassPane(glassT, caseH, caseD, -caseW / 2, caseYc, 0);
  addGlassPane(glassT, caseH, caseD, caseW / 2, caseYc, 0);
  addGlassPane(caseW, glassT, caseD, 0, caseY0 + caseH, 0);

  // Bingkai lis emas tipis pada 4 sudut vertikal + rusuk bawah & atas
  const trimT = 0.018;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(
        root,
        trimT,
        caseH + 0.012,
        trimT,
        (sx * caseW) / 2,
        caseYc,
        (sz * caseD) / 2,
        DM.gold,
        false,
      );
    }
  }
  for (const y of [caseY0 + 0.008, caseY0 + caseH + 0.005]) {
    for (const sz of [-1, 1]) {
      addBox(root, caseW + trimT, trimT, trimT, 0, y, (sz * caseD) / 2, DM.gold, false);
    }
    for (const sx of [-1, 1]) {
      addBox(root, trimT, trimT, caseD + trimT, (sx * caseW) / 2, y, 0, DM.gold, false);
    }
  }

  // Strip LED di langit-langit vitrine tinggi
  addBox(root, caseW * 0.58, 0.012, 0.03, 0, caseY0 + caseH - 0.012, 0.06, DM.led, false);

  // ----- 2. Manekin Busana Adat Melayu Riau -----
  const m = new THREE.Group();
  m.position.set(0, surfaceY, -0.02);

  // Alas & tiang penyangga logam
  const basePlate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.2, 0.022, 24),
    DM.gold,
  );
  basePlate.position.y = 0.011;
  basePlate.castShadow = true;
  m.add(basePlate);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, 0.68, 16),
    DM.steel,
  );
  pole.position.y = 0.35;
  pole.castShadow = true;
  m.add(pole);

  // Cincin penyambung emas di bawah torso
  const poleCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.036, 0.03, 0.03, 16),
    DM.gold,
  );
  poleCollar.position.y = 0.66;
  m.add(poleCollar);

  // Baju Kurung Teluk Belanga (hijau zamrud dengan sulaman/lis emas)
  const torsoProf = [
    [0.0, 0.65],
    [0.195, 0.65], // keliman bawah baju kurung
    [0.182, 0.78],
    [0.158, 0.94], // pinggang
    [0.172, 1.08], // dada
    [0.205, 1.19], // bahu lebar
    [0.12, 1.245], // pangkal bahu ke leher
    [0.068, 1.26], // kerah Teluk Belanga
    [0.0, 1.26],
  ].map(([r, y]) => new V2(r, y));
  const torso = new THREE.Mesh(
    new THREE.LatheGeometry(torsoProf, 32),
    DM.emeraldCloth,
  );
  torso.scale.set(1.08, 1.0, 0.66);
  torso.castShadow = true;
  torso.receiveShadow = true;
  m.add(torso);

  // Lis emas keliman bawah baju kurung
  const hemGold = new THREE.Mesh(
    new THREE.CylinderGeometry(0.197, 0.2, 0.024, 32, 1, true),
    DM.gold,
  );
  hemGold.scale.set(1.08, 1.0, 0.66);
  hemGold.position.y = 0.662;
  m.add(hemGold);

  // Kerah Teluk Belanga (cincin kerah emas + belahan dada pendek & kancing butang emas)
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.072, 0.011, 10, 24),
    DM.gold,
  );
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(1.0, 0.82, 1.0);
  collar.position.set(0, 1.255, 0.005);
  m.add(collar);

  addBox(m, 0.018, 0.13, 0.01, 0, 1.18, 0.118, DM.gold, false);
  const button = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), DM.gold);
  button.position.set(0, 1.235, 0.124);
  m.add(button);

  // Dua lengan panjang Baju Kurung + manset emas
  for (const s of [-1, 1]) {
    const sleeveCurve = new THREE.CatmullRomCurve3([
      new V3(s * 0.195, 1.19, 0.0),
      new V3(s * 0.265, 1.07, 0.015),
      new V3(s * 0.275, 0.88, 0.03),
      new V3(s * 0.255, 0.72, 0.045),
    ]);
    const sleeve = new THREE.Mesh(
      new THREE.TubeGeometry(sleeveCurve, 18, 0.052, 16, false),
      DM.emeraldCloth,
    );
    sleeve.castShadow = true;
    m.add(sleeve);

    // Manset emas di ujung lengan
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.053, 0.055, 0.026, 16),
      DM.gold,
    );
    cuff.position.set(s * 0.255, 0.725, 0.045);
    cuff.rotation.z = s * 0.12;
    m.add(cuff);
  }

  // Kain Samping Songket merah marun bermotif emas di pinggang–paha
  const samping = new THREE.Mesh(
    new THREE.CylinderGeometry(0.168, 0.212, 0.36, 32, 1, false),
    songketMat,
  );
  samping.scale.set(1.08, 1.0, 0.68);
  samping.position.y = 0.82;
  samping.castShadow = true;
  samping.receiveShadow = true;
  m.add(samping);

  // Tepi bawah & ikat pinggang (pending) emas pada kain samping
  const sampingHem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.211, 0.214, 0.024, 32, 1, true),
    DM.gold,
  );
  sampingHem.scale.set(1.08, 1.0, 0.68);
  sampingHem.position.y = 0.652;
  m.add(sampingHem);

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.172, 0.032, 32, 1, true),
    DM.gold,
  );
  belt.scale.set(1.08, 1.0, 0.68);
  belt.position.y = 0.99;
  m.add(belt);

  // Gesper / pending Melayu di depan pinggang
  const pending = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.012, 8),
    DM.gold,
  );
  pending.rotation.x = Math.PI / 2;
  pending.scale.set(1.35, 0.85, 1.0);
  pending.position.set(0, 0.99, 0.118);
  m.add(pending);

  // Leher & Kepala Manekin
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.06, 0.095, 20),
    DM.mannequin,
  );
  neck.position.y = 1.3;
  m.add(neck);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 24, 18),
    DM.mannequin,
  );
  head.scale.set(0.88, 1.12, 0.96);
  head.position.y = 1.435;
  head.castShadow = true;
  m.add(head);

  // Tanjak Melayu (lipatan geometri bersudut khas destar Melayu berbahan songket senada)
  const tanjak = new THREE.Group();
  tanjak.position.set(0, 1.485, 0.0);

  // Lingkaran dasar ikat kepala tanjak
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(0.104, 0.098, 0.068, 24),
    songketMat,
  );
  band.rotation.x = -0.08;
  band.castShadow = true;
  tanjak.add(band);

  // Lis emas pada tepi bawah tanjak
  const bandRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.006, 8, 24),
    DM.gold,
  );
  bandRim.rotation.x = Math.PI / 2 - 0.08;
  bandRim.position.y = -0.032;
  tanjak.add(bandRim);

  // Lipatan utama bersudut menjulang ke kanan-atas (gaya Dendam Tak Sudah / Elang Menyongsong Angin)
  const foldShape = new THREE.Shape([
    new V2(-0.11, -0.02),
    new V2(0.08, -0.02),
    new V2(0.155, 0.075),
    new V2(0.065, 0.155),
    new V2(-0.04, 0.095),
  ]);
  const foldGeo = new THREE.ExtrudeGeometry(foldShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  foldGeo.translate(0, 0, -0.009);
  const frontFold = new THREE.Mesh(foldGeo, songketMat);
  frontFold.position.set(0.01, 0.02, 0.068);
  frontFold.rotation.set(-0.18, -0.14, -0.06);
  frontFold.castShadow = true;
  tanjak.add(frontFold);

  // Lipatan lapis kedua (sayap belakang miring berlawanan untuk siluet destar 3D)
  const backFoldShape = new THREE.Shape([
    new V2(-0.11, -0.01),
    new V2(0.09, -0.01),
    new V2(0.03, 0.125),
    new V2(-0.125, 0.085),
  ]);
  const backFoldGeo = new THREE.ExtrudeGeometry(backFoldShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  const backFold = new THREE.Mesh(backFoldGeo, songketMat);
  backFold.position.set(-0.01, 0.018, 0.015);
  backFold.rotation.set(-0.06, 0.22, 0.08);
  backFold.castShadow = true;
  tanjak.add(backFold);

  // Kerongsang / bros emas kecil di lipatan depan tanjak
  const brooch = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.016, 0),
    DM.gold,
  );
  brooch.scale.set(1.0, 1.2, 0.45);
  brooch.position.set(0.025, 0.035, 0.086);
  tanjak.add(brooch);

  m.add(tanjak);
  root.add(m);

  // Pencahayaan lembut di dalam kaca tinggi (atas + depan) agar detail kain & tanjak jelas
  const topLight = new THREE.PointLight("#fff0d4", 3.6, 3.8, 2);
  topLight.position.set(0, caseY0 + caseH - 0.07, 0.12);
  root.add(topLight);

  const frontFill = new THREE.PointLight("#ffebd0", 1.8, 2.8, 2);
  frontFill.position.set(0, 1.15, 0.26);
  root.add(frontFill);

  return {
    group: root,
    worldHalfX: (stageD + 0.12) / 2,
    worldHalfZ: (stageW + 0.08) / 2,
    colliderH: stageH + caseH + 0.04,
  };
}

// ---------- Penempatan Simetris & Integrasi ----------
const DISPLAY_CONFIGS = [
  {
    id: "tepak-sirih",
    name: "Tepak Sirih",
    title: "Tepak Sirih Melayu",
    category: "Perlengkapan Adat Penyambutan",
    subtitle: "Adat Penyambutan Melayu Riau",
    description:
      "Tepak sirih merupakan wadah adat berisi sirih, pinang, kapur, gambir, dan tembakau yang wajib disuguhkan dalam upacara penyambutan tamu, peminangan, maupun musyawarah adat. Dalam falsafah Melayu Riau, menyuguhkan tepak sirih melambangkan ketulusan hati, penghormatan, serta keterbukaan tuan rumah untuk menjalin silaturahmi.",
    x: -3.0,
    z: 0.7,
    rotY: Math.PI / 2, // sisi kiri, menghadap +X (karpet tengah)
    buildArtifact: buildTepakSirih,
  },
  {
    id: "keris-melayu",
    name: "Keris Melayu",
    title: "Keris Melayu",
    category: "Senjata Tradisional Kebesaran",
    subtitle: "Pusaka Kebesaran Riau",
    description:
      "Keris Melayu dengan bilah berluk, ganjar berlapis emas, dan hulu menekuk bukan sekadar senjata tikam, melainkan lambang kedaulatan, kehormatan, dan marwah pemiliknya. Di lingkungan Kesultanan dan adat Melayu Riau, keris disematkan pada busana kebesaran sebagai simbol keberanian yang tetap menjunjung kebijaksanaan.",
    x: -3.0,
    z: -3.1,
    rotY: Math.PI / 2, // sisi kiri, menghadap +X (karpet tengah)
    buildArtifact: buildKerisMelayu,
  },
  {
    id: "cerana-kendi",
    name: "Cerana & Kendi",
    title: "Cerana & Kendi Kuningan",
    category: "Perangkat Jamuan Upacara",
    subtitle: "Perkakas Kuningan Istana",
    description:
      "Cerana berkaki tinggi dan kendi air berbahan kuningan merupakan perangkat jamuan kehormatan yang digunakan dalam upacara adat istana maupun majelis tepuk tepung tawar. Kilau kuningan di atas kain songket melambangkan kemuliaan, kesucian niat, serta tata krama Melayu dalam memuliakan para tamu agung.",
    x: 3.0,
    z: 0.7,
    rotY: -Math.PI / 2, // sisi kanan, menghadap -X (karpet tengah)
    buildArtifact: buildCeranaKendi,
  },
  {
    id: "gurindam-dua-belas",
    name: "Gurindam Dua Belas",
    title: "Manuskrip Gurindam Dua Belas",
    category: "Karya Sastra Klasik Riau",
    subtitle: "Karya Raja Ali Haji, 1847",
    description:
      "Digubah oleh sastrawan sekaligus Pahlawan Nasional Raja Ali Haji di Pulau Penyengat pada tahun 1847, Gurindam Dua Belas terdiri atas dua belas pasal nasihat kehidupan. Manuskrip ini menjadi pedoman moral, etika kepemimpinan, dan pegangan budi pekerti yang mendasari jati diri masyarakat Melayu Riau.",
    x: 3.0,
    z: -3.1,
    rotY: -Math.PI / 2, // sisi kanan, menghadap -X (karpet tengah)
    buildArtifact: buildManuskripGurindam,
  },
];

// 2 Display Tinggi di belakang masing-masing pasangan meja (Z tepat di tengah +0.7 & -3.1 -> -1.2)
const TALL_DISPLAY_CONFIGS = [
  {
    id: "gambus-kompangan",
    name: "Gambus & Kompangan",
    title: "Gambus & Kompangan",
    category: "Alat Musik Tradisional Melayu",
    subtitle: "Alat Musik Tradisional Melayu",
    description:
      "Gambus berdawai dan kompangan berpukul kulit merupakan perpaduan instrumen utama pengiring tari zapin, syair, serta arak-arakan pengantin Melayu Riau. Alunan petikan gambus yang lembut berpadu dengan tabuhan ritmis kompangan mencerminkan harmoni, kegembiraan kolektif, dan nilai religius dalam seni Melayu.",
    x: -8.6,
    z: -1.2,
    rotY: Math.PI / 2, // sisi kiri, menghadap +X (karpet tengah)
    build: buildGambusAndKompangan,
  },
  {
    id: "baju-kurung-tanjak",
    name: "Baju Kurung & Tanjak",
    title: "Baju Kurung Teluk Belanga & Tanjak",
    category: "Pakaian Adat Melayu Riau",
    subtitle: "Busana Adat Melayu Riau",
    description:
      "Baju Kurung Teluk Belanga berpadu Kain Samping Songket dan Tanjak merupakan busana kebesaran adat Melayu Riau yang sarat makna simbolis. Potongan longgar yang santun mencerminkan adat bersendi syarak, sementara lipatan tanjak yang tegak melambangkan kewibawaan, kepatuhan pada adat, dan ketinggian marwah.",
    x: 8.6,
    z: -1.2,
    rotY: -Math.PI / 2, // sisi kanan, menghadap -X (karpet tengah)
    build: buildPakaianAdat,
  },
];

// Daftar objek & metadata 6 pameran untuk proximity trigger dan raycaster klik
const MUSEUM_EXHIBITS = [];

function tagExhibit(object, id) {
  object.traverse((child) => {
    child.userData.exhibitId = id;
  });
}

function createMuseumDisplays({ floorY = 2.4 } = {}) {
  const root = new THREE.Group();
  root.name = "MuseumDisplays";
  MUSEUM_EXHIBITS.length = 0;

  // Karena meja diputar ±90° (rotY = ±Math.PI / 2):
  // sumbu Z lokal (kedalaman TABLE_D) menjadi sumbu X dunia,
  // dan sumbu X lokal (lebar TABLE_W) menjadi sumbu Z dunia.
  const halfWorldX = (TABLE_D + 0.1) / 2;
  const halfWorldZ = (TABLE_W + 0.08) / 2;

  for (const cfg of DISPLAY_CONFIGS) {
    const pedestal = createPedestal(cfg.name, cfg.subtitle);
    const artifact = cfg.buildArtifact();
    artifact.position.y = SURFACE_Y;
    pedestal.add(artifact);

    pedestal.position.set(cfg.x, floorY, cfg.z);
    pedestal.rotation.y = cfg.rotY;
    tagExhibit(pedestal, cfg.id);
    root.add(pedestal);

    MUSEUM_EXHIBITS.push({
      id: cfg.id,
      title: cfg.title,
      category: cfg.category,
      description: cfg.description,
      x: cfg.x,
      y: floorY,
      z: cfg.z,
      object: pedestal,
    });

    // Daftarkan bounding box meja + vitrine ke colliders (dipakai oleh src/player.js)
    block(
      cfg.x - halfWorldX,
      cfg.x + halfWorldX,
      floorY,
      floorY + TOTAL_H,
      cfg.z - halfWorldZ,
      cfg.z + halfWorldZ,
    );
  }

  for (const cfg of TALL_DISPLAY_CONFIGS) {
    const { group, worldHalfX, worldHalfZ, colliderH } = cfg.build();
    group.position.set(cfg.x, floorY, cfg.z);
    group.rotation.y = cfg.rotY;
    tagExhibit(group, cfg.id);
    root.add(group);

    MUSEUM_EXHIBITS.push({
      id: cfg.id,
      title: cfg.title,
      category: cfg.category,
      description: cfg.description,
      x: cfg.x,
      y: floorY,
      z: cfg.z,
      object: group,
    });

    // Daftarkan bounding box panggung + artefak/vitrine ke colliders (dipakai oleh src/player.js)
    block(
      cfg.x - worldHalfX,
      cfg.x + worldHalfX,
      floorY,
      floorY + colliderH,
      cfg.z - worldHalfZ,
      cfg.z + worldHalfZ,
    );
  }

  scene.add(root);
  return root;
}

export { DISPLAY_CONFIGS, MUSEUM_EXHIBITS, TALL_DISPLAY_CONFIGS, createMuseumDisplays };
