'use strict';

// Carousel Maker — 100% client-side continuous horizontal carousel editor.
const el = id => document.getElementById(id);
const LANG_KEY = 'carousel-maker.language';
const PROJECT_KEY = 'carousel-maker.project.v1';
const MAX_SLIDES = 12;
const MAX_HISTORY = 40;
const SNAP_PX = 16;

let isExporting = false;
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}

const language = el('language');
const helpDialog = el('helpDialog');
const exportDialog = el('exportDialog');
const templatesDialog = el('templatesDialog');
const toast = el('toast');
let toastTimer = 0;

function activeLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}
function tr(key, vars) {
  const t = messages[activeLang()] || messages.en;
  let out = t[key] ?? messages.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) out = out.replaceAll('{' + k + '}', String(v));
  }
  return out;
}
function showToast(message, durationMs = 2000) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toast.textContent = String(message ?? '');
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

// Version display keeps RELEASE strictly clean in version.js while marking Beta in header.
el('version').textContent = RELEASE + ' · Beta';
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

// Project State & Validation
function sanitizeHex(val, fallback) {
  return typeof val === 'string' && /^#[0-9a-f]{6}$/i.test(val) ? val : fallback;
}
function clampNum(v, min, max, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}
function sanitizeProject(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const ratioKey = Object.hasOwn(RATIO_PRESETS, raw.ratio) ? raw.ratio : '4:5';
  const preset = RATIO_PRESETS[ratioKey];
  const slideCount = Math.round(clampNum(raw.slideCount, 1, MAX_SLIDES, 5));
  const layers = [];
  if (Array.isArray(raw.layers)) {
    for (const item of raw.layers) {
      if (!item || typeof item !== 'object') continue;
      if (!['text', 'image', 'shape'].includes(item.type)) continue;
      const base = {
        id: typeof item.id === 'string' && item.id.trim() ? item.id.slice(0, 40) : 'L' + Math.random().toString(36).slice(2, 9),
        type: item.type,
        x: clampNum(item.x, -preset.w * 2, preset.w * (slideCount + 2), 80),
        y: clampNum(item.y, -preset.h * 2, preset.h * 3, 200),
        w: clampNum(item.w, 24, preset.w * (slideCount + 2), 400),
        h: clampNum(item.h, 8, preset.h * 3, 180),
        radius: clampNum(item.radius, 0, 500, 0),
        opacity: clampNum(item.opacity, 0.05, 1, 1),
        rotate: clampNum(item.rotate, -180, 180, 0)
      };
      if (item.type === 'text') {
        layers.push({
          ...base,
          text: typeof item.text === 'string' ? item.text.slice(0, 4000) : '',
          fontFamily: ['sans', 'serif', 'mono'].includes(item.fontFamily) ? item.fontFamily : 'sans',
          fontWeight: ['400', '500', '600', '700', '800'].includes(String(item.fontWeight)) ? String(item.fontWeight) : '700',
          fontSize: clampNum(item.fontSize, 12, 300, 56),
          lineHeight: clampNum(item.lineHeight, 0.8, 2.5, 1.15),
          color: sanitizeHex(item.color, '#1f2421'),
          bgColor: item.bgColor ? sanitizeHex(item.bgColor, '') : '',
          align: ['left', 'center', 'right'].includes(item.align) ? item.align : 'left'
        });
      } else if (item.type === 'image') {
        const rawImg = item['src'];
        const imgData = typeof rawImg === 'string' && /^data:image\/(?:png|jpeg|webp);base64,/i.test(rawImg) ? rawImg : '';
        if (!imgData) continue;
        layers.push({ ...base, src: imgData, fit: item.fit === 'contain' ? 'contain' : 'cover' });
      } else {
        layers.push({
          ...base,
          shapeKind: ['rect', 'circle', 'pill', 'line'].includes(item.shapeKind) ? item.shapeKind : 'rect',
          fill: sanitizeHex(item.fill, '#26463c'),
          strokeWidth: clampNum(item.strokeWidth, 0, 40, 0),
          strokeColor: sanitizeHex(item.strokeColor, '#1f2421')
        });
      }
    }
  }
  return {
    schema: 1,
    title: typeof raw.title === 'string' ? raw.title.slice(0, 80) : 'Carousel',
    ratio: ratioKey,
    slideWidth: preset.w,
    slideHeight: preset.h,
    slideCount,
    bgColorA: sanitizeHex(raw.bgColorA, '#f7f5ef'),
    bgColorB: sanitizeHex(raw.bgColorB, '#ece8dd'),
    bgPattern: ['none', 'dots', 'grid'].includes(raw.bgPattern) ? raw.bgPattern : 'dots',
    handle: typeof raw.handle === 'string' ? raw.handle.slice(0, 40) : '',
    showCounter: raw.showCounter !== false,
    showSwipeHint: raw.showSwipeHint !== false,
    layers
  };
}

function loadInitialProject() {
  try {
    const saved = localStorage.getItem(PROJECT_KEY);
    if (saved) {
      const parsed = sanitizeProject(JSON.parse(saved));
      if (parsed) return parsed;
    }
  } catch { /* Corrupt storage self-heals to starter deck. */ }
  return buildStarterProject('editorial', activeLang());
}

let project = loadInitialProject();
let selectedLayerId = null;
let activeSlide = 0;
let showGuides = true;
let zoom = 0.28;
let snapGuideX = null;
let replacingImageLayerId = null;

const undoStack = [];
const redoStack = [];
let uidCounter = 1;
let persistTimer = 0;
let historyCommitTimer = 0;

function cloneProject() {
  return JSON.stringify(project);
}
function nextLayerId() {
  return 'L' + Date.now().toString(36) + '_' + (uidCounter++);
}
function pushHistorySnapshot(snapshotStr) {
  if (undoStack.length && undoStack[undoStack.length - 1] === snapshotStr) return;
  undoStack.push(snapshotStr);
  if (undoStack.length > MAX_HISTORY) undoStack.shift();
  redoStack.length = 0;
  updateHistoryButtons();
}
function commitHistory() {
  pushHistorySnapshot(cloneProject());
}
function updateHistoryButtons() {
  el('undoBtn').disabled = undoStack.length === 0;
  el('redoBtn').disabled = redoStack.length === 0;
}
function scheduleSave() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    try {
      localStorage.setItem(PROJECT_KEY, JSON.stringify(project));
    } catch {
      showToast(tr('storageFull'), 3200);
    }
  }, 180);
}
function mutate(fn, skipHistory = false) {
  if (!skipHistory) pushHistorySnapshot(cloneProject());
  fn();
  renderAll();
  scheduleSave();
}
function mutateDebouncedHistory(fn) {
  if (!historyCommitTimer) pushHistorySnapshot(cloneProject());
  clearTimeout(historyCommitTimer);
  historyCommitTimer = setTimeout(() => { historyCommitTimer = 0; }, 500);
  fn();
  renderAll();
  scheduleSave();
}

