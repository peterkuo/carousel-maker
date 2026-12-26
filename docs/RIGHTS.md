# carousel-maker 素材與授權

起始程式、通用翻譯與工具來自本機 webapp-kit，包含既有 MIT 授權的共用部分，保留原聲明。產品圖示由 `tools/icons.mjs` 以 Node.js 原生 zlib/PNG 繪製；介面圖示為自製內嵌線條 SVG；範本示範藝術圖由 `templates.js` 使用瀏覽器 Canvas API 即時程序化繪製；ZIP 與 PDF 匯出器由 `export.js` 自行撰寫；字型使用作業系統內建字型堆疊。TaiOne 僅作個人筆名，商標已查核過，不再重複查核。

| 內容與來源 | 權利人與授權 | 修改與散布條件 | 聲明位置及查核日期 |
| --- | --- | --- | --- |
| webapp-kit 範本與共用腳本（sw.js、download.js、versions.js、locales.js 共用鍵） | TaiOne / MIT License | 保留原版著作權與 MIT 全文 | `LICENSE`、`offline.html` / 2026-12-26 |
| `export.js`（CRC32、ZIP STORE、PDF 1.4 產生器與逐頁 Canvas 算圖） | TaiOne / MIT License（原創） | 允許修改與離線單檔散布 | `LICENSE` / 2026-12-26 |
| `templates.js`（配色、範本與程序化建築／工作室／地平線藝術圖） | TaiOne / MIT License（原創） | 允許修改與離線單檔散布 | `LICENSE` / 2026-12-26 |
| `tools/icons.mjs` 產製之 PNG 圖示（180/192/512） | TaiOne / MIT License（原創） | 允許修改與散布 | `LICENSE` / 2026-12-26 |
| 內嵌線條 SVG 圖示（index.html、app.js） | TaiOne / MIT License（原創） | 允許修改與散布 | `LICENSE` / 2026-12-26 |

## 歷史版本

每次封存核對原版 LICENSE、第三方素材與再散布條件，保留原始署名及完整授權。封存自乾淨的單檔，為隔離偏好、限制連線與下載加入必要程式，未新增外部服務。歷史檔不載入統計，排除重大風險版時也要撤下檔案。

## 瀏覽統計（2026-12-26）

正式站以 [GoatCounter 計數端點](https://www.goatcounter.com/help/pixel) 統計連線瀏覽。未散布第三方統計程式。固定路徑 `/carousel-maker/` 與標題 `carousel-maker`，排除網址參數、操作與輸入。服務會處理 IP 與瀏覽器資訊以辨識工作階段。見[隱私說明](https://www.goatcounter.com/help/privacy)和[使用條款](https://www.goatcounter.com/help/terms)。公開說明見 README，本機預覽與下載版不啟用。
