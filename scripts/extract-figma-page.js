// 唯讀。讀這個檔的內容，貼進 use_figma 的 code 執行，不修改任何節點，也不要改這個檔。
// TARGET_ID 填頁面 node，或頁面裡任何一個畫面的 node（會自動往上找到所屬頁面）。
// 第一次 REGION = null：回傳頁面、區塊、最上層畫面的清單與節點統計，用來找出票的座標範圍。
// 之後填 REGION：回傳該範圍的細節。回傳上限 48KB，超過就把範圍切小。
const TARGET_ID = '<頁面或畫面的 node id>' // 例如 '96981:6728'
const REGION = null // 例如 { x0: 4900, x1: 11200, y0: 14000, y1: 19600 }

let page = await figma.getNodeByIdAsync(TARGET_ID)
while (page && page.type !== 'PAGE') page = page.parent
const PAGE_ID = page.id
await figma.setCurrentPageAsync(page)

const pos = n => ({ x: Math.round(n.absoluteTransform[0][2]), y: Math.round(n.absoluteTransform[1][2]) })
const inRegion = (n) => {
  if (!REGION) return true
  const { x, y } = pos(n)
  return x >= REGION.x0 && x <= REGION.x1 && y >= REGION.y0 && y <= REGION.y1
}
const textOf = (n) => {
  if (!('findAllWithCriteria' in n)) return ''
  return n.findAllWithCriteria({ types: ['TEXT'] }).filter(t => t.visible).map(t => t.characters).join(' | ')
}
const endpoint = async (e) => {
  if (!e) return null
  if (e.endpointNodeId && e.endpointNodeId !== PAGE_ID) {
    const n = await figma.getNodeByIdAsync(e.endpointNodeId)
    return { id: e.endpointNodeId, name: n ? n.name : null }
  }
  return e.position ? { x: Math.round(e.position.x), y: Math.round(e.position.y) } : null
}

const types = ['CONNECTOR', 'SHAPE_WITH_TEXT', 'STICKY', 'WIDGET', 'SECTION']
const all = page.findAllWithCriteria({ types })
const notes = page.findAll(n => n.type === 'INSTANCE' && /^Notes?$/.test(n.name))

if (!REGION) {
  const count = {}
  for (const n of all) count[n.type] = (count[n.type] || 0) + 1
  return {
    count,
    notes: notes.length,
    page: { id: page.id, name: page.name },
    sections: all.filter(n => n.type === 'SECTION').map(n => ({ id: n.id, name: n.name, ...pos(n), w: Math.round(n.width), h: Math.round(n.height) })),
    topFrames: page.children.filter(n => n.type === 'FRAME').slice(0, 300).map(n => ({ id: n.id, name: n.name, ...pos(n) })),
  }
}

const out = { connectors: [], decisions: [], notes: [], stickies: [], stickiesNeedScreenshot: [], sections: [], frames: [] }

for (const n of all.filter(inRegion)) {
  if (n.type === 'CONNECTOR') {
    const box = n.absoluteBoundingBox
    out.connectors.push({
      id: n.id,
      label: n.text ? n.text.characters : '',
      start: await endpoint(n.connectorStart),
      end: await endpoint(n.connectorEnd),
      startCap: n.connectorStartStrokeCap,
      endCap: n.connectorEndStrokeCap,
      box: box ? [box.x, box.y, box.width, box.height].map(Math.round) : null,
    })
  }
  else if (n.type === 'SHAPE_WITH_TEXT') {
    out.decisions.push({ id: n.id, text: n.text.characters, ...pos(n) })
  }
  else if (n.type === 'STICKY') {
    out.stickies.push({ id: n.id, text: n.text.characters, ...pos(n) })
  }
  else if (n.type === 'WIDGET') {
    const t = textOf(n)
    if (t) out.stickies.push({ id: n.id, text: t, ...pos(n) })
    else out.stickiesNeedScreenshot.push({ id: n.id, ...pos(n) })
  }
  else {
    out.sections.push({ id: n.id, name: n.name, ...pos(n), w: Math.round(n.width), h: Math.round(n.height) })
  }
}

// 畫面：位置、文字（含隱藏的）、設計標註、原型互動的目的地
const shown = (node, root) => {
  for (let n = node; n && n !== root.parent; n = n.parent) {
    if (n.visible === false) return false
  }
  return true
}
const parents = [page, ...all.filter(n => n.type === 'SECTION')]
for (const p of parents) {
  for (const f of p.children.filter(c => c.type === 'FRAME' && inRegion(c))) {
    const textNodes = f.findAllWithCriteria({ types: ['TEXT'] })
    const visibleText = []
    const hiddenText = []
    for (const t of textNodes) {
      const value = t.characters.slice(0, 120)
      if (!value.trim()) continue
      ;(shown(t, f) ? visibleText : hiddenText).push(value)
    }
    const annotations = []
    for (const c of [f, ...f.findAll(n => 'annotations' in n && n.annotations && n.annotations.length > 0)]) {
      if (!('annotations' in c) || !c.annotations) continue
      for (const a of c.annotations) {
        const label = a.labelMarkdown || a.label
        if (label) annotations.push({ on: c.name, label: label.slice(0, 300) })
      }
    }
    const dests = new Set()
    const withReactions = f.findAll(c => 'reactions' in c && c.reactions.length > 0)
    if (f.reactions.length) withReactions.push(f)
    for (const c of withReactions) {
      for (const r of c.reactions) {
        for (const a of (r.actions || [])) {
          const dest = a.destinationId || a.url
          if (dest && dest !== f.id) dests.add(`${c.name} → ${dest}`)
        }
      }
    }
    out.frames.push({
      id: f.id,
      name: f.name,
      ...pos(f),
      w: Math.round(f.width),
      h: Math.round(f.height),
      text: [...new Set(visibleText)].slice(0, 80),
      hiddenText: [...new Set(hiddenText)].slice(0, 40),
      annotations,
      reactions: [...dests].slice(0, 20),
    })
  }
}

out.notes = notes.filter(inRegion).map(n => ({ id: n.id, ...pos(n), parent: n.parent.name, text: textOf(n) }))

return out