function getSelectedLayer() {
  return project.layers.find(l => l.id === selectedLayerId) || null;
}

function getFontStack(key) {
  if (key === 'serif') return 'Georgia, "Times New Roman", "Noto Serif TC", "Songti TC", serif';
  if (key === 'mono') return 'ui-monospace, "SFMono-Regular", Menlo, Consolas, "Noto Sans TC", monospace';
  return 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans TC", "PingFang TC", sans-serif';
}

function isDarkColor(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return false;
  const n = parseInt(m[1], 16);
  return (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) < 135;
}

// Compute comfortable zoom level to fit ~2 slides or full height inside the viewport
function computeFitZoom() {
  const vp = el('canvasViewport');
  const vpW = Math.max(240, vp.clientWidth - 64);
  const vpH = Math.max(240, vp.clientHeight - 76);
  const totalW = project.slideWidth * project.slideCount;
  const fitAllH = vpH / project.slideHeight;
  const fitAllW = vpW / totalW;
  // On wide desktops show full strip when readable, otherwise comfortably show ~2.2 slides
  const minReadable = vpW / (project.slideWidth * Math.min(project.slideCount, window.innerWidth < 700 ? 1.15 : 2.6));
  return clampNum(Math.min(fitAllH, Math.max(fitAllW, minReadable)), 0.12, 0.72, 0.28);
}

function setZoom(nextZoom) {
  zoom = clampNum(nextZoom, 0.1, 1.0, 0.28);
  el('zoomReadout').textContent = Math.round(zoom * 100) + '%';
  renderCanvas();
}

function scrollToSlide(idx) {
  activeSlide = clampNum(idx, 0, project.slideCount - 1, 0);
  const vp = el('canvasViewport');
  const targetX = activeSlide * project.slideWidth * zoom;
  if (typeof vp.scrollTo === 'function') {
    vp.scrollTo({ left: Math.max(0, targetX - 24), behavior: 'smooth' });
  }
  renderSlideStrip();
  renderCanvasBadges();
}

// Render Continuous Horizontal Panorama
function renderCanvas() {
  const pano = el('panorama');
  const stage = el('canvasStage');
  const W = project.slideWidth;
  const H = project.slideHeight;
  const totalW = W * project.slideCount;
  const dispW = Math.round(totalW * zoom);
  const dispH = Math.round(H * zoom);

  pano.style.width = dispW + 'px';
  pano.style.height = dispH + 'px';
  stage.style.width = (dispW + 8) + 'px';
  pano.replaceChildren();

  // Background gradient layer
  const bg = document.createElement('div');
  bg.className = 'pano-bg-layer';
  bg.style.background = `linear-gradient(125deg, ${project.bgColorA}, ${project.bgColorB})`;
  pano.appendChild(bg);

  if (project.bgPattern === 'dots' || project.bgPattern === 'grid') {
    const pat = document.createElement('div');
    pat.className = 'pano-bg-layer ' + (project.bgPattern === 'dots' ? 'pano-pattern-dots' : 'pano-pattern-grid');
    const step = Math.max(8, Math.round(48 * zoom));
    pat.style.backgroundSize = `${step}px ${step}px`;
    if (project.bgPattern === 'dots') pat.style.setProperty('--dot-r', Math.max(0.65, 2.2 * zoom).toFixed(2) + 'px');
    if (isDarkColor(project.bgColorA)) pat.style.opacity = '0.5';
    pano.appendChild(pat);
  }

  // Per-slide chrome (handle, counter, swipe arrow) & dashed seam guides
  const chromeColor = isDarkColor(project.bgColorA) ? '#faf9f5' : '#1f2421';
  const pad = Math.round(W * 0.065 * zoom);
  const chromeFontSize = Math.max(7, Math.round(W * 0.025 * zoom));

  for (let i = 0; i < project.slideCount; i++) {
    const sx = Math.round(i * W * zoom);
    const sw = Math.round(W * zoom);
    const chrome = document.createElement('div');
    chrome.className = 'pano-slide-chrome';
    chrome.style.left = sx + 'px';
    chrome.style.width = sw + 'px';

    if (project.handle && project.handle.trim()) {
      const h = document.createElement('span');
      h.className = 'chrome-text';
      h.textContent = project.handle.trim();
      h.style.left = pad + 'px';
      h.style.top = pad + 'px';
      h.style.fontSize = chromeFontSize + 'px';
      h.style.color = chromeColor;
      chrome.appendChild(h);
    }
    if (project.showCounter) {
      const c = document.createElement('span');
      c.className = 'chrome-text';
      c.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(project.slideCount).padStart(2, '0');
      c.style.right = pad + 'px';
      c.style.top = pad + 'px';
      c.style.fontSize = chromeFontSize + 'px';
      c.style.fontFamily = getFontStack('mono');
      c.style.color = chromeColor;
      chrome.appendChild(c);
    }
    if (project.showSwipeHint && i < project.slideCount - 1) {
      const arrowWrap = document.createElement('span');
      arrowWrap.className = 'chrome-arrow';
      arrowWrap.style.right = pad + 'px';
      arrowWrap.style.bottom = pad + 'px';
      arrowWrap.style.color = chromeColor;
      const aw = Math.max(10, Math.round(44 * zoom));
      arrowWrap.innerHTML = `<svg viewBox="0 0 44 28" width="${aw}" height="${Math.round(aw * 0.64)}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="14" x2="40" y2="14"/><polyline points="26,3 40,14 26,25"/></svg>`;
      chrome.appendChild(arrowWrap);
    }
    pano.appendChild(chrome);

    if (showGuides) {
      if (i > 0) {
        const seam = document.createElement('div');
        seam.className = 'slide-seam-guide';
        seam.style.left = sx + 'px';
        pano.appendChild(seam);
      }
      const safe = document.createElement('div');
      safe.className = 'slide-safe-guide';
      safe.style.left = (sx + pad) + 'px';
      safe.style.top = pad + 'px';
      safe.style.width = Math.max(0, sw - pad * 2) + 'px';
      safe.style.height = Math.max(0, dispH - pad * 2) + 'px';
      pano.appendChild(safe);
    }
  }

  // Layers
  for (const layer of project.layers) {
    const node = document.createElement('div');
    node.className = 'canvas-layer' + (layer.id === selectedLayerId ? ' is-selected' : '');
    node.dataset.layerId = layer.id;
    node.style.left = (layer.x * zoom) + 'px';
    node.style.top = (layer.y * zoom) + 'px';
    node.style.width = (layer.w * zoom) + 'px';
    node.style.height = (layer.h * zoom) + 'px';
    node.style.opacity = String(layer.opacity ?? 1);
    node.style.transform = layer.rotate ? `rotate(${layer.rotate}deg)` : '';

    if (layer.type === 'shape') {
      const inner = document.createElement('div');
      inner.className = 'layer-inner-shape';
      const kind = layer.shapeKind || 'rect';
      inner.style.background = layer.fill || '#26463c';
      if (layer.strokeWidth > 0) {
        inner.style.border = `${Math.max(1, layer.strokeWidth * zoom)}px solid ${layer.strokeColor || '#1f2421'}`;
      }
      if (kind === 'circle') inner.style.borderRadius = '50%';
      else if (kind === 'pill') inner.style.borderRadius = '9999px';
      else if (kind === 'line') {
        inner.style.background = 'transparent';
        inner.style.display = 'flex';
        inner.style.alignItems = 'center';
        const bar = document.createElement('div');
        bar.style.width = '100%';
        bar.style.height = Math.max(2, Math.min(layer.h, 24) * zoom) + 'px';
        bar.style.borderRadius = '9999px';
        bar.style.background = layer.fill || '#26463c';
        inner.appendChild(bar);
      } else {
        inner.style.borderRadius = Math.round((layer.radius || 0) * zoom) + 'px';
      }
      node.appendChild(inner);
    } else if (layer.type === 'image') {
      const img = document.createElement('img');
      img.className = 'layer-inner-img';
      img.setAttribute('src', layer.src);
      img.alt = '';
      img.draggable = false;
      img.style.objectFit = layer.fit === 'contain' ? 'contain' : 'cover';
      img.style.borderRadius = Math.round((layer.radius || 0) * zoom) + 'px';
      node.appendChild(img);
    } else if (layer.type === 'text') {
      const inner = document.createElement('div');
      inner.className = 'layer-inner-text';
      inner.style.fontFamily = getFontStack(layer.fontFamily);
      inner.style.fontWeight = layer.fontWeight || '700';
      inner.style.fontSize = Math.max(6, (layer.fontSize || 56) * zoom) + 'px';
      inner.style.lineHeight = String(layer.lineHeight || 1.15);
      inner.style.color = layer.color || '#1f2421';
      inner.style.textAlign = layer.align || 'left';
      if (layer.bgColor) {
        const lines = String(layer.text ?? '').split('\n');
        lines.forEach((ln, idx) => {
          if (ln.trim()) {
            const sp = document.createElement('span');
            sp.className = 'hl-span';
            sp.style.background = layer.bgColor;
            sp.style.borderRadius = Math.min(Math.round((layer.radius || 8) * zoom), 8) + 'px';
            sp.textContent = ln;
            inner.appendChild(sp);
          } else {
            inner.appendChild(document.createTextNode(' '));
          }
          if (idx < lines.length - 1) inner.appendChild(document.createElement('br'));
        });
      } else {
        inner.textContent = layer.text;
      }
      node.appendChild(inner);
    }

    node.addEventListener('pointerdown', (e) => startLayerDrag(e, layer.id));
    node.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      selectLayer(layer.id);
      if (layer.type === 'text') {
        switchInspectorTab('layer');
        el('textContentInput').focus();
        el('textContentInput').select();
      }
    });
    pano.appendChild(node);
  }

  // Click empty canvas background to deselect
  pano.onpointerdown = (e) => {
    if (e.target === pano) {
      const rect = pano.getBoundingClientRect();
      const px = (e.clientX - rect.left) / zoom;
      activeSlide = clampNum(Math.floor(px / project.slideWidth), 0, project.slideCount - 1, 0);
      selectedLayerId = null;
      renderAll();
    }
  };

  renderCanvasOverlays();
  renderCanvasBadges();
}

