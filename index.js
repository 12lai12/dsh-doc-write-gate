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
// - 状态：doc_gate_status 工具与面板同源；心跳文件仍为可选高级项
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, realpathSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join } from "node:path"
import { createRequire } from "node:module"
import { evaluate, findTarget, addedLines, countStructural, parsePatch, splitLines, pathKey } from "./lib/judge.js"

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
const VERSION = PKG_VERSION || "1.3.3"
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
  asked: z.dict(z.dict(z.any())).default({}).volatile(),
  watch: z.dict(z.dict(z.any())).default({}).volatile(),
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
    stats: newStats(),
    guardError: null,
    guardReady: false,
    channel: "memory",     // settings | file | memory
    persistError: null,
    revision: undefined,
    asked: {},               // pathKey -> {asked, declined, lastAt}（持久：问满两次/被拒即永久停问）
    watch: new Map()         // pathKey -> {path, writes, structural, lastAt}（内存观察，重启清零）
  }
  function newStats() { return { date: new Date().toISOString().slice(0, 10), checked: 0, denied: {}, byBinding: {}, binds: 0, unreadable: 0 } }
  function rollStats() { const d = new Date().toISOString().slice(0, 10); if (state.stats.date !== d) state.stats = newStats() }

  // ---------- 装载与持久化 ----------
  function normBinding(b, i) {
    const path = String((b && b.path) || "").trim()
    if (!path || !TEXT_EXT.test(path)) return null
    const key = path.replace(/[\\/]+/g, "/").replace(/\/+$/, "").toLowerCase()
    const altKeys = []
    try { altKeys.push(realpathSync(path).replace(/[\\/]+/g, "/").replace(/\/+$/, "").toLowerCase()) } catch { /* 暂不可读：观察态 */ }
    const mode = ["builtin", "followDoc", "custom"].includes(b.mode) ? b.mode : "followDoc"
    return {
      id: String(b.id || "b" + (i + 1)), path, key, altKeys,
      rel: path.replace(/[\\/]+/g, "/"),
      label: b.label || path.split("/").pop() || path,
      mode, enabled: b.enabled !== false,
      budget: b.budget && Number(b.budget.hard) > 0 ? { hard: Number(b.budget.hard) } : null,
      spec: b.spec && typeof b.spec === "object" ? b.spec : null,
      rationaleKeys: Array.isArray(b.rationaleKeys) && b.rationaleKeys.length ? b.rationaleKeys.map(String) : null
    }
  }
  const fileReadable = (p) => { try { return readFileSync(p, "utf8") } catch { return null } }
  const wire = (b) => ({ id: b.id, path: b.rel, label: b.label, mode: b.mode, enabled: b.enabled, budget: b.budget, spec: b.spec, rationaleKeys: b.rationaleKeys })
  function rebuild(rawBindings, learned) {
    state.bindings = (Array.isArray(rawBindings) ? rawBindings : []).map(normBinding).filter(Boolean)
    // 解绑即清：已学模板只保留存活绑定的键（README「解绑即清」的落实处，防孤儿键永久残留）
    const src = learned && typeof learned === "object" ? learned : {}
    const keep = new Set(state.bindings.map((b) => b.id))
    state.learned = {}
    for (const k of Object.keys(src)) if (keep.has(k)) state.learned[k] = src[k]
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
            rebuild(entry.value.bindings, entry.value.learned)
            if (entry.value.asked && typeof entry.value.asked === "object") state.asked = entry.value.asked
            if (entry.value.watch && typeof entry.value.watch === "object") for (const [k, e] of Object.entries(entry.value.watch)) if (k && e && typeof e === "object" && !state.watch.has(k)) state.watch.set(k, e)
            return
          }
        }
      } catch (e) { safeLog(ctx, "warn", "doc-write-gate: settings 读失败，试文件通道:", e) }
    }
    const f = readStoreFile()
    if (f && Array.isArray(f.bindings) && f.bindings.length) {
      state.channel = Config ? "file" : "file"
      rebuild(f.bindings, f.learned)
      if (f.asked && typeof f.asked === "object") state.asked = f.asked
      if (f.watch && typeof f.watch === "object") for (const [k, e] of Object.entries(f.watch)) if (k && e && typeof e === "object" && !state.watch.has(k)) state.watch.set(k, e)
      return
    }
    const seed = Array.isArray(cfg.bindings) ? cfg.bindings : []
    if (seed.length) rebuild(seed, cfg.learned)
    state.channel = Config ? "settings" : "file"
  }
  async function persist() {
    const value = { bindings: state.bindings.map(wire), learned: state.learned, asked: state.asked, watch: Object.fromEntries(state.watch), savedAt: new Date().toISOString() }
    if (Config) {
      try {
        const s = ctx.settings
        if (s && typeof s.mutate === "function") {
          await Promise.resolve(s.mutate(NS, [
            { op: "set", path: ["bindings"], value: value.bindings },
            { op: "set", path: ["learned"], value: value.learned },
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
  const persistSafe = () => { persist().catch((e) => safeLog(ctx, "error", "doc-write-gate: persist 意外上抛:", e)) }

  // ---------- 回访观察：未受管文本的写入计数（闸是维护闸——先观察谁在被反复维护，再建议纳入） ----------
  const WATCH_MAX = 300
  const ASK_MAX = 2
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
  function noteAsk(key, kind) {
    const a = askState(key)
    a.asked++; if (kind === "declined") a.declined++
    a.lastAt = new Date().toISOString()
    state.asked[key] = a
    const keys = Object.keys(state.asked)
    if (keys.length > 500) keys.sort((x, y) => (state.asked[x].lastAt < state.asked[y].lastAt ? -1 : 1)).slice(0, keys.length - 500).forEach((k) => delete state.asked[k])
    persistSafe()
    return a
  }
  function candidates() {
    const out = []
    for (const [key, e] of state.watch) {
      if (e.writes < 2 || e.structural < 3) continue
      if (findTarget(e.path, state.bindings)) continue
      const a = askState(key)
      if (a.declined > 0 || a.asked >= ASK_MAX) continue
      out.push({ path: e.path, writes: e.writes, structural: e.structural, asked: a.asked, lastAt: e.lastAt })
    }
    out.sort((x, y) => y.writes - x.writes)
    return out.slice(0, 8)
  }

  // ---------- 判定 ----------
  function judgeCall(execution) {
    if (!WRITE_TOOLS.has(execution.name)) return undefined
    const args = execution.arguments
    if (!args || typeof args !== "object") return undefined
    rollStats()
    if (!state.bindings.length) { watchObserve(execution); return undefined }
    const cases = []
    if (execution.name === "apply_patch") {
      for (const seg of parsePatch(String(args.input || ""))) {
        const b = findTarget(seg.file, state.bindings)
        if (b) cases.push({ b, added: seg.text, disk: fileReadable(b.path), via: execution.name })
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
      } else {
        added = addedLines(String(args.new_string || ""), String(args.old_string || ""))
      }
      cases.push({ b, added, disk, via: execution.name })
    }
    for (const c of cases) {
      state.stats.checked++
      state.stats.byBinding[c.b.id] = (state.stats.byBinding[c.b.id] || 0) + 1
      if (c.disk === null) state.stats.unreadable = (state.stats.unreadable || 0) + 1 // 降级判定显式计数（followDoc 读不到盘时只查理由）
      const res = evaluate({ binding: c.b, addedText: c.added, baseForCount: c.disk, diskTplBase: c.disk, learned: state.learned[c.b.id] || [], via: c.via })
      if (!res.allow) {
        state.stats.denied[res.code] = (state.stats.denied[res.code] || 0) + 1
        writeHeartbeatIfOn("ok", { lastDeny: res.code, lastDenyAt: new Date().toISOString() })
        return res.msg
      }
      if (res.learn && res.learn.length) {
        const cur = new Set(state.learned[c.b.id] || [])
        res.learn.forEach((t) => cur.add(t))
        state.learned[c.b.id] = Array.from(cur)
        persistSafe() // 学习落盘，异步不浮空
      }
    }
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

  // ---------- 可选心跳 ----------
  function writeHeartbeatIfOn(guardApi, extra) {
    const hb = valueOf(cfg.heartbeatFile) || ""
    if (!hb) return
    // 常态 ok 零 I/O：先读后写，已是本版本 ok 就跳过（loadedAt=挂载或状态修复时刻，下界不是心跳时钟）
    if (guardApi === "ok" && !extra) {
      try {
        const cur = JSON.parse(readFileSync(hb, "utf8"))
        if (cur && cur.plugin === NS && cur.version === VERSION && cur.guardApi === "ok") return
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
    const B1 = { id: "self-b", rel: "自检/builtin.md", mode: "builtin", enabled: true }
    mk("无理由新增被拒", () => { const r = evaluate({ binding: B1, addedText: "## 新节\n正文\n", baseForCount: "# t\n", diskTplBase: "# t\n" }); return r.allow === false && r.code === "GATE-E-NO-REASON" ? true : { detail: "got " + (r.code || "allow") } })
    mk("带理由新增放行", () => evaluate({ binding: B1, addedText: "## 新节\n理由: 自检\n", baseForCount: "# t\n", diskTplBase: "# t\n" }).allow === true)
    const doc = "# 库\n\n## 2026-01-01 案\n- **结论**：A\n"
    const B2 = { id: "self-f", rel: "自检/follow.md", mode: "followDoc", enabled: true }
    mk("偏离既有样式被拒", () => { const r = evaluate({ binding: B2, addedText: "\n### 怪层级\n理由: 想加\n", baseForCount: doc, diskTplBase: doc, learned: [] }); return r.allow === false && r.code === "GATE-E-STYLE-DRIFT" ? true : { detail: "got " + (r.code || "allow") } })
    mk("新格式声明学习放行", () => { const r = evaluate({ binding: B2, addedText: "\n### 怪层级\n理由: 新格式——自检\n", baseForCount: doc, diskTplBase: doc, learned: [] }); return r.allow === true && Array.isArray(r.learn) && r.learn.length >= 1 ? true : { detail: "got " + (r.code || "no-learn") } })
    mk("patch 解析与拦截", () => { const segs = parsePatch("*** Begin Patch\n*** Update File: 自检/builtin.md\n@@\n+##### 过深\n+理由: 自检\n*** End Patch"); if (!segs.length) return { detail: "parse empty" }; const r = evaluate({ binding: B1, addedText: segs[0].text, baseForCount: "# t\n", diskTplBase: "# t\n" }); return r.allow === false && r.code === "GATE-E-HEADING-DEPTH" ? true : { detail: "got " + (r.code || "allow") } })
    mk("guard 已挂载", () => state.guardReady === true)
    return { ok: cases.every((c) => c.pass), total: cases.length, passed: cases.filter((c) => c.pass).length, at: new Date().toISOString(), cases }
  }

  // ---------- 快照 ----------
  function snapshot() {
    return {
      plugin: NS, version: VERSION, mountedAt: state.mountedAt,
      channel: state.channel, configCapable: !!Config, persistError: state.persistError,
      guardError: state.guardError, stats: state.stats, candidates: candidates(),
      bindings: state.bindings.map((b) => ({
        id: b.id, path: b.rel, label: b.label, mode: b.mode, enabled: b.enabled,
        exists: fileReadable(b.path) !== null, budget: b.budget, spec: b.spec,
        rationaleKeys: b.rationaleKeys, learnedShapes: (state.learned[b.id] || []).length,
        checks: (state.stats.byBinding || {})[b.id] || 0,
        rules: rulesOf(b, (state.learned[b.id] || []).length)
      })),
      muted: mutedList()
    }
  }
  // 停问档案：candidates() 按协议过滤，但用户应能回看闸「曾经提过谁」；面板可绑，模型侧依旧不得再问
  function mutedList() {
    const out = []
    for (const [key, e] of state.watch) {
      const a = askState(key)
      if (a.declined <= 0 && a.asked < ASK_MAX) continue
      if (findTarget(e.path, state.bindings)) continue
      out.push({ path: e.path, writes: e.writes, structural: e.structural, asked: a.asked, declined: a.declined, lastAt: e.lastAt })
    }
    return out.sort((x, y) => (x.lastAt < y.lastAt ? 1 : -1)).slice(0, 12)
  }
  // 验收口径摘要：写前先读规则，不用撞了才知道（P3-H）
  function rulesOf(b, learnedN) {
    const keys = b.rationaleKeys && b.rationaleKeys.length ? b.rationaleKeys.join("/") : "理由/依据/原因/合并说明"
    const base = b.mode === "builtin" ? "理由键=" + keys + "；标题限 h2–h4；表格 | 收口"
      : b.mode === "custom" ? "理由键=" + keys + "；白名单 " + (b.spec && Array.isArray(b.spec.patterns) ? b.spec.patterns.length : 0) + " 条" + (b.spec && b.spec.headingMax ? "；标题≤h" + b.spec.headingMax : "")
      : "理由键=" + keys + "；沿用本文骨架（已学 " + learnedN + " 形）"
    return base + (b.budget ? "；预算 " + b.budget.hard + " 结构行（一进一出）" : "")
  }

  // ---------- 工作区文件搜索 ----------
  const SKIP_DIRS = new Set(["node_modules", ".git", ".svn", ".hg", "dist", "build", "out", "target", "__pycache__", "$recycle.bin", "_dsh"])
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
        if (e.name.startsWith(".")) continue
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
        return { ok: true, value: noteAsk(key, b && b.kind === "asked" ? "asked" : "declined") }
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
        rebuild(b.bindings, (b.learned && typeof b.learned === "object") ? b.learned : state.learned)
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
      description: "查询 doc-write-gate 写入闸状态：挂载版本、持久化通道（settings/file/memory）、受管绑定清单与格式来源模式、当日判定/拒绝计数、最近一次拒绝错误码、candidates（被反复写入但未受管的候选清单，含已问次数）。候选出现且 asked<2 时可建议用户纳入（doc_gate_bind 记录，先问，不要擅自绑）。向受管文档写入前，先读 bindings 各项的 rules（验收口径摘要：理由键/格式来源/预算），按规则组织新增可免一轮拒绝。",
      parameters: {},
      output: { schema: { type: "object" }, render(args, value) { return [{ type: "text", text: JSON.stringify(value, null, 2) }] } },
      async execute() { return snapshot() }
    })
    sctx.tools.register({
      name: "doc_gate_bind",
      description: "把一份已被反复维护的文本绑定进写入闸，并记录询问次数（回访协议）。模型可增绑，不可解绑/改模式/停用——放宽约束只能由人在面板操作。铁律：①新建文档一律不绑、不问——闸只护已成形的长期资产，珍贵是挣来的；②写入前调 doc_gate_status，若目标出现在 candidates 且 asked<2，才可询问用户是否纳入及格式来源（builtin=内置规范 / followDoc=沿用该文档既有格式，默认），问完立即用 outcome=asked 记录，用户同意则 outcome=bind 绑定，明确拒绝则 outcome=declined；③同一文档最多问两次，被明确拒绝一次即永久停问——尊重用户时间，不得变骚扰；④custom（自定义 spec）仅限用户明确要求且由用户在面板配置；⑤临时产物、一次性报告、任务日志永不询问；对受管文档走 apply_patch 时，理由行与新内容都须带 + 前缀（上下文行不计入新增）。",
      parameters: {
        path: { type: "string", required: true, description: "目标文本的绝对路径（.md/.markdown/.txt/.rst）" },
        outcome: { type: "string", description: "bind=用户同意受管（默认）；asked=已问过用户一次但未决定；declined=用户明确拒绝。asked/declined 只做记录不产生绑定" },
        mode: { type: "string", required: true, description: "格式来源：builtin=内置规范（理由行必附、标题 h2–h4、表格 | 收口）；followDoc=沿用该文档既有格式" },
        reason: { type: "string", required: true, description: "为什么这份文档值得纳入受管——绑定也要理由，本闸吃自己的狗粮" }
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
        if (outcome === "asked" || outcome === "declined") {
          if (!TEXT_EXT.test(raw)) return { ok: false, error: "asked/declined 只收文本文档——询问位不为程序路径而占" }
          if (fileReadable(raw) === null) return { ok: false, error: "目标不在盘上——回访协议只针对真实维护中的文档，先写后问" }
          const a0 = askState(key)
          if (a0.declined > 0) return { ok: true, recorded: false, note: "该文档已被用户明确拒绝受管——永久停问" }
          if (a0.asked >= ASK_MAX) return { ok: true, recorded: false, note: "已问过两次用户未采纳——尊重沉默，不要再问" }
          const a = noteAsk(key, outcome)
          return { ok: true, recorded: true, state: a, note: outcome === "declined" ? "已记录拒绝，此后不再就本文档打扰用户（用户主动要求时仍可面板绑定）" : "已记录询问 " + a.asked + "/" + ASK_MAX + "；若仍未决定，下次是最后机会" }
        }
        if (!TEXT_EXT.test(raw)) return { ok: false, error: "只收文本文档（.md/.txt/.rst/.adoc/.org 等）；程序、配置、数据与 Word 等二进制文档不收" }
        if (mode !== "builtin" && mode !== "followDoc") return { ok: false, error: "模型侧只可绑 builtin 或 followDoc；custom 需用户在面板写 spec" }
        if (reason.length < 2) return { ok: false, error: "reason 必填——绑定也要理由" }
        if (findTarget(raw, state.bindings)) return { ok: false, error: "该文件已受管（doc_gate_status 可查清单）" }
        const disk = fileReadable(raw)
        if (disk === null) return { ok: false, error: "闸是维护闸，不是出生证：新文档先自由写；开始长期维护、盘上已有内容后再来绑定" }
        if (countStructural(disk) < 1) return { ok: false, error: "该文件还没有任何结构性行（标题/列表/表格）——先写出骨架，值得长期维护再绑定" }
        const item = { id: "m" + Date.now().toString(36), path: raw, mode, enabled: true, label: raw.split(/[\\/]/).pop() || raw, boundBy: "model", bindReason: reason }
        rebuild(state.bindings.map(wire).concat([item]), state.learned)
        await persist()
        state.stats.binds = (state.stats.binds || 0) + 1
        return { ok: true, bound: wire(state.bindings[state.bindings.length - 1]), note: mode === "followDoc" ? "首笔写入请带「理由:」行——新文档的首写即其格式定义" : "按内置规范验收：理由行必附、标题 h2–h4、表格 | 收口" }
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
