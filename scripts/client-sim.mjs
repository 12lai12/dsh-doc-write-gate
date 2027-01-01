import { readFileSync } from "node:fs"
import * as vm from "node:vm"
import assert from "node:assert/strict"
const src = readFileSync(process.argv[2], "utf8")
function makeEl(tag, props, ...kids) { return { tag, props: props || {}, kids: kids.flat(Infinity).filter(Boolean) } }
const React = { createElement: makeEl, useState: (v) => [v, () => {}], useEffect: (f) => {}, useCallback: (f) => f }
const registered = []
const injected = []
const ctx = { slots: { inject: (name, cb) => { injected.push(name); cb() }, register: (opts, comp) => { registered.push(opts); return () => {} } } }
let captured = null
let moduleId = null
const sandbox = {
  window: { __ModuleLoader__: { load({ id, factory }) { moduleId = id; captured = factory((m) => { assert.equal(m, "react"); return React }) } } },
  navigator: { language: "zh-CN" },
  fetch: async () => ({ ok: true, status: 200, json: async () => ({ ok: true, value: { version: "1.0.0", mountedAt: "", settingsReady: true, guardError: null, stats: { checked: 0, denied: {} }, bindings: [] } }) }),
  alert() { throw new Error("alert") }, console, setTimeout, URL
}
vm.createContext(sandbox)
vm.runInContext(src, sandbox)
assert.equal(moduleId, "dsh-doc-write-gate", "ModuleLoader id=包名")
assert.ok(captured && captured.inject, "factory 返回模块")
assert.equal(Array.from(captured.inject).join(), "slots", "inject=[slots]")
assert.equal(typeof captured.apply, "function", "apply 存在")
captured.apply(ctx)
assert.equal(injected.slice().sort().join(), "main,plugins.row.config,sidebar.panellist", "注入三槽")
const rowReg = registered.find((r) => r.name === "plugins.row.config")
const panelReg = registered.find((r) => r.name === "sidebar.panellist")
assert.equal(rowReg.key, "dsh-doc-write-gate#doc-write-gate", "rowConfigKey=包名#patch行id")
assert.equal(panelReg.id, "dsh-doc-write-gate")
assert.equal(typeof panelReg.label, "function", "label 是函数")
assert.ok(panelReg.order > 0, "order")
const mainReg = registered.find((r) => r.name === "main")
assert.equal(mainReg.key, "dsh-doc-write-gate", "main 页 key=入口 id（宿主按 #/panel/<id> 接通）")
assert.notEqual(panelReg, mainReg, "panellist 只挂入口，页面在 main 槽")
console.log("CLIENT-SIM-OK")

