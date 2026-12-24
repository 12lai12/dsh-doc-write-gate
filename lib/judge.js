// 形态签名（followDoc 模板）：骨架保留（层级/标记/冒号/管道/括号），词元掩码——
// 数字→N、拉丁词→w、CJK 词段→W。「骨架八股、血肉自由」的正身：换词不破格，换格必对表。
export function shape(line) {
  return line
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

// dsh-doc-write-gate v1.0 — 判定核（纯函数，零依赖，不读盘不写盘）
// 定位：给跨会话长期维护的文本上格式契约。判据是文本寿命，不是模型强弱。
// 公理：骨架八股血肉自由（只判结构性行）；闸管协议不管成色；净删除放行，改写结构行按新增验收（归并可将内容移出结构行）。
// 绑定与 spec 全存插件侧（settings），文档本体保持纯净，不设文内宪章块。

const STRUCTURAL_RE = /^(?:#{1,6}\s|[-*+]\s|\d+[.)]\s|\|)/
const HEADING_RE = /^(#{1,6})\s/
const DEFAULT_RATIONALE_KEYS = ["合并说明", "理由", "依据", "原因"]
const NEWFORMAT_RE = /新格式|new[- ]?format/i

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
  return p.trim().replace(/[\\/]+/g, "/").replace(/\/$/, "").toLowerCase()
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
      cur = m[1] === "Delete" ? null : { file: m[2].trim(), lines: [] }
      if (cur) out.push(cur)
      continue
    }
    if (cur && /^\+/.test(l) && !/^\+\+\+/.test(l)) cur.lines.push(l.slice(1).replace(/^ /, ""))
  }
  return out.map((f) => ({ file: f.file, text: f.lines.join("\n") }))
}