function renderCanvasBadges() {
  const stage = el('canvasStage');
  stage.querySelectorAll('.slide-badge-top').forEach(n => n.remove());
  for (let i = 0; i < project.slideCount; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'slide-badge-top' + (i === activeSlide ? ' active' : '');
    b.textContent = String(i + 1).padStart(2, '0');
    b.style.left = (4 + i * project.slideWidth * zoom + 4) + 'px';
    b.onclick = () => {
      activeSlide = i;
      renderSlideStrip();
      renderCanvasBadges();
    };
    stage.appendChild(b);
  }
}

function renderCanvasOverlays() {
  const stage = el('canvasStage');
  stage.querySelectorAll('.selection-box, .snap-line').forEach(n => n.remove());

  if (snapGuideX !== null) {
    const sLine = document.createElement('div');
    sLine.className = 'snap-line';
    sLine.style.left = (4 + snapGuideX * zoom) + 'px';
    sLine.style.top = '28px';
    sLine.style.height = Math.round(project.slideHeight * zoom) + 'px';
    stage.appendChild(sLine);
  }

  const sel = getSelectedLayer();
  if (!sel) return;
  const box = document.createElement('div');
  box.className = 'selection-box';
  box.style.left = (4 + sel.x * zoom) + 'px';
  box.style.top = (parseFloat(getComputedStyle(stage).paddingTop) + sel.y * zoom) + 'px';
  box.style.width = (sel.w * zoom) + 'px';
  box.style.height = (sel.h * zoom) + 'px';
  box.style.transform = sel.rotate ? `rotate(${sel.rotate}deg)` : '';

  for (const corner of ['nw', 'ne', 'sw', 'se']) {
    const handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'resize-handle ' + corner;
    handle.setAttribute('aria-label', 'Resize ' + corner);
    handle.addEventListener('pointerdown', (e) => startLayerResize(e, sel.id, corner));
    box.appendChild(handle);
  }
  stage.appendChild(box);
}

// Pointer Dragging & Seam Snapping
function getSnapTargetsX() {
  const W = project.slideWidth;
  const targets = [];
  for (let i = 0; i <= project.slideCount; i++) {
    targets.push(i * W);
    if (i < project.slideCount) targets.push(i * W + W / 2);
  }
  return targets;
}

