# Carousel Maker

**Carousel Maker** is a 100% offline, zero-login static web app for designing seamless **Instagram & LinkedIn multi-slide carousels** on one continuous horizontal canvas. Drag images, shapes, and typography across slide seams, then slice and export locally as PNGs (`.zip`), a multi-page LinkedIn PDF, or individual slide PNGs.

- **Status:** `v001 · Beta` (pending GitHub Pages deployment)
- **Live URL (planned):** `https://peterkuo.github.io/carousel-maker/`
- **Directory:** `https://peterkuo.github.io/webApps/`
- **Author:** TaiOne — I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.
- **License:** [MIT License](./LICENSE)

## Core Features

- **Continuous Horizontal Canvas:** View all slides side by side with dashed seam guides, safe-zone overlays, zoom controls, and magnetic seam snapping while dragging layers.
- **Cross-Slide Elements:** Upload or drag-and-drop images, editorial shapes (rectangle, pill, circle, divider), and styled text across slide boundaries. Use **Span 2**, **Fit slide**, and **Center** shortcuts for quick alignment.
- **Zero-Dependency Local Slice Export:**
  - **All PNG slices (`.zip`)** — pure JavaScript lossless STORE ZIP archive (`slide-01.png`, `slide-02.png`, ...).
  - **LinkedIn PDF (multi-page)** — pure JavaScript PDF 1.4 generator embedding each slide as a JPEG XObject at exact aspect ratio.
  - **Current slide PNG** — instant single-slide download.
- **Built-in Starter Decks & Palettes:** Opens ready to interact with 3 starter layouts (Editorial Habits, Product Teaser, Photo Story), procedural spanning artwork, and 6 low-saturation editorial palettes.
- **Aspect Ratios & Slide Management:** `4:5 IG` (1080×1350), `1:1` (1080×1080), `16:9` (1600×900), and `9:16` (1080×1920), up to 12 slides with reorder, duplicate, and remove controls.
- **Undo/Redo & JSON Backup:** Full undo/redo history (`Ctrl/⌘+Z`, `Ctrl/⌘+Shift+Z`), local browser auto-save, and one-click `.json` project export/import.
- **Offline HTML & PWA Install:** Save a self-contained single-file HTML (`Ctrl+S` / `⌘S` or Help dialog) or add to your phone's Home Screen.

## Platforms & Offline Behavior

- Works on modern desktop and mobile browsers (Chrome, Edge, Safari, Firefox).
- Optimized for desktop (`1280×800`) and mobile (`390×844`).
- Images are automatically downsampled (max 1400px edge) and exported sequentially one slide canvas at a time to protect iOS Safari memory.
- **Updates:** Browser visits check for updates automatically. Installed Home Screen apps update only when you tap **Check for updates and install** inside Help (`?`). Downloaded offline HTML files never auto-update.

## Languages

- `v001 · Beta` provides full English (`en`) and Traditional Chinese (`zh-TW`) editor UI, plus all 18 languages for shared Help, Install, Version history, and Feedback chrome (other 16 locales temporarily fall back to English on Beta editor controls).

## Privacy & Analytics

- **Zero uploads:** Your images, text, and backups stay entirely on your device in browser memory / `localStorage`.
- **Analytics:** Only live visits on `https://peterkuo.github.io/carousel-maker/` send one anonymous cookieless page view to [GoatCounter](https://www.goatcounter.com/help/privacy) (`https://taione.goatcounter.com/count`, fixed path `/carousel-maker/`). Local, preview, installed offline, and downloaded HTML launches never send analytics.

## Local Development

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

No build step or npm dependencies required (Node.js 22.15+ / 24 recommended).
