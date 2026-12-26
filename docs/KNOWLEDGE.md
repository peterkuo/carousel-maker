# carousel-maker 專案知識庫

> 最後壓縮日期：2026-12-26（首版初始化）
> 本檔為 `carousel-maker` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 解決 Canva / Taplio / Contentdrips 免費版匯出限制、強制登入與模版付費痛點：提供 100% 純前端、免登入、零上傳的橫向連續畫布，讓使用者輕鬆完成跨頁圖片延伸與一鍵切片匯出 PNG/PDF。

### 🏛️ 不可動憲法原則
- 100% 純前端靜態網頁（零後端、零執行期 CDN、零上傳、離線單檔完整可用）。
- 嚴防 iOS Safari 記憶體崩潰（無大型全景單一 Canvas、無肥大 WASM/AI 模型，匯出逐頁算圖並立即歸零釋放）。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-26`：授權從零建立 `carousel-maker`（Top 100 #061），完成實作、自動化驗收、本機首次提交、填妥 18 語目錄名稱與交接文件（標註待 GH 發布）、登記 Local 清單並釋放鎖；嚴守新 App 首發 GH 單線解耦，禁止本對話執行 `gh repo create` 或推送 GitHub。

## 💡 第二層：給人看的技術真相與決策依據

- `2026-12-26`｜**純 JS ZIP（STORE 模式）與 PDF 1.4 產生器**｜為了達成零依賴離線單檔且不讓瀏覽器阻擋連續多張 PNG 下載，我們自寫無壓縮 STORE ZIP（PNG 本身已壓縮，無額外體積損耗且速度極快）與 `/DCTDecode` JPEG 多頁 PDF 產生器；LinkedIn 輪播貼文可直接上傳該 PDF。｜未來若需嵌入可選取文字型向量 PDF 或進一步縮小檔案，可評估壓縮率與字型子集權衡。
- `2026-12-26`｜**localStorage 配額與圖片壓縮上限**｜上傳圖片會自動在瀏覽器縮放至最大邊 1400px；多張大型 PNG 仍可能逼近瀏覽器 ~5MB `localStorage` 上限，系統已捕獲配額錯誤並提示改用 JSON 專案備份。｜未來若需大型相冊長期本機暫存，可升級為 IndexedDB 儲存圖片二進位檔。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-26`｜`version.js` 嚴格保持 `'v001'`，頁首另加 `' · Beta'`｜確保 `prepare-preview.mjs`、`sw.js`、`history.mjs`、`verify.mjs` 正則比對不中斷。
- `2026-12-26`｜開箱自帶程序化抽象建築／工作室／地平線插畫｜零外部圖片、零肥大 base64，初次開啟就能立即拖曳跨頁圖片體驗吸附與切片匯出。

### 踩坑與解法
- `2026-12-26`｜`site.js` `canApplyUpdate()` 若檢查 `!document.querySelector('dialog[open]')` 會擋住 `#helpDialog` 內的「檢查更新並安裝」自動重整｜改為僅檢查 `!isExporting && !document.getElementById('exportDialog')?.open`。

### 🚫 故意不做／已否決方案
- 不引入 FFmpeg.wasm / 大型 AI 去背模型 / 第三方 JSZip 或 jsPDF CDN，守住 3 秒即開與單檔離線原則。
- 不配置單張 `slideCount × slideWidth` 超大匯出 Canvas，防止 iOS Safari 分頁閃退。

## 📥 第四層：近期討論收件區（待壓縮）

- （首版剛完成初始化，無未壓縮條目）