function startLayerDrag(e, layerId) {
  if (e.button !== 0 && e.pointerType === 'mouse') return;
  e.stopPropagation();
  const layer = project.layers.find(l => l.id === layerId);
  if (!layer) return;
  if (selectedLayerId !== layerId) {
    selectedLayerId = layerId;
    activeSlide = clampNum(Math.floor((layer.x + layer.w / 2) / project.slideWidth), 0, project.slideCount - 1, 0);
    renderSlideStrip();
    renderInspector();
    renderCanvasOverlays();
    renderCanvasBadges();
  }
  switchInspectorTab('layer');

  const startX = e.clientX;
  const startY = e.clientY;
  const origX = layer.x;
  const origY = layer.y;
  const preSnapshot = cloneProject();
  let moved = false;
  const targets = getSnapTargetsX();
  const snapThresh = SNAP_PX / zoom;

  const onMove = (ev) => {
    const dx = (ev.clientX - startX) / zoom;
    const dy = (ev.clientY - startY) / zoom;
    if (!moved && Math.hypot(dx, dy) < 2) return;
    moved = true;
    let nextX = origX + dx;
    let nextY = origY + dy;
    snapGuideX = null;
    for (const tx of targets) {
      if (Math.abs(nextX - tx) < snapThresh) { nextX = tx; snapGuideX = tx; break; }
      if (Math.abs(nextX + layer.w / 2 - tx) < snapThresh) { nextX = tx - layer.w / 2; snapGuideX = tx; break; }
      if (Math.abs(nextX + layer.w - tx) < snapThresh) { nextX = tx - layer.w; snapGuideX = tx; break; }
    }
    layer.x = Math.round(nextX);
    layer.y = Math.round(nextY);
    const node = el('panorama').querySelector(`[data-layer-id="${layerId}"]`);
    if (node) {
      node.style.left = (layer.x * zoom) + 'px';
      node.style.top = (layer.y * zoom) + 'px';
    }
    renderCanvasOverlays();
  };
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    snapGuideX = null;
    if (moved) {
      pushHistorySnapshot(preSnapshot);
      activeSlide = clampNum(Math.floor((layer.x + layer.w / 2) / project.slideWidth), 0, project.slideCount - 1, 0);
      renderSlideStrip();
      renderCanvasBadges();
      scheduleSave();
    }
    renderCanvasOverlays();
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

function startLayerResize(e, layerId, corner) {
  e.stopPropagation();
  e.preventDefault();
  const layer = project.layers.find(l => l.id === layerId);
  if (!layer) return;
  const startX = e.clientX;
  const startY = e.clientY;
  const orig = { x: layer.x, y: layer.y, w: layer.w, h: layer.h, fontSize: layer.fontSize };
  const preSnapshot = cloneProject();
  let moved = false;

  const onMove = (ev) => {
    const dx = (ev.clientX - startX) / zoom;
    const dy = (ev.clientY - startY) / zoom;
    if (!moved && Math.hypot(dx, dy) < 2) return;
    moved = true;
    let x = orig.x, y = orig.y, w = orig.w, h = orig.h;
    if (corner.includes('e')) w = Math.max(48, orig.w + dx);
    if (corner.includes('s')) h = Math.max(24, orig.h + dy);
    if (corner.includes('w')) {
      const nw = Math.max(48, orig.w - dx);
      x = orig.x + (orig.w - nw);
      w = nw;
    }
    if (corner.includes('n')) {
      const nh = Math.max(24, orig.h - dy);
      y = orig.y + (orig.h - nh);
      h = nh;
    }
    layer.x = Math.round(x);
    layer.y = Math.round(y);
    layer.w = Math.round(w);
    layer.h = Math.round(h);
    const node = el('panorama').querySelector(`[data-layer-id="${layerId}"]`);
    if (node) {
      node.style.left = (layer.x * zoom) + 'px';
      node.style.top = (layer.y * zoom) + 'px';
      node.style.width = (layer.w * zoom) + 'px';
      node.style.height = (layer.h * zoom) + 'px';
    }
    renderCanvasOverlays();
  };
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    if (moved) {
      pushHistorySnapshot(preSnapshot);
      scheduleSave();
    }
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

// Slide Strip
function renderSlideStrip() {
  const strip = el('slideStrip');
  strip.replaceChildren();
  for (let i = 0; i < project.slideCount; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.role = 'tab';
    btn.setAttribute('aria-selected', String(i === activeSlide));
    btn.className = 'slide-pill' + (i === activeSlide ? ' active' : '');
    btn.textContent = String(i + 1).padStart(2, '0');
    btn.onclick = () => scrollToSlide(i);
    strip.appendChild(btn);
  }
  el('ratioSelect').value = project.ratio;
  el('exportSpecLabel').textContent = `${project.slideCount} slides · ${project.slideWidth}×${project.slideHeight}`;
}

// Inspector Rendering
function switchInspectorTab(tab) {
  const isLayer = tab === 'layer';
  el('tabLayer').classList.toggle('active', isLayer);
  el('tabDeck').classList.toggle('active', !isLayer);
  el('tabLayer').setAttribute('aria-selected', String(isLayer));
  el('tabDeck').setAttribute('aria-selected', String(!isLayer));
  el('layerPanel').hidden = !isLayer;
  el('deckPanel').hidden = isLayer;
}

function renderThemeSwatches() {
  const wrap = el('themeSwatches');
  wrap.replaceChildren();
  const isZh = activeLang() === 'zh-TW' || activeLang() === 'zh-CN';
  for (const p of EDITORIAL_PALETTES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isActive = project.bgColorA.toLowerCase() === p.bgA.toLowerCase() &&
      project.bgColorB.toLowerCase() === p.bgB.toLowerCase();
    btn.className = 'swatch-btn' + (isActive ? ' active' : '');
    const chip = document.createElement('span');
    chip.className = 'swatch-chip';
    chip.style.background = `linear-gradient(120deg, ${p.bgA}, ${p.bgB})`;
    const label = document.createElement('span');
    label.textContent = isZh ? p.nameZh : p.nameEn;
    btn.append(chip, label);
    btn.onclick = () => mutate(() => {
      project.bgColorA = p.bgA;
      project.bgColorB = p.bgB;
    });
    wrap.appendChild(btn);
  }
}

function renderInspector() {
  const sel = getSelectedLayer();
  el('noSelectionState').hidden = Boolean(sel);
  el('selectionControls').hidden = !sel;

  if (sel) {
    el('layerTypeLabel').textContent = tr(
      sel.type === 'text' ? 'layerTypeText' : sel.type === 'image' ? 'layerTypeImage' : 'layerTypeShape'
    );
    el('textFields').hidden = sel.type !== 'text';
    el('imageFields').hidden = sel.type !== 'image';
    el('shapeFields').hidden = sel.type !== 'shape';

    if (sel.type === 'text') {
      if (document.activeElement !== el('textContentInput')) el('textContentInput').value = sel.text;
      el('fontFamilySelect').value = sel.fontFamily || 'sans';
      el('fontWeightSelect').value = String(sel.fontWeight || '700');
      el('fontSizeInput').value = String(sel.fontSize || 56);
      el('fontSizeVal').textContent = String(sel.fontSize || 56);
      el('lineHeightInput').value = String(sel.lineHeight || 1.15);
      el('lineHeightVal').textContent = Number(sel.lineHeight || 1.15).toFixed(2);
      el('textColorInput').value = sanitizeHex(sel.color, '#1f2421');
      el('textBgInput').value = sanitizeHex(sel.bgColor, '#ffe9a8');
      el('alignLeftBtn').classList.toggle('active', sel.align === 'left');
      el('alignCenterBtn').classList.toggle('active', sel.align === 'center');
      el('alignRightBtn').classList.toggle('active', sel.align === 'right');
    } else if (sel.type === 'image') {
      el('imgFitSelect').value = sel.fit || 'cover';
    } else {
      el('shapeKindSelect').value = sel.shapeKind || 'rect';
      el('shapeFillInput').value = sanitizeHex(sel.fill, '#26463c');
      el('shapeStrokeInput').value = String(sel.strokeWidth || 0);
      el('shapeStrokeVal').textContent = String(sel.strokeWidth || 0);
      el('shapeStrokeColorInput').value = sanitizeHex(sel.strokeColor, '#1f2421');
    }
    el('layerRadiusInput').value = String(sel.radius || 0);
    el('layerRadiusVal').textContent = String(sel.radius || 0);
    el('layerOpacityInput').value = String(sel.opacity ?? 1);
    el('layerOpacityVal').textContent = Math.round((sel.opacity ?? 1) * 100) + '%';
    el('layerRotateInput').value = String(sel.rotate || 0);
    el('layerRotateVal').textContent = String(sel.rotate || 0) + '°';
  }

  // Deck panel values
  if (document.activeElement !== el('deckTitleInput')) el('deckTitleInput').value = project.title || '';
  el('bgColorAInput').value = sanitizeHex(project.bgColorA, '#f7f5ef');
  el('bgColorBInput').value = sanitizeHex(project.bgColorB, '#ece8dd');
  el('bgPatternSelect').value = project.bgPattern || 'dots';
  if (document.activeElement !== el('handleInput')) el('handleInput').value = project.handle || '';
  el('showCounterInput').checked = project.showCounter !== false;
  el('showSwipeHintInput').checked = project.showSwipeHint !== false;
  el('moveSlideLeftBtn').disabled = activeSlide <= 0;
  el('moveSlideRightBtn').disabled = activeSlide >= project.slideCount - 1;
  el('delSlideBtn').disabled = project.slideCount <= 1;
  renderThemeSwatches();
}

function renderAll() {
  renderCanvas();
  renderSlideStrip();
  renderInspector();
  updateHistoryButtons();
}

function selectLayer(id) {
  selectedLayerId = id;
  renderInspector();
  renderCanvas();
}

// Slide Operations
function addSlide() {
  if (project.slideCount >= MAX_SLIDES) {
    showToast(tr('maxSlides'));
    return;
  }
  mutate(() => {
    project.slideCount++;
    activeSlide = project.slideCount - 1;
  });
  scrollToSlide(activeSlide);
}

function moveSlide(delta) {
  const from = activeSlide;
  const to = from + delta;
  if (to < 0 || to >= project.slideCount) return;
  const W = project.slideWidth;
  mutate(() => {
    for (const l of project.layers) {
      const cx = l.x + l.w / 2;
      const idx = Math.floor(cx / W);
      if (idx === from) l.x += delta * W;
      else if (idx === to) l.x -= delta * W;
    }
    activeSlide = to;
  });
  scrollToSlide(activeSlide);
}

function duplicateSlide() {
  if (project.slideCount >= MAX_SLIDES) {
    showToast(tr('maxSlides'));
    return;
  }
  const W = project.slideWidth;
  const insertAt = activeSlide + 1;
  mutate(() => {
    for (const l of project.layers) {
      const cx = l.x + l.w / 2;
      if (cx >= insertAt * W) l.x += W;
    }
    const clones = [];
    for (const l of project.layers) {
      const cx = l.x + l.w / 2;
      if (cx >= activeSlide * W && cx < insertAt * W) {
        clones.push({ ...l, id: nextLayerId(), x: l.x + W });
      }
    }
    project.layers.push(...clones);
    project.slideCount++;
    activeSlide = insertAt;
  });
  scrollToSlide(activeSlide);
}

function deleteSlide() {
  if (project.slideCount <= 1) {
    showToast(tr('minOneSlide'));
    return;
  }
  const W = project.slideWidth;
  const removeIdx = activeSlide;
  mutate(() => {
    project.layers = project.layers.filter(l => {
      const cx = l.x + l.w / 2;
      return !(cx >= removeIdx * W && cx < (removeIdx + 1) * W);
    });
    for (const l of project.layers) {
      if (l.x + l.w / 2 >= (removeIdx + 1) * W) l.x -= W;
    }
    project.slideCount--;
    activeSlide = Math.min(activeSlide, project.slideCount - 1);
    if (!project.layers.some(l => l.id === selectedLayerId)) selectedLayerId = null;
  });
  scrollToSlide(activeSlide);
}

// Layer Creation & Safe Image Downsampling (iOS Safari friendly)
function addTextLayer() {
  const W = project.slideWidth;
  const H = project.slideHeight;
  const dark = isDarkColor(project.bgColorA);
  const id = nextLayerId();
  mutate(() => {
    project.layers.push({
      id,
      type: 'text',
      x: activeSlide * W + 90,
      y: Math.round(H * 0.32),
      w: W - 180,
      h: 180,
      text: tr('newTextSample'),
      fontFamily: 'serif',
      fontWeight: '700',
      fontSize: 72,
      lineHeight: 1.18,
      color: dark ? '#f4f2ec' : '#1f2421',
      bgColor: '',
      align: 'left',
      radius: 0,
      opacity: 1,
      rotate: 0
    });
    selectedLayerId = id;
  });
  switchInspectorTab('layer');
}

function addShapeLayer() {
  const W = project.slideWidth;
  const H = project.slideHeight;
  const id = nextLayerId();
  mutate(() => {
    project.layers.push({
      id,
      type: 'shape',
      shapeKind: 'pill',
      x: activeSlide * W + Math.round(W * 0.45),
      y: Math.round(H * 0.56),
      w: Math.round(W * 0.9),
      h: 140,
      fill: isDarkColor(project.bgColorA) ? '#d89b72' : '#26463c',
      radius: 70,
      strokeWidth: 0,
      strokeColor: '#1f2421',
      opacity: 0.92,
      rotate: 0
    });
    selectedLayerId = id;
  });
  switchInspectorTab('layer');
}

function readAndCompressImage(file) {
  return new Promise((resolve, reject) => {
    const objUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1400;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const dw = Math.max(1, Math.round(img.naturalWidth * scale));
        const dh = Math.max(1, Math.round(img.naturalHeight * scale));
        const c = document.createElement('canvas');
        c.width = dw;
        c.height = dh;
        const ctx = c.getContext('2d');
        if (!ctx) throw Error('Canvas unavailable');
        ctx.drawImage(img, 0, 0, dw, dh);
        const keepPng = file.type === 'image/png' && file.size <= 380000;
        const dataUrl = keepPng ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.86);
        c.width = c.height = 0;
        resolve({ src: dataUrl, width: dw, height: dh });
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(objUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      reject(Error('Image load failed'));
    };
    img.setAttribute('src', objUrl);
  });
}

async function handleImageFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  try {
    const { src, width, height } = await readAndCompressImage(file);
    if (replacingImageLayerId) {
      const target = project.layers.find(l => l.id === replacingImageLayerId);
      replacingImageLayerId = null;
      if (target) {
        mutate(() => { Object.assign(target, { src }); });
        return;
      }
    }
    const W = project.slideWidth;
    const H = project.slideHeight;
    const spanW = Math.min(W * 1.4, Math.max(W * 0.65, width));
    const drawW = Math.round(spanW);
    const drawH = Math.round(clampNum(drawW * (height / width), 180, H * 0.72, 480));
    const id = nextLayerId();
    // Place slightly across slide seam if there is a next slide to demonstrate spanning right away
    const startX = activeSlide < project.slideCount - 1
      ? activeSlide * W + Math.round(W * 0.5)
      : activeSlide * W + Math.round((W - drawW) / 2);
    mutate(() => {
      project.layers.push({
        id,
        type: 'image',
        src,
        fit: 'cover',
        x: startX,
        y: Math.round((H - drawH) / 2),
        w: drawW,
        h: drawH,
        radius: 20,
        opacity: 1,
        rotate: 0
      });
      selectedLayerId = id;
    });
    switchInspectorTab('layer');
    showToast(tr('imageAdded'));
  } catch {
    replacingImageLayerId = null;
    showToast(tr('imageError'));
  }
}

