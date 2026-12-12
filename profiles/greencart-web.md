# 設定檔：greencart-web（嵌在 App WebView 的網頁結帳流程）

> 這是一份**示範用的虛構設定檔**。它展示一個「網頁嵌在 App WebView 裡」的專案要寫哪些設定，
> 特別是 App ↔ WebView 的橋接、登入交接、流體版面這些混合架構的細節。

## 適用範圍

- repo：`greencart-web`（Vue）
- Jira：SHOP 專案，Epic SHOP-2000（結帳改版）底下的票
- 設計稿在 Figma

## 固定值

| 項目 | 值 |
| --- | --- |
| Figma fileKey | 以票上的連結為準 |
| 規格產出路徑 | `docs/specs/<票號>-flow-spec.md` |
| 截圖路徑 | `docs/specs/assets/<票號>/` |
| 版本號查法 | `git show origin/<候選分支>:package.json` 的 `version` |
| 候選分支 | `main`、`release/v*` |
| 語系檔 | 本 repo 的 `src/i18n/zh.json`、`en.json`。網頁和 App 的語系包是分開的檔案，同一個 key 內容可能不同，網頁以本 repo 的為準 |
| 斷點 | 手機 375 到 440px。固定寬度要轉成流體版面 |

## 相關 repo

| repo | 查什麼 |
| --- | --- |
| `greencart-web`（本 repo） | Vue 元件、token、路由、i18n、`src/mocks/` 的 mock 情境 |
| `greencart-app` | App 的入口、WebView 的行為（`src/container/WebView/`）、對應元件的行為、`locale/` 語系包 |
| `greencart-server` | API 路徑、欄位、錯誤碼。網頁結帳 API 在 `/api/client/web/checkout/v1/` 底下 |

## 預設決定

| 情況 | 做法 |
| --- | --- |
| 文案在語系包、票、設計稿不一致 | 語系包為準，再來是票，最後是設計稿。版面跟著文案調 |
| 語系包沒有的文案 | 不自訂 key。列進「缺的文案」並當下通知 |
| 票的描述和工程師的留言不一致 | 工程師的留言為準 |
| 票寫「另票處理」 | 只做 placeholder 頁，導頁仍要接上 |
| App 端的文案和票不同（例如入口名稱） | 屬於 App，網頁不處理，寫進「差異」 |
| 基底分支 | 票的 fixVersion 有對應 `release/vX.Y.Z` 就用它，修完 merge up 到 `main`；沒有就用 `main` |
| 沒有列在錯誤碼矩陣的錯誤 | 走既有的整頁錯誤頁 |

## 專案共通規則

規格裡用到時寫「見設定檔」即可，不要重抄。

- **登入：** 結帳用 handoff。App 拿一次性 code，WebView 開後端網址，後端種 cookie 再 302 回網頁。網頁 API 帶 `withCredentials`，不存 token。
- **登入失效：** API 回 401 時由共用攔截器導到逾時頁 `/app/expired`，各頁不用自己處理。
- **缺少前一步資料：** 直接開流程中間的頁面而沒有草稿時，導回流程第一頁。
- **版面：** Figma 是 375 寬，固定寬度要轉成流體版面，375 到 440px 都不能出現水平捲動。
- **導覽列：** 由 App 原生 Header 畫，網頁不畫；Figma 的 top 值扣掉 84px。換頁時要回報 App 能不能上一頁（`NAV_STATE`）。
- **元件：** `greencart-app` 是 React Native，元件不能直接搬，一律寫成 Vue 元件。先找本 repo 既有元件；外觀看 Figma 設計系統，行為看 `greencart-app`。

## 專屬判讀規則

| 來源 | 規則 |
| --- | --- |
| 標「尚未定案」的區塊 | 當作未定案，放「待確認」 |
| 競品參考區塊 | 不當規格 |
| 隱藏圖層 | 例如 `Fee Amount`，要寫進狀態規則 |
| 一般結帳、訂閱結帳 | 兩種流程的畫面要分開對，不要從一種類推到另一種 |

## 驗證方式

**本機 mock：** `npm run dev:mock` 啟動。mock 情境由網址的 `?mock=<情境>` 切換，`?mock=normal` 還原，現有情境看 `src/mocks/`。「怎麼進到這個狀態」要寫完整網址，例如 `/p/<id>/otp?mock=otp-limit`。

- **要靠前一頁草稿才能進的頁面**（條款頁、確認頁等）：草稿只存在記憶體，網址直接進會被導走。用 Playwright 從不會清草稿的頁面（例如 `/app/history`）出發，在頁面裡 `import` 草稿的 composable 塞資料，再用 app 的 router 換頁。範例在 `examples/checkout-agreement-shoot.mjs`。
- **檢查畫面時扣掉 App 外殼：** 網頁在 App 的 WebView 裡，上面有 84px 的原生 Header。本機截圖的 viewport 高度要設成 Figma 畫面高度減 84（例如 812 → 728），比位置時 y 值扣掉 Header。安全區、Header 的返回行為只能實機驗。

**測試環境（UAT）：** API 在 `https://uat.greencart.example/api/client`。查網頁 API 的實際回應要先登入（App 登入 → 拿 handoff code → 換 cookie），登入會踢掉其他裝置，所以**實打前要先問使用者**。cookie 檔用完要刪。

**測試帳號：** 不寫在這個檔案。執行的人自己有就用，沒有就問一次。

## 實機清單

除了 `checklists.md` 表 8 的通用項目，另外要看：

- 舊版 iOS 和低階 Android 的 WebView
- App 原生 Header 的返回鍵和網頁歷史紀錄是否一致
- WebView 裡的選檔、下載、開外部連結（都要 App 配合）
- 流程進行中從 App 切到背景再回來
