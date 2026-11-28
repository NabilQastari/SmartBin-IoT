/**
 * Single Source of Truth untuk seluruh dimensi fisik Smart Waste Bin
 * Satuan: centimeter (cm) -> 1 unit Three.js = 1 cm
 */

export const DEFAULT_CONFIG = {
  width: 20,           // Lebar luar wadah (cm)
  depth: 20,           // Kedalaman/panjang luar wadah (cm)
  height: 30,          // Tinggi badan wadah (cm)
  thickness: 0.3,      // Tebal karton maket (0.3 cm = 3 mm)
  bayRatio: 1 / 3,     // 1/3 bagian belakang tutup untuk elektronik (ESP32, servo, LED, buzzer)
  bayHeight: 5.0,      // Tinggi kotak kompartemen elektronik di atas (cm)
  hingeGap: 0.2,       // Celah engsel antara kompartemen 1/3 dan daun tutup 2/3 (cm)
  sensorOffset: 3.0,   // Blind spot / jarak aman sensor level saat 100% penuh (cm)
  handDistance: 15.0,  // Jarak deteksi sensor tangan (cm)
};

/**
 * Menghitung seluruh ukuran turunan & daftar potongan karton maket
 */
export function computeSpecs(cfg) {
  const W = Number(cfg.width);
  const D = Number(cfg.depth);
  const H = Number(cfg.height);
  const t = Number(cfg.thickness);
  const bayH = Number(cfg.bayHeight);
  const gap = Number(cfg.hingeGap);

  const bayDepth = +(D * cfg.bayRatio).toFixed(2);         // ~6.67 cm
  const flapDepth = +(D - bayDepth - gap).toFixed(2);      // ~13.13 cm
  const sideWidth = +(D - 2 * t).toFixed(2);               // ~19.4 cm
  const baySideW = +(bayDepth - 2 * t).toFixed(2);         // ~6.07 cm
  const innerW = +(W - 2 * t).toFixed(2);
  const innerD = +(D - 2 * t).toFixed(2);
  const volumeLiters = +((innerW * innerD * H) / 1000).toFixed(2);

  // Posisi sensor tangan pada dinding depan (cm dari alas)
  const handSensorY = +(H * 0.76).toFixed(1);              // ~22.8 cm dari dasar

  const parts = [
    {
      code: 'P1',
      name: 'Alas bawah',
      w: W,
      h: D,
      qty: 1,
      note: 'Dasar wadah. Keempat dinding berdiri di atas pinggiran alas ini.',
    },
    {
      code: 'P2',
      name: 'Dinding depan',
      w: W,
      h: H,
      qty: 1,
      note: `Lubang HC-SR04 tangan (2 × Ø1.6 cm, jarak pusat 2.6 cm) di tengah, tinggi ${handSensorY} cm dari bawah.`,
    },
    {
      code: 'P3',
      name: 'Dinding belakang',
      w: W,
      h: H,
      qty: 1,
      note: 'Polos. Opsional lubang Ø1.0 cm di bagian atas untuk kabel daya USB 5V ke ESP32.',
    },
    {
      code: 'P4',
      name: 'Dinding samping (kiri & kanan)',
      w: sideWidth,
      h: H,
      qty: 2,
      note: `Dipasang masuk di antara P2 dan P3 (lebar dikurangi 2 × tebal karton = ${sideWidth} cm).`,
    },
    {
      code: 'P5',
      name: 'Lantai kotak alat (1/3 belakang)',
      w: W,
      h: bayDepth,
      qty: 1,
      note: 'Dipasang tetap di 1/3 belakang atas. Lubang HC-SR04 level (2 × Ø1.6 cm) menghadap ke bawah.',
    },
    {
      code: 'P6',
      name: 'Atap kotak alat (1/3)',
      w: W,
      h: bayDepth,
      qty: 1,
      note: 'Penutup servis (bisa dibuka). Lubang 3 × LED Ø0.5 cm dan 1 × buzzer Ø1.2 cm di tepi depan.',
    },
    {
      code: 'P7',
      name: 'Sekat depan & belakang kotak alat',
      w: W,
      h: bayH,
      qty: 2,
      note: `Tinggi ruang alat ${bayH} cm. Sisi depan diberi celah untuk poros lengan Servo SG90.`,
    },
    {
      code: 'P8',
      name: 'Dinding samping kotak alat (kiri & kanan)',
      w: baySideW,
      h: bayH,
      qty: 2,
      note: 'Menutup sisi kiri dan kanan ruang ESP32, mini breadboard, dan servo.',
    },
    {
      code: 'P9',
      name: 'Daun tutup ayun (2/3 depan)',
      w: W,
      h: flapDepth,
      qty: 1,
      note: `Dibuat ringan untuk Servo SG90. Pasang engsel pita di tepi belakang (celah ${gap} cm dari P7).`,
    },
  ];

  const totalAreaCm2 = parts.reduce((acc, p) => acc + p.w * p.h * p.qty, 0);

  return {
    W,
    D,
    H,
    t,
    bayH,
    gap,
    bayDepth,
    flapDepth,
    sideWidth,
    baySideW,
    innerW,
    innerD,
    volumeLiters,
    handSensorY,
    totalHeight: +(H + t + bayH + 2 * t).toFixed(2),
    parts,
    totalAreaCm2: Math.round(totalAreaCm2),
  };
}

/**
 * Konversi persentase isi (0-100%) ke jarak sensor (cm) dan status LED
 */
export function evaluateFillLevel(percent, heightCm, sensorOffset = 3.0) {
  const clamped = Math.max(0, Math.min(100, percent));
  const usable = Math.max(1, heightCm - sensorOffset);
  const distanceCm = +(heightCm - (clamped / 100) * usable).toFixed(1);

  let status = clamped === 0 ? 'Kosong' : 'Aman';
  let color = 'green';
  let hex = 0x4cc38a;
  if (clamped >= 80) {
    status = 'Penuh';
    color = 'red';
    hex = 0xf27474;
  } else if (clamped >= 50) {
    status = 'Waspada';
    color = 'yellow';
    hex = 0xe5b84b;
  }

  return { percent: clamped, distanceCm, status, color, hex };
}
