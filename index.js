// dsh-doc-write-gate — 通用文本维护写入闸（host 入口）
// 通路照社区已发布先例（dsh-free-search / dshmarket / dsh-bulk-session-delete 实证）：
// - 拦截：ctx.tools.guard（官方契约：单调拒绝，后序不可翻案；被拒呈为 Error 不终止回合）
// - 持久化双通道：
//     settings（正统路）：需导出 Config 且字段 .volatile()。Config 由宿主 schemastery 构建——
//       本插件用【受守卫的动态 import】拿 schemastery：npm 安装态可解析（loader 按宿主副本解析
//       @deepseek-ai/*）；link: 联接挂载态 realpath 解析失败（本机档案结论）→ Config=undefined，
//       自动降级到文件通道。绝不手搓伪 schema：loader 以 ~standard.vendor 辨真伪、cordis 装配要 cast。
//     文件（兜底路）：~/.dsh/doc-write-gate/store.json（插件自有区，bsd 的 session-trash 同类先例）。
// - 崩溃类根除：宿主对 unhandledRejection 是 fatal（dsh-app-boot 全局监听→exit 1）。本文件内
//   任何 promise 必须 await 或 .catch；mutate 失败只降级、不上抛。
// - 路由：webServer.register({kind:"exact"})，一条一个 effect；强制 POST+JSON+同源围栏
// - 状态：doc_gate_status 工具与面板同源；心跳恒写（v1.4.1：留空＝默认 <storeDir>/gate-heartbeat.json，中性化迁移不再断观测面）
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, realpathSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join } from "node:path"
import { createRequire } from "node:module"
import { evaluate, findTarget, addedLines, countStructural, countHeadings, parsePatch, splitLines, pathKey } from "./lib/judge.js"

// —— 守卫式取 schemastery（失败=降级，不是错误） ——
let z = null
try {
  const m = await import("@deepseek-ai/schemastery")
  z = m && m.default ? m.default : m
  if (!z || typeof z.object !== "function") z = null
  else if (typeof z.string().default("x").volatile !== "function") z = null // 旧版遮蔽无 volatile（free-search #55 同款防御）
} catch { z = null }

export const name = "doc-write-gate"
export const inject = ["tools", "webServer", "settings", "workspaceRegistry"]

// 版本单一来源：以 package.json 为准，字面量仅读包失败时兜底（治 1.3.0/1.3.1 双轨漂移，selfcheck 断言一致）
let PKG_VERSION = ""
try { PKG_VERSION = createRequire(import.meta.url)("./package.json").version || "" } catch { /* 读不到回落字面量 */ }
const VERSION = PKG_VERSION || "1.5.4"
const NS = "doc-write-gate"
const ROUTE = "/api/doc-write-gate"
const WRITE_TOOLS = new Set(["write", "edit", "apply_patch"])
const TEXT_EXT = /\.(md|markdown|mdown|mkd|txt|text|rst|adoc|asciidoc|org)$/i
// 文件通道目录：默认 ~/.dsh/doc-write-gate；config.storeDir 可覆盖（高级项，测试/多档隔离用）

// Config 仅在 schemastery 可用时导出；bindings/learned 必须 .volatile()：
// 506 行后宿主还查 volatileForm 与逐路径 volatile（缺一抛错），且 volatile-only 变更走
// 免重启提交路径（cordis-plugin-loader 761-801 实证）。
export const Config = z ? z.object({
  bindings: z.array(z.dict(z.any())).default([]).volatile(),
  learned: z.dict(z.array(z.string())).default({}).volatile(),
  findings: z.dict(z.array(z.dict(z.any()))).default({}).volatile(),
  asked: z.dict(z.dict(z.any())).default({}).volatile(),
  watch: z.dict(z.dict(z.any())).default({}).volatile(),
  ignore: z.array(z.dict(z.any())).default([]).volatile(),
  heartbeatFile: z.string().default("").volatile(),
  storeDir: z.string().default("").volatile()
}) : undefined

