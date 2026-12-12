# 設定檔：greencart-app（App）

> 這是一份**示範用的虛構設定檔**（虛構的 GreenCart 電商 App）。真正使用時照
> `_template.md` 建你自己專案的設定檔。

## 適用範圍

- repo：`greencart-app`（React Native）
- Jira：SHOP 專案，在 App 開發的票
- 設計稿在 Figma，沒有固定的頁面

## 固定值

| 項目 | 值 |
| --- | --- |
| Figma fileKey | 以票、父票、相依票上的連結為準 |
| Figma 頁面 node | 沒有固定頁面。拿到任一畫面的 node 後，`scripts/extract-figma-page.js` 會往上找到所屬頁面 |
| 規格產出路徑 | `docs/specs/<票號>-flow-spec.md` |
| 截圖路徑 | `docs/specs/assets/<票號>/` |
| 版本號查法 | `git show origin/<候選分支>:package.json` 的 `version` |
| 候選分支 | `main`、`release/v*`。不要用 `origin/HEAD` |
| 語系檔 | `locale/zh-tw.json`、`locale/en.json`（PM 維護的語系包，不手動加 key、不手改內容） |
| 斷點 | 手機直向。平板和橫向不做 |

## 相關 repo

| repo | 查什麼 |
| --- | --- |
| `greencart-app`（本 repo） | 畫面 `src/container/`；元件 `src/components/`；路由 `src/router/`；API `src/api/`、`src/queries/`；共用邏輯 `src/hooks/`；列舉與錯誤碼 `src/enum/`；狀態 `src/store/`；樣式 token `tailwind.config.js`；mock `src/mock/handlers/` |
| `greencart-server` | API 路徑、欄位、錯誤碼。用路徑字串 `git grep` 找最快 |
| `greencart-web` | 嵌在 App WebView 裡的網頁流程（例如結帳）；同一件事網頁怎麼做的到這裡對照 |

## 預設決定

| 情況 | 做法 |
| --- | --- |
| 文案在語系包、票、設計稿不一致 | 語系包為準，再來是票，最後是設計稿 |
| 語系包沒有的文案 | 不自訂 key。列進「缺的文案」並當下通知 |
| 票的描述和工程師的留言不一致 | 工程師的留言為準 |
| 票和設計稿的行為不一致 | 只動文字或樣式的：先照票，列「待確認」標可暫定。會改流程或資料的：當成阻塞，放「待確認」 |
| 票寫「另票處理」 | 只做佔位，導頁仍要接上 |
| 元件 | 先用既有元件，沒有才照 Figma 新做 |
| 基底分支 | 票的 fixVersion 有對應 `release/vX.Y.Z` 就用它，修完 merge up 到 `main`；沒有就用 `main` |

## 專案共通規則

- **共通錯誤處理：** `src/api/api.ts` 會接走 401、403、404、429、500、503 等通用錯誤。錯誤碼矩陣只列這一頁要自己處理的，其餘寫「走共通錯誤處理」。
- **新頁面：** 可以用 `yarn generate:page` 產生骨架。
- **功能開關：** 在 `src/store/global/globalStore.ts` 的 `featureToggle`。判斷功能有沒有上線先看這裡和票的 fixVersion。

## 專屬判讀規則

| 來源 | 規則 |
| --- | --- |
| 圖層名稱看起來像語系 key | 仍要到 `locale/` 比對內容才填 |
| 模糊處理的文字 | 是佔位內容，不是正式文案 |
| `Notes` 元件 | 設計給開發的實作註記，要讀 |

## 驗證方式

**本機 mock：** `yarn mock` 啟動 Metro 並開啟 App 內的 API mock，再另開終端機跑 `yarn ios:dev` 或 `yarn android:dev`。handler 在 `src/mock/handlers/`。

- 沒有用網址切換情境的機制，要切情境得改 handler 的回傳。規格的「怎麼進到這個狀態」要寫改哪個 handler、回什麼。
- 不是每個模組都有 handler。沒有的寫「需新增 mock：<handler 名>」，並列進「現況和缺口」。

**測試環境：** development 版連測試站。登入要簡訊驗證碼，而且會踢掉同一帳號在其他裝置的登入，所以實打前要先問使用者。

**測試帳號：** 不寫在這個檔案。執行的人自己有就用，沒有就問一次。

## 實機清單

除了 `checklists.md` 表 8 的通用項目，App 另外要看：

- iOS 和 Android 各看一次，字體、陰影、鍵盤行為不同
- Android 的系統返回鍵
- 小螢幕內容會不會被底部固定按鈕蓋住
- 從背景回到 App、被 deep link 開啟時的畫面狀態
