// 唯讀。讀這個檔的內容，貼進 use_figma 的 code 執行，不修改任何節點，也不要改這個檔。
// 用途：票上沒有 Figma 連結時，用關鍵字找出頁面裡有提到這些字的畫面。
// 回傳每個畫面命中的文字（每個畫面最多 5 筆），依命中數排序，最多 40 個畫面。
const PAGE_ID = '<頁面 node id>' // 例如 '96981:6728'
const KEYWORDS = ['<關鍵字>'] // 例如 ['交易文件', '10 MB', '上傳']

const page = await figma.getNodeByIdAsync(PAGE_ID)
await figma.setCurrentPageAsync(page)

// 往上找到最上層的畫面（頁面或區塊的直屬 FRAME）
const topFrame = (node) => {
  let n = node
  while (n.parent && n.parent.type !== 'PAGE' && n.parent.type !== 'SECTION') n = n.parent
  return n.type === 'FRAME' ? n : null
}

const hits = new Map()
for (const t of page.findAllWithCriteria({ types: ['TEXT'] })) {
  const text = t.characters
  const matched = KEYWORDS.filter(k => text.includes(k))
  if (matched.length === 0) continue
  const frame = topFrame(t)
  const key = frame ? frame.id : `(畫面外) ${t.id}`
  if (!hits.has(key)) {
    hits.set(key, {
      id: frame ? frame.id : t.id,
      name: frame ? frame.name : t.name,
      section: frame && frame.parent.type === 'SECTION' ? frame.parent.name : undefined,
      count: 0,
      texts: [],
    })
  }
  const entry = hits.get(key)
  entry.count += 1
  if (entry.texts.length < 5) entry.texts.push(text.slice(0, 100))
}

return [...hits.values()].sort((a, b) => b.count - a.count).slice(0, 40)
