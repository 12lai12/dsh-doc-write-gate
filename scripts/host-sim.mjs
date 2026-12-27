// host 装配仿真（v1.0.1）：mock cordis ctx；重点覆盖崩溃类根除与降级链
// 1) 全程挂 unhandledRejection 探针，任何浮空 promise 直接判败
// 2) 把 homedir 指到 tmp，文件通道不污染真实 ~/.dsh
import { mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from "node:fs"
import { join } from "node:path"
import os from "node:os"
import assert from "node:assert/strict"

const leaks = []
process.on("unhandledRejection", (r) => leaks.push(String(r && r.message || r)))

const tmp = join(os.tmpdir(), "dg-sim-" + Date.now())
const fakeHome = join(tmp, "home")
mkdirSync(fakeHome, { recursive: true })
const storeDir = join(fakeHome, ".dsh", "doc-write-gate") // 经 config.storeDir 注入，不碰真实 home

const ws = join(tmp, "ws")
mkdirSync(ws, { recursive: true })
const docPath = join(ws, "知识.md")
writeFileSync(docPath, "# 知识\n\n## 2026-01-01 旧节\n理由: 历史\n正文\n", "utf8")

const mod = await import("../index.js")
assert.equal(mod.name, "doc-write-gate")
assert.ok(Array.isArray(mod.inject) && mod.inject.every((s) => typeof s === "string"), "inject 字符串数组")
// 纯 node 环境解析不到宿主 schemastery → Config 应为 undefined 且插件仍可装载（降级，不是崩溃）
assert.ok(mod.Config === undefined || (mod.Config && "toJSON" in mod.Config), "Config 要么没有要么合法")

const captured = { guard: null, tools: [], routes: [], effects: 0 }
const ctx = {
  logger: { info() {}, warn() {}, error() {} },
  fiber: {},
  tools: { register(t) { captured.tools.push(t); return () => {} }, guard(fn) { captured.guard = fn; return () => {} } },
  settings: { describe() { return [] }, mutate() { throw new Error("No configurable plugin entry \"doc-write-gate\"") }, configure() {} },
  workspaceRegistry: { list() { return [{ id: "w1", path: ws }] } },
  webServer: { register(spec) { captured.routes.push(spec); return () => {} } },
  inject(deps, cb) {
    const sctx = { fiber: ctx.fiber, tools: ctx.tools, webServer: ctx.webServer, settings: ctx.settings, workspaceRegistry: ctx.workspaceRegistry, effect: (fn) => { captured.effects++; fn() }, get: (n) => ctx[n] }
    cb(sctx)
    return () => {}
  }
}
ctx.get = (n) => ctx[n]

mod.apply(ctx, { storeDir, bindings: [{ id: "k1", path: docPath, mode: "builtin", enabled: true }] })
await new Promise((r) => setTimeout(r, 30)) // 等 loadOnce 完成

assert.ok(captured.guard, "guard 已注册")
assert.equal(captured.tools.length, 2, "status+bind 两工具")
assert.equal(captured.tools[0].name, "doc_gate_status")
assert.equal(captured.routes.length, 6)
assert.equal(captured.effects, 6)

const guard = captured.guard
assert.equal(guard({ name: "edit", arguments: { file_path: docPath, old_string: "正文\n", new_string: "## 新节\n正文一句，1.4 起不再强制理由行。\n" } }), undefined, "无理由新增放行")
const deny = guard({ name: "edit", arguments: { file_path: docPath, old_string: "正文", new_string: "正文\n# 再开一级标题" } })
assert.ok(typeof deny === "string" && deny.includes("GATE-E-HEADING-DEPTH"), "机械违规仍拒")
assert.equal(guard({ name: "pwsh", arguments: {} }), undefined, "盲区早退")

// —— 面板保存（mutate 路由）→ settings 必抛 → 必须降级落文件且零浮空 ——
const mutateRoute = captured.routes.find((r) => r.path.endsWith("/mutate"))
function fakeReq(method, headers, body) {
  return { method, headers, on(ev, cb) { if (ev === "data") setTimeout(() => cb(JSON.stringify(body)), 0); if (ev === "end") setTimeout(() => cb(), 5) } }
}
function fakeRes() { return { code: 0, payload: null, writeHead(c) { this.code = c }, end(t) { this.payload = t } } }
const rr = fakeRes()
await mutateRoute.handler(fakeReq("POST", { origin: "http://h", host: "h", "content-type": "application/json" }, { bindings: [{ id: "k2", path: docPath.replace(/\\/g, "/"), mode: "followDoc", enabled: true }] }), rr)
const j = JSON.parse(rr.payload)
assert.equal(j.ok, true, "mutate 成功（settings 抛错被吞、走文件）")
assert.equal(j.value.channel, "file", "通道降级为 file")
const storeFile = join(fakeHome, ".dsh", "doc-write-gate", "store.json")
assert.ok(existsSync(storeFile), "store.json 已落盘")
const stored = JSON.parse(readFileSync(storeFile, "utf8"))
assert.equal(stored.bindings[0].id, "k2", "落盘内容与面板一致")

// —— 学习持久化也不许浮空 ——
const snap0 = JSON.parse(readFileSync(storeFile, "utf8"))
const allow = guard({ name: "write", arguments: { file_path: docPath, content: readFileSync(docPath, "utf8") + "\n1. 本文首次出现的有序列表\n" } })
assert.equal(allow, undefined, "新标记类别不拦写，只记清单")
await new Promise((r) => setTimeout(r, 50))
const snap1 = JSON.parse(readFileSync(storeFile, "utf8"))
assert.ok(snap1.learned && Object.keys(snap1.learned).length >= 1, "learned 已持久化")
assert.ok(snap1.findings && Object.keys(snap1.findings).length >= 1 && Object.values(snap1.findings).some((a) => a.some((n) => n.code === "GATE-W-NEW-KIND")), "findings 记入清单并随 persist 落盘")

await new Promise((r) => setTimeout(r, 50))
assert.deepEqual(leaks, [], "全程零 unhandledRejection（宿主 fatal 崩溃类已根除）")
// —— E. 回访协议：观察、候选、询问上限、出生证门槛 ——
const bindTool = captured.tools.find((t) => t.name === "doc_gate_bind")
const statusTool = captured.tools.find((t) => t.name === "doc_gate_status")
assert.ok(bindTool && statusTool, "bind+status 双工具")
// E1 新文档不预绑
const ghost = join(ws, "还没建.md")
const pre = await bindTool.execute({ path: ghost, mode: "followDoc", reason: "准备新建" })
assert.equal(pre.ok, false, "不存在的文件拒绝绑定")
assert.ok(String(pre.error).includes("出生证"), "话术教流程")
// E1b 非文档扩展名一律不收
const py = await bindTool.execute({ path: join(ws, "tool.py"), mode: "followDoc", reason: "想管脚本" })
assert.equal(py.ok, false, "程序文件拒绝")
const exe = await bindTool.execute({ path: join(ws, "app.exe"), mode: "builtin", reason: "想管exe" })
assert.equal(exe.ok, false, "exe 拒绝")

// E2 无骨架文件拒绝绑定
const flat = join(ws, "无骨架.md")
writeFileSync(flat, "只有一行散文，没有任何结构行。\n", "utf8")
const noSk = await bindTool.execute({ path: flat, mode: "followDoc", reason: "想管起来" })
assert.equal(noSk.ok, false, "零结构行拒绝绑定")
// E3 反复写入的未绑文本进候选
const wPath = join(ws, "w.md")
guard({ name: "write", arguments: { file_path: wPath, content: "# W\n\n## 节一\n- 条目\n理由: 建档\n" } })
guard({ name: "edit", arguments: { file_path: wPath, old_string: "- 条目\n", new_string: "- 条目\n- 条目二\n" } })
writeFileSync(wPath, "# W\n\n## 节一\n- 条目\n- 条目二\n", "utf8") // 仿真不真写盘，E4 起询问校验需文件在盘
const snapA = await statusTool.execute()
assert.ok(snapA.candidates.some((cd) => cd.path.toLowerCase().includes("w.md") && cd.writes >= 2), "两次写入后入候选")
// E4 询问上限：两次封顶，第三次拒绝记录
const wk = wPath.replace(/[\\/]+/g, "/").toLowerCase()
const q1 = await bindTool.execute({ path: wPath, outcome: "asked" })
assert.equal(q1.recorded, true, "第 1 次问记录成功")
const q2 = await bindTool.execute({ path: wPath, outcome: "asked" })
assert.equal(q2.recorded, true, "第 2 次问记录成功")
const q3 = await bindTool.execute({ path: wPath, outcome: "asked" })
assert.equal(q3.recorded, false, "第 3 次拒绝——最多两次")
const snapB = await statusTool.execute()
assert.ok(!snapB.candidates.some((cd) => cd.path.toLowerCase().includes("w.md")), "问满即出候选清单")
// E5 明确拒绝一次即永久停问
const xPath = join(ws, "x.md")
guard({ name: "write", arguments: { file_path: xPath, content: "# X\n## 甲\n- 一\n" } })
guard({ name: "write", arguments: { file_path: xPath, content: "# X\n## 甲\n- 一\n## 乙\n" } })
writeFileSync(xPath, "# X\n## 甲\n- 一\n## 乙\n", "utf8")
const d1 = await bindTool.execute({ path: xPath, outcome: "declined" })
assert.equal(d1.recorded, true, "拒绝记录成功")
const d2 = await bindTool.execute({ path: xPath, outcome: "asked" })
assert.equal(d2.recorded, false, "被拒后再问被挡")
const snapC = await statusTool.execute()
assert.ok(!snapC.candidates.some((cd) => cd.path.toLowerCase().includes("x.md")), "拒绝后出候选")
// E6 用户同意后正常绑定
writeFileSync(wPath, "# W\n\n## 节一\n- 条目\n- 条目二\n", "utf8")
const okBind = await bindTool.execute({ path: wPath, mode: "followDoc", reason: "用户同意纳入" })
assert.equal(okBind.ok, true, "同意后可绑")
assert.equal(guard({ name: "edit", arguments: { file_path: wPath, old_string: "- 条目二\n", new_string: "- 条目二\n### 新开子节\n" } }), undefined, "绑定后新开小节仍放行")
const denyAfter = guard({ name: "edit", arguments: { file_path: wPath, old_string: "- 条目二\n", new_string: "- 条目二\n| 没收口的表 \n" } })
assert.ok(typeof denyAfter === "string" && denyAfter.includes("GATE-E-TABLE-SHAPE"), "绑定后机械违规立刻受护")

// E7 询问记录目标须真实在盘且是文本：幽灵与程序路径不占询问位
const gAsk = await bindTool.execute({ path: join(ws, "不存在.md"), outcome: "asked", reason: "测试幽灵" })
assert.equal(gAsk.ok, false, "不存在路径拒绝记录询问")
const pyAsk = await bindTool.execute({ path: join(ws, "tool.py"), outcome: "asked", reason: "测试程序" })
assert.equal(pyAsk.ok, false, "程序路径拒绝记录询问")
const realAsk = await bindTool.execute({ path: flat, outcome: "asked", reason: "真实候选" })
assert.equal(realAsk.recorded, true, "在盘文本可正常记录询问")
// E8 apply_patch 违规拒绝消息带「+ 前缀」教学
const denyPatch = guard({ name: "apply_patch", arguments: { input: "*** Begin Patch\n*** Update File: 知识.md\n@@\n+##### 补丁过深\n*** End Patch" } })
assert.ok(typeof denyPatch === "string" && denyPatch.includes("GATE-E-HEADING-DEPTH"), "补丁里的越界标题被拒")

// E9 相对路径写入也能进候选（1.3.3 修复：观察键按工作区根解析，与判定端同口径）
const relDoc = join(ws, "relA.md")
writeFileSync(relDoc, "# A\n\n## 节\n- 条\n", "utf8")
guard({ name: "write", arguments: { file_path: "relA.md", content: "# A\n\n## 节\n- 条\n- 条二\n" } })
guard({ name: "edit", arguments: { file_path: "relA.md", old_string: "- 条二\n", new_string: "- 条二\n- 条三\n" } })
const snapD = await statusTool.execute()
assert.ok(snapD.candidates.some((cd) => cd.path.toLowerCase().includes("rela.md") && cd.writes >= 2), "相对路径两次写入后入候选")
assert.ok(snapD.candidates.every((cd) => /^[a-z]:/i.test(cd.path)), "候选路径已解析为绝对")
// E10 快照含 rules 摘要与 muted 档案（P3-H/P1-C）
assert.ok(snapD.bindings.every((b) => typeof b.rules === "string" && b.rules.includes("拒：")), "bindings 带新口径 rules 摘要")
assert.ok(snapD.bindings.every((b) => typeof b.pendingFindings === "number"), "bindings 暴露待清洗清单计数")
assert.ok(Array.isArray(snapD.muted) && snapD.muted.some((m) => m.path.toLowerCase().includes("x.md") && m.declined > 0), "declined 进 muted 而非蒸发")
// E11 解绑即清：面板清空绑定后 learned 孤儿键必须被剪掉
const mutate2 = captured.routes.find((r) => r.path.endsWith("/mutate"))
const rr2 = fakeRes()
await mutate2.handler(fakeReq("POST", { origin: "http://h", host: "h", "content-type": "application/json" }, { bindings: [] }), rr2)
await new Promise((r) => setTimeout(r, 60))
const stored2 = JSON.parse(readFileSync(storeFile, "utf8"))
assert.equal(Object.keys(stored2.learned || {}).length, 0, "死绑定的已学形态已剪枝")
assert.equal(Object.keys(stored2.findings || {}).length, 0, "死绑定的待清洗清单已剪枝")
assert.ok(Object.keys(JSON.parse(readFileSync(storeFile, "utf8")).watch || {}).length >= 1, "候选观察态已随 persist 落盘")
// E12 面板自检走真链路：案数随判据增补而变，故只断言「全过」与下限（1.4.2 起 15 案）
const stRoute = captured.routes.find((r) => r.path.endsWith("/selftest"))
const rs = fakeRes()
await stRoute.handler(fakeReq("POST", { origin: "http://h", host: "h", "content-type": "application/json" }, {}), rs)
const stv = JSON.parse(rs.payload).value
assert.ok(stv.total >= 12, "自检案数 >=12，实际 " + stv.total)
assert.ok(stv.ok && stv.passed === stv.total, "自检须全过 :: " + stv.cases.filter((c) => !c.pass).map((c) => c.name + "=" + c.detail).join("; "))

rmSync(tmp, { recursive: true, force: true })
console.log("HOST-SIM-OK")