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
