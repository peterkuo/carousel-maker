'use strict';

// Pure zero-dependency exporters: CRC32, ZIP (STORE), PDF 1.4 (DCTDecode JPEG pages),
// and faithful per-slide Canvas renderer (memory-safe for iOS Safari).

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[i] = c >>> 0;
  }
  return table;
})();

function calcCrc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function encodeUtf8(str) {
  return new TextEncoder().encode(String(str));
}

function concatBytes(chunks) {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

// Build an uncompressed ZIP (method 0 / STORE) — PNGs are already compressed so this is fast & lossless.
function buildZipBytes(entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  const now = new Date();
  const dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() >> 1) & 31);
  const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 127) << 9) | (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);

  for (const entry of entries) {
    const nameBytes = encodeUtf8(entry.name);
    const data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);
    const crc = calcCrc32(data);
    const len = data.length;

    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true);      // STORE
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, len, true);
    lv.setUint32(22, len, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    locals.push(local, data);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, len, true);
    cv.setUint32(24, len, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centrals.push(central);

    offset += local.length + data.length;
  }

  const centralBytes = concatBytes(centrals);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralBytes.length, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  return concatBytes([...locals, centralBytes, eocd]);
}

// Build a standard PDF 1.4 document from an array of { jpegBytes, widthPx, heightPx } slides.
// Each slide maps to a clean page matching the exact aspect ratio (ideal for LinkedIn carousels).
function buildPdfBytes(slides) {
  const objects = []; // 1-indexed via push -> id = objects.length
  const addObj = parts => {
    const id = objects.length + 1;
    const header = encodeUtf8(id + ' 0 obj\n');
    const footer = encodeUtf8('\nendobj\n');
    const body = Array.isArray(parts) ? parts : [encodeUtf8(parts)];
    objects.push(concatBytes([header, ...body, footer]));
    return id;
  };

  // Reserve catalog (1) and pages (2) slots
  objects.push(null, null);
  const pageIds = [];

  for (const slide of slides) {
    // 0.5 pt per pixel keeps 1080x1350 -> 540x675 pt (7.5 x 9.375 in, crisp for LinkedIn)
    const ptW = +(slide.widthPx * 0.5).toFixed(2);
    const ptH = +(slide.heightPx * 0.5).toFixed(2);
    const imgId = addObj([
      encodeUtf8(
        `<< /Type /XObject /Subtype /Image /Width ${slide.widthPx} /Height ${slide.heightPx}` +
        ` /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${slide.jpegBytes.length} >>\nstream\n`
      ),
      slide.jpegBytes,
      encodeUtf8('\nendstream')
    ]);
    const contentStream = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im1 Do\nQ`;
    const contentBytes = encodeUtf8(contentStream);
    const contentId = addObj([
      encodeUtf8(`<< /Length ${contentBytes.length} >>\nstream\n`),
      contentBytes,
      encodeUtf8('\nendstream')
    ]);
    const pageId = addObj(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}]` +
      ` /Resources << /XObject << /Im1 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>`
    );
    pageIds.push(pageId);
  }

  objects[0] = concatBytes([encodeUtf8('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')]);
  objects[1] = concatBytes([encodeUtf8(`2 0 obj\n<< /Type /Pages /Kids [${pageIds.map(id => id + ' 0 R').join(' ')}] /Count ${pageIds.length} >>\nendobj\n`)]);

  const head = concatBytes([encodeUtf8('%PDF-1.4\n'), new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])]);
  const offsets = [0];
  let cursor = head.length;
  for (const obj of objects) {
    offsets.push(cursor);
    cursor += obj.length;
  }

  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i++) {
    xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${cursor}\n%%EOF\n`;
  return concatBytes([head, ...objects, encodeUtf8(xref + trailer)]);
}

function dataUrlToBytes(dataUrl) {
  const idx = dataUrl.indexOf(',');
  const b64 = idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const FONT_STACKS = {
  sans: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif',
  serif: 'Georgia, "Times New Roman", "Noto Serif TC", "Songti TC", "PMingLiU", serif',
  mono: 'ui-monospace, "SFMono-Regular", Menlo, Consolas, "Noto Sans TC", monospace'
};

function traceRoundRect(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function loadHtmlImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(Error('Image decode failed'));
    img.setAttribute('src', src);
  });
}

function wrapTextLines(ctx, text, maxWidth) {
  const paragraphs = String(text ?? '').replaceAll('\r\n', '\n').split('\n');
  const out = [];
  for (const para of paragraphs) {
    if (!para) { out.push(''); continue; }
    // Handle both CJK character wrapping and Latin word wrapping cleanly
    let line = '';
    const tokens = para.match(/(\s+|[^\s\u3000-\u9fff\uf900-\ufaff]+|[\u3000-\u9fff\uf900-\ufaff])/g) || [para];
    for (const tok of tokens) {
      const test = line + tok;
      if (line && ctx.measureText(test).width > maxWidth) {
        if (/^\s+$/.test(tok)) {
          out.push(line.trimEnd());
          line = '';
          continue;
        }
        out.push(line.trimEnd());
        line = tok.trimStart();
        while (ctx.measureText(line).width > maxWidth && line.length > 1) {
          let cut = line.length - 1;
          while (cut > 1 && ctx.measureText(line.slice(0, cut)).width > maxWidth) cut--;
          out.push(line.slice(0, cut));
          line = line.slice(cut);
        }
      } else {
        line = test;
      }
    }
    out.push(line.trimEnd());
  }
  return out;
}

function isDarkHex(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (r * 0.299 + g * 0.587 + b * 0.114) < 135;
}

async function renderSlideToCanvas(project, slideIndex, imageCache) {
  const W = project.slideWidth;
  const H = project.slideHeight;
  const totalW = W * project.slideCount;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Shift origin so panoramic layers align identically across every sliced PNG/PDF page
  ctx.save();
  ctx.translate(-slideIndex * W, 0);

  // 1. Continuous panoramic background gradient
  const grad = ctx.createLinearGradient(0, 0, totalW, H);
  grad.addColorStop(0, project.bgColorA || '#f6f4ee');
  grad.addColorStop(1, project.bgColorB || '#ece8dd');
  ctx.fillStyle = grad;
  ctx.fillRect(slideIndex * W, 0, W, H);

  // 2. Subtle continuous texture pattern
  if (project.bgPattern === 'dots' || project.bgPattern === 'grid') {
    const step = 48;
    const xStart = Math.floor((slideIndex * W) / step) * step;
    const xEnd = (slideIndex + 1) * W + step;
    const dark = isDarkHex(project.bgColorA);
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.09)' : 'rgba(31,36,33,0.09)';
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.07)' : 'rgba(31,36,33,0.06)';
    if (project.bgPattern === 'dots') {
      for (let gx = xStart; gx <= xEnd; gx += step) {
        for (let gy = step / 2; gy <= H; gy += step) {
          ctx.beginPath();
          ctx.arc(gx, gy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      ctx.lineWidth = 1.5;
      for (let gx = xStart; gx <= xEnd; gx += step) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 0; gy <= H; gy += step) {
        ctx.beginPath();
        ctx.moveTo(slideIndex * W, gy);
        ctx.lineTo((slideIndex + 1) * W, gy);
        ctx.stroke();
      }
    }
  }

  // 3. Auto chrome (handle, counter, minimal swipe arrow)
  const chromeColor = isDarkHex(project.bgColorA) ? 'rgba(250,249,245,0.68)' : 'rgba(31,36,33,0.62)';
  const sx = slideIndex * W;
  const pad = Math.round(W * 0.065);
  ctx.fillStyle = chromeColor;
  ctx.strokeStyle = chromeColor;
  if (project.handle && project.handle.trim()) {
    ctx.font = `600 ${Math.round(W * 0.025)}px ${FONT_STACKS.sans}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(project.handle.trim(), sx + pad, pad);
  }
  if (project.showCounter) {
    const label = String(slideIndex + 1).padStart(2, '0') + ' / ' + String(project.slideCount).padStart(2, '0');
    ctx.font = `600 ${Math.round(W * 0.025)}px ${FONT_STACKS.mono}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(label, sx + W - pad, pad);
  }
  if (project.showSwipeHint && slideIndex < project.slideCount - 1) {
    const ax = sx + W - pad - 44;
    const ay = H - pad - 14;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax + 40, ay);
    ctx.moveTo(ax + 26, ay - 12);
    ctx.lineTo(ax + 40, ay);
    ctx.lineTo(ax + 26, ay + 12);
    ctx.stroke();
  }

  // 4. Layers (skip layers completely outside this slide horizontally for speed)
  const viewLeft = sx - W * 0.5;
  const viewRight = sx + W * 1.5;
  for (const layer of project.layers) {
    if (layer.x + layer.w < viewLeft || layer.x > viewRight) continue;
    ctx.save();
    ctx.globalAlpha = typeof layer.opacity === 'number' ? layer.opacity : 1;
    const cx = layer.x + layer.w / 2;
    const cy = layer.y + layer.h / 2;
    ctx.translate(cx, cy);
    if (layer.rotate) ctx.rotate((layer.rotate * Math.PI) / 180);
    const lx = -layer.w / 2;
    const ly = -layer.h / 2;

    if (layer.type === 'shape') {
      const kind = layer.shapeKind || 'rect';
      const fill = layer.fill || '#26463c';
      const sw = Number(layer.strokeWidth) || 0;
      const sc = layer.strokeColor || '#1f2421';
      if (kind === 'circle') {
        ctx.beginPath();
        ctx.ellipse(0, 0, Math.max(1, layer.w / 2), Math.max(1, layer.h / 2), 0, 0, Math.PI * 2);
      } else if (kind === 'pill') {
        traceRoundRect(ctx, lx, ly, layer.w, layer.h, Math.min(layer.w, layer.h) / 2);
      } else if (kind === 'line') {
        const barH = Math.max(4, Math.min(layer.h, 24));
        traceRoundRect(ctx, lx, -barH / 2, layer.w, barH, barH / 2);
      } else {
        traceRoundRect(ctx, lx, ly, layer.w, layer.h, layer.radius || 0);
      }
      ctx.fillStyle = fill;
      ctx.fill();
      if (sw > 0) {
        ctx.lineWidth = sw;
        ctx.strokeStyle = sc;
        ctx.stroke();
      }
    } else if (layer.type === 'image' && layer.src) {
      let img = imageCache.get(layer.src);
      if (!img) {
        try {
          img = await loadHtmlImage(layer.src);
          imageCache.set(layer.src, img);
        } catch {
          img = null;
        }
      }
      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        traceRoundRect(ctx, lx, ly, layer.w, layer.h, layer.radius || 0);
        ctx.save();
        ctx.clip();
        const fit = layer.fit || 'cover';
        const iw = img.naturalWidth, ih = img.naturalHeight;
        const scale = fit === 'contain'
          ? Math.min(layer.w / iw, layer.h / ih)
          : Math.max(layer.w / iw, layer.h / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();
      }
    } else if (layer.type === 'text') {
      const fSize = layer.fontSize || 56;
      const fWeight = layer.fontWeight || '700';
      const fStack = FONT_STACKS[layer.fontFamily] || FONT_STACKS.sans;
      const lh = fSize * (layer.lineHeight || 1.15);
      const align = layer.align || 'left';
      ctx.font = `${fWeight} ${fSize}px ${fStack}`;
      ctx.textBaseline = 'top';
      ctx.textAlign = align;
      const lines = wrapTextLines(ctx, layer.text, Math.max(20, layer.w));
      let ty = ly;
      const tx = align === 'center' ? 0 : align === 'right' ? layer.w / 2 : lx;
      for (const line of lines) {
        if (layer.bgColor && line.trim()) {
          const metrics = ctx.measureText(line);
          const padX = fSize * 0.16;
          const padY = fSize * 0.04;
          const bw = metrics.width + padX * 2;
          const bx = align === 'center' ? -bw / 2 : align === 'right' ? layer.w / 2 - metrics.width - padX : lx - padX;
          ctx.fillStyle = layer.bgColor;
          traceRoundRect(ctx, bx, ty - padY, bw, lh + padY * 0.5, Math.min(layer.radius || 8, fSize * 0.25));
          ctx.fill();
        }
        ctx.fillStyle = layer.color || '#1f2421';
        ctx.fillText(line, tx, ty);
        ty += lh;
      }
    }
    ctx.restore();
  }

  ctx.restore();
  return canvas;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

if (typeof module !== 'undefined') {
  module.exports = { calcCrc32, buildZipBytes, buildPdfBytes, dataUrlToBytes };
}
