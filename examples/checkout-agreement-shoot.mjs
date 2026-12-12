// 範例：為「只能從前一頁草稿進入」的頁面寫截圖腳本（虛構的 GreenCart 結帳條款頁）。
//
// 情境：結帳條款頁的草稿只存在記憶體，直接用網址開會被導走。這支腳本示範怎麼從一個
// 「不會清草稿」的頁面出發，在頁面裡塞草稿、用 app 的 router 換頁，再對不同斷點截圖。
// 真正使用時把 selector、composable、路由名稱換成你自己專案的。
//
// 用法：node checkout-agreement-shoot.mjs <repo 路徑> <輸出資料夾>
import { createRequire } from 'node:module'
import path from 'node:path'

const [repo, outDir] = process.argv.slice(2)
const require = createRequire(path.join(repo, 'package.json'))
const { chromium } = require('playwright')

const BASE = 'http://localhost:5199'
const log = (k, v) => console.log(k, JSON.stringify(v))

// 草稿只在記憶體：從同一個 Vite 模組實例直接塞結帳草稿，再用 app 的 router 換頁。
// 從不會清草稿的「訂單紀錄頁」出發（流程中的試算頁離開時會清掉草稿，不要從那裡出發）。
const seedAndGo = async (page, type) => {
  await page.goto(`${BASE}/app/history?lang=zh`)
  await page.waitForLoadState('networkidle')
  await page.evaluate(async (type) => {
    const d = await import('/src/composables/useCheckoutDraft.ts')
    d.useCheckoutDraft().setDraft({ type, amount: '10000', fee: '10', final: '9990' })
    const router = document.querySelector('#app').__vue_app__.config.globalProperties.$router
    await router.push({ name: 'checkoutAgreement', params: { type } })
  }, type)
  await page.waitForSelector('.checkout-agreement__terms')
  await page.waitForTimeout(300)
}

// 回傳畫面的量測資訊（位置、顏色、按鈕是否可按），方便和設計稿逐項比對
const state = page => page.evaluate(() => {
  const box = document.querySelector('.checkout-agreement__terms')
  const btn = document.querySelector('.checkout-agreement__agree')
  const cs = getComputedStyle
  const r = el => { const b = el.getBoundingClientRect(); return { y: Math.round(b.y), h: Math.round(b.height), bottom: Math.round(b.bottom) } }
  return {
    url: location.pathname,
    disabled: btn.disabled,
    scrollTop: Math.round(box.scrollTop), scrollHeight: box.scrollHeight, clientHeight: box.clientHeight,
    hOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    box: r(box), btn: r(btn),
    btnBg: cs(btn).backgroundColor, btnColor: cs(btn).color,
  }
})

const browser = await chromium.launch()
for (const width of [375, 440]) {
  // Figma 812 高扣掉 App 原生 Header 84px
  const ctx = await browser.newContext({ viewport: { width, height: 728 }, deviceScaleFactor: 2 })
  const page = await ctx.newPage()
  page.on('pageerror', e => log(`pageerror-${width}`, e.message))
  for (const type of ['one-time', 'subscription']) {
    const tag = `${type}-${width}`
    await seedAndGo(page, type)
    log(`${tag} 進頁`, await state(page))
    await page.screenshot({ path: path.join(outDir, `${tag}-01-initial.png`) })

    // 條款要捲到底才能按同意：驗證捲動門檻
    await page.$eval('.checkout-agreement__terms', el => { el.scrollTop = el.scrollHeight })
    await page.waitForTimeout(200)
    log(`${tag} 捲到底`, await state(page))
    await page.screenshot({ path: path.join(outDir, `${tag}-02-bottom.png`) })
  }
  await ctx.close()
}
await browser.close()
