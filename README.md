# jira-ticket-to-spec

一個給 [Claude Code](https://claude.com/claude-code) 用的 skill：**在開工前，把一張 Jira 票
整理成一份開工規格**——把票、Figma 設計稿、既有程式這三個會互相矛盾、又一直變的來源合併成
一份文件，列出「要做什麼、哪裡有衝突、還要問誰」。

> 這是我在工作中自用工具的**去識別化公開版**。所有專案名稱、設計稿、票號都是虛構的，
> 詳見下方的 [去識別化說明](#去識別化說明)。

## 為什麼做這個

票、設計稿、既有系統常常對不起來：按鈕文字在設計稿和語系包不一樣、後端欄位和票描述不一致、
某個狀態設計稿根本沒畫。這些落差以前常常到 QA 驗收才被發現。這個 skill 把它們在**開工前**就
攤出來，變成一份可以直接照著做、也可以直接貼給 PM／後端問的規格。

## 三個使用時機

```mermaid
flowchart LR
  A["開工前<br/>/ticket"] --> B["做到一半<br/>/ticket-update"] --> C["開 PR 前<br/>/ticket-check"]
```

| 時間點 | 指令 | 做什麼 |
| --- | --- | --- |
| 開工前 | `/ticket PROJ-123` | 讀票、設計稿、程式，產出規格 |
| 回到這張票、提測前 | `/ticket-update PROJ-123` | 找出這段期間票、留言、commit、設計稿哪裡變了，更新規格 |
| 開 PR 前 | `/ticket-check PROJ-123` | 把頁面跑起來截圖，對照設計稿和 AC，列出差異 |

## 它怎麼合併三個來源

```mermaid
flowchart LR
  T["Jira 票<br/>＋留言＋相關票"] --> S["ticket skill"]
  F["Figma 設計稿"] --> S
  C["既有程式<br/>前端／後端"] --> S
  S --> SPEC["開工規格<br/>要做什麼・衝突・待確認"]
```

## 設計理念

- **每條規則都標出處。** 規格裡每個行為、欄位、文案後面都要有來源（AC 編號、留言、設計稿 node、
  程式路徑、語系 key）。查不到就寫「未查證」，不用推測補。
- **不類推。** 每個類型、狀態、斷點各自對設計稿，不從一個推到另一個。
- **待確認要編號、分級、附暫定做法**，而且依對象分組、寫成可以直接貼給對方的訊息。
- **來源衝突不自己選邊**，列進「差異」。
- **深度判斷交給人。** 讀完票後 skill 會**建議**這是空票、小票還是一般票，但由使用者拍板——
  深度卡在邊界的票（規格寫很長、其實只改版面）靠人判斷最準，選錯會整份重寫。

## 試用回饋

一位同事用一張**真實的票**實際跑過，回饋的優點：

- `/ticket` 在開工前就把票、語系包、設計稿之間的文字差異攤出來（這張票當初是到 QA 驗收才發現的）。
- `/ticket-update` 能從新留言和 commit 找出開工後的變更，連只寫在 commit 裡的決定都抓得到。
- `/ticket-check` 的程式比對（改動範圍、錯誤處理、文案 key）正常可用。

他也提了建議（流程圖檢查要裝 Playwright、小票判定太嚴、App 畫面比對做法），其中「Playwright
自動安裝」和「深度判斷交給人」都已納入這個版本。

## 怎麼用

1. 把這個資料夾放進你的 Claude Code skills 目錄，例如 `.claude/skills/ticket/`。
2. 需要的 MCP：
   - **Atlassian MCP**：讀 Jira 票。
   - **Figma MCP**：讀設計稿（帳號要有檢視權限）。
3. 照 `profiles/_template.md` 建一份你自己專案的設定檔放進 `profiles/`（填 repo 結構、Figma、
   語系檔、驗證方式等）。`profiles/greencart-app.md`、`profiles/greencart-web.md` 是兩份示範。
4. 在專案裡對 Claude Code 說 `/ticket PROJ-123`。

## 檔案結構

```
SKILL.md          主流程（/ticket）：判斷深度、讀票、抽 Figma、查現況、寫規格
refresh.md        /ticket-update 的步驟
check.md          /ticket-check 的步驟
template.md       規格範本
checklists.md     固定檢查表，避免漏情境
profiles/         每個專案一份設定檔
  _template.md      建新設定檔的範本
  greencart-app.md  示範：React Native App
  greencart-web.md  示範：嵌在 App WebView 的網頁流程
scripts/          3 支讀 Figma 的腳本（只讀）＋ 1 支檢查流程圖能否渲染的腳本
examples/         checkout-agreement-shoot.mjs：為難進入的頁面寫截圖腳本的範例
```

## 去識別化說明

這個 repo 是我工作中自用工具的**公開、去識別化版本**。原始版接的是公司的 Jira、Figma 和
程式碼，為了能安全公開，所有機密都換掉了：

| 原始版（私有） | 這個 repo（公開） |
| --- | --- |
| 公司 repo 名、Jira 專案代號、Figma fileKey | 虛構的 GreenCart 專案、SHOP、佔位值 |
| 某個真實功能的 profile 與 Playwright 範例 | 改寫成虛構的「結帳流程」範例 |
| 範例票號 `WALLET-xxxxx` | 通用的 `PROJ-123` |
| 完整 git 歷史（含票號、同事信箱） | 全新歷史，從乾淨狀態開始 |

方法論（SKILL／template／check／checklists）與 Figma、流程圖腳本是真的；只有專案專屬的設定與
範例換成了虛構內容。

## License

MIT