// Templates Modal
function renderTemplatesList() {
  const wrap = el('templatesList');
  wrap.replaceChildren();
  const isZh = activeLang() === 'zh-TW' || activeLang() === 'zh-CN';
  for (const tpl of STARTER_CATALOG) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'template-card';
    const strip = document.createElement('div');
    strip.className = 'template-preview-strip';
    for (const c of tpl.colors) {
      const s = document.createElement('span');
      s.style.background = c;
      strip.appendChild(s);
    }
    const title = document.createElement('strong');
    title.textContent = isZh ? tpl.titleZh : tpl.titleEn;
    const desc = document.createElement('small');
    desc.textContent = isZh ? tpl.descZh : tpl.descEn;
    card.append(strip, title, desc);
    card.onclick = () => {
      mutate(() => {
        project = buildStarterProject(tpl.id, activeLang());
        activeSlide = 0;
        selectedLayerId = null;
      });
      templatesDialog.close();
      setZoom(computeFitZoom());
      scrollToSlide(0);
      showToast(tr('templateLoaded'));
    };
    wrap.appendChild(card);
  }
}

// Export Handlers (Sequential per-slide canvas render to keep peak RAM tiny on iOS Safari)
function setExportBusy(busy, message) {
  isExporting = busy;
  el('exportZipBtn').disabled = busy;
  el('exportPdfBtn').disabled = busy;
  el('exportCurrentBtn').disabled = busy;
  el('exportStatus').textContent = message || '';
}