// —— 渲染段（1.5.1，用户批准扩此验证器）：真跑 Panel，验降噪卡折叠/展开、清除钮与忽略区 ——
const SNAP = {
  plugin: "doc-write-gate", version: "1.5.1", mountedAt: "2027-01-01T10:00:00.000Z",
  channel: "file", configCapable: true, persistError: null, guardError: null,
  stats: { date: "2027-01-01", checked: 3, denied: { "GATE-E-HEADING-DEPTH": 1 }, byBinding: {}, binds: 0, unreadable: 0, noted: 0 },
  candidates: [
    { path: "D:/ws/开发中/CHANGELOG.md", writes: 2, structural: 7, asked: 0, lastAt: "2026-12-29T00:00:00.000Z" },
    { path: "D:/ws/开发中/项目档案.md", writes: 2, structural: 11, asked: 1, lastAt: "2026-12-29T00:00:00.000Z" }
  ],
  mutedCount: 8, mutedPending: 1, ignoredRules: 1, ignore: [{ prefix: "d:/ws/已归档", show: "D:/ws/已归档", at: "2027-01-01T10:00:00.000Z" }],
  bindings: []
}
const MUTED = Array.from({ length: 7 }, (_, i) => ({ path: "D:/ws/档" + i + ".md", writes: i + 2, structural: 4, asked: 1, declined: 1, lastAt: "2027-01-0" + (i + 1) + "T00:00:00.000Z" }))
MUTED.push({ path: "D:/ws/沉默.md", writes: 5, structural: 9, asked: 2, declined: 0, lastAt: "2027-01-08T00:00:00.000Z" })
let hooks = []
let hi = 0
const R2 = {
  createElement: makeEl,
  useState: (init) => {
    const i = hi++
    if (!(i in hooks)) hooks[i] = { v: typeof init === "function" ? init() : init }
    return [hooks[i].v, (n) => { hooks[i].v = typeof n === "function" ? n(hooks[i].v) : n }]
  },
  useEffect: (f) => { f() },
  useCallback: (f) => f,
  useRef: (init) => {
    const i = hi++
    if (!(i in hooks)) hooks[i] = {}
    if (hooks[i].current === undefined) hooks[i].current = init
    return hooks[i]
  }
}
let mod2 = null
const reg2 = {}
const sandbox2 = {
  window: { __ModuleLoader__: { load({ factory }) { mod2 = factory((m) => { assert.equal(m, "react"); return R2 }) } } },
  navigator: { language: "zh-CN" },
  fetch: async (u, opt) => {
    const body = String((opt && opt.body) || "")
    const value = String(u).endsWith("/muted") ? (body.indexOf('all":true') >= 0 ? MUTED : MUTED.filter((x) => x.declined <= 0)) : String(u).endsWith("/describe") ? SNAP : {}
    return { ok: true, status: 200, json: async () => ({ ok: true, value }) }
  },
  alert() { throw new Error("alert") }, console, setTimeout, URL
}
vm.createContext(sandbox2)
vm.runInContext(src, sandbox2)
mod2.apply({ slots: { inject: (n, cb) => cb(), register: (o, c) => { reg2[o.name] = c } } })
const Panel2 = reg2.main
const tick = () => new Promise((r) => setTimeout(r, 0))
function texts(n, acc) {
  if (typeof n === "string") { acc.push(n); return acc }
  if (Array.isArray(n)) { n.forEach((x) => texts(x, acc)); return acc }
  if (n && n.kids) n.kids.forEach((x) => texts(x, acc))
  return acc
}
function findCls(n, cls, out) {
  out = out || []
  if (n && n.props && typeof n.props.className === "string" && n.props.className.includes(cls)) out.push(n)
  if (n && n.kids) n.kids.forEach((x) => findCls(x, cls, out))
  return out
}
const render = () => { hi = 0; return Panel2() }
let tree = render()
await tick()
tree = render()
const t1 = texts(tree, []).join("|")
assert.ok(t1.includes("反复写入、建议考虑纳入"), "候选卡仍在原位")
assert.ok(t1.includes("降噪管理"), "面板出降噪卡")
assert.ok(t1.includes("待你定 1 · 已拒绝 7 · 忽略 1"), "标题行按行动优先级排三态计数")
assert.ok(!t1.includes("清除记录"), "折叠态不列停问清单——界面不再随停问数增长")
const fold = findCls(tree, "dg-fold")[0]
assert.ok(fold && typeof fold.props.onClick === "function", "标题行可点展开")
fold.props.onClick()
await tick()
tree = render()
const t2 = texts(tree, []).join("|")
assert.ok(t2.includes("忽略清单") && t2.includes("加入忽略"), "展开后有忽略清单区")
assert.ok(t2.includes("D:/ws/已归档"), "忽略规则按登记原样显示，非归一小写串")
assert.equal(findCls(tree, "dg-btnfix").filter((n) => texts(n, []).join("") === "清除记录").length, 1, "默认只列待你定的沉默记录")
assert.ok(t2.includes("待你定") && t2.includes("已拒绝 7") && t2.includes("展开回看 7 条"), "分小节呈现，已拒绝折成一条按钮")
assert.ok(!t2.includes("清除＝重新计入候选") && !t2.includes("命中前缀即不再观察"), "解释文字不再占正文行")
assert.ok(t2.includes("清理失效记录") && t2.includes("清除全部停问"), "一键清除两档在位")
const decBtn = findCls(tree, "dg-btnfix").filter((n) => texts(n, []).join("").indexOf("展开回看") >= 0)[0]
assert.ok(decBtn, "展开按钮可寻")
decBtn.props.onClick()
await tick()
tree = render()
const t3 = texts(tree, []).join("|")
assert.equal(findCls(tree, "dg-btnfix").filter((n) => texts(n, []).join("") === "清除记录").length, 8, "展开已拒绝后八条齐列")
assert.ok(t3.includes("被拒绝") && t3.includes("已问满 2/2"), "两种停问原因分别可辨")
const allBtn = findCls(tree, "dg-btnfix").filter((n) => texts(n, []).join("") === "清除全部停问")[0]
allBtn.props.onClick()
await tick()
tree = render()
assert.ok(texts(tree, []).join("|").includes("再点一次确认清除 8 条"), "全清要二次确认，不是一点就抹")
const savedPending = SNAP.mutedPending
delete SNAP.mutedPending
tree = render()
assert.ok(texts(tree, []).join("|").includes("闸内核仍是"), "前后端版本错配时给出重启提示，不再显示假零")
SNAP.mutedPending = savedPending
console.log("CLIENT-SIM-RENDER-OK")