// 格式归一（followDoc 模板）：日期/数字/链接/行内码/引词 掩码
export function canonicalize(line) {
  return line.replace(/\d{4}[-\/.]\d{1,2}[-\/.]\d{1,2}([ T]\d{1,2}:\d{2}(:\d{2})?)?/g, "〈D〉")
    .replace(/\d+(?:[.,]\d+)?%?/g, "〈N〉")
    .replace(/\[[^\]\n]{1,80}\]\([^)\n]{1,200}\)/g, "〈L〉")
    .replace(/`[^`\n]+`/g, "〈C〉")
    .replace(/「[^」\n]{1,80}」|"[^"\n]{1,80}"/g, "〈Q〉")
}

export function templatesFromText(text) {
  const set = new Set()
  for (const l of splitLines(text)) if (STRUCTURAL_RE.test(l)) set.add(canonicalize(l))
  return set
}

function escapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") }

export function rationaleRe(keys) {
  const alt = (Array.isArray(keys) && keys.length ? keys : DEFAULT_RATIONALE_KEYS).map(escapeRe).join("|")
  return new RegExp("^[ \\t]*(?:[-*+][ \\t]+|[0-9]+[.)][ \\t]+)?(?:" + alt + ")[ \\t]*[:：]", "m")
}
function deny(code, lines) { return { allow: false, code, msg: lines.filter(Boolean).join("\n") } }
function head(rel, code) { return "【doc-write-gate 拒绝】" + code + " — 受管文档：" + rel }
const FOOT = "修改后用相同修改重新提交即可。本闸只判写入协议、不评内容成色；机制与三态格式来源见插件 README。"
function snippet(lines) { return lines.slice(0, 5).map((l) => "  · " + l.slice(0, 80)).join("\n") }

function noReason(rel, delta, mode, binding, hint) {
  const keys = Array.isArray(binding.rationaleKeys) && binding.rationaleKeys.length ? binding.rationaleKeys : DEFAULT_RATIONALE_KEYS
  return deny("GATE-E-NO-REASON", [head(rel, "GATE-E-NO-REASON"),
    "本次净新增 " + delta + " 个结构性行（标题/列表/表格），但新增行里没有理由。",
    "请在本次提交的新增部分加一行「" + keys[0] + ":〈为什么值得记进本文〉」（普通行即可，不计入净增；列表项也认）。",
    "示例：「" + keys[0] + ": 本条为〈事项〉的定案，后续会话要查」",
    mode === "followDoc" ? "格式来源=followDoc：偏离本文既有样式时，写「理由: 新格式——〈为何〉」可学进模板后放行。" : "",
    hint || "",
    FOOT])
}

// 主判定。入参：
//  binding={id,rel,mode,budget?,spec?,rationaleKeys?}
//  addedText=本次真正新增的行（多重集差后）；baseForCount=盘上结构行计数源（通常磁盘全文，null=读不到）
//  diskTplBase=followDoc 归纳源（盘上全文）；learned=已学模板串数组
// 返回 {allow:true, learn?} 或 {allow:false, code, msg}
export function evaluate({ binding, addedText, baseForCount, diskTplBase, learned, via }) {
  const mode = binding.mode === "builtin" || binding.mode === "custom" ? binding.mode : "followDoc"
  const hint = via === "apply_patch" ? "注意：本次经 apply_patch 提交——理由行与新内容都必须带 + 前缀（如「+理由: …」），上下文行不计入新增。" : ""
  const addedStructural = splitLines(addedText).filter((l) => STRUCTURAL_RE.test(l))
  const delta = addedStructural.length
  if (delta <= 0) return { allow: true }

  const hasRationale = rationaleRe(binding.rationaleKeys).test(addedText)
  const declaresNew = hasRationale && NEWFORMAT_RE.test(addedText)
  const rel = String(binding.rel || binding.id || "?")

  // —— 一进一出预算（各模式通用，默认关）
  const hard = binding.budget && Number(binding.budget.hard) > 0 ? Number(binding.budget.hard) : 0
  if (hard) {
    const cur = countStructural(typeof baseForCount === "string" ? baseForCount : (diskTplBase || ""))
    if (cur >= hard) {
      return deny("GATE-E-BUDGET", [head(rel, "GATE-E-BUDGET"),
        "本文结构行已达 " + cur + " 行（预算上限 " + hard + "），本次又净增 " + delta + "。超预算时一进一出：请在同一提交里先归并/删除等量结构行（使净增≤0），再加入新内容。",
        FOOT])
    }
  }

  if (mode === "custom") {
    const spec = binding.spec && typeof binding.spec === "object" ? binding.spec : null
    if (!spec || !Array.isArray(spec.patterns) || spec.patterns.length === 0) {
      return deny("GATE-E-BAD-SPEC", [head(rel, "GATE-E-BAD-SPEC"), "该绑定为 custom 模式但 spec 无效（缺 patterns 白名单），闸无法验收。请在面板修复 spec 或改选其他格式来源。"])
    }
    let pats
    try { pats = spec.patterns.map((p) => new RegExp(String(p))) } catch (e) {
      return deny("GATE-E-BAD-SPEC", [head(rel, "GATE-E-BAD-SPEC"), "spec.patterns 含非法正则：" + String((e && e.message) || e)])
    }
    const drift = addedStructural.filter((l) => !pats.some((re) => re.test(l)))
    const hMax = Number(spec.headingMax) > 0 ? Number(spec.headingMax) : 0
    const deep = hMax ? addedStructural.filter((l) => { const m = HEADING_RE.exec(l); return m && m[1].length > hMax }) : []
    const bad = drift.concat(deep)
    if (bad.length && !declaresNew) {
      if (!hasRationale) return noReason(rel, delta, mode, binding, hint)
      return deny("GATE-E-STYLE-DRIFT", [head(rel, "GATE-E-STYLE-DRIFT"),
        "以下新增结构行不在 spec.patterns 白名单内（或标题超出 headingMax）：\n" + snippet(bad),
        "合法形态：" + spec.patterns.slice(0, 8).map((p) => String(p)).join(" / "),
        "若确属有意引入新形态，在新增部分加一行「理由: 新格式——〈为何〉」，或先把新形态写进该绑定的 spec。", hint || "", FOOT])
    }
    if (!hasRationale) return noReason(rel, delta, mode, binding, hint)
    return { allow: true }
  }

  if (mode === "builtin") {
    const deep = addedStructural.filter((l) => { const m = HEADING_RE.exec(l); return m && (m[1].length === 1 || m[1].length > 4) })
    if (deep.length) {
      return deny("GATE-E-HEADING-DEPTH", [head(rel, "GATE-E-HEADING-DEPTH"),
        "新增标题层级超出 h2–h4：\n" + snippet(deep),
        "h1 是文档标题不可再增；h5/h6 过深不可持——改写为 h4 以内，或把内容并入上级小节。"])
    }
    const ragged = addedStructural.filter((l) => l.startsWith("|") && !l.trimEnd().endsWith("|"))
    if (ragged.length) {
      return deny("GATE-E-TABLE-SHAPE", [head(rel, "GATE-E-TABLE-SHAPE"), "表格行须以 | 收对齐：\n" + snippet(ragged), FOOT])
    }
    if (!hasRationale) return noReason(rel, delta, mode, binding, hint)
    return { allow: true }
  }

  // followDoc：沿用文档既有格式（盘上模板 ∪ 已学模板）
  const diskTpl = shapesFromText(typeof diskTplBase === "string" ? diskTplBase : "")
  const learnTpl = new Set((learned || []).map(String))
  // bootstrap：盘上/已学都没有任何形态＝文档初创，本文正在立格式——只查理由，不查形态
  if (diskTpl.size === 0 && learnTpl.size === 0) {
    return hasRationale ? { allow: true } : noReason(rel, delta, mode, binding, hint)
  }
  const dev = addedStructural.filter((l) => { const c = shape(l); return !diskTpl.has(c) && !learnTpl.has(c) })
  if (dev.length) {
    if (declaresNew) return { allow: true, learn: dev.map((l) => shape(l)) }
    if (!hasRationale) return noReason(rel, delta, mode, binding, hint)
    return deny("GATE-E-STYLE-DRIFT", [head(rel, "GATE-E-STYLE-DRIFT"),
      "以下新增结构行偏离本文既有格式（归一化后无匹配）：\n" + snippet(dev),
      "本文既有形态（N=数字段 w=拉丁词 W=中文词段；换词不算破格，换格式才算）：\n" + Array.from(diskTpl).slice(0, 4).map((t) => "  › " + t.slice(0, 80)).join("\n"),
      "若确属有意引入新样式，在新增部分加一行「理由: 新格式——〈为何〉」即可通过，闸会把该样式学进本文模板（学习记录存插件侧，不写入文档）。", hint || "", FOOT])
  }
  if (!hasRationale) return noReason(rel, delta, mode, binding, hint)
  return { allow: true }
}