function safeFileSlug() {
  const cleaned = String(project.title || 'carousel')
    .trim().toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff_-]+/g, '-').replace(/^-+|-+$/g, '');
  return cleaned.slice(0, 40) || 'carousel';
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(b => b ? resolve(b) : reject(Error('toBlob failed')), type, quality);
  });
}

async function exportAllPngZip() {
  if (isExporting) return;
  const cache = new Map();
  const entries = [];
  try {
    for (let i = 0; i < project.slideCount; i++) {
      setExportBusy(true, tr('exportingSlide', { n: i + 1, total: project.slideCount }));
      const canvas = await renderSlideToCanvas(project, i, cache);
      const blob = await canvasToBlob(canvas, 'image/png');
      const buf = new Uint8Array(await blob.arrayBuffer());
      entries.push({ name: `slide-${String(i + 1).padStart(2, '0')}.png`, data: buf });
      canvas.width = canvas.height = 0;
    }
    const zipBytes = buildZipBytes(entries);
    downloadBlob(new Blob([zipBytes], { type: 'application/zip' }), safeFileSlug() + '-slides.zip');
    setExportBusy(false, tr('exportDoneZip', { total: project.slideCount }));
    showToast(tr('exportDoneZip', { total: project.slideCount }));
  } catch {
    setExportBusy(false, tr('exportError'));
    showToast(tr('exportError'));
  }
}

async function exportLinkedInPdf() {
  if (isExporting) return;
  const cache = new Map();
  const slides = [];
  try {
    for (let i = 0; i < project.slideCount; i++) {
      setExportBusy(true, tr('exportingSlide', { n: i + 1, total: project.slideCount }));
      const canvas = await renderSlideToCanvas(project, i, cache);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
      slides.push({
        jpegBytes: dataUrlToBytes(dataUrl),
        widthPx: project.slideWidth,
        heightPx: project.slideHeight
      });
      canvas.width = canvas.height = 0;
    }
    const pdfBytes = buildPdfBytes(slides);
    downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), safeFileSlug() + '-carousel.pdf');
    setExportBusy(false, tr('exportDonePdf', { total: project.slideCount }));
    showToast(tr('exportDonePdf', { total: project.slideCount }));
  } catch {
    setExportBusy(false, tr('exportError'));
    showToast(tr('exportError'));
  }
}

async function exportCurrentSlidePng() {
  if (isExporting) return;
  try {
    setExportBusy(true, tr('exportingSlide', { n: activeSlide + 1, total: project.slideCount }));
    const canvas = await renderSlideToCanvas(project, activeSlide, new Map());
    const blob = await canvasToBlob(canvas, 'image/png');
    canvas.width = canvas.height = 0;
    downloadBlob(blob, `${safeFileSlug()}-slide-${String(activeSlide + 1).padStart(2, '0')}.png`);
    const msg = tr('exportDonePng', { n: activeSlide + 1 });
    setExportBusy(false, msg);
    showToast(msg);
  } catch {
    setExportBusy(false, tr('exportError'));
    showToast(tr('exportError'));
  }
}

function exportProjectJson() {
  const payload = JSON.stringify(project, null, 2);
  downloadBlob(new Blob([payload], { type: 'application/json' }), safeFileSlug() + '-backup.json');
  showToast(tr('backupSaved'));
  el('exportStatus').textContent = tr('backupSaved');
}

// Language Translation
function translate() {
  const code = activeLang();
  const t = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appName || 'Carousel Maker';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  el('closeExportBtn').setAttribute('aria-label', t.close);
  el('closeTemplatesBtn').setAttribute('aria-label', t.close);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (t[key] !== undefined) node.textContent = t[key];
  }
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'carousel-maker', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  renderInspector();
  if (templatesDialog.open) renderTemplatesList();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(LANG_KEY, choice);
    else localStorage.removeItem(LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });

