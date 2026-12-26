'use strict';

// Curated editorial palettes & starter carousel decks (including real procedural
// spanning artwork so users can immediately see and drag cross-slide imagery).

const EDITORIAL_PALETTES = [
  { id: 'paper', nameEn: 'Paper', nameZh: '暖紙', bgA: '#f7f5ef', bgB: '#ece8dd', ink: '#1f2421', accent: '#26463c', accent2: '#c56b48' },
  { id: 'studio', nameEn: 'Charcoal', nameZh: '墨岩', bgA: '#1d2220', bgB: '#2a322f', ink: '#f4f2ec', accent: '#d89b72', accent2: '#89a89a' },
  { id: 'mist', nameEn: 'Mist', nameZh: '海霧', bgA: '#eef2f3', bgB: '#dce4e7', ink: '#1f2930', accent: '#2d5564', accent2: '#c27b60' },
  { id: 'sage', nameEn: 'Sage', nameZh: '青苔', bgA: '#e8eee9', bgB: '#d6e1d8', ink: '#1d2b24', accent: '#26463c', accent2: '#b36a4e' },
  { id: 'clay', nameEn: 'Terracotta', nameZh: '陶土', bgA: '#f5ece6', bgB: '#e9d8cd', ink: '#2c221d', accent: '#99482e', accent2: '#325247' },
  { id: 'mono', nameEn: 'Gallery', nameZh: '純白', bgA: '#ffffff', bgB: '#f2f2ef', ink: '#141413', accent: '#141413', accent2: '#6b706d' }
];

const RATIO_PRESETS = {
  '4:5': { w: 1080, h: 1350, label: '4:5 IG' },
  '1:1': { w: 1080, h: 1080, label: '1:1' },
  '16:9': { w: 1600, h: 900, label: '16:9' },
  '9:16': { w: 1080, h: 1920, label: '9:16' }
};

// Generate tasteful abstract architectural artwork as a local data URL (zero external files).
function makeArtworkDataUrl(style) {
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 560;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  if (style === 'arch') {
    const g = ctx.createLinearGradient(0, 0, 960, 560);
    g.addColorStop(0, '#c87250');
    g.addColorStop(0.55, '#d99873');
    g.addColorStop(1, '#e8d0b9');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 560);

    // Sculptural architectural arches & shadows
    ctx.fillStyle = '#26463c';
    ctx.fillRect(0, 390, 960, 170);
    ctx.fillStyle = '#f7f5ef';
    ctx.beginPath();
    ctx.arc(320, 390, 210, Math.PI, 0);
    ctx.lineTo(530, 390);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1b332b';
    ctx.beginPath();
    ctx.arc(320, 390, 128, Math.PI, 0);
    ctx.lineTo(448, 390);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(247,245,239,0.92)';
    ctx.beginPath();
    ctx.arc(715, 165, 92, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(60, 88);
    ctx.lineTo(900, 88);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(247,245,239,0.28)';
    ctx.beginPath();
    ctx.moveTo(0, 445);
    ctx.lineTo(960, 445);
    ctx.stroke();
  } else if (style === 'studio') {
    const g = ctx.createLinearGradient(0, 0, 960, 560);
    g.addColorStop(0, '#2a413b');
    g.addColorStop(1, '#121917');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 560);
    ctx.fillStyle = '#d89b72';
    ctx.beginPath();
    ctx.arc(480, 280, 195, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(18,25,23,0.9)';
    ctx.fillRect(360, 180, 520, 240);
    ctx.strokeStyle = '#e7dfd0';
    ctx.lineWidth = 4;
    ctx.strokeRect(120, 110, 720, 340);
    ctx.fillStyle = 'rgba(231,223,208,0.18)';
    for (let x = 180; x < 840; x += 64) {
      ctx.fillRect(x, 110, 2, 340);
    }
  } else {
    const g = ctx.createLinearGradient(0, 0, 960, 560);
    g.addColorStop(0, '#d6e3e8');
    g.addColorStop(0.6, '#7b99a3');
    g.addColorStop(1, '#264653');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 960, 560);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(0, 410);
    ctx.quadraticCurveTo(280, 220, 560, 350);
    ctx.quadraticCurveTo(760, 440, 960, 250);
    ctx.lineTo(960, 560);
    ctx.lineTo(0, 560);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f4f7f8';
    ctx.beginPath();
    ctx.arc(760, 145, 76, 0, Math.PI * 2);
    ctx.fill();
  }
  return c.toDataURL('image/jpeg', 0.88);
}

