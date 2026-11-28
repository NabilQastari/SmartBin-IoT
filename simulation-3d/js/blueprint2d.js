import { computeSpecs } from './dimensions.js';

/**
 * Menghasilkan Blueprint 2D SVG Pola Potong Karton Maket + Cutting List
 */
export function renderBlueprint2D(cfg, svgContainer, tableBody, summaryEl, subtitleEl) {
  const s = computeSpecs(cfg);

  subtitleEl.textContent =
    `Dimensi ${s.W} × ${s.D} × ${s.H} cm · Tebal karton ${(s.t * 10).toFixed(1)} mm · Ruang alat 1/3 (${s.bayDepth} cm) · Tutup ayun 2/3 (${s.flapDepth} cm)`;

  tableBody.innerHTML = '';
  for (const p of s.parts) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${p.code}</strong></td>
      <td>${p.name}</td>
      <td style="font-family:'IBM Plex Mono',Consolas,monospace;font-variant-numeric:tabular-nums;">${p.w} × ${p.h}</td>
      <td style="text-align:center;font-family:'IBM Plex Mono',Consolas,monospace;">${p.qty}</td>
      <td>${p.note}</td>
    `;
    tableBody.appendChild(tr);
  }

  const areaM2 = (s.totalAreaCm2 / 10000).toFixed(2);
  const a2Area = 42 * 59.4;
  const sheetsForOne = Math.ceil((s.totalAreaCm2 * 1.15) / a2Area);
  summaryEl.innerHTML = `
    <strong>Estimasi kebutuhan bahan karton maket</strong><br/>
    Luas total per 1 tempat sampah: <strong>${s.totalAreaCm2.toLocaleString('id-ID')} cm² (${areaM2} m²)</strong>.
    Untuk 1 tempat sampah siapkan minimal <strong>${sheetsForOne} lembar karton A2 (42 × 59.4 cm)</strong> atau 1 lembar plano (60 × 90 cm); untuk 2 tempat sampah (Bin A dan Bin B) siapkan <strong>2 lembar plano (60 × 90 cm)</strong> tebal 2 sampai 3 mm.
  `;

  const sc = 7;
  const pad = 28;
  const row1Y = 40;
  const row2Y = row1Y + s.H * sc + 75;

  const rects = [
    { code: 'P2', title: 'Dinding Depan', x: pad, y: row1Y, w: s.W, h: s.H, holes: 'hand' },
    { code: 'P3', title: 'Dinding Belakang', x: pad + (s.W + 4) * sc, y: row1Y, w: s.W, h: s.H, holes: 'usb' },
    { code: 'P4a', title: 'Samping Kiri', x: pad + (s.W * 2 + 8) * sc, y: row1Y, w: s.sideWidth, h: s.H },
    { code: 'P4b', title: 'Samping Kanan', x: pad + (s.W * 2 + s.sideWidth + 12) * sc, y: row1Y, w: s.sideWidth, h: s.H },

    { code: 'P1', title: 'Alas Bawah', x: pad, y: row2Y, w: s.W, h: s.D },
    { code: 'P9', title: 'Tutup Ayun 2/3', x: pad + (s.W + 4) * sc, y: row2Y, w: s.W, h: s.flapDepth, hinge: true },
    { code: 'P5', title: 'Lantai Alat 1/3', x: pad + (s.W * 2 + 8) * sc, y: row2Y, w: s.W, h: s.bayDepth, holes: 'level' },
    { code: 'P6', title: 'Atap Alat 1/3', x: pad + (s.W * 2 + 8) * sc, y: row2Y + (s.bayDepth + 4.5) * sc, w: s.W, h: s.bayDepth, holes: 'leds' },
    { code: 'P7a', title: 'Sekat Alat Depan', x: pad + (s.W * 3 + 12) * sc, y: row2Y, w: s.W, h: s.bayH },
    { code: 'P7b', title: 'Sekat Alat Blkg', x: pad + (s.W * 3 + 12) * sc, y: row2Y + (s.bayH + 3.8) * sc, w: s.W, h: s.bayH },
    { code: 'P8 (×2)', title: 'Samping Alat', x: pad + (s.W * 3 + 12) * sc, y: row2Y + (s.bayH * 2 + 7.6) * sc, w: s.baySideW, h: s.bayH },
  ];

  const totalSvgW = pad * 2 + (s.W * 4 + 16) * sc;
  const totalSvgH = row2Y + Math.max(s.D, s.bayH * 3 + 10) * sc + 45;

  let shapesSvg = '';
  for (const r of rects) {
    const rw = r.w * sc;
    const rh = r.h * sc;
    shapesSvg += `
      <g>
        <rect x="${r.x}" y="${r.y}" width="${rw}" height="${rh}"
              fill="rgba(56,189,248,0.08)" stroke="#38bdf8" stroke-width="1.8" />
        <text x="${r.x + rw / 2}" y="${r.y - 8}" text-anchor="middle"
              fill="#f8fafc" font-size="11" font-weight="600" font-family="IBM Plex Sans, Segoe UI, sans-serif">
          ${r.code}: ${r.title}
        </text>
        <text x="${r.x + rw / 2}" y="${r.y + rh + 14}" text-anchor="middle"
              fill="#7dd3fc" font-size="10.5" font-family="IBM Plex Mono, Consolas, monospace">
          ${r.w} × ${r.h} cm
        </text>
    `;

    if (r.holes === 'hand') {
      const cy = r.y + (s.H - s.handSensorY) * sc;
      const cx = r.x + rw / 2;
      shapesSvg += `
        <circle cx="${cx - 1.3 * sc}" cy="${cy}" r="${0.8 * sc}" fill="none" stroke="#facc15" stroke-width="1.4" stroke-dasharray="3,2"/>
        <circle cx="${cx + 1.3 * sc}" cy="${cy}" r="${0.8 * sc}" fill="none" stroke="#facc15" stroke-width="1.4" stroke-dasharray="3,2"/>
        <text x="${cx}" y="${cy + 18}" text-anchor="middle" fill="#fde047" font-size="9" font-family="IBM Plex Mono, Consolas">HC-SR04 (2×Ø1.6cm)</text>
      `;
    } else if (r.holes === 'level') {
      const cy = r.y + rh / 2;
      const cx = r.x + rw / 2;
      shapesSvg += `
        <circle cx="${cx - 1.3 * sc}" cy="${cy}" r="${0.8 * sc}" fill="none" stroke="#facc15" stroke-width="1.4" stroke-dasharray="3,2"/>
        <circle cx="${cx + 1.3 * sc}" cy="${cy}" r="${0.8 * sc}" fill="none" stroke="#facc15" stroke-width="1.4" stroke-dasharray="3,2"/>
        <text x="${cx}" y="${cy + 16}" text-anchor="middle" fill="#fde047" font-size="8.5" font-family="IBM Plex Mono, Consolas">Lubang US Level</text>
      `;
    } else if (r.holes === 'leds') {
      const cy = r.y + rh * 0.55;
      const cx = r.x + rw / 2;
      shapesSvg += `
        <circle cx="${cx - 3.2 * sc}" cy="${cy}" r="${0.3 * sc}" fill="#4cc38a" />
        <circle cx="${cx - 1.6 * sc}" cy="${cy}" r="${0.3 * sc}" fill="#e5b84b" />
        <circle cx="${cx}" cy="${cy}" r="${0.3 * sc}" fill="#f27474" />
        <circle cx="${cx + 2.4 * sc}" cy="${cy}" r="${0.6 * sc}" fill="none" stroke="#f27474" stroke-width="1.4" />
        <text x="${cx}" y="${cy + 14}" text-anchor="middle" fill="#cbd5e1" font-size="8.5" font-family="IBM Plex Mono, Consolas">3×LED + Buzzer</text>
      `;
    } else if (r.holes === 'usb') {
      const cx = r.x + rw * 0.25;
      const cy = r.y + 18;
      shapesSvg += `
        <circle cx="${cx}" cy="${cy}" r="${0.5 * sc}" fill="none" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="2,2"/>
        <text x="${cx + 28}" y="${cy + 3}" fill="#94a3b8" font-size="8.5" font-family="IBM Plex Mono, Consolas">Kabel 5V</text>
      `;
    }

    if (r.hinge) {
      shapesSvg += `
        <line x1="${r.x}" y1="${r.y + 3}" x2="${r.x + rw}" y2="${r.y + 3}" stroke="#2dd4bf" stroke-width="2.5" stroke-dasharray="6,3"/>
        <text x="${r.x + rw / 2}" y="${r.y + 16}" text-anchor="middle" fill="#2dd4bf" font-size="9" font-family="IBM Plex Mono, Consolas">SISI ENGSEL</text>
      `;
    }

    shapesSvg += `</g>`;
  }

  svgContainer.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalSvgW} ${totalSvgH}" width="${totalSvgW}" height="${totalSvgH}" role="img" aria-label="Pola potong karton maket dua dimensi">
      <defs>
        <pattern id="bpGrid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.12)" stroke-width="0.8"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="#0a192f" />
      <rect width="100%" height="100%" fill="url(#bpGrid)" />
      ${shapesSvg}
    </svg>
  `;
}