// Wire Controls
el('help').onclick = () => helpDialog.showModal();
el('openExport').onclick = () => {
  el('exportStatus').textContent = '';
  el('exportSpecLabel').textContent = `${project.slideCount} slides · ${project.slideWidth}×${project.slideHeight}`;
  exportDialog.showModal();
};
el('openTemplates').onclick = () => {
  renderTemplatesList();
  templatesDialog.showModal();
};

el('undoBtn').onclick = () => {
  if (!undoStack.length) return;
  let parsed;
  try { parsed = sanitizeProject(JSON.parse(undoStack.pop())); } catch { return; }
  if (!parsed) return;
  redoStack.push(cloneProject());
  project = parsed;
  activeSlide = Math.min(activeSlide, project.slideCount - 1);
  if (!project.layers.some(l => l.id === selectedLayerId)) selectedLayerId = null;
  renderAll();
  scheduleSave();
};
el('redoBtn').onclick = () => {
  if (!redoStack.length) return;
  let parsed;
  try { parsed = sanitizeProject(JSON.parse(redoStack.pop())); } catch { return; }
  if (!parsed) return;
  undoStack.push(cloneProject());
  project = parsed;
  activeSlide = Math.min(activeSlide, project.slideCount - 1);
  if (!project.layers.some(l => l.id === selectedLayerId)) selectedLayerId = null;
  renderAll();
  scheduleSave();
};

el('addTextBtn').onclick = addTextLayer;
el('quickAddText').onclick = addTextLayer;
el('addShapeBtn').onclick = addShapeLayer;
el('addImageBtn').onclick = () => { replacingImageLayerId = null; el('imageInput').click(); };
el('quickAddImage').onclick = () => { replacingImageLayerId = null; el('imageInput').click(); };
el('replaceImageBtn').onclick = () => {
  if (!selectedLayerId) return;
  replacingImageLayerId = selectedLayerId;
  el('imageInput').click();
};
el('imageInput').onchange = (e) => {
  const f = e.target.files?.[0];
  if (f) handleImageFile(f);
  e.target.value = '';
};

// Drag-and-drop image directly onto panoramic viewport
el('canvasViewport').addEventListener('dragover', (e) => {
  if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
});
el('canvasViewport').addEventListener('drop', (e) => {
  e.preventDefault();
  const f = e.dataTransfer?.files?.[0];
  if (f && f.type.startsWith('image/')) handleImageFile(f);
});

el('toggleGuidesBtn').onclick = () => {
  showGuides = !showGuides;
  el('toggleGuidesBtn').classList.toggle('active', showGuides);
  el('toggleGuidesBtn').setAttribute('aria-pressed', String(showGuides));
  renderCanvas();
};
el('zoomInBtn').onclick = () => setZoom(zoom + 0.06);
el('zoomOutBtn').onclick = () => setZoom(zoom - 0.06);
el('zoomFitBtn').onclick = () => setZoom(computeFitZoom());

el('addSlideBtn').onclick = addSlide;
el('ratioSelect').onchange = (e) => {
  const key = e.target.value;
  if (!Object.hasOwn(RATIO_PRESETS, key)) return;
  const oldW = project.slideWidth;
  const oldH = project.slideHeight;
  const next = RATIO_PRESETS[key];
  mutate(() => {
    const sx = next.w / oldW;
    const sy = next.h / oldH;
    project.ratio = key;
    project.slideWidth = next.w;
    project.slideHeight = next.h;
    for (const l of project.layers) {
      l.x = Math.round(l.x * sx);
      l.y = Math.round(l.y * sy);
      l.w = Math.round(l.w * sx);
      l.h = Math.round(l.h * sy);
      if (l.type === 'text') l.fontSize = Math.round(clampNum(l.fontSize * Math.min(sx, sy), 18, 220, 56));
    }
  });
  setZoom(computeFitZoom());
};

el('tabLayer').onclick = () => switchInspectorTab('layer');
el('tabDeck').onclick = () => switchInspectorTab('deck');

// Selected layer actions
el('dupLayerBtn').onclick = () => {
  const sel = getSelectedLayer();
  if (!sel) return;
  const id = nextLayerId();
  mutate(() => {
    project.layers.push({ ...sel, id, x: sel.x + 48, y: sel.y + 48 });
    selectedLayerId = id;
  });
};
el('delLayerBtn').onclick = () => {
  if (!selectedLayerId) return;
  mutate(() => {
    project.layers = project.layers.filter(l => l.id !== selectedLayerId);
    selectedLayerId = null;
  });
};
el('fitSlideBtn').onclick = () => {
  const sel = getSelectedLayer();
  if (!sel) return;
  const W = project.slideWidth;
  mutate(() => {
    sel.x = activeSlide * W + 76;
    sel.w = W - 152;
  });
};
el('spanTwoBtn').onclick = () => {
  const sel = getSelectedLayer();
  if (!sel) return;
  const W = project.slideWidth;
  const startSlide = Math.min(activeSlide, Math.max(0, project.slideCount - 2));
  mutate(() => {
    sel.x = startSlide * W + Math.round(W * 0.45);
    sel.w = Math.round(W * 1.1);
  });
};
el('centerSlideBtn').onclick = () => {
  const sel = getSelectedLayer();
  if (!sel) return;
  const W = project.slideWidth;
  mutate(() => {
    sel.x = Math.round(activeSlide * W + (W - sel.w) / 2);
  });
};
el('sendBackBtn').onclick = () => {
  const idx = project.layers.findIndex(l => l.id === selectedLayerId);
  if (idx <= 0) return;
  mutate(() => {
    const [item] = project.layers.splice(idx, 1);
    project.layers.splice(idx - 1, 0, item);
  });
};
el('bringFwdBtn').onclick = () => {
  const idx = project.layers.findIndex(l => l.id === selectedLayerId);
  if (idx < 0 || idx >= project.layers.length - 1) return;
  mutate(() => {
    const [item] = project.layers.splice(idx, 1);
    project.layers.splice(idx + 1, 0, item);
  });
};