function buildStarterProject(templateId, lang) {
  const isZh = lang === 'zh-TW' || lang === 'zh-CN';
  const id = (n) => 'L' + n;

  if (templateId === 'product') {
    const art = makeArtworkDataUrl('studio');
    return {
      schema: 1,
      title: isZh ? '產品亮點預告' : 'Product Teaser',
      ratio: '4:5',
      slideWidth: 1080,
      slideHeight: 1350,
      slideCount: 4,
      bgColorA: '#1d2220',
      bgColorB: '#2a322f',
      bgPattern: 'grid',
      handle: '@studio.notes',
      showCounter: true,
      showSwipeHint: true,
      layers: [
        { id: id(1), type: 'shape', shapeKind: 'pill', x: 76, y: 156, w: 280, h: 62, fill: '#d89b72', radius: 31, strokeWidth: 0, strokeColor: '#1f2421', opacity: 1, rotate: 0 },
        { id: id(2), type: 'text', x: 96, y: 169, w: 240, h: 48, text: isZh ? '新品搶先看' : 'NEW RELEASE', fontFamily: 'mono', fontWeight: '700', fontSize: 28, lineHeight: 1.2, color: '#1d2220', bgColor: '', align: 'center', radius: 0, opacity: 1, rotate: 0 },
        { id: id(3), type: 'text', x: 76, y: 268, w: 920, h: 360, text: isZh ? '把複雜流程\n收進一個\n安靜的畫面' : 'Less clutter.\nMore room\nto think.', fontFamily: 'serif', fontWeight: '700', fontSize: 112, lineHeight: 1.08, color: '#f4f2ec', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
        { id: id(4), type: 'image', src: art, fit: 'cover', x: 460, y: 690, w: 1280, h: 520, radius: 28, opacity: 1, rotate: 0 },
        { id: id(5), type: 'text', x: 1156, y: 260, w: 900, h: 180, text: isZh ? '01  跨頁延伸視覺' : '01  Seamless spans', fontFamily: 'sans', fontWeight: '700', fontSize: 78, lineHeight: 1.15, color: '#f4f2ec', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
        { id: id(6), type: 'text', x: 1156, y: 400, w: 880, h: 220, text: isZh ? '同一張圖片直接橫跨多頁，\n匯出時自動精準切片對齊。' : 'Drop one image across two\nslides and export pixel-perfect\nslices with zero gaps.', fontFamily: 'sans', fontWeight: '400', fontSize: 44, lineHeight: 1.45, color: '#cdd6d2', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
        { id: id(7), type: 'shape', shapeKind: 'line', x: 2236, y: 230, w: 1240, h: 10, fill: '#d89b72', radius: 5, strokeWidth: 0, strokeColor: '#000000', opacity: 1, rotate: 0 },
        { id: id(8), type: 'text', x: 2236, y: 290, w: 910, h: 420, text: isZh ? '離線運作\n免登入\n一鍵匯出\nPNG 與 PDF' : '100% local.\nNo account.\nPNG zip &\nLinkedIn PDF.', fontFamily: 'serif', fontWeight: '700', fontSize: 96, lineHeight: 1.18, color: '#f4f2ec', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
        { id: id(9), type: 'text', x: 3326, y: 420, w: 910, h: 220, text: isZh ? '滑完記得收藏\n下次做簡報直接套用' : 'Save this post\nfor your next launch.', fontFamily: 'sans', fontWeight: '700', fontSize: 78, lineHeight: 1.25, color: '#f4f2ec', bgColor: '', align: 'center', radius: 0, opacity: 1, rotate: 0 },
        { id: id(10), type: 'shape', shapeKind: 'pill', x: 3560, y: 740, w: 440, h: 96, fill: '#d89b72', radius: 48, strokeWidth: 0, strokeColor: '#000000', opacity: 1, rotate: 0 },
        { id: id(11), type: 'text', x: 3580, y: 762, w: 400, h: 60, text: isZh ? '立即試做 →' : 'Try it offline →', fontFamily: 'sans', fontWeight: '700', fontSize: 40, lineHeight: 1.2, color: '#1d2220', bgColor: '', align: 'center', radius: 0, opacity: 1, rotate: 0 }
      ]
    };
  }

  if (templateId === 'photo') {
    const art = makeArtworkDataUrl('horizon');
    return {
      schema: 1,
      title: isZh ? '全景影像故事' : 'Photo Story Breakdown',
      ratio: '1:1',
      slideWidth: 1080,
      slideHeight: 1080,
      slideCount: 3,
      bgColorA: '#eef2f3',
      bgColorB: '#dce4e7',
      bgPattern: 'dots',
      handle: '@photo.essay',
      showCounter: true,
      showSwipeHint: true,
      layers: [
        { id: id(1), type: 'image', src: art, fit: 'cover', x: 180, y: 390, w: 1920, h: 520, radius: 24, opacity: 1, rotate: 0 },
        { id: id(2), type: 'text', x: 76, y: 150, w: 920, h: 200, text: isZh ? '一張照片\n切出電影感滑動' : 'One panorama.\nThree frames.', fontFamily: 'serif', fontWeight: '700', fontSize: 82, lineHeight: 1.12, color: '#1f2930', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
        { id: id(3), type: 'text', x: 1160, y: 180, w: 900, h: 160, text: isZh ? '把構圖重心放在中線，滑過去才有驚喜。' : 'Place your focal subject near the seam to pull readers into frame 02.', fontFamily: 'sans', fontWeight: '500', fontSize: 40, lineHeight: 1.38, color: '#2d5564', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
        { id: id(4), type: 'text', x: 2246, y: 260, w: 910, h: 280, text: isZh ? '留白也是一種\n視覺節奏' : 'White space\nis part of\nthe story.', fontFamily: 'serif', fontWeight: '700', fontSize: 86, lineHeight: 1.15, color: '#1f2930', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
        { id: id(5), type: 'shape', shapeKind: 'rect', x: 2246, y: 690, w: 460, h: 12, fill: '#c27b60', radius: 6, strokeWidth: 0, strokeColor: '#000000', opacity: 1, rotate: 0 },
        { id: id(6), type: 'text', x: 2246, y: 740, w: 860, h: 180, text: isZh ? '點擊「匯出」一鍵取得\n全尺寸切片 ZIP 或多頁 PDF。' : 'Hit Export for full-res PNG slices (.zip) or a multi-page LinkedIn PDF.', fontFamily: 'sans', fontWeight: '400', fontSize: 38, lineHeight: 1.45, color: '#3b4b54', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 }
      ]
    };
  }

  // Default starter: "Editorial" 5-slide seamless carousel demonstrating cross-slide artwork & typography
  const art = makeArtworkDataUrl('arch');
  return {
    schema: 1,
    title: isZh ? '滑動簡報拼圖示範' : 'Seamless Carousel Habits',
    ratio: '4:5',
    slideWidth: 1080,
    slideHeight: 1350,
    slideCount: 5,
    bgColorA: '#f7f5ef',
    bgColorB: '#ece8dd',
    bgPattern: 'dots',
    handle: '@yourhandle',
    showCounter: true,
    showSwipeHint: true,
    layers: [
      // Cross-slide spanning architectural artwork bridging Slide 1 → Slide 2
      { id: id(1), type: 'image', src: art, fit: 'cover', x: 520, y: 745, w: 1240, h: 455, radius: 24, opacity: 1, rotate: 0 },
      // Spanning subtle ribbon bar bridging Slide 3 → Slide 4
      { id: id(2), type: 'shape', shapeKind: 'pill', x: 2680, y: 920, w: 1120, h: 120, fill: '#26463c', radius: 60, strokeWidth: 0, strokeColor: '#000000', opacity: 0.94, rotate: 0 },
      { id: id(3), type: 'text', x: 2740, y: 950, w: 1000, h: 72, text: isZh ? '持續滑動 · 視覺無縫銜接 →' : 'KEEP SWIPING · ONE CONTINUOUS CANVAS →', fontFamily: 'mono', fontWeight: '700', fontSize: 30, lineHeight: 1.2, color: '#f7f5ef', bgColor: '', align: 'center', radius: 0, opacity: 1, rotate: 0 },
      // Decorative calm circle on Slide 5
      { id: id(4), type: 'shape', shapeKind: 'circle', x: 4720, y: 210, w: 320, h: 320, fill: '#c56b48', radius: 160, strokeWidth: 0, strokeColor: '#000000', opacity: 0.16, rotate: 0 },

      // Slide 1 Cover
      { id: id(5), type: 'shape', shapeKind: 'line', x: 76, y: 220, w: 120, h: 10, fill: '#c56b48', radius: 5, strokeWidth: 0, strokeColor: '#000000', opacity: 1, rotate: 0 },
      { id: id(6), type: 'text', x: 76, y: 270, w: 920, h: 360, text: isZh ? '做出讓人滑不停\n的無縫懶人包\n4 個設計習慣' : '4 calm habits\nfor seamless\ncarousels.', fontFamily: 'serif', fontWeight: '700', fontSize: 104, lineHeight: 1.1, color: '#1f2421', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
      { id: id(7), type: 'text', x: 76, y: 635, w: 720, h: 100, text: isZh ? '拖曳任何元素橫跨虛線，\n一鍵自動切片匯出。' : 'Drag any image across the dashed\nseam. Export sliced PNGs or PDF.', fontFamily: 'sans', fontWeight: '400', fontSize: 38, lineHeight: 1.4, color: '#59615c', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },

      // Slide 2
      { id: id(8), type: 'text', x: 1156, y: 210, w: 220, h: 90, text: '01', fontFamily: 'mono', fontWeight: '700', fontSize: 64, lineHeight: 1, color: '#c56b48', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
      { id: id(9), type: 'text', x: 1156, y: 315, w: 900, h: 200, text: isZh ? '讓圖片跨過\n頁面切線' : 'Bridge the seam\nwith one visual.', fontFamily: 'serif', fontWeight: '700', fontSize: 84, lineHeight: 1.14, color: '#1f2421', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
      { id: id(10), type: 'text', x: 1156, y: 550, w: 880, h: 180, text: isZh ? '左邊這張建築插畫直接橫跨第 1 與第 2 頁。\n點一下它，試著左右拖曳看看對齊吸附。' : 'Notice the artwork below crosses from slide 1\ninto slide 2. Click and drag it to feel seam snapping.', fontFamily: 'sans', fontWeight: '400', fontSize: 38, lineHeight: 1.48, color: '#47504b', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },

      // Slide 3
      { id: id(11), type: 'text', x: 2236, y: 210, w: 220, h: 90, text: '02', fontFamily: 'mono', fontWeight: '700', fontSize: 64, lineHeight: 1, color: '#c56b48', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
      { id: id(12), type: 'text', x: 2236, y: 315, w: 900, h: 200, text: isZh ? '每頁只講\n一個核心重點' : 'One clear idea\nper frame.', fontFamily: 'serif', fontWeight: '700', fontSize: 84, lineHeight: 1.14, color: '#1f2421', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
      { id: id(13), type: 'text', x: 2236, y: 560, w: 860, h: 240, text: isZh ? '留白不是浪費空間，\n而是讓讀者在手機螢幕上\n一眼就抓到重點。' : 'Generous margins give mobile\nreaders room to breathe.\nKeep paragraphs under 3 lines.', fontFamily: 'sans', fontWeight: '400', fontSize: 42, lineHeight: 1.5, color: '#47504b', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },

      // Slide 4
      { id: id(14), type: 'text', x: 3316, y: 210, w: 220, h: 90, text: '03', fontFamily: 'mono', fontWeight: '700', fontSize: 64, lineHeight: 1, color: '#c56b48', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
      { id: id(15), type: 'text', x: 3316, y: 315, w: 900, h: 200, text: isZh ? '統一字級與\n低彩度配色' : 'Keep rhythm\nquiet & steady.', fontFamily: 'serif', fontWeight: '700', fontSize: 84, lineHeight: 1.14, color: '#1f2421', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
      { id: id(16), type: 'text', x: 3316, y: 560, w: 860, h: 220, text: isZh ? '右欄「整份簡報」可一鍵切換\n6 組編輯台配色與網格背景，\n所有頁首帳號與頁碼自動同步。' : 'Switch between 6 curated palettes\nin the Deck tab. Handles and page\ncounters update everywhere automatically.', fontFamily: 'sans', fontWeight: '400', fontSize: 40, lineHeight: 1.48, color: '#47504b', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },

      // Slide 5 Closing
      { id: id(17), type: 'text', x: 4396, y: 210, w: 220, h: 90, text: '04', fontFamily: 'mono', fontWeight: '700', fontSize: 64, lineHeight: 1, color: '#c56b48', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
      { id: id(18), type: 'text', x: 4396, y: 330, w: 900, h: 240, text: isZh ? '全部在本機完成\n一鍵匯出切片' : 'Zero uploads.\nSlice & post.', fontFamily: 'serif', fontWeight: '700', fontSize: 92, lineHeight: 1.14, color: '#1f2421', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
      { id: id(19), type: 'shape', shapeKind: 'rect', x: 4396, y: 650, w: 900, h: 220, fill: '#26463c', radius: 22, strokeWidth: 0, strokeColor: '#000000', opacity: 1, rotate: 0 },
      { id: id(20), type: 'text', x: 4446, y: 702, w: 800, h: 120, text: isZh ? 'IG：下載全頁 PNG 壓縮包 (.zip)\nLinkedIn：下載多頁 PDF 文件' : 'Instagram → PNG slices (.zip)\nLinkedIn → Multi-page PDF', fontFamily: 'sans', fontWeight: '600', fontSize: 40, lineHeight: 1.5, color: '#faf9f5', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 },
      { id: id(21), type: 'text', x: 4396, y: 950, w: 900, h: 90, text: isZh ? '點右上角「匯出」立即試試。' : 'Tap Export above to slice your deck.', fontFamily: 'sans', fontWeight: '500', fontSize: 38, lineHeight: 1.4, color: '#59615c', bgColor: '', align: 'left', radius: 0, opacity: 1, rotate: 0 }
    ]
  };
}

const STARTER_CATALOG = [
  { id: 'editorial', titleEn: 'Editorial Habits (5 slides · 4:5)', titleZh: '編輯台懶人包（5 頁 · 4:5）', descEn: 'Warm paper palette with cross-slide artwork & swipe banner.', descZh: '暖紙色調、跨頁建築插畫與無縫滑動飾條。', colors: ['#f7f5ef', '#ece8dd', '#c56b48', '#26463c', '#f7f5ef'] },
  { id: 'product', titleEn: 'Product Teaser (4 slides · 4:5)', titleZh: '產品亮點預告（4 頁 · 4:5）', descEn: 'Dark studio backdrop with hairline grid & bold cover.', descZh: '墨岩深色工作台、細線格紋與高對比封面。', colors: ['#1d2220', '#2a322f', '#d89b72', '#26463c'] },
  { id: 'photo', titleEn: 'Photo Story (3 slides · 1:1)', titleZh: '全景影像故事（3 頁 · 1:1）', descEn: 'Square panoramic photo spread across slides 1 & 2.', descZh: '正方形構圖，示範全景攝影橫跨前兩頁。', colors: ['#eef2f3', '#7b99a3', '#c27b60'] }
];

if (typeof module !== 'undefined') {
  module.exports = { EDITORIAL_PALETTES, RATIO_PRESETS, STARTER_CATALOG, buildStarterProject };
}
