// 唯讀。讀這個檔的內容，貼進 use_figma 的 code 執行，不修改任何節點，也不要改這個檔。
// 用途：把指定畫面裡的文字圖層照由上到下的順序列出來，拿去和票、語系檔逐字比對。
// 只改文字或門檻的小票用這支就夠，不必跑 extract-figma-page.js。
// 回傳上限 48KB，畫面多就分批。
const NODE_IDS = ['<畫面的 node id>'] // 例如 ['97289:20890', '100940:29719']

const isShown = (node, root) => {
  for (let n = node; n && n !== root.parent; n = n.parent) {
    if (n.visible === false) return false
  }
  return true
}
const plain = v => (typeof v === 'symbol' ? 'mixed' : v)

const out = []
for (const id of NODE_IDS) {
  const root = await figma.getNodeByIdAsync(id)
  if (!root) {
    out.push({ id, error: '找不到這個 node' })
    continue
  }
  const textNodes = root.type === 'TEXT'
    ? [root]
    : ('findAllWithCriteria' in root ? root.findAllWithCriteria({ types: ['TEXT'] }) : [])
  const texts = textNodes
    .map(t => ({
      text: t.characters,
      hidden: !isShown(t, root) || undefined,
      layer: t.name === t.characters ? undefined : t.name,
      x: Math.round(t.absoluteTransform[0][2]),
      y: Math.round(t.absoluteTransform[1][2]),
      size: plain(t.fontSize),
      weight: plain(t.fontWeight),
    }))
    .sort((a, b) => a.y - b.y || a.x - b.x)
  out.push({
    id,
    name: root.name,
    w: 'width' in root ? Math.round(root.width) : undefined,
    h: 'height' in root ? Math.round(root.height) : undefined,
    texts,
  })
}

return out
