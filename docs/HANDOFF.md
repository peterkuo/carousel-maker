# carousel-maker 專案交接

## 狀態總覽

- **狀態：本機已驗收提交，待 GH 發布員單線建倉與 Pages 發布**
- **版號**：`v001 · Beta`（`version.js` 為 `const RELEASE = 'v001';`，頁首低調顯示 `v001 · Beta` 與不可點擊純文字 `by TaiOne`）
- **分類**：(C) 可泛化通用工具（Top 100 #061｜攝影設計與繪畫工藝），不標記 `data-region`
- **預計 GitHub 倉庫與 Pages**：`https://github.com/peterkuo/carousel-maker` / `https://peterkuo.github.io/carousel-maker/`（**尚未建立遠端倉、尚未推送**）

## 目標與使用情境

對標 Canva / Taplio / Contentdrips，解決免費版匯出限制、強制登入與模版付費痛點：提供 100% 純前端離線橫向連續畫布，讓創作者在單一無縫視窗設計 IG/LinkedIn 多頁滑動懶人包、拖曳跨頁延伸圖片與色塊，並一鍵切片匯出全頁 PNG（`.zip`）、LinkedIn 多頁 PDF 或單頁 PNG。

## 使用者已確認的偏好、專案例外及原因

- 使用者當次明確授權從零實作、驗收、本機 `git commit`、填妥 18 語目錄名稱與交接文件、登記 Local `catalog.mjs` 並釋放鎖，嚴禁本對話執行 `gh repo create` 或推送 GitHub。
- Beta 試作期介面完整提供繁中（`zh-TW`）與英文（`en`）雙語編輯器文案，共用殼／說明／安裝／回饋保留完整 18 語系；其餘 16 語系產品控制項暫以英文備援，待轉正式版（移除 `Beta`）前補齊並通過 Persona QA。

## 檔案分工、資料保存、版本與快取機制

- `index.html` / `style.css`：無外部依賴之編輯器殼與響應式工作室排版（桌面 `1280×800` 雙欄、手機 `390×844` 上下流式配置、全可見按鈕 ≥ 44×44px）。
- `export.js`：純 JS 零依賴匯出模組（CRC32、STORE 無壓縮 `.zip`、PDF 1.4 `/DCTDecode` 多頁 PDF、逐頁 Canvas 算圖器，每頁處理完畢立即歸零釋放記憶體）。
- `templates.js`：6 組低彩度編輯台配色、4 種比例（`4:5`、`1:1`、`16:9`、`9:16`）與 3 套起始範本（含程序化建築／工作室／地平線抽象插畫，開箱即見跨頁圖片）。
- `app.js`：狀態管理、40 步 Undo/Redo、Pointer 拖曳／四角縮放／切線吸附、圖片上傳壓縮（上限 1400px）、`localStorage` 自動存檔（鍵名 `carousel-maker.project.v1` 與 `carousel-maker.language`）及 JSON 備份還原。
- `locales.js`：保留 18 語系共用鍵與完整 `en` / `zh-TW` 編輯器文案。
- `site.js` / `sw.js` / `download.js` / `versions.js`：瀏覽器自動查版與主畫面手動更新雙快取隔離、GoatCounter 統計（僅正式站 `/carousel-maker/`）、離線 HTML 下載與 `Ctrl+S`/`⌘S` 快捷鍵、歷史版本檢視。
- `tools/directory-names.json`：已填妥 18 語系公開目錄顯示名稱（`validateDirectoryNames` 通過）。
- `tools/icons.mjs`：純 Node 產製 `180/192/512` 客製連續滑動卡片＋跨頁陶土色飾條圖示。

## 單檔離線版產生與驗收、授權和素材來源

- 執行 `node tools/prepare-preview.mjs` 產生 `offline.html`，內含完整 `version.js`、`locales.js`、`export.js`、`templates.js`、`app.js`、`style.css` 與 MIT `LICENSE` 全文，無統計標籤、無外部資源，僅保留精確白名單之意見與許願箱連結。
- 無第三方 JS/CSS 套件、無外部字型或圖片，所有素材皆自製（詳見 `docs/RIGHTS.md`）。

## 本次更新的通用偏好與範本同步狀態

