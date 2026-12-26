# carousel-maker 專案規則

此為獨立的 GitHub Pages 靜態 Web App（Top 100 #061｜IG/LinkedIn 滑動簡報拼圖）。先讀全域指示指定的共用庫，或相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 每次施工先依共用開工流程檢查規範更新。已登記時從共用庫執行 `node tools/audit.mjs changes carousel-maker`，核對收件匣和適用範圍。無可靠基準時重讀完整原文。再按固定順序查本專案的 `README.md`、`docs/HANDOFF.md`、`docs/KNOWLEDGE.md`（必先讀完第一、二層，絕不擅改真人原話與憲法）、`docs/RIGHTS.md` 和 Git 工作區；預設嚴格隔離不讀其他專案。保留既有修改。
- App 交付內容修改後先核對 `origin/main`（首次未建遠端前僅核對本機），第一次預覽前執行 `node tools/prepare-preview.mjs` 編下一版並建置單檔，再跑 `node --test tools/verify.mjs` 及無頭瀏覽器驗證，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。
- 版號使用小寫 `v` 加至少三位十進位整數（`version.js` 嚴格保持 `const RELEASE = 'v001';`）；試作期於頁首版號旁顯示低調 `v001 · Beta`（不改變 `version.js` 格式），並於 `by TaiOne` 純文字署名旁保持不可點擊狀態。
- 新 App 首發遵循 GH 單線解耦規範：個別開發對話完成驗收與本機 `git commit`、填妥 `tools/directory-names.json` 與 `docs/HANDOFF.md`、登記 Local `catalog.mjs` 並釋放鎖即可收尾，統一由「GH 發布員」單線建倉、啟用 Pages 與投遞 `directory-queue`。

## 本專案特有需求與紅線

- **100% 純前端零上傳**：無後端、免登入、無外部執行期 CDN、無廣告、3 秒即開。所有圖片壓縮、跨頁畫布排版、ZIP/PDF 切片匯出均在瀏覽器本機完成。
- **跨頁延伸與一鍵切片匯出**：橫向連續畫布支援圖片、色塊與文字橫跨虛線切線（附吸附對齊），一鍵匯出全頁 PNG（純 JS STORE `.zip`）、LinkedIn 多頁 PDF（純 JS PDF 1.4 `/DCTDecode`）與單頁 PNG。
- **iOS Safari 記憶體安全**：上傳圖片自動縮放至最大邊 1400px；匯出切片時採逐頁順序建立並立即歸零 `canvas.width = canvas.height = 0`，避免大型全景畫布觸發記憶體崩潰；最多 12 頁。
- **雙語 UI 與 18 語系目錄**：Beta 期介面完整支援 `en` 與 `zh-TW`（其餘 16 語系保留共用殼翻譯並暫以英文備援產品控制項），`tools/directory-names.json` 已填妥完整 18 語系公開目錄名稱。轉正式版（移除 Beta 標記）前須補齊全 18 語系產品文案並通過 5 角色黑盒假人驗貨（Persona QA）。
- **地區分類**：(C) 可泛化通用工具，不標記 `data-region`。
