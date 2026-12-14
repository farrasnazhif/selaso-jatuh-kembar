import { CH, FH, HX, HZ0, HZ1, VH } from "./house.js";

// Camera presets for the view switcher: [position, orbit target]
const VIEWS = {
  depan: [[0, 7.5, 40], [0, 6, 0]],
  samping: [[44, 8, 4], [0, 6, 0]],
  belakang: [[-6, 10, -44], [0, 6, 0]],
  dalam: [[0, 4.6, 5.2], [0, 4.2, -6]],
};

// Bagian rumah yang bisa dipilih dari daftar atau diklik pada model.
const PARTS = [
  {
    id: "atap",
    label: "Atap & Selembayung",
    eyebrow: "Atap",
    title: "Atap bertingkat & selembayung",
    desc: "Atap disusun bertingkat: lapisan bawah menaungi kedua selasar, lapisan tengah menutup balai, dan atap pelana utama berada di puncak. Ujung bubungan dihiasi selembayung, ornamen bersilang yang dimaknai sebagai mahkota rumah.",
    cam: [[22, 20, 30], [0, 10, 0]],
  },
  {
    id: "selaso",
    label: "Selaso Kembar",
    eyebrow: "Selasar",
    title: "Selasar kembar yang “jatuh”",
    desc: "Selaso berarti selasar. Rumah ini punya sepasang selasar (kembar) di kiri dan kanan yang lantainya lebih rendah (jatuh) dari lantai balai. Di model, selisihnya 40 cm. Selasar menjadi tempat duduk tamu sesuai kedudukannya.",
    cam: [[-26, 6, 18], [-11, 3, 4]],
  },
  {
    id: "balai",
    label: "Balai & Dinding",
    eyebrow: "Ruang utama",
    title: "Balai musyawarah",
    desc: "Ruang tengah untuk musyawarah dan upacara adat. Dinding papan dilengkapi jendela berkisi dan lubang angin berukir di bagian atas, sehingga udara dan cahaya masuk. Selaso Jatuh Kembar pada dasarnya balai adat, bukan rumah tinggal.",
    cam: [[16, 7, 24], [0, 5, 3]],
  },
  {
    id: "tangga",
    label: "Tangga & Serambi",
    eyebrow: "Pintu masuk",
    title: "Tangga & serambi depan",
    desc: "Pintu masuk berada tepat di tengah fasad, ditandai serambi beratap pelana kecil dan tangga berpipi lengkung. Letaknya yang simetris membentuk poros dari halaman lurus ke pelaminan.",
    cam: [[6, 4, 26], [0, 2.5, 11]],
  },
  {
    id: "kolong",
    label: "Kolong & Tiang",
    eyebrow: "Struktur",
    title: "Kolong rumah panggung",
    desc: "Bangunan berdiri di atas tiang, ciri rumah panggung Melayu. Kolong menjaga lantai tetap kering dari lembap dan banjir serta memberi sirkulasi udara. Di model, lantai selasar berada 2 m di atas tanah.",
    cam: [[18, 2.2, 22], [4, 1, 8]],
  },
  {
    id: "pelaminan",
    label: "Pelaminan & Koleksi",
    eyebrow: "Ruang dalam",
    title: "Pelaminan & vitrin koleksi",
    desc: "Di ujung balai berdiri pelaminan bertingkat berwarna emas dengan tirai, kanopi, dan payung kebesaran. Di kiri-kanan karpet ada vitrin koleksi; klik vitrinnya untuk membaca keterangan tiap benda.",
    cam: [[0, 4.4, 3], [0, 3.6, -8]],
  },
];

// Map a clicked world point to a part id (null = not part of the house).
// shortcut: region boxes from house.js constants, not per-mesh tags; tag meshes if parts get finer.
function partAt(p) {
  const ax = Math.abs(p.x);
  if (p.y < 0.05) return null;
  if (p.z > 10.1 && ax < 6 && p.y < 7.3) return "tangga";
  const onPlatform = ax <= 13.4 && p.z >= -10.4 && p.z <= 10.4;
  if (onPlatform && p.y < VH - 0.05) return "kolong";
  const inHall = ax <= HX + 0.4 && p.z >= HZ0 - 0.4 && p.z <= HZ1 + 0.4;
  if (inHall && p.y < 11.3)
    return p.z < -5.5 && p.y > FH - 0.1 && p.y < CH ? "pelaminan" : "balai";
  if (p.y >= 5.3 && ax < 15 && p.z > -13 && p.z < 14) return "atap";
  if (onPlatform && p.y < 7.3) return "selaso";
  return null;
}

export { PARTS, VIEWS, partAt };
