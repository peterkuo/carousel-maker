// Custom editorial Carousel Maker app icons (180, 192, 512 PNG, zero dependencies).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}
function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function mixRgb(c1, c2, t) {
  t = clamp01(t);
  return [
    Math.round(lerp(c1[0], c2[0], t)),
    Math.round(lerp(c1[1], c2[1], t)),
    Math.round(lerp(c1[2], c2[2], t))
  ];
}
// Signed distance to a rounded rectangle centered at (cx, cy)
function sdRoundRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  const mx = Math.max(dx, 0);
  const my = Math.max(dy, 0);
  return Math.hypot(mx, my) + Math.min(Math.max(dx, dy), 0) - r;
}

const BG_TOP = [38, 70, 60];     // #26463c studio forest-slate
const BG_BOT = [28, 52, 44];     // deeper forest-slate
const CARD_MAIN = [250, 249, 245]; // #faf9f5 warm ivory
const CARD_DIM = [219, 226, 221];  // muted sage-paper
const INK_LINE = [48, 74, 65];
const SPAN_ACCENT = [204, 108, 74]; // warm terracotta panoramic stripe
const SPAN_LIGHT = [228, 152, 118];

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const inv = 1 / n;
  const aa = 1.2 * inv;
  for (let y = 0; y < n; y++) {
    const py = (y + 0.5) * inv;
    const rowStart = y * (n * 3 + 1);
    data[rowStart] = 0; // filter none
    const bgBase = mixRgb(BG_TOP, BG_BOT, py);
    for (let x = 0; x < n; x++) {
      const px = (x + 0.5) * inv;
      let col = bgBase;

      // Subtle dashed seam guides behind the cards
      if ((Math.abs(px - 0.34) < 0.004 || Math.abs(px - 0.66) < 0.004) && py > 0.14 && py < 0.86) {
        if (Math.floor(py * 28) % 2 === 0) col = mixRgb(col, [255, 255, 255], 0.16);
      }

      // 3 continuous vertical slide frames (4:5 aspect proportion feel)
      const cardH = 0.255;
      const cardW = 0.155;
      const r = 0.035;
      const cLeft = sdRoundRect(px, py, 0.155, 0.50, cardW, cardH, r);
      const cMid = sdRoundRect(px, py, 0.50, 0.50, cardW, cardH, r);
      const cRight = sdRoundRect(px, py, 0.845, 0.50, cardW, cardH, r);

      const dL = clamp01(0.5 - cLeft / aa);
      const dM = clamp01(0.5 - cMid / aa);
      const dR = clamp01(0.5 - cRight / aa);

      if (dL > 0) col = mixRgb(col, CARD_DIM, dL);
      if (dR > 0) col = mixRgb(col, CARD_DIM, dR);
      if (dM > 0) col = mixRgb(col, CARD_MAIN, dM);

      // Subtle editorial header lines on center slide
      if (dM > 0.5) {
        const l1 = sdRoundRect(px, py, 0.48, 0.355, 0.085, 0.017, 0.008);
        const l2 = sdRoundRect(px, py, 0.455, 0.405, 0.06, 0.012, 0.006);
        if (l1 < 0) col = mixRgb(col, INK_LINE, clamp01(0.5 - l1 / aa));
        if (l2 < 0) col = mixRgb(col, [120, 134, 127], clamp01(0.5 - l2 / aa));
      }

      // Signature cross-slide spanning terracotta pill bridging left -> center -> right
      const spanDist = sdRoundRect(px, py, 0.39, 0.605, 0.23, 0.072, 0.036);
      const dSpan = clamp01(0.5 - spanDist / aa);
      if (dSpan > 0) {
        const spanCol = mixRgb(SPAN_ACCENT, SPAN_LIGHT, clamp01((px - 0.16) / 0.46));
        col = mixRgb(col, spanCol, dSpan);
        // Subtle seam notch across the spanning bar at slide boundaries
        const seam = Math.min(Math.abs(px - 0.328), Math.abs(px - 0.672));
        if (seam < 0.009) {
          col = mixRgb(col, [250, 249, 245], clamp01(1 - seam / 0.009) * 0.55);
        }
      }

      // Right card subtle mini circle accent
      const circ = Math.hypot(px - 0.805, py - 0.40) - 0.035;
      const dCirc = clamp01(0.5 - circ / aa);
      if (dCirc > 0 && dR > 0.5) col = mixRgb(col, INK_LINE, dCirc * 0.85);

      const off = rowStart + 1 + x * 3;
      data[off] = col[0];
      data[off + 1] = col[1];
      data[off + 2] = col[2];
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated icons/app-180.png, app-192.png, app-512.png');