- 2026-12-26 開工已讀取 `webApp/AGENTS.md`、`webapp-kit/AGENTS.md`、`START.md`、`publishing.md`、`docs/TASTE.md`、`languages.md`、`legal.md`，依最新範本建立並保留 `.webapp-kit` 基準與 `docs/WEBAPP-RULES.md` 快照。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態

- Local `catalog.mjs`：已執行 `--add carousel-maker "Carousel Maker"` 與 `--refresh` 登記完成。
- GitHub 公開 `webApps` 目錄：**待 GH 發布員單線建倉、部署 Pages 並投遞 `directory-queue` 同步**。

## 本機預覽、測試、建置及發布指令

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址

- 分支：`main`（本機獨立 Git 倉，無遠端）
- 待 GH 發布員設定：`peterkuo/carousel-maker`（Public）、Pages 來源 `main` 根目錄、正式網址 `https://peterkuo.github.io/carousel-maker/`

## 如何查核線上版本與本機待發布內容

- 目前尚未建倉推送，正式站尚未上線。發布後比對 `git rev-parse HEAD` 與 `git ls-remote origin refs/heads/main`，並查核線上 `version.js`、首頁、`offline.html`、`history/index.json` 與 `/carousel-maker/` 統計路徑。

## 統計、搜尋驗證及索引狀態

- GoatCounter 端點 `https://taione.goatcounter.com/count`，固定路徑 `/carousel-maker/`（僅在 `https://peterkuo.github.io/carousel-maker/` 線上開啟時送出一次；本機／離線／下載檔絕不送出）。
- Google Search Console：尚未設定／待發布後另行評估。

## 已測項目與結果、實機待測項目

- **已通過驗證（2026-12-26）**：
  - `node --test tools/verify.mjs`：21/21 PASS（含 18 語系、`offline.html` 白名單與 MIT 授權、GoatCounter 隔離、ZIP STORE 與 PDF 1.4 結構測試、`templates.js` 範本測試、18 語系 `directory-names.json`、孤兒互動控件掃描、`history.mjs` 隔離檢查）
  - `node ../webapp-kit/tools/stability-lint.mjs carousel-maker`：0 error(s), 0 warn(s)
  - `node ../webapp-kit/tools/stability-smoke.mjs carousel-maker`：5/5 gates PASS
  - 無頭 Edge CDP 專項驗收（測完已移除暫存腳本與截圖）：9 支 JS `node --check` 零錯、109 個唯一 DOM id 無重複、無寫死根路徑、0 `console.error` / `pageerror` / 失敗請求；桌面 `1280×800` / 手機 `390×844` / 橫向 `844×390` / `de` 最長字 / `ar` RTL 均無水平溢位、零遮擋、觸控 ≥ 44px；完整走通繁中切換、`Span 2` 跨頁延伸、新增文字/色塊/頁面、Undo/Redo、套用範本、實跑 PNG `.zip`／多頁 PDF／單頁 PNG 匯出、`localStorage` 重整還原、`file://` 直開 `offline.html` 並確認桌機／手機截圖排版清晰。
- **實機待測**：iPhone Safari / iPad / Android Chrome 加入主畫面、實際下載之 `.zip` 與 `.pdf` 檔案開啟與上傳 LinkedIn/IG 預覽、區網觸控拖曳跨頁圖層體感。

## 已知限制與下一步

- 下一步（GH 發布員）：單線排隊執行建倉、推送 `main`、啟用 Pages、線上驗收與投遞 `directory-queue`。
- 轉正（移除 `Beta`）前待辦：補齊其餘 16 語系產品控制項翻譯，並執行 5 角色黑盒假人驗貨（Persona QA）。
- 已知限制：`localStorage` 配額約 5MB，若放入多張大型高解析 PNG 可能觸發配額提示（會自動提醒改用「匯出 JSON 備份」）；最多支援 12 頁。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T13:48:29.536Z
- **GitHub 儲存庫**：https://github.com/peterkuo/carousel-maker（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/carousel-maker/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs carousel-maker --sync --queue` 投遞至 `webApps` 待合批收錄。

## v002 回歸檢查

保留精簡外觀，檢查中心與四向邊緣是否命中同一按鈕。網頁與離線版都須可操作。

## v003 回歸檢查

讓窄螢幕的語言與說明鍵另起一列。避免擠出畫面，保留畫布內的橫向滑動、模板與匯出操作。