// Text field bindings
el('textContentInput').oninput = (e) => {
  const sel = getSelectedLayer();
  if (!sel || sel.type !== 'text') return;
  mutateDebouncedHistory(() => { sel.text = e.target.value; });
};
el('fontFamilySelect').onchange = (e) => {
  const sel = getSelectedLayer();
  if (!sel || sel.type !== 'text') return;
  mutate(() => { sel.fontFamily = e.target.value; });
};
el('fontWeightSelect').onchange = (e) => {
  const sel = getSelectedLayer();
  if (!sel || sel.type !== 'text') return;
  mutate(() => { sel.fontWeight = e.target.value; });
};
el('fontSizeInput').oninput = (e) => {
  const sel = getSelectedLayer();
  if (!sel || sel.type !== 'text') return;
  mutateDebouncedHistory(() => { sel.fontSize = Number(e.target.value); });
};
el('lineHeightInput').oninput = (e) => {
  const sel = getSelectedLayer();
  if (!sel || sel.type !== 'text') return;
  mutateDebouncedHistory(() => { sel.lineHeight = Number(e.target.value); });
};
el('textColorInput').oninput = (e) => {
  const sel = getSelectedLayer();
  if (!sel || sel.type !== 'text') return;
  mutateDebouncedHistory(() => { sel.color = e.target.value; });
};
el('textBgInput').oninput = (e) => {
  const sel = getSelectedLayer();
  if (!sel || sel.type !== 'text') return;
  mutateDebouncedHistory(() => { sel.bgColor = e.target.value; });
};
el('clearTextBgBtn').onclick = () => {
  const sel = getSelectedLayer();
  if (!sel || sel.type !== 'text') return;
  mutate(() => { sel.bgColor = ''; });
};
for (const [id, align] of [['alignLeftBtn', 'left'], ['alignCenterBtn', 'center'], ['alignRightBtn', 'right']]) {
  el(id).onclick = () => {
    const sel = getSelectedLayer();
    if (!sel || sel.type !== 'text') return;
    mutate(() => { sel.align = align; });
  };
}

// Image field bindings
el('imgFitSelect').onchange = (e) => {
  const sel = getSelectedLayer();
  if (!sel || sel.type !== 'image') return;
  mutate(() => { sel.fit = e.target.value; });
};

// Shape field bindings
el('shapeKindSelect').onchange = (e) => {
  const sel = getSelectedLayer();
  if (!sel || sel.type !== 'shape') return;
  mutate(() => { sel.shapeKind = e.target.value; });
};
el('shapeFillInput').oninput = (e) => {
  const sel = getSelectedLayer();
  if (!sel || sel.type !== 'shape') return;
  mutateDebouncedHistory(() => { sel.fill = e.target.value; });
};
el('shapeStrokeInput').oninput = (e) => {
  const sel = getSelectedLayer();
  if (!sel || sel.type !== 'shape') return;
  mutateDebouncedHistory(() => { sel.strokeWidth = Number(e.target.value); });
};
el('shapeStrokeColorInput').oninput = (e) => {
  const sel = getSelectedLayer();
  if (!sel || sel.type !== 'shape') return;
  mutateDebouncedHistory(() => { sel.strokeColor = e.target.value; });
};

// Common geometry
el('layerRadiusInput').oninput = (e) => {
  const sel = getSelectedLayer();
  if (!sel) return;
  mutateDebouncedHistory(() => { sel.radius = Number(e.target.value); });
};
el('layerOpacityInput').oninput = (e) => {
  const sel = getSelectedLayer();
  if (!sel) return;
  mutateDebouncedHistory(() => { sel.opacity = Number(e.target.value); });
};
el('layerRotateInput').oninput = (e) => {
  const sel = getSelectedLayer();
  if (!sel) return;
  mutateDebouncedHistory(() => { sel.rotate = Number(e.target.value); });
};

// Deck controls
el('deckTitleInput').oninput = (e) => mutateDebouncedHistory(() => { project.title = e.target.value; });
el('bgColorAInput').oninput = (e) => mutateDebouncedHistory(() => { project.bgColorA = e.target.value; });
el('bgColorBInput').oninput = (e) => mutateDebouncedHistory(() => { project.bgColorB = e.target.value; });
el('bgPatternSelect').onchange = (e) => mutate(() => { project.bgPattern = e.target.value; });
el('handleInput').oninput = (e) => mutateDebouncedHistory(() => { project.handle = e.target.value; });
el('showCounterInput').onchange = (e) => mutate(() => { project.showCounter = e.target.checked; });
el('showSwipeHintInput').onchange = (e) => mutate(() => { project.showSwipeHint = e.target.checked; });
el('moveSlideLeftBtn').onclick = () => moveSlide(-1);
el('moveSlideRightBtn').onclick = () => moveSlide(1);
el('dupSlideBtn').onclick = duplicateSlide;
el('delSlideBtn').onclick = deleteSlide;
el('resetDeckBtn').onclick = () => {
  mutate(() => {
    project = buildStarterProject('editorial', activeLang());
    activeSlide = 0;
    selectedLayerId = null;
  });
  setZoom(computeFitZoom());
  scrollToSlide(0);
  showToast(tr('templateLoaded'));
};

// Export & Backup
el('exportZipBtn').onclick = exportAllPngZip;
el('exportPdfBtn').onclick = exportLinkedInPdf;
el('exportCurrentBtn').onclick = exportCurrentSlidePng;
el('exportJsonBtn').onclick = exportProjectJson;
el('importJsonBtn').onclick = () => el('jsonFileInput').click();
el('jsonFileInput').onchange = async (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  try {
    const parsed = sanitizeProject(JSON.parse(await f.text()));
    if (!parsed) throw Error('Invalid');
    mutate(() => {
      project = parsed;
      activeSlide = 0;
      selectedLayerId = null;
    });
    setZoom(computeFitZoom());
    el('exportStatus').textContent = tr('backupLoaded');
    showToast(tr('backupLoaded'));
  } catch {
    el('exportStatus').textContent = tr('backupInvalid');
    showToast(tr('backupInvalid'));
  }
};

// Keyboard Shortcuts
document.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  const mod = e.ctrlKey || e.metaKey;
  if (mod && !e.altKey && e.key.toLowerCase() === 'z' && !typing) {
    e.preventDefault();
    if (e.shiftKey) el('redoBtn').click();
    else el('undoBtn').click();
    return;
  }
  if (mod && !e.altKey && e.key.toLowerCase() === 'y' && !typing) {
    e.preventDefault();
    el('redoBtn').click();
    return;
  }
  if (typing || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape' && selectedLayerId) {
    selectedLayerId = null;
    renderAll();
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedLayerId) {
    e.preventDefault();
    el('delLayerBtn').click();
  } else if (selectedLayerId && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
    const sel = getSelectedLayer();
    if (!sel) return;
    e.preventDefault();
    const step = e.shiftKey ? 40 : 10;
    mutateDebouncedHistory(() => {
      if (e.key === 'ArrowLeft') sel.x -= step;
      if (e.key === 'ArrowRight') sel.x += step;
      if (e.key === 'ArrowUp') sel.y -= step;
      if (e.key === 'ArrowDown') sel.y += step;
    });
  }
});

// Initialize
translate();
zoom = computeFitZoom();
el('zoomReadout').textContent = Math.round(zoom * 100) + '%';
renderAll();
window.addEventListener('resize', () => {
  const vp = el('canvasViewport');
  if (!vp) return;
  renderCanvasBadges();
});
