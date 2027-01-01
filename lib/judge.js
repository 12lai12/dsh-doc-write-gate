// dsh-doc-write-gate v1.4 — 判定核（纯函数，零依赖，不读盘不写盘）
// 定位：为跨会话长期维护的文本守「可机械判定的账实」，不守「句式风格」。判据是文本寿命，不是模型强弱。
// 公理：① 骨架八股、血肉自由——只判结构性行；② 拒绝权只留给零歧义的机械违规（h1 再现、标题过深、同表列数不齐、表格未收口、规约未命中、超硬预算），风格差异一律降级为清单；③ 闸的 bug 永不变成用户写入阻塞；④ 闸为清洗服务——一切非拒绝发现累积成清单，供定期淘汰合并时一次读走。
// 绑定与 spec 全存插件侧（settings），文档本体保持纯净：不设文内宪章块，也不强制理由行入正文。

const STRUCTURAL_RE = /^(?:#{1,6}\s|[-*+]\s|\d+[.)]\s|\|)/
const HEADING_RE = /^(#{1,6})\s/

export function splitLines(text) {
  if (typeof text !== "string" || text === "") return []
  const a = text.split(/\r\n|\n|\r/)
  if (a.length > 0 && a[a.length - 1] === "") a.pop()
  return a
}

export function countStructural(text) {
  let n = 0
  for (const l of splitLines(text)) if (STRUCTURAL_RE.test(l)) n++
  return n
}
// 1.4.2：标题行数——删除侧账目的主计量（丢整节＝先丢标题，比结构行总数更贴近事故形态）
export function countHeadings(text) {
  let n = 0
  for (const l of splitLines(text)) if (HEADING_RE.test(l)) n++
  return n
}

// 提交文本相对基准的多重集行差：只留真正新增的行，保持出现顺序
export function addedLines(newText, baseText) {
  const pool = new Map()
  for (const l of splitLines(baseText)) pool.set(l, (pool.get(l) || 0) + 1)
  const out = []
  for (const l of splitLines(newText)) {
    const c = pool.get(l)
    if (c) { if (c === 1) pool.delete(l); else pool.set(l, c - 1) }
    else out.push(l)
  }
  return out.join("\n")
}

export function pathKey(p) {
  if (typeof p !== "string") return ""
  let s = p.trim().replace(/[\\/]+/g, "/")
  // 1.5.1：折叠 . 与 .. —— 旧写法把 a/../b 原样留成键，同一文件能攒出两条观察记录（store.json 实测）
  if (/(^|[/|:])\.\.?($|\/)/.test(s)) {
    const segs = s.split("/")
    const drive = /^[a-z]:$/i.test(segs[0]) ? segs.shift() : ""
    const lead = !drive && s.startsWith("/")
    const out = []
    for (const seg of segs) {
      if (seg === "" || seg === ".") continue
      if (seg === "..") { if (out.length) out.pop(); continue }
      out.push(seg)
    }
    s = (drive ? drive + "/" : lead ? "/" : "") + out.join("/")
  }
  return s.replace(/\/$/, "").toLowerCase()
}

// 目标匹配：绝对路径整串/altKeys；相对路径后缀匹配（apply_patch 的 cwd 相对路径兜法）
export function findTarget(rawPath, bindings) {
  const key = pathKey(rawPath)
  if (!key) return null
  const abs = /^[a-z]:\//.test(key) || key.startsWith("/")
  let best = null, bestLen = 0
  for (const b of bindings) {
    if (b.enabled === false) continue
    if (abs) {
      if (b.key === key || (b.altKeys || []).includes(key)) return b
    } else if (b.key.endsWith("/" + key) && key.length > bestLen) {
      best = b; bestLen = key.length
    }
  }
  return abs ? null : best
}

// apply_patch：抽 Add/Update 段的 + 行（Delete/Move 头跳过）
export function parsePatch(text) {
  const out = []
  let cur = null
  for (const l of splitLines(text || "")) {
    const m = l.match(/^\*\*\* (Add|Update|Delete) File: (.+)$/)
    if (m) {
      cur = m[1] === "Delete" ? null : { file: m[2].trim(), lines: [], removed: 0, removedHeads: 0 }
      if (cur) out.push(cur)
      continue
    }
    if (cur && /^-/.test(l) && !/^---/.test(l) && STRUCTURAL_RE.test(l.slice(1))) {
      cur.removed++
      if (HEADING_RE.test(l.slice(1))) cur.removedHeads++
    }
    if (cur && /^\+/.test(l) && !/^\+\+\+/.test(l)) cur.lines.push(l.slice(1).replace(/^ /, ""))
  }
  return out.map((f) => ({ file: f.file, text: f.lines.join("\n"), removed: f.removed, removedHeads: f.removedHeads }))
}

// 句式指纹已于 1.4 退役：不再作拒绝依据，仅留作审计对比与旧 learned 数据兼容。
export function shape(line) {
  return String(line)
    .replace(/\d+(?:[.,]\d+)?%?/g, "N")
    .replace(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+/gu, "W")
    .replace(/[A-Za-z_\u00c0-\uffff][A-Za-z0-9_+\-.\u00c0-\uffff]*/g, "w")
    .replace(/[ \t]{2,}/g, " ")
    .trim()
}
export function shapesFromText(text) {
  const set = new Set()
  for (const l of splitLines(text)) if (STRUCTURAL_RE.test(l)) set.add(shape(l))
  return set
}
export function canonicalize(line) { return shape(line) }
export function templatesFromText(text) { return shapesFromText(text) }

export function tableCols(line) {
  const s = String(line).trim().replace(/^\|/, "").replace(/\|$/, "")
  if (s === "") return 0
  let n = 1
  let esc = false
  for (const ch of s) {
    if (esc) { esc = false; continue }
    if (ch === "\\") { esc = true; continue }
    if (ch === "|") n++
  }
  return n
}

// 1.4 新判据：结构签名只取标记类别／缩进层级／标题深度／表列数，丢弃词段个数与句内标点。
export function structSig(line) {
  const l = String(line)
  let m = l.match(HEADING_RE)
  if (m) return "H" + m[1].length
  m = l.match(/^([ \t]*)([-*+])[ \t]/)
  if (m) return "L" + ((m[1].replace(/\t/g, "  ").length / 2) | 0) + m[2]
  m = l.match(/^\s*\d+([.)])[ \t]/)
  if (m) return "O" + m[1]
  if (/^\s*\|/.test(l)) return "T" + tableCols(l)
  return "P"
}

// 文档契约：出现过的标记类别、标题深度区间、既有表列数集合
export function contractOf(text) {
  const c = { cats: new Set(), depths: [], cols: new Set() }
  for (const l of splitLines(text)) {
    if (!STRUCTURAL_RE.test(l)) continue
    const s = structSig(l)
    c.cats.add(s[0])
    if (s[0] === "H") c.depths.push(Number(s.slice(1)))
    if (s[0] === "T" && Number(s.slice(1)) > 0) c.cols.add(Number(s.slice(1)))
  }
  c.depthMin = c.depths.length ? Math.min.apply(null, c.depths) : 0
  c.depthMax = c.depths.length ? Math.max.apply(null, c.depths) : 0
  return c
}

// 同一提交内的连续表格块：块内列数自相不一致＝这一笔把表写坏了（零歧义，可拒）
export function raggedBlocks(text) {
  const out = []
  let block = []
  const isDivider = (l) => /^\s*\|?[\s:|-]+\|?\s*$/.test(l) && l.includes("-")
  const flush = () => {
    const real = block.filter((l) => !isDivider(l))
    const widths = new Set(real.map(tableCols))
    if (real.length > 1 && widths.size > 1) out.push(real.map((l) => l.slice(0, 60)))
    block = []
  }
  for (const l of splitLines(text)) {
    if (/^\s*\|/.test(l)) block.push(l)
    else if (block.length) flush()
  }
  if (block.length) flush()
  return out
}

// 账实校验：抽新增行里的路径指针。只认盘符起手或已知顶层目录起手、且处于行首/括号后/反引号内的串；
// 含 <>*?{ 一律不认——宁可漏报，不可误报。存在性由调用方注入回调判定（核不碰盘）。
// 相对路径的顶层目录名由调用方注入（1.5.0）：判定核此前硬编码本机工作区的中文目录名，换一台机器这条账实
// 清单就天然失明，还把私人目录结构随包分发。不注入时只认盘符起手与 ./.. 起手——宁可少认，不可认错。
function refRootRe(rootNames) {
  if (!Array.isArray(rootNames) || !rootNames.length) return null
  const esc = (s) => String(s).replace(/[()\[\]{}|.*+?^$\\]/g, "\\$&")
  const names = rootNames.map((s) => String(s).trim()).filter(Boolean).slice(0, 40)
  return names.length ? new RegExp("^(?:" + names.map(esc).join("|") + ")[/\\\\]") : null
}
export function extractRefs(text, rootNames) {
  const rootRe = refRootRe(rootNames)
  const set = new Set()
  for (const l of splitLines(text)) {
    const bare = l.match(/(?:^|[ \t(（【])([A-Za-z]:[\\/][^\"\s，。、；：）】`]+)/)
    if (bare) set.add(bare[1])
    const bt = l.match(/`([^`\n]{2,160})`/g) || []
    for (const b of bt) {
      const s = b.slice(1, -1).trim()
      if (/^[A-Za-z]:[\\/]/.test(s) || /^\.\.?[\\/]/.test(s) || (rootRe && rootRe.test(s))) set.add(s)
    }
  }
  return Array.from(set).filter((s) => !/[<>*?{]/.test(s) && s.length > 3)
}

function deny(code, lines) { return { allow: false, code, msg: lines.filter(Boolean).join("\n") } }
function head(rel, code) { return "【doc-write-gate 拒绝】" + code + " — 受管文档：" + rel }
const FOOT = "本闸只拒零歧义的机械违规（标题层级·表格结构·规约未命中·硬预算）；风格差异与账实悬空不拦写，累积进清单供定期清洗。机制见插件 README。"
function snippet(lines) { return lines.slice(0, 5).map((l) => "  · " + String(l).slice(0, 80)).join("\n") }

// 主判定。入参：
//  binding={id,rel,mode,budget?,spec?}
//  addedText=本次真正新增的行（多重集差后）；baseForCount=预算计数源；diskTplBase=盘上全文（归纳契约）
//  learned=本文已引入过的新形态；exists=路径存在性回调（可选，用于账实清单）
// 返回 {allow:true, learn?, notes?} 或 {allow:false, code, msg}
export function evaluate({ binding, addedText, baseForCount, diskTplBase, learned, via, exists, removedCount, removedHeadings, refRootNames }) {
  // 模式只有两值：followDoc（默认）与 custom（按 spec 规则集验收）。历史 builtin 属未知值，自动归默认——内置规范与默认判据本就同一套，1.4 起删除该选项。
  // 1.4 起 custom 为叠加模式：先过标题与表格的机械检查，再跑 spec 规则集。
  const mode = binding.mode === "custom" ? "custom" : "followDoc"
  const rel = String(binding.rel || binding.id || "?")
  const known = new Set((learned || []).map(String))
  const notes = []
  const addedStructural = splitLines(addedText).filter((l) => STRUCTURAL_RE.test(l))
  const delta = addedStructural.length

  // —— 硬预算（各模式通用，默认关）：超线要求一进一出，正是清洗的落点
  const hard = binding.budget && Number(binding.budget.hard) > 0 ? Number(binding.budget.hard) : 0
  if (hard && delta > 0) {
    const cur = countStructural(typeof baseForCount === "string" ? baseForCount : (diskTplBase || ""))
    const removed = Number.isFinite(removedCount) && removedCount > 0 ? Math.floor(removedCount) : 0
    if (cur + delta - removed > hard) {
      return deny("GATE-E-BUDGET", [head(rel, "GATE-E-BUDGET"),
        "本文现有 " + cur + " 个结构行（预算上限 " + hard + "），本次净增 " + delta + "、净删 " + removed + "，改后将有 " + (cur + delta - removed) + " 行——超线。",
        "一进一出：在同一提交里先归并或删除等量结构行（使改后总数≤" + hard + "），再加入新内容。这正是定期清洗该做的事。", FOOT])
    }
  }

  // —— 机械违规：两种模式一律先过（1.4 起 custom 不再跳过，规约是叠加而非替代）
  const deepH = addedStructural.filter((l) => { const m = HEADING_RE.exec(l); return m && (m[1].length === 1 || m[1].length > 4) })
  if (deepH.length) {
    return deny("GATE-E-HEADING-DEPTH", [head(rel, "GATE-E-HEADING-DEPTH"),
      "新增标题层级超出 h2–h4：\n" + snippet(deepH),
      "h1 是文档标题不可再增；h5/h6 过深不可持——改写为 h4 以内，或把内容并入上级小节。"])
  }
  const ragged = addedStructural.filter((l) => l.startsWith("|") && !l.trimEnd().endsWith("|"))
  if (ragged.length) {
    return deny("GATE-E-TABLE-SHAPE", [head(rel, "GATE-E-TABLE-SHAPE"), "表格行须以 | 收齐：\n" + snippet(ragged), FOOT])
  }
  const blocks = raggedBlocks(addedText)
  if (blocks.length) {
    return deny("GATE-E-TABLE-COLS", [head(rel, "GATE-E-TABLE-COLS"),
      "同一次提交里的表格块内部列数自相不一致（渲染会散架）：\n" + blocks[0].map((l) => "  · " + l).join("\n"),
      "请统一该表的 | 列数；确要另起一张不同列数的表，请与既有表之间空一行。", FOOT])
  }

  // —— custom：规则集由用户在面板显式声明，未命中即拒，闸不自行放宽
  if (mode === "custom") {
    const spec = binding.spec && typeof binding.spec === "object" ? binding.spec : null
    if (!spec || !Array.isArray(spec.patterns) || spec.patterns.length === 0) {
      return deny("GATE-E-BAD-SPEC", [head(rel, "GATE-E-BAD-SPEC"), "该绑定为 custom 模式但 spec 无效（缺 patterns 规则集），闸无法验收。请在面板修复 spec 或改选其他格式来源。"])
    }
    let pats
    try { pats = spec.patterns.map((p) => new RegExp(String(p))) } catch (e) {
      return deny("GATE-E-BAD-SPEC", [head(rel, "GATE-E-BAD-SPEC"), "spec.patterns 含非法正则：" + String((e && e.message) || e)])
    }
    const drift = addedStructural.filter((l) => !pats.some((re) => re.test(l)))
    const hMax = Number(spec.headingMax) > 0 ? Number(spec.headingMax) : 0
    const deep = hMax ? addedStructural.filter((l) => { const m = HEADING_RE.exec(l); return m && m[1].length > hMax }) : []
    const bad = drift.concat(deep)
    if (bad.length) {
      return deny("GATE-E-STYLE-DRIFT", [head(rel, "GATE-E-STYLE-DRIFT"),
        "以下新增结构行不在该绑定的 spec.patterns 规则集内（或标题超出 headingMax）：\n" + snippet(bad),
        "合法形态：" + spec.patterns.slice(0, 8).map((p) => String(p)).join(" / "),
        "规则集是你显式声明的，闸不自行放宽：确属有意引入的新形态，请在面板把它加进 spec，或把该绑定改回默认模式（面板上取消显式规约）。"])
    }
    return finish({ allow: true })
  }


  // —— followDoc 软项：偏离本文既有骨架只记清单，不拦写
  if (mode === "followDoc" && delta > 0) {
    const c = contractOf(typeof diskTplBase === "string" ? diskTplBase : "")
    if (c.cats.size > 0) {
      for (const l of addedStructural) {
        const s = structSig(l)
        if (s[0] === "H") {
          const d = Number(s.slice(1))
          if (c.depthMax > 0 && d > c.depthMax + 1) notes.push({ code: "GATE-W-DEPTH-JUMP", sig: s, line: l.slice(0, 80), why: "本文最深只到 h" + c.depthMax })
          continue
        }
        if (s[0] === "P") continue
        if (!c.cats.has(s[0]) && !known.has(s)) { notes.push({ code: "GATE-W-NEW-KIND", sig: s, line: l.slice(0, 80), why: "本文此前没有 " + s[0] + " 类标记" }); known.add(s) }
        if (s[0] === "T" && c.cols.size > 0 && !c.cols.has(Number(s.slice(1))) && !known.has(s)) { notes.push({ code: "GATE-W-TABLE-COLS", sig: s, line: l.slice(0, 80), why: "本文既有表列数 " + Array.from(c.cols).join("/") }); known.add(s) }
      }
    }
  }
  return finish({ allow: true, notes: notes.length ? notes : undefined, learn: Array.from(known).filter((s) => !(learned || []).includes(s)) })

  function finish(r) {
    // —— 1.4.2 删除侧账目：净删 ≥2 个标题或 ≥8 个结构行即入清单（三种模式通用，只记不拦）
    // 阈值依据：本机 2026-12-25 的 read 静默截断事故一次丢三个 ## 节；单条改写只删 1 个标题属正常维护，不惊动清单。
    const rmH = Number.isFinite(removedHeadings) && removedHeadings > 0 ? Math.floor(removedHeadings) : 0
    const rmS = Number.isFinite(removedCount) && removedCount > 0 ? Math.floor(removedCount) : 0
    if (rmH >= 2 || rmS >= 8) {
      r.notes = r.notes || []
      r.notes.push({ code: "GATE-W-STRUCT-LOSS", sig: "R" + rmH + "/" + rmS, line: "净删 " + rmH + " 个标题 / " + rmS + " 个结构行", why: "本次提交净删较大——核对是否意外丢尾或整节消失（只记不拦）" })
    }
    if (typeof exists === "function") {
      const dead = []
      for (const ref of extractRefs(addedText, refRootNames)) { let ok = true; try { ok = exists(ref) !== false } catch (e) { ok = true } if (!ok) dead.push(ref) }
      if (dead.length) { r.notes = r.notes || []; for (const d of dead) r.notes.push({ code: "GATE-W-DEAD-REF", ref: d, why: "路径当前不存在" }) }
    }
    if (r.learn && !r.learn.length) delete r.learn
    if (r.notes && !r.notes.length) delete r.notes
    return r
  }
}