// —— 工具链兼容垫片：check-all 的 C入口 断言与 F闸 四案按 v0.2 签名 import 本模块 ——
function normalizeRelV0(raw, workspaceRoot) {
  if (typeof raw !== "string") return null
  let p = raw.trim().replace(/\\/g, "/").replace(/\/{2,}/g, "/").replace(/^\.\//, "")
  const lower = p.toLowerCase()
  const rootLower = String(workspaceRoot || "").trim().replace(/\\/g, "/").replace(/\/{2,}/g, "/").replace(/\/+$/, "").toLowerCase()
  if (rootLower && lower === rootLower) return ""
  if (rootLower && lower.startsWith(rootLower + "/")) p = p.slice(rootLower.length + 1)
  else if (p.startsWith("/") || /^[a-z]:/i.test(p)) return null
  return p.replace(/\/+$/, "").toLowerCase()
}
export function _evaluate({ toolName, args, diskContent, workspaceRoot, targets, writeTools }) {
  if (!writeTools || !writeTools.has(toolName)) return undefined
  if (!args || typeof args !== "object") return undefined
  const rel = normalizeRelV0(args.file_path, workspaceRoot)
  if (rel === null || !targets || !targets.has(rel)) return undefined
  let added
  if (toolName === "write") {
    const content = typeof args.content === "string" ? args.content : ""
    added = diskContent == null ? content : addedLines(content, String(diskContent))
  } else {
    added = addedLines(String(args.new_string || ""), String(args.old_string || ""))
  }
  const res = evaluate({ binding: { id: "selftest", rel, mode: "followDoc", enabled: true }, addedText: added, baseForCount: null, diskTplBase: null, learned: [] })
  return res.allow ? undefined : res.msg
}

const safeLog = (ctx, level, ...a) => {
  try { const f = ctx && ctx.logger && ctx.logger[level]; if (typeof f === "function") f.apply(ctx.logger, a) } catch { /* 日志失败不制造新失败 */ }
}
// volatile 包装解引用（dshmarket valueOf 同款）
const valueOf = (field) => (field && typeof field.get === "function" ? field.get() : field)

export function apply(ctx, config) {
  const cfg = config || {}
  const storeDir = String(valueOf(cfg.storeDir) || "").trim() || join(homedir(), ".dsh", "doc-write-gate")
  const FILE_STORE = join(storeDir, "store.json")
  const state = {
    version: VERSION,
    mountedAt: new Date().toISOString(),
    bindings: [],
    learned: {},
    findings: {},
    stats: newStats(),
    guardError: null,
    guardReady: false,
    channel: "memory",     // settings | file | memory
    persistError: null,
    revision: undefined,
    asked: {},               // pathKey -> {asked, declined, lastAt}（持久：问满两次/被拒即永久停问）
    watch: new Map(),        // pathKey -> {path, writes, structural, lastAt}（观察态，装载时由存储回灌）
    ignore: []               // 人侧忽略前缀 [{prefix, at}]：命中即不观察、不入候选、不可询问
  }
  function newStats() { return { date: new Date().toISOString().slice(0, 10), checked: 0, denied: {}, byBinding: {}, binds: 0, unreadable: 0, noted: 0 } }
  function rollStats() { const d = new Date().toISOString().slice(0, 10); if (state.stats.date !== d) state.stats = newStats() }

  // ---------- 装载与持久化 ----------
  function normBinding(b, i) {
    const path = String((b && b.path) || "").trim()
    if (!path || !TEXT_EXT.test(path)) return null
    const key = path.replace(/[\\/]+/g, "/").replace(/\/+$/, "").toLowerCase()
    const altKeys = []
    try { altKeys.push(realpathSync(path).replace(/[\\/]+/g, "/").replace(/\/+$/, "").toLowerCase()) } catch { /* 暂不可读：观察态 */ }
    // 未知模式（含 1.4 前的 builtin）一律归默认，不报错——内置规范与默认判据同一套，模式已删
    return {
      id: String(b.id || "b" + (i + 1)), path, key, altKeys,
      rel: path.replace(/[\\/]+/g, "/"),
      label: b.label || path.split("/").pop() || path,
      mode: b.mode === "custom" ? "custom" : "followDoc", enabled: b.enabled !== false,
      budget: b.budget && Number(b.budget.hard) > 0 ? { hard: Number(b.budget.hard) } : null,
      spec: b.spec && typeof b.spec === "object" ? b.spec : null
    }
  }
  const isSigShape = (s) => /^(?:H[1-6]|L\d[-*+]|O[.)]|T\d+)$/.test(String(s))
  const fileReadable = (p) => { try { return readFileSync(p, "utf8") } catch { return null } }
  const wire = (b) => ({ id: b.id, path: b.rel, label: b.label, mode: b.mode, enabled: b.enabled, budget: b.budget, spec: b.spec })
  function rebuild(rawBindings, learned, findings) {
    state.bindings = (Array.isArray(rawBindings) ? rawBindings : []).map(normBinding).filter(Boolean)
    // 解绑即清：已学形态与待清洗清单只保留存活绑定的键（防孤儿键永久残留）
    const keep = new Set(state.bindings.map((b) => b.id))
    const src = learned && typeof learned === "object" ? learned : {}
    // 1.4 语义迁移：旧版 learned 存的是句式指纹长串，与新的结构签名（H2／L0-／O.／T3）不同义，装载时一律丢弃
    state.learned = {}
    for (const k of Object.keys(src)) if (keep.has(k)) state.learned[k] = (Array.isArray(src[k]) ? src[k] : []).filter(isSigShape)
    const fsrc = findings && typeof findings === "object" ? findings : {}
    state.findings = {}
    for (const k of Object.keys(fsrc)) if (keep.has(k) && Array.isArray(fsrc[k])) state.findings[k] = fsrc[k].slice(0, FINDINGS_CAP)
  }
  function readStoreFile() {
    try { return JSON.parse(readFileSync(FILE_STORE, "utf8")) } catch { return null }
  }
  function writeStoreFile(value) {
    mkdirSync(storeDir, { recursive: true })
    const tmp = FILE_STORE + ".tmp"
    writeFileSync(tmp, JSON.stringify(value, null, 2) + "\n", "utf8")
    try { if (fileReadable(FILE_STORE) !== null) { /* 已有内容留一份 .bak */ writeFileSync(FILE_STORE + ".bak", readFileSync(FILE_STORE), "utf8") } } catch { /* 备份失败不拦保存 */ }
    writeFileSync(FILE_STORE, JSON.stringify(value, null, 2) + "\n", "utf8")
  }
  async function loadOnce() {
    // 优先级：settings（有 Config 时）> 文件 > patch 种子
    if (Config) {
      try {
        const s = ctx.settings
        if (s && typeof s.describe === "function") {
          const rows = await Promise.resolve(s.describe({ redactSecrets: true }))
          const entry = (rows || []).find((n) => n && n.ns === NS)
          if (entry && entry.value && Array.isArray(entry.value.bindings) && entry.value.bindings.length) {
            state.channel = "settings"; state.revision = entry.revision
            rebuild(entry.value.bindings, entry.value.learned, entry.value.findings)
            if (entry.value.asked && typeof entry.value.asked === "object") state.asked = entry.value.asked
            if (entry.value.watch && typeof entry.value.watch === "object") for (const [k, e] of Object.entries(entry.value.watch)) if (k && e && typeof e === "object" && !state.watch.has(k)) state.watch.set(k, e)
            state.ignore = normIgnore(entry.value.ignore)
            return
          }
        }
      } catch (e) { safeLog(ctx, "warn", "doc-write-gate: settings 读失败，试文件通道:", e) }
    }
    const f = readStoreFile()
    if (f && Array.isArray(f.bindings) && f.bindings.length) {
      state.channel = "file"
      rebuild(f.bindings, f.learned, f.findings)
      if (f.asked && typeof f.asked === "object") state.asked = f.asked
      if (f.watch && typeof f.watch === "object") for (const [k, e] of Object.entries(f.watch)) if (k && e && typeof e === "object" && !state.watch.has(k)) state.watch.set(k, e)
      state.ignore = normIgnore(f.ignore)
      return
    }
    const seed = Array.isArray(cfg.bindings) ? cfg.bindings : []
    if (seed.length) rebuild(seed, cfg.learned, cfg.findings)
    state.channel = Config ? "settings" : "file"
  }
  async function persist() {
    const value = { bindings: state.bindings.map(wire), learned: state.learned, findings: state.findings, asked: state.asked, watch: Object.fromEntries(state.watch), ignore: state.ignore, savedAt: new Date().toISOString() }
    if (Config) {
      try {
        const s = ctx.settings
        if (s && typeof s.mutate === "function") {
          await Promise.resolve(s.mutate(NS, [
            { op: "set", path: ["bindings"], value: value.bindings },
            { op: "set", path: ["learned"], value: value.learned },
            { op: "set", path: ["findings"], value: value.findings },
            { op: "set", path: ["asked"], value: value.asked },
            { op: "set", path: ["watch"], value: value.watch }
          ], state.revision))
          state.channel = "settings"; state.persistError = null
          return
        }
      } catch (e) {
        state.persistError = { at: new Date().toISOString(), where: "settings", message: String((e && e.message) || e) }
        safeLog(ctx, "warn", "doc-write-gate: settings 写失败（含 SettingsConflictError），本次落文件:", e)
      }
    }
    try {
      writeStoreFile(value)
      if (state.channel !== "settings") state.channel = "file"
      state.persistError = state.persistError || null
    } catch (e) {
      state.persistError = { at: new Date().toISOString(), where: "file", message: String((e && e.message) || e) }
      safeLog(ctx, "error", "doc-write-gate: 文件通道也失败，仅内存态:", e)
    }
  }
  const FINDINGS_CAP = 200
  // 记账：一条发现并入某绑定的待清洗清单（同码同目标只留最新一条），返回是否有新增
  function addFindings(id, notes) {
    const arr = state.findings[id] || (state.findings[id] = [])
    let changed = false
    for (const n of notes || []) {
      const sig = String(n.code || "") + "|" + String(n.ref || n.sig || n.line || "")
      const at = arr.findIndex((x) => String(x.code || "") + "|" + String(x.ref || x.sig || x.line || "") === sig)
      if (at >= 0) { if (arr[at].count === undefined) arr[at].count = 1; arr[at].count += 1; arr[at].at = new Date().toISOString(); continue }
      arr.unshift(Object.assign({}, n, { count: 1, at: new Date().toISOString() }))
      changed = true
      if (arr.length > FINDINGS_CAP) arr.length = FINDINGS_CAP
    }
    return changed
  }
  const persistSafe = () => { persist().catch((e) => safeLog(ctx, "error", "doc-write-gate: persist 意外上抛:", e)) }

  // ---------- 回访观察：未受管文本的写入计数（闸是维护闸——先观察谁在被反复维护，再建议纳入） ----------
  const WATCH_MAX = 300
  const ASK_MAX = 2
  const ASK_MAX_KEYS = 500
  function watchObserve(execution) {
    try {
      const args = execution.arguments || {}
      const items = []
      if (execution.name === "apply_patch") { for (const seg of parsePatch(String(args.input || ""))) items.push({ p: seg.file, text: seg.text }) }
      else if (execution.name === "write") items.push({ p: String(args.file_path || ""), text: String(args.content || "") })
      else items.push({ p: String(args.file_path || ""), text: String(args.new_string || "") })
      for (const it of items) {
        let p = it.p
        let key = pathKey(p)
        if (key && !(/^[a-z]:\//.test(key) || key.startsWith("/"))) {
          // 相对路径按工作区根解析——候选发现与判定端（findTarget 后缀匹配）保持同一口径
          let roots = []
          try { roots = (ctx.workspaceRegistry && typeof ctx.workspaceRegistry.list === "function" ? ctx.workspaceRegistry.list() : []).map((w) => w && w.path).filter(Boolean) } catch { roots = [] }
          let hit = ""
          for (const rt of roots) { try { statSync(join(rt, p)); hit = join(rt, p); break } catch { /* 该根下不存在 */ } }
          if (!hit) { key = ""; continue }
          p = String(hit).replace(/[\\/]+/g, "/")
          key = pathKey(p)
        }
        if (!key || !(/^[a-z]:\//.test(key) || key.startsWith("/")) || !TEXT_EXT.test(key)) continue
        if (isIgnored(key)) continue
        const e = state.watch.get(key) || { path: p.replace(/[\\/]+/g, "/"), writes: 0, structural: 0, lastAt: "" }
        const wasElig = e.writes >= 2 && e.structural >= 3
        e.writes++
        e.structural = Math.max(e.structural, countStructural(it.text))
        e.lastAt = new Date().toISOString()
        state.watch.set(key, e)
        if (!wasElig && e.writes >= 2 && e.structural >= 3) persistSafe() // 刚跨候选门槛才落盘，避免每写一次刷一次 settings
      }
      if (state.watch.size > WATCH_MAX) {
        // 淘汰优先级：已绑定 → 已停问 → 未达门槛的噪声 → 其余按累计升序；已达标候选最后踢
        const cat = (x) => {
          const a = askState(pathKey(x.path))
          if (findTarget(x.path, state.bindings)) return 0
          if (a.declined > 0 || a.asked >= ASK_MAX) return 1
          if (x.writes < 2 || x.structural < 3) return 2
          return 3
        }
        const doomed = Array.from(state.watch.values()).sort((p, q) => {
          const c = cat(p) - cat(q); if (c) return c
          const w = (p.writes + p.structural) - (q.writes + q.structural); if (w) return w
          return p.lastAt < q.lastAt ? -1 : 1
        }).slice(0, state.watch.size - WATCH_MAX)
        for (const x of doomed) state.watch.delete(pathKey(x.path))
      }
    } catch { /* 观察失败绝不影响放行 */ }
  }
  function askState(key) { return state.asked[key] && typeof state.asked[key] === "object" ? state.asked[key] : { asked: 0, declined: 0, lastAt: "" } }
  // ---------- 忽略清单（人侧单向阀）----------
  // 只由面板增删。命中即不观察、不入候选、不可记录询问、不可由模型绑定；已绑定者优先级更高，不受影响。
  function normIgnore(raw) { return (Array.isArray(raw) ? raw : []).filter((x) => x && typeof x.prefix === "string" && x.prefix).map((x) => ({ prefix: pathKey(x.prefix), show: String(x.show || x.prefix).replace(/[\\/]+/g, "/"), at: String(x.at || "") })) }
  function isIgnored(key) { const k = pathKey(String(key || "")); if (!k) return false; return state.ignore.some((x) => x.prefix && (k === x.prefix || k.startsWith(x.prefix + "/"))) }
  // 面板那个框是单行 input，整段多行粘贴会被浏览器把换行压成空格并成一串（1.5.3 用户实测踩到：
  // 两条路径被收成一条永不匹配的死规则）。故按「空白后紧跟绝对路径起手」拆条——路径自带的空格
  // 不受影响（如 D:/My Docs/x），只有后面接盘符或 / 时才断。
  function splitIgnorePaths(raw) {
    return String(raw || "").split(/[\r\n]+/)
      .flatMap((line) => line.split(/\s+(?=(?:[a-z]:[\\/]|\/))/i))
      .map((x) => x.trim()).filter(Boolean)
  }
  function ignoreAdd(prefix) {
    const list = splitIgnorePaths(prefix)
    if (!list.length) return { ok: false, error: "忽略前缀必须是绝对路径（盘符或 / 起手）" }
    const added = [], dup = [], bad = []
    for (const raw of list) {
      if (!(/^[a-z]:[\\/]/i.test(raw) || raw.startsWith("/"))) { bad.push(raw); continue }
      const key = pathKey(raw)
      if (key.split("/").filter(Boolean).length < 2) { bad.push(raw); continue }
      if (state.ignore.some((x) => x.prefix === key)) { dup.push(raw); continue }
      state.ignore = state.ignore.concat([{ prefix: key, show: raw.replace(/[\\/]+/g, "/"), at: new Date().toISOString() }])
      added.push(key)
    }
    if (!added.length) {
      if (bad.length) return { ok: false, error: "不是绝对路径，或浅到根下一层——不给整盘一刀切的机会：" + bad.join(" ; ") }
      return { ok: false, error: "该前缀已在清单内：" + dup.join(" ; ") }
    }
    for (const k of Array.from(state.watch.keys())) if (isIgnored(k)) state.watch.delete(k)
    persistSafe()
    return { ok: true, value: { prefix: added[0], added, rules: state.ignore.length, dup: dup.length, bad } }
  }
  function ignoreDel(prefix) {
    const key = pathKey(String(prefix || ""))
    const n = state.ignore.length
    state.ignore = state.ignore.filter((x) => x.prefix !== key)
    if (state.ignore.length === n) return false
    persistSafe()
    return true
  }
  function noteAsk(key, kind, display) {
    const a = askState(key)
    a.asked++; if (kind === "declined") a.declined++
    a.lastAt = new Date().toISOString()
    if (display) a.path = String(display).replace(/[\\/]+/g, "/")
    state.asked[key] = a
    pruneAsked()
    persistSafe()
    return a
  }
  // 淘汰按价值分级（1.5.1）：未决询问先踢，问满两次的沉默次之，declined 最后。
  // 旧写法纯按 lastAt 踢，会把「已被用户拒绝」的记录踢出记忆、令该文档复活为可问候选。
  function askRank(k) { const x = state.asked[k] || {}; return x.declined > 0 ? 0 : x.asked >= ASK_MAX ? 1 : 2 }
  function pruneAsked(cap) {
    const limit = cap || ASK_MAX_KEYS
    const keys = Object.keys(state.asked)
    if (keys.length <= limit) return 0
    const doomed = keys.sort((x, y) => (askRank(y) - askRank(x)) || (state.asked[x].lastAt < state.asked[y].lastAt ? -1 : 1)).slice(0, keys.length - limit)
    doomed.forEach((k) => delete state.asked[k])
    return doomed.length
  }
  function candidates() {
    const out = []
    for (const [key, e] of state.watch) {
      if (e.writes < 2 || e.structural < 3) continue
      if (findTarget(e.path, state.bindings)) continue
      if (isIgnored(key)) continue
      const a = askState(key)
      if (a.declined > 0 || a.asked >= ASK_MAX) continue
      out.push({ path: e.path, writes: e.writes, structural: e.structural, asked: a.asked, lastAt: e.lastAt })
    }
    out.sort((x, y) => y.writes - x.writes)
    return out.slice(0, 8)
  }

  // ---------- 判定 ----------
  // 账实校验的存在性判定：绝对路径直取，相对路径按候选根逐个试（与候选端同一口径）。
  // 拿不到任何候选根时一律视为存在——宁可漏报，不可误报。
  // 根清单：宿主 workspaceRegistry 优先。1.4.2 起加兜底——本宿主实测该服务在场却 list() 为空
  // （searchFiles 侧同口径早有提示文案），旧写法因此让全部相对引用与大写盘符串一律判「存在」，
  // 账实清单近乎全盲（2026-12-27 实测）。兜底改用「已绑定文档的祖先目录」当候选根：
  // 绑定路径必为绝对路径，工作区根必是它的祖先，取盘符下第 1–4 层足以覆盖本机受管文档形态。
  function refRoots() {
    let roots = []
    try { roots = (ctx.workspaceRegistry && typeof ctx.workspaceRegistry.list === "function" ? ctx.workspaceRegistry.list() : []).map((w) => w && w.path).filter(Boolean) } catch { roots = [] }
    const out = []
    const push = (p) => { const q = String(p || "").replace(/[\\/]+/g, "/"); if (q && q !== "/" && !/^[a-z]:\/$/i.test(q) && !out.some((x) => pathKey(x) === pathKey(q))) out.push(q) }
    for (const r of roots) push(r)
    if (out.length) return out
    for (const b of state.bindings) {
      const p = String(b.path || "").replace(/[\\/]+/g, "/")
      const segs = p.split("/").filter(Boolean)
      const drive = /^[a-z]:$/i.test(segs[0])
      if (!drive && !p.startsWith("/")) continue
      let acc = drive ? segs[0] + "/" : "/"
      const chain = []
      for (const s of segs.slice(1, -1)) { acc = (acc.endsWith("/") ? acc : acc + "/") + s; chain.push(acc) }
      // 从绑定文件所在目录逐级向上取最多四级：工作区根必是其祖先，且通常就在近旁。
      // 旧写法从盘符向下数固定层数，绑定一深就取到无关目录（1.5.0 复验时暴露，见项目档案）。
      for (const c of chain.slice(-4)) push(c)
    }
    return out
  }
  // 顶层目录名单（1.5.0）：判定核不再自带工作区目录名，改由候选根现推——换机器即换名单，
  // 随包文件里也不留任何本机私有目录名。取候选根的路径段（含根自身 basename 与其上一级）。
  function refTopNames() {
    const names = new Set()
    for (const rt of refRoots()) {
      const segs = String(rt).replace(/[\\/]+/g, "/").split("/").filter(Boolean)
      for (const s of segs.slice(-2)) if (s && !/^[a-z]:$/i.test(s) && s.length > 1) names.add(s)
    }
    return Array.from(names)
  }
  function refExists(ref) {
    const s = String(ref || "").trim().replace(/[\\/]+/g, "/").replace(/\/$/, "")
    if (!s) return true
    // 盘符正则必须带 i：文档按 Windows 惯例写大写 D:\，旧写法 /^[a-z]:\// 不认，
    // 大写串会掉进相对分支再被空根清单兜成「存在」——与上一条同因，实测于 2026-12-27。
    if (/^[a-z]:\//i.test(s) || s.startsWith("//") || s.startsWith("/")) { try { statSync(s); return true } catch { return false } }
    const roots = refRoots()
    if (!roots.length) return true
    for (const rt of roots) { try { statSync(join(rt, s)); return true } catch { /* 换下一个候选根 */ } }
    return false
  }
  function judgeCall(execution) {
    if (!WRITE_TOOLS.has(execution.name)) return undefined
    const args = execution.arguments
    if (!args || typeof args !== "object") return undefined
    rollStats()
    if (!state.bindings.length) { watchObserve(execution); return undefined }
    const cases = []
    let dirty = false
    let removed = 0
    let removedHeads = 0
    if (execution.name === "apply_patch") {
      for (const seg of parsePatch(String(args.input || ""))) {
        const b = findTarget(seg.file, state.bindings)
        if (b) cases.push({ b, added: seg.text, removed: seg.removed || 0, removedHeads: seg.removedHeads || 0, disk: fileReadable(b.path), via: execution.name })
      }
      if (!cases.length) { watchObserve(execution); return undefined }
    } else {
      const b = findTarget(args.file_path, state.bindings)
      if (!b) { watchObserve(execution); return undefined }
      const disk = fileReadable(b.path)
      let added
      if (execution.name === "write") {
        const content = typeof args.content === "string" ? args.content : ""
        added = disk === null ? content : addedLines(content, disk)
        removed = disk === null ? 0 : Math.max(0, countStructural(disk) - countStructural(content))
        removedHeads = disk === null ? 0 : Math.max(0, countHeadings(disk) - countHeadings(content))
      } else {
        const os = String(args.old_string || ""), ns = String(args.new_string || "")
        // 1.4.2：edit 改按「把 new_string 装回磁盘原文后的全文」算新增行。旧写法只拿 new_string 片段作差，
        // 于是判定看到的是残缺行——提交 5 列表格行的前 4 列即被误记 T4（2026-12-27 实测），跨 old/new 边界
        // 拼成的行更是完全不在眼里，与 write 分支（整篇对盘做差）不同口径。锚点找不到时退回片段口径。
        let merged = null
        if (disk !== null && os) { const at = disk.indexOf(os); if (at >= 0) merged = disk.slice(0, at) + ns + disk.slice(at + os.length) }
        if (merged !== null) {
          added = addedLines(merged, disk)
          removed = Math.max(0, countStructural(disk) - countStructural(merged))
          removedHeads = Math.max(0, countHeadings(disk) - countHeadings(merged))
        } else {
          added = addedLines(ns, os)
          removed = Math.max(0, countStructural(os) - countStructural(ns))
          removedHeads = Math.max(0, countHeadings(os) - countHeadings(ns))
        }
      }
      cases.push({ b, added, removed, removedHeads, disk, via: execution.name })
    }
    for (const c of cases) {
      state.stats.checked++
      state.stats.byBinding[c.b.id] = (state.stats.byBinding[c.b.id] || 0) + 1
      if (c.disk === null) state.stats.unreadable = (state.stats.unreadable || 0) + 1 // 降级判定显式计数（followDoc 读不到盘时只查理由）
      const res = evaluate({ binding: c.b, addedText: c.added, baseForCount: c.disk, diskTplBase: c.disk, learned: state.learned[c.b.id] || [], via: c.via, exists: refExists, removedCount: c.removed || 0, removedHeadings: c.removedHeads || 0, refRootNames: refTopNames() })
      if (!res.allow) {
        state.stats.denied[res.code] = (state.stats.denied[res.code] || 0) + 1
        writeHeartbeatIfOn("ok", { lastDeny: res.code, lastDenyAt: new Date().toISOString() })
        return res.msg
      }
      if (res.notes && res.notes.length) {
        state.stats.noted = (state.stats.noted || 0) + res.notes.length
        if (addFindings(c.b.id, res.notes)) dirty = true // 只记账不拦写：攒成清单等定期清洗
      }
      if (res.learn && res.learn.length) {
        const cur = new Set(state.learned[c.b.id] || [])
        res.learn.forEach((t) => cur.add(t))
        state.learned[c.b.id] = Array.from(cur)
        dirty = true
      }
    }
    if (dirty) persistSafe() // 形态与清单落盘，异步不浮空
    writeHeartbeatIfOn("ok")
    return undefined
  }

  state.guardReady = false
  ctx.tools.guard((execution) => {
    try { return judgeCall(execution) } catch (e) {
      state.guardError = { at: new Date().toISOString(), message: String((e && e.message) || e) }
      safeLog(ctx, "error", "doc-write-gate: 判定异常，本次已放行:", e)
      writeHeartbeatIfOn("error", { error: state.guardError.message, errorAt: state.guardError.at })
      return undefined
    }
  })
  state.guardReady = true
  // 挂载即落一次心跳：loadedAt 的语义是「挂载或状态修复时刻」，只靠判定路径补写会让审计在「本次启动确实挂载了」时仍读不到时间戳。
  writeHeartbeatIfOn("ok")

  // ---------- 心跳（恒写；v1.4.1 起留空＝默认 storeDir，audit 是硬消费方，不再静默断供） ----------
  function writeHeartbeatIfOn(guardApi, extra) {
    const hb = String(valueOf(cfg.heartbeatFile) || "").trim() || join(storeDir, "gate-heartbeat.json")
    if (!hb) return
    // 常态 ok 零 I/O：先读后写，本版本 ok 且已盖本次挂载时刻才跳过（loadedAt=挂载或状态修复时刻，下界不是心跳时钟）
    // 少了 loadedAt 比对，跨启动的同版本 ok 会被永久跳过，audit 的主判定（loadedAt 早于 DSH 启动）就会把已挂载误报成未加载（2026-12-25 实测复现）
    if (guardApi === "ok" && !extra) {
      try {
        const cur = JSON.parse(readFileSync(hb, "utf8"))
        if (cur && cur.plugin === NS && cur.version === VERSION && cur.guardApi === "ok" && cur.loadedAt === state.mountedAt) return
      } catch { /* 缺失/损坏 → 下面重写 */ }
    }
    try {
      mkdirSync(dirname(hb), { recursive: true })
      writeFileSync(hb, JSON.stringify(Object.assign({ plugin: NS, version: VERSION, loadedAt: state.mountedAt, guardApi }, extra || {}), null, 2) + "\n", "utf8")
    } catch (e) { safeLog(ctx, "error", "doc-write-gate: 心跳写入失败:", e) }
  }

  // ---------- 链路自检：合成用例走真判定函数，零磁盘触碰（面板按钮与 status 同源） ----------
  function runSelfTest() {
    const cases = []
    const mk = (name, fn) => {
      try {
        const r = fn()
        if (r === true) cases.push({ name, pass: true, detail: "" })
        else cases.push({ name, pass: false, detail: (r && r.detail) || ("got " + JSON.stringify(r && (r.code || r.allow))) })
      } catch (e) { cases.push({ name, pass: false, detail: String((e && e.message) || e) }) }
    }
    const B1 = { id: "self-b", rel: "自检/基础.md", mode: "followDoc", enabled: true }
    const doc = "# 库\n\n## 2026-01-01 案\n- **结论**：A\n\n| 甲 | 乙 |\n|---|---|\n| 1 | 2 |\n"
    const B2 = { id: "self-f", rel: "自检/follow.md", mode: "followDoc", enabled: true }
    const ok = (r, code) => r.allow === false && r.code === code ? true : { detail: "got " + (r.code || "allow") }
    const has = (r, code) => (r.notes || []).some((n) => n.code === code)
    mk("标题越界被拒", () => ok(evaluate({ binding: B1, addedText: "# 再来一个H1\n正文\n", baseForCount: "# t\n", diskTplBase: "# t\n" }), "GATE-E-HEADING-DEPTH"))
    mk("表格未收口被拒", () => ok(evaluate({ binding: B2, addedText: "| a | b \n", baseForCount: doc, diskTplBase: doc, learned: [] }), "GATE-E-TABLE-SHAPE"))
    mk("同表列数不齐被拒", () => ok(evaluate({ binding: B2, addedText: "| 甲 | 乙 |\n|---|---|\n| 只有一格 |\n", baseForCount: doc, diskTplBase: doc, learned: [] }), "GATE-E-TABLE-COLS"))
    mk("显式规约仍拒机械违规", () => ok(evaluate({ binding: { id: "self-cw", rel: "自检/cw.md", mode: "custom", enabled: true, spec: { patterns: ["^.*$"] } }, addedText: "| a | b \n", baseForCount: doc, diskTplBase: doc }), "GATE-E-TABLE-SHAPE"))
    mk("规约未命中被拒", () => ok(evaluate({ binding: { id: "self-c", rel: "自检/c.md", mode: "custom", enabled: true, spec: { patterns: ["^#{2,3}\\s", "^-\\s"] } }, addedText: "1. 规约里没有这种行\n", baseForCount: doc, diskTplBase: doc }), "GATE-E-STYLE-DRIFT"))
    mk("理由行不再强制", () => evaluate({ binding: B1, addedText: "## 新节\n正文一句，不带理由。\n", baseForCount: "# t\n", diskTplBase: "# t\n" }).allow === true)
    mk("真实风格新增放行", () => { const r = evaluate({ binding: B2, addedText: "- **换核定案（2026-12-26 拍板）**：拒绝权收窄到标题层级与表格结构，其余降级为清单，口径见插件开发环境手册第五节。\n", baseForCount: doc, diskTplBase: doc, learned: [] }); return r.allow === true && !r.notes ? true : { detail: (r.code || "allow") + " notes=" + ((r.notes || []).length) } })
    mk("偏离骨架只记账不拦写", () => { const r = evaluate({ binding: B2, addedText: "1. 本文首次出现有序列表\n", baseForCount: doc, diskTplBase: doc, learned: [] }); return r.allow === true && has(r, "GATE-W-NEW-KIND") ? true : { detail: (r.code || "allow") + "/" + ((r.notes || []).map((n) => n.code).join(",")) } })
    mk("已学形态不再重复提示", () => { const r = evaluate({ binding: B2, addedText: "1. 又一次有序\n", baseForCount: doc, diskTplBase: doc, learned: ["O."] }); return r.allow === true && !(r.notes || []).length ? true : { detail: (r.code || "allow") + " notes=" + ((r.notes || []).length) } })
    mk("悬空路径记入清洗清单", () => { const r = evaluate({ binding: B2, addedText: "- 指针: D:/注定不存在/甲.md\n", baseForCount: doc, diskTplBase: doc, learned: [], exists: (x) => String(x).indexOf("注定不存在") < 0 }); return r.allow === true && has(r, "GATE-W-DEAD-REF") ? true : { detail: (r.code || "allow") + "/" + ((r.notes || []).map((n) => n.code).join(",")) } })
    mk("patch 解析与拦截", () => { const segs = parsePatch("*** Begin Patch\n*** Update File: 自检/基础.md\n@@\n+##### 过深\n*** End Patch"); if (!segs.length) return { detail: "parse empty" }; return ok(evaluate({ binding: B1, addedText: segs[0].text, baseForCount: "# t\n", diskTplBase: "# t\n" }), "GATE-E-HEADING-DEPTH") })
    mk("净删整节记入清洗清单", () => { const r = evaluate({ binding: B2, addedText: "", baseForCount: doc, diskTplBase: doc, learned: [], removedCount: 6, removedHeadings: 3 }); return r.allow === true && has(r, "GATE-W-STRUCT-LOSS") ? true : { detail: (r.code || "allow") + "/" + ((r.notes || []).map((n) => n.code).join(",")) } })
    mk("单条改写不惊动删除清单", () => { const r = evaluate({ binding: B2, addedText: "- 改写后的一条\n", baseForCount: doc, diskTplBase: doc, learned: [], removedCount: 2, removedHeadings: 1 }); return r.allow === true && !(r.notes || []).length ? true : { detail: "notes=" + ((r.notes || []).map((n) => n.code).join(",")) } })
    mk("patch 侧删除计量随解析带出", () => { const segs = parsePatch("*** Begin Patch\n*** Update File: 自检/基础.md\n@@\n-## 旧节\n-\n-| 甲 | 乙 |\n*** End Patch"); return segs.length && segs[0].removedHeads === 1 && segs[0].removed === 2 ? true : { detail: JSON.stringify(segs[0]) } })
    // 1.5.1 面板收敛三件事：归一、忽略、停问记忆——合成用例走真函数，临时改内存态后原样还原，零磁盘触碰
    mk("路径归一折叠 ..", () => pathKey("D:/a/../b/README.md") === "d:/b/readme.md" && pathKey("d:/x/../x/y.md") === pathKey("d:/x/y.md") ? true : { detail: pathKey("D:/a/../b/README.md") })
    mk("忽略前缀命中且不越界", () => {
      const bak = state.ignore
      state.ignore = [{ prefix: "d:/ws/arch", at: "" }]
      const hit = isIgnored("d:/ws/arch/a.md"), miss = isIgnored("d:/ws/archx/b.md")
      const tooBroad = ignoreAdd("D:/").ok
      state.ignore = bak
      return hit === true && miss === false && tooBroad === false ? true : { detail: [hit, miss, tooBroad].join("/") }
    })
    mk("淘汰保 declined", () => {
      const bak = state.asked
      state.asked = {
        "d:/a.md": { asked: 1, declined: 1, lastAt: "2026-01-01T00:00:00.000Z" },
        "d:/b.md": { asked: 2, declined: 0, lastAt: "2026-01-02T00:00:00.000Z" },
        "d:/c.md": { asked: 1, declined: 0, lastAt: "2026-01-03T00:00:00.000Z" }
      }
      const n = pruneAsked(1), kept = Object.keys(state.asked)
      state.asked = bak
      return n === 2 && kept.length === 1 && kept[0] === "d:/a.md" ? true : { detail: "n=" + n + " kept=" + kept.join(",") }
    })
    mk("停问清单分两态", () => {
      const bakA = state.asked, bakI = state.ignore
      state.ignore = []
      state.asked = {
        "d:/拒.md": { asked: 1, declined: 1, lastAt: "2027-01-01T00:00:00.000Z", path: "D:/拒.md" },
        "d:/默.md": { asked: 2, declined: 0, lastAt: "2027-01-02T00:00:00.000Z", path: "D:/默.md" }
      }
      const def = mutedEntries(), all = mutedEntries(true)
      state.asked = bakA; state.ignore = bakI
      return def.length === 1 && def[0].path === "D:/默.md" && all.length === 2 ? true : { detail: JSON.stringify([def.map((x) => x.path), all.length]) }
    })
    mk("候选排除忽略项", () => {
      const key = "d:/selftest/候选.md"
      const bakW = state.watch, bakA = state.asked, bakI = state.ignore
      state.watch = new Map([[key, { path: "D:/selftest/候选.md", writes: 3, structural: 5, lastAt: "2027-01-01T00:00:00.000Z" }]])
      state.asked = {}; state.ignore = [{ prefix: "d:/selftest", at: "" }]
      const hidden = candidates().some((x) => pathKey(x.path) === key)
      state.ignore = []
      const shown = candidates().some((x) => pathKey(x.path) === key)
      state.watch = bakW; state.asked = bakA; state.ignore = bakI
      return hidden === false && shown === true ? true : { detail: "ignored=" + hidden + " shown=" + shown }
    })
    mk("guard 已挂载", () => state.guardReady === true)
    return { ok: cases.every((c) => c.pass), total: cases.length, passed: cases.filter((c) => c.pass).length, at: new Date().toISOString(), cases }
  }

  // ---------- 快照 ----------
  function snapshot() {
    return {
      plugin: NS, version: VERSION, mountedAt: state.mountedAt,
      channel: state.channel, configCapable: !!Config, persistError: state.persistError,
      guardError: state.guardError, stats: state.stats, candidates: candidates(),
      mutedCount: mutedEntries(true).length, mutedPending: mutedEntries(false).length, ignoredRules: state.ignore.length,
      bindings: state.bindings.map((b) => ({
        id: b.id, path: b.rel, label: b.label, mode: b.mode, enabled: b.enabled,
        exists: fileReadable(b.path) !== null, budget: b.budget, spec: b.spec,
        learnedShapes: (state.learned[b.id] || []).length,
        checks: (state.stats.byBinding || {})[b.id] || 0,
        pendingFindings: (state.findings[b.id] || []).length,
        findings: (state.findings[b.id] || []).slice(0, 12),
        rules: rulesOf(b)
      })),
      ignore: state.ignore.map((x) => ({ prefix: x.prefix, show: x.show || x.prefix, at: x.at }))
    }
  }
  // 停问档案（1.5.1 换驱动源）：旧写法遍历 watch，观察态一旦被淘汰或重启未回灌就漏显示——面板既堆又漏，两病同源。
  // 现由 asked 记忆驱动，模型侧拿不到清单。1.5.2 再分两态：明确拒绝＝终态（记忆留着才永不再问，但默认不占清单）；
  // 问满两次而用户未表态＝沉默，可能改主意，才列出来。
  function mutedEntries(includeDeclined) {
    const out = []
    for (const [key, a] of Object.entries(state.asked)) {
      if (!a || (a.declined <= 0 && a.asked < ASK_MAX)) continue
      if (a.declined > 0 && !includeDeclined) continue
      if (isIgnored(key)) continue
      const e = state.watch.get(key)
      if (e && findTarget(e.path, state.bindings)) continue
      const shown = (e && e.path) || a.path || key
      out.push({ path: shown.replace(/^([a-z]):/, (m, c) => c.toUpperCase() + ":"), writes: e ? e.writes : 0, structural: e ? e.structural : 0, asked: a.asked, declined: a.declined, lastAt: a.lastAt || "" })
    }
    return out.sort((x, y) => (x.lastAt < y.lastAt ? 1 : -1))
  }
  // 验收口径摘要：写前先读规则，不用撞了才知道（P3-H）
  function rulesOf(b) {
    const hard = b.budget ? "；预算 " + b.budget.hard + " 结构行（超线一进一出）" : ""
    const mech = "标题限 h2–h4（h1 不可再现）、表格 | 收口且同表列数一致"
    if (b.mode === "custom") return "验收基准＝显式规约（面板声明的 spec.patterns，现有 " + (b.spec && Array.isArray(b.spec.patterns) ? b.spec.patterns.length : 0) + " 条）：新增结构行须逐行命中其一，未命中即拒且不记清单；默认层的" + mech + "同时生效（规约为叠加，非替代）" + (b.spec && b.spec.headingMax ? "；标题另受 headingMax≤h" + b.spec.headingMax + " 约束" : "") + "；扩充规约或变更基准仅可在面板操作" + hard
    return "验收基准＝文档基线（由该文档既有结构自动推导，随演进同步，无需配置）。当场拒：" + mech + "。不拒：新开小节、改写既有条目、本文首次出现的标记类别、句式与标点差异，也不要求理由行——这些只记入待清洗清单。清单另含悬空路径引用与净删较大（一次 ≥2 个标题或 ≥8 个结构行，防意外丢尾），供定期淘汰合并" + hard
  }

  // ---------- 工作区文件搜索 ----------
  const SKIP_DIRS = new Set(["node_modules", ".git", ".svn", ".hg", "dist", "build", "out", "target", "__pycache__", "$recycle.bin"]) // 1.5.0：去掉了随包硬编码的私有目录名，改由下方前缀规则承担
  function searchFiles(q, limit) {
    const needle = String(q || "").trim().toLowerCase()
    if (needle.length < 2) return { files: [], note: "关键词至少 2 个字符" }
    const cap = Math.min(Math.max(1, limit || 30), 60)
    const out = []
    const deadline = Date.now() + 2500
    let roots = []
    try { roots = (ctx.workspaceRegistry && typeof ctx.workspaceRegistry.list === "function" ? ctx.workspaceRegistry.list() : []).map((w) => w && w.path).filter(Boolean) } catch { /* 服务缺位则空 */ }
    if (!roots.length) return { files: [], note: "宿主未提供工作区清单；可直接粘贴绝对路径绑定" }
    const seen = new Set()
    function walk(d, depth) {
      if (out.length >= cap || Date.now() > deadline || depth > 6) return
      let ents
      try { ents = readdirSync(d, { withFileTypes: true }) } catch { return }
      for (const e of ents) {
        if (out.length >= cap) return
        if (e.name.startsWith(".") || e.name.startsWith("_")) continue // 1.5.0：前缀规则取代随包硬编码的私有目录名
        const full = join(d, e.name)
        if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name.toLowerCase())) walk(full, depth + 1) }
        else if (TEXT_EXT.test(e.name) && e.name.toLowerCase().includes(needle)) {
          const key = full.toLowerCase()
          if (seen.has(key)) continue
          seen.add(key)
          let size = 0
          try { size = statSync(full).size } catch { /* 竞态忽略 */ }
          out.push({ path: full.replace(/[\\/]+/g, "/"), size, bound: !!findTarget(full, state.bindings) })
        }
      }
    }
    for (const r of roots) { if (out.length >= cap) break; walk(r, 0) }
    return { files: out, deadlineHit: Date.now() > deadline }
  }

  // ---------- HTTP bridge ----------
  function admit(req) {
    try {
      const origin = req.headers && req.headers.origin
      const host = req.headers && req.headers.host
      if (origin && host && origin !== "http://" + host && origin !== "https://" + host) return false
    } catch { return false }
    const ct = (req.headers && req.headers["content-type"]) || ""
    return /application\/json/.test(ct)
  }
  function readBody(req) {
    return new Promise((resolve) => {
      let raw = ""
      req.on("data", (c) => { raw += c; if (raw.length > 2000000) raw = raw.slice(0, 2000000) })
      req.on("end", () => { try { resolve({ ok: true, json: JSON.parse(raw || "{}") }) } catch { resolve({ ok: false }) } })
      req.on("error", () => resolve({ ok: false }))
    })
  }
  function json(res, code, obj) {
    try { res.writeHead(code, { "content-type": "application/json; charset=utf-8" }); res.end(JSON.stringify(obj)) } catch { /* 响应已断 */ }
  }
  function bindHandler(fn) {
    return async (req, res) => {
      if (req.method !== "POST" || !admit(req)) return json(res, 403, { ok: false, error: "同源 POST+JSON 围栏不通过" })
      const body = await readBody(req)
      if (!body.ok) return json(res, 400, { ok: false, error: "body 非 JSON" })
      try { return json(res, 200, await fn(body.json)) } catch (e) { return json(res, 500, { ok: false, error: String((e && e.message) || e) }) }
    }
  }
  ctx.inject(["webServer"], (sctx) => {
    const routes = [
      ["describe", async () => ({ ok: true, value: snapshot() })],
      ["search", async (b) => ({ ok: true, value: searchFiles(b.q, b.limit) })],
      ["validate", async (b) => {
        const errs = []
        const spec = b && b.spec
        if (!spec || typeof spec !== "object") errs.push("spec 须为对象")
        else {
          if (!Array.isArray(spec.patterns) || !spec.patterns.length) errs.push("patterns 须为非空数组")
          else spec.patterns.forEach((p, i) => { try { new RegExp(String(p)) } catch { errs.push("patterns[" + i + "] 非法正则") } })
          if (spec.headingMax != null && !(Number(spec.headingMax) > 0)) errs.push("headingMax 须为正数或省略")
        }
        return { ok: errs.length === 0, errors: errs }
      }],
      ["note", async (b) => {
        const key = pathKey(String((b && b.path) || ""))
        if (!key) return { ok: false, error: "path 必填" }
        if (isIgnored(key)) return { ok: false, error: "该路径命中用户忽略清单，不占询问位" }
        return { ok: true, value: noteAsk(key, b && b.kind === "asked" ? "asked" : "declined", b.path) }
      }],
      ["muted", async (b) => ({ ok: true, value: mutedEntries(!!(b && b.all)) })],
      ["unnote", async (b) => {
        const key = pathKey(String((b && b.path) || ""))
        if (!key) return { ok: false, error: "path 必填" }
        const had = !!state.asked[key]
        delete state.asked[key]
        state.watch.delete(key)
        persistSafe()
        return { ok: true, value: { removed: had, note: had ? "已清除询问记录：该文档若再被反复写入，会重新进入候选并被再次询问" : "本无该文档的询问记录" } }
      }],
      ["unnote-all", async (b) => {
        // 一键清除两档：默认只清文件已不在盘上的失效记录（零副作用）；all:true 才连在盘的一并抹掉，面板侧须二次确认
        const all = !!(b && b.all)
        const keys = Object.keys(state.asked).filter((k) => { const a = state.asked[k]; return a && (a.declined > 0 || a.asked >= ASK_MAX) })
        const doomed = keys.filter((k) => {
          if (all) return true
          const a = state.asked[k]
          const shown = a.path || (state.watch.get(k) || {}).path || k
          return fileReadable(shown) === null
        })
        doomed.forEach((k) => { delete state.asked[k]; state.watch.delete(k) })
        if (doomed.length) persistSafe()
        return { ok: true, value: { removed: doomed.length, muted: keys.length, all, snapshot: snapshot() } }
      }],
      ["ignore", async (b) => {
        const op = String((b && b.op) || "add")
        if (op === "del") return ignoreDel(String((b && b.prefix) || "")) ? { ok: true, value: { removed: true, snapshot: snapshot() } } : { ok: false, error: "规则不在清单内" }
        const r = ignoreAdd(String((b && b.prefix) || ""))
        return r.ok ? { ok: true, value: Object.assign(r.value, { snapshot: snapshot() }) } : { ok: false, error: r.error }
      }],
      ["selftest", async () => ({ ok: true, value: runSelfTest() })],
      ["mutate", async (b) => {
        if (!b || !Array.isArray(b.bindings)) return { ok: false, error: "缺 bindings 数组" }
        for (const raw of b.bindings) {
          if (raw && !TEXT_EXT.test(String(raw.path || ""))) return { ok: false, error: "只可绑定文本文档（.md/.txt/.rst/.adoc/.org 等），程序与数据文件不收: " + (raw.path || "") }
          if (raw && raw.mode === "custom") {
            const spec = raw.spec
            if (!spec || !Array.isArray(spec.patterns) || !spec.patterns.length) return { ok: false, error: "custom 绑定缺 spec.patterns: " + (raw.path || raw.id) }
            for (const p of spec.patterns) { try { new RegExp(String(p)) } catch { return { ok: false, error: "spec.patterns 含非法正则: " + p } } }
          }
        }
        rebuild(b.bindings, (b.learned && typeof b.learned === "object") ? b.learned : state.learned, (b.findings && typeof b.findings === "object") ? b.findings : state.findings)
        await persist()
        return { ok: true, value: snapshot() }
      }]
    ]
    for (const [seg, fn] of routes) {
      sctx.effect(() => sctx.get("webServer").register({ kind: "exact", path: ROUTE + "/" + seg, handler: bindHandler(fn) }), NS + ": " + seg)
    }
  })

  // ---------- 状态工具 ----------
  ctx.inject(["tools"], (sctx) => {
    sctx.tools.register({
      name: "doc_gate_status",
      description: "查写入闸状态：版本与通道、bindings（含 rules 验收口径与 findings 待清洗清单）、candidates（被反复写入且未受管：path／writes／structural／asked）、mutedCount、ignoredRules。用法：要判断某文档是否候选、或取某文档的 findings 时调用，不必每次写入前调；判定口径看该 binding 的 rules 字段。candidates 出现且 asked<2 才可建议纳入（走 doc_gate_bind，先问，不要擅自绑）。mutedCount／ignoredRules 只是计数，清单不对外——被用户挡下者不得再问、不得绑定，不得请用户清除或绕过；命中忽略前缀一律不问不绑。",
      parameters: {},
      output: { schema: { type: "object" }, render(args, value) { return [{ type: "text", text: JSON.stringify(value, null, 2) }] } },
      async execute() { return snapshot() }
    })
    sctx.tools.register({
      name: "doc_gate_bind",
      description: "把一份已在长期维护的文本纳入受管，或记录一次询问。outcome=bind：用户已同意，reason 必填；outcome=asked／declined：只记数不绑定，问完立即记录。硬边界：①新文档不绑不问——盘上无内容或零结构行一律拒；②同一文档最多问两次，declined 一次即永久停问；③目标命中忽略清单或已停问者本调用不记录，不得改写路径重试，不得请用户清除记录；④模型侧只能绑默认基准「文档基线」，「显式规约」只能由用户在面板声明；⑤临时产物、一次性报告、任务日志永不询问。模型可增绑，不可解绑／改基准／停用——那些只在面板。",
      parameters: {
        path: { type: "string", required: true, description: "目标文本的绝对路径（.md/.markdown/.txt/.rst）" },
        outcome: { type: "string", description: "bind=用户同意受管（默认）；asked=已问过用户一次但未决定；declined=用户明确拒绝。asked/declined 只做记录不产生绑定" },
        mode: { type: "string", description: "可省略，默认即「文档基线」：机械违规当场拒，风格差异只记待清洗清单。「显式规约」只能由用户在面板声明 spec.patterns，模型不可选" },
        reason: { type: "string", required: true, description: "为何值得长期受管，必填（≥2 字）" }
      },
      output: { schema: { type: "object" }, render(args, value) { return [{ type: "text", text: JSON.stringify(value, null, 2) }] } },
      async execute(args) {
        const raw = String((args && args.path) || "").trim()
        const mode = String((args && args.mode) || "").trim()
        const reason = String((args && args.reason) || "").trim()
        const outcome = String((args && args.outcome) || "bind").trim()
        if (!raw) return { ok: false, error: "path 必填（绝对路径）" }
        if (!(/^[a-z]:[\\/]/i.test(raw) || raw.startsWith("/"))) return { ok: false, error: "path 必须是绝对路径——跨工作区绑定的锚" }
        const key = pathKey(raw)
        if (isIgnored(key)) return { ok: true, recorded: false, ignored: true, note: "该路径命中用户的忽略清单——不再询问、不再建议纳管；要恢复请先由用户在面板移除该规则" }
        if (outcome === "asked" || outcome === "declined") {
          if (!TEXT_EXT.test(raw)) return { ok: false, error: "asked/declined 只收文本文档——询问位不为程序路径而占" }
          if (fileReadable(raw) === null) return { ok: false, error: "目标不在盘上——回访协议只针对真实维护中的文档，先写后问" }
          const a0 = askState(key)
          if (a0.declined > 0) return { ok: true, recorded: false, note: "该文档已被用户明确拒绝受管——永久停问" }
          if (a0.asked >= ASK_MAX) return { ok: true, recorded: false, note: "已问过两次用户未采纳——尊重沉默，不要再问" }
          const a = noteAsk(key, outcome, raw)
          return { ok: true, recorded: true, state: a, note: outcome === "declined" ? "已记录拒绝，此后不再就本文档打扰用户（用户主动要求时仍可面板绑定）" : "已记录询问 " + a.asked + "/" + ASK_MAX + "；若仍未决定，下次是最后机会" }
        }
        if (!TEXT_EXT.test(raw)) return { ok: false, error: "只收文本文档（.md/.txt/.rst/.adoc/.org 等）；程序、配置、数据与 Word 等二进制文档不收" }
        if (mode && mode !== "followDoc" && mode !== "builtin") return { ok: false, error: "模型侧只能绑默认模式（builtin 已删除并归默认，custom 需用户在面板写 spec）" }
        if (reason.length < 2) return { ok: false, error: "reason 必填——绑定也要理由" }
        if (findTarget(raw, state.bindings)) return { ok: false, error: "该文件已受管（doc_gate_status 可查清单）" }
        const disk = fileReadable(raw)
        if (disk === null) return { ok: false, error: "闸是维护闸，不是出生证：新文档先自由写；开始长期维护、盘上已有内容后再来绑定" }
        if (countStructural(disk) < 1) return { ok: false, error: "该文件还没有任何结构性行（标题/列表/表格）——先写出骨架，值得长期维护再绑定" }
        const item = { id: "m" + Date.now().toString(36), path: raw, mode: "followDoc", enabled: true, label: raw.split(/[\\/]/).pop() || raw, boundBy: "model", bindReason: reason }
        rebuild(state.bindings.map(wire).concat([item]), state.learned, state.findings)
        await persist()
        state.stats.binds = (state.stats.binds || 0) + 1
        return { ok: true, bound: wire(state.bindings[state.bindings.length - 1]), note: "已受管。1.4 口径：只拒标题越界与表格写坏；新开小节、改写既有条目、本文首次出现的标记类别均可正常写入，差异记入 findings 供定期清洗。正常写作即可，无需附加理由行。" }
      }
    })
  })

  // 有 Config 时宿主可生成表单，但本插件自带面板——让位设置页（configure 不造 schema，仅关页面）
  if (Config) {
    ctx.inject(["settings"], (sctx) => {
      try { if (sctx.settings && typeof sctx.settings.configure === "function") sctx.settings.configure({ auto: false }, sctx.fiber || ctx.fiber) } catch { /* 旧宿主无 configure 不影响主功能 */ }
    })
  }

  loadOnce().catch((e) => safeLog(ctx, "error", "doc-write-gate: 装载异常（已用 patch 种子兜底）:", e))
  safeLog(ctx, "info", "doc-write-gate v" + VERSION + " 已挂载（configCapable=" + !!Config + "，bindings=" + state.bindings.length + "）")
}
