// 檢查規格檔裡的 Mermaid 區塊能不能渲染。
// 用法：在專案根目錄執行 node <skill 目錄>/scripts/check-mermaid.mjs <規格檔>
// 專案沒裝 Playwright 時，會自動裝到 ~/.cache/ticket-skill（第一次需要網路）
// 結束碼：0 全部成功、1 有區塊渲染失敗、2 無法檢查（裝不了 Playwright 或瀏覽器）
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'

const file = process.argv[2]
if (!file) {
  console.error('用法：node check-mermaid.mjs <規格檔>')
  process.exit(2)
}

const md = readFileSync(file, 'utf8')
const blocks = [...md.matchAll(/```mermaid\n([\s\S]*?)```/g)].map(m => m[1])
if (blocks.length === 0) {
  console.log(file.split('/').pop(), '沒有 Mermaid 區塊')
  process.exit(0)
}

// 專案沒裝 Playwright 時，裝到共用快取目錄，不動專案的依賴
const PLAYWRIGHT_VERSION = '1.64.1'
const CACHE_DIR = join(homedir(), '.cache', 'ticket-skill', `playwright-${PLAYWRIGHT_VERSION}`)

const tryRequire = (base) => {
  const require = createRequire(`${base}/`)
  for (const name of ['@playwright/test', 'playwright']) {
    try {
      return require(name).chromium
    } catch {
      // 換下一個套件名稱
    }
  }
  return null
}

const installToCache = () => {
  console.error(`專案沒有 Playwright，安裝 playwright@${PLAYWRIGHT_VERSION} 到 ${CACHE_DIR}（只有第一次會裝）…`)
  mkdirSync(CACHE_DIR, { recursive: true })
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  const install = spawnSync(npm, ['install', '--prefix', CACHE_DIR, '--no-save', '--no-audit', '--no-fund', `playwright@${PLAYWRIGHT_VERSION}`], { stdio: ['ignore', 'ignore', 'inherit'] })
  return install.status === 0
}

const installBrowser = () => {
  console.error('下載 Playwright 用的 Chromium（只有第一次會下載）…')
  const cli = join(CACHE_DIR, 'node_modules', 'playwright', 'cli.js')
  const result = spawnSync(process.execPath, [cli, 'install', '--only-shell', 'chromium'], { stdio: ['ignore', 'ignore', 'inherit'] })
  return result.status === 0
}

const loadChromium = () => {
  // 1. 先用專案自己的 Playwright（從執行目錄找，不從 skill 目錄找）
  const local = tryRequire(process.cwd())
  if (local) return { chromium: local, fromCache: false }
  // 2. 再用共用快取，沒有就裝
  const cached = tryRequire(CACHE_DIR) ?? (installToCache() ? tryRequire(CACHE_DIR) : null)
  return cached ? { chromium: cached, fromCache: true } : null
}

const loaded = loadChromium()
if (!loaded) {
  console.error('無法檢查：專案沒有 Playwright，自動安裝也失敗（可能沒有網路）。請把「流程圖未驗證渲染」寫進規格的「未涵蓋」。')
  process.exit(2)
}
const { chromium, fromCache } = loaded

const launch = async () => {
  try {
    return await chromium.launch()
  } catch (e) {
    // 快取版的瀏覽器還沒下載時，下載後再試一次
    if (fromCache && /Executable doesn't exist/.test(e.message) && installBrowser()) {
      return chromium.launch()
    }
    throw e
  }
}

const openPage = async () => {
  try {
    const browser = await launch()
    const page = await browser.newPage()
    await page.setContent('<html><body></body></html>')
    await page.addScriptTag({ url: 'https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js' })
    return { browser, page }
  } catch (e) {
    console.error(`無法檢查：瀏覽器或 Mermaid 載入失敗（${e.message.split('\n')[0]}）。請把「流程圖未驗證渲染」寫進規格的「未涵蓋」。`)
    process.exit(2)
  }
}
const { browser, page } = await openPage()

let failed = false
for (const [i, code] of blocks.entries()) {
  const result = await page.evaluate(async (source) => {
    try {
      mermaid.initialize({ startOnLoad: false })
      const { svg } = await mermaid.render(`m${Math.random().toString(36).slice(2)}`, source)
      return `ok ${svg.length}`
    } catch (e) {
      return `ERROR ${e.message}`
    }
  }, code)
  if (result.startsWith('ERROR')) failed = true
  console.log(file.split('/').pop(), 'block', i + 1, result)
}
await browser.close()
process.exit(failed ? 1 : 0)
