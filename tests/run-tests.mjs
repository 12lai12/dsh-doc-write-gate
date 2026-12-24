// doc-write-gate v1.0 判定核回归 —— node tests/run-tests.mjs，全绿打 OK，否则退出码 1
import { evaluate, findTarget, addedLines, parsePatch, countStructural, shape } from "../lib/judge.js"
import assert from "node:assert/strict"

let pass = 0, fail = 0
function check(name, fn) {
  try { fn(); pass++; console.log("[过] " + name) }
  catch (e) { fail++; console.log("[败] " + name + " :: " + e.message) }
}
const B = (o) => Object.assign({ id: "t", rel: "D:/x/t.md", key: "d:/x/t.md", mode: "builtin", enabled: true }, o)
// 便捷：给 write 场景算 addedText
const add = (content, disk) => addedLines(content, disk === undefined ? "" : disk)

// —— A. 基础口径（继承 v0.2.0 灰度六案） ——
check("A1 write 净增无理由 → NO-REASON", () => {
  const r = evaluate({ binding: B({}), addedText: add("## 新节\n内容\n"), baseForCount: "旧文", diskTplBase: "旧文" })
  assert.equal(r.allow, false); assert.equal(r.code, "GATE-E-NO-REASON")
})
check("A2 write 净增带理由 → 放行", () => {
  const r = evaluate({ binding: B({}), addedText: add("## 新节\n理由: 复用结论\n内容\n"), baseForCount: "旧文", diskTplBase: "旧文" })
  assert.equal(r.allow, true)
})
check("A3 纯删除 → 放行", () => {
  const r = evaluate({ binding: B({}), addedText: add("旧文", "旧文\n## 被删节"), baseForCount: "旧文", diskTplBase: "旧文" })
  assert.equal(r.allow, true)
})
check("A4 存量理由行不算本次理由（行差过滤）", () => {
  const disk = "正文\n理由: 上次留下的\n"
  const content = disk + "## 新节\n新增无由\n"
  const r = evaluate({ binding: B({}), addedText: add(content, disk), baseForCount: disk, diskTplBase: disk })
  assert.equal(r.allow, false); assert.equal(r.code, "GATE-E-NO-REASON")
})
check("A5 列表项理由格式认", () => {
  const r = evaluate({ binding: B({}), addedText: add("- 新条目\n- 理由: 够门槛\n"), baseForCount: "", diskTplBase: "" })
  assert.equal(r.allow, true)
})
check("A6 首次写入（盘 null）从严", () => {
  const content = "# 大标题\n## 节\n理由: 建档\n"
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add(content, null), baseForCount: null, diskTplBase: null })
  assert.equal(r.allow, true) // 带理由的首写放行
  const r2 = evaluate({ binding: B({ mode: "followDoc" }), addedText: add("# 大标题\n## 节\n正文\n", null), baseForCount: null, diskTplBase: null })
  assert.equal(r2.allow, false) // 无理由首写拦
})

// —— B. builtin 形态 ——
check("B1 h1 新增 → HEADING-DEPTH（理由也救不了）", () => {
  const r = evaluate({ binding: B({}), addedText: add("# 又一个一级\n理由: 想加\n"), baseForCount: "", diskTplBase: "" })
  assert.equal(r.allow, false); assert.equal(r.code, "GATE-E-HEADING-DEPTH")
})
check("B2 h5 拦、h4 放", () => {
  const r = evaluate({ binding: B({}), addedText: add("##### 过深\n理由: x\n"), baseForCount: "", diskTplBase: "" })
  assert.equal(r.code, "GATE-E-HEADING-DEPTH")
  const ok = evaluate({ binding: B({}), addedText: add("#### 合适\n理由: x\n"), baseForCount: "", diskTplBase: "" })
  assert.equal(ok.allow, true)
})
check("B3 表格行不对齐 → TABLE-SHAPE", () => {
  const r = evaluate({ binding: B({}), addedText: add("| a | b\n理由: 表\n"), baseForCount: "", diskTplBase: "" })
  assert.equal(r.allow, false); assert.equal(r.code, "GATE-E-TABLE-SHAPE")
})

// —— C. followDoc 归纳与学习 ——
const KB = "# 知识库\n\n## 2026-01-01 案一\n- **结论**：A\n- **依据**：B\n\n## 2026-02-03 案二\n- **结论**：C\n- **依据**：D\n"
check("C1 同格式新条目+理由 → 放行（无学习）", () => {
  const added = add(KB + "\n## 2026-12-20 案三\n- **结论**：E\n- **依据**：F\n理由: 复发坑\n", KB)
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: added, baseForCount: KB, diskTplBase: KB })
  assert.equal(r.allow, true); assert.ok(!r.learn)
})
check("C2 异格式新条目+理由 → DRIFT", () => {
  const added = add(KB + "\n### 完全不同层级\n理由: 换个组织方式\n", KB)
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: added, baseForCount: KB, diskTplBase: KB })
  assert.equal(r.allow, false); assert.equal(r.code, "GATE-E-STYLE-DRIFT")
})
check("C3 异格式+新格式声明 → 放行并回传学习模板", () => {
  const added = add(KB + "\n### 完全不同层级\n理由: 新格式——按主题重组\n", KB)
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: added, baseForCount: KB, diskTplBase: KB })
  assert.equal(r.allow, true); assert.ok(Array.isArray(r.learn) && r.learn.length >= 1)
})
check("C4 learned 模板参与匹配", () => {
  const added = add(KB + "\n### 已学过的层级\n理由: 继续用\n", KB)
  const learned = [shape("### 完全不同层级")]
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: added, baseForCount: KB, diskTplBase: KB, learned })
  assert.equal(r.allow, true)
})

// —— D. custom ——
check("D1 patterns 白名单外 → DRIFT", () => {
  const binding = B({ mode: "custom", spec: { patterns: ["^## .+$", "^- .+$"] } })
  const r = evaluate({ binding, addedText: add("## 合法\n- 合法\n理由: x\n", ""), baseForCount: "", diskTplBase: "" })
  assert.equal(r.allow, true)
  const r2 = evaluate({ binding, addedText: add("### 白名单外\n理由: x\n", ""), baseForCount: "", diskTplBase: "" })
  assert.equal(r2.allow, false); assert.equal(r2.code, "GATE-E-STYLE-DRIFT")
})
check("D2 spec 缺失 → BAD-SPEC", () => {
  const r = evaluate({ binding: B({ mode: "custom", spec: null }), addedText: add("## a\n理由: x\n"), baseForCount: "", diskTplBase: "" })
  assert.equal(r.code, "GATE-E-BAD-SPEC")
})
check("D3 非法正则 → BAD-SPEC", () => {
  const r = evaluate({ binding: B({ mode: "custom", spec: { patterns: ["^(", "$"] } }), addedText: add("## a\n理由: x\n"), baseForCount: "", diskTplBase: "" })
  assert.equal(r.code, "GATE-E-BAD-SPEC")
})

// —— E. 预算 ——
check("E1 超预算净增 → BUDGET", () => {
  const big = "# t\n" + "- 条目\n".repeat(12)
  const r = evaluate({ binding: B({ budget: { hard: 12 } }), addedText: add(big + "- 再来\n理由: x\n", big), baseForCount: big, diskTplBase: big })
  assert.equal(r.allow, false); assert.equal(r.code, "GATE-E-BUDGET")
})
check("E2 预算内 → 照常", () => {
  const small = "# t\n- 条目\n"
  const r = evaluate({ binding: B({ budget: { hard: 12 } }), addedText: add(small + "- 新\n理由: x\n", small), baseForCount: small, diskTplBase: small })
  assert.equal(r.allow, true)
})

// —— F. 目标匹配与 patch ——
check("F1 绝对路径整串/altKeys 命中", () => {
  const bindings = [{ key: "d:/ws/文档/a.md", altKeys: ["d:/real/a.md"], enabled: true, id: "1" }]
  assert.equal(findTarget("D:\\WS\\文档\\A.md", bindings), bindings[0])
  assert.equal(findTarget("d:/real/a.md", bindings), bindings[0])
  assert.equal(findTarget("d:/elsewhere/a.md", bindings), null)
})
check("F2 相对路径后缀命中", () => {
  const bindings = [{ key: "d:/ws/文档/a.md", enabled: true, id: "1" }, { key: "d:/ws2/其他/a.md", enabled: true, id: "2" }]
  assert.equal(findTarget("文档/a.md", bindings), bindings[0])
  assert.equal(findTarget("a.md", bindings), bindings[0]) // 两个同名取先长者——这里两个都长度3，取首个；行为已文档化
})
check("F3 停用绑定不命中", () => {
  const bindings = [{ key: "d:/ws/a.md", enabled: false, id: "1" }]
  assert.equal(findTarget("d:/ws/a.md", bindings), null)
})
check("F4 apply_patch 抽 + 行", () => {
  const patch = "*** Begin Patch\n*** Update File: 文档/a.md\n@@\n-旧行\n+## 新节\n+理由: 修\n*** End Patch"
  const segs = parsePatch(patch)
  assert.equal(segs.length, 1); assert.equal(segs[0].file, "文档/a.md")
  assert.ok(segs[0].text.includes("## 新节"))
  assert.equal(countStructural(segs[0].text), 1)
})

// —— G. 键名可配与话术 ——
check("G1 rationaleKeys 自定义生效", () => {
  const r = evaluate({ binding: B({ rationaleKeys: ["备注"] }), addedText: add("## 节\n备注: 有来源\n"), baseForCount: "", diskTplBase: "" })
  assert.equal(r.allow, true)
  const r2 = evaluate({ binding: B({ rationaleKeys: ["备注"] }), addedText: add("## 节\n理由: 不算\n"), baseForCount: "", diskTplBase: "" })
  assert.equal(r2.code, "GATE-E-NO-REASON")
})
check("G2 拒绝消息带错误码与文档名", () => {
  const r = evaluate({ binding: B({ rel: "E:/kb/知识.md" }), addedText: add("## x\n"), baseForCount: "", diskTplBase: "" })
  assert.ok(r.msg.includes("GATE-E-NO-REASON") && r.msg.includes("E:/kb/知识.md"))
})
check("G3 默认理由键提示以「理由」打头（全站口径一致）", () => {
  const r = evaluate({ binding: B({ rel: "t.md" }), addedText: add("## x\n"), baseForCount: "", diskTplBase: "" })
  assert.ok(r.msg.includes("加一行「理由:"))
  const also = evaluate({ binding: B({ mode: "followDoc", rel: "t.md" }), addedText: add("## x\n合并说明: 归并\n"), baseForCount: "", diskTplBase: "" })
  assert.equal(also.allow, true) // 旧四键仍全部兼容
})

// —— H. via 教学（apply_patch + 前缀提示） ——
check("H1 via=apply_patch 拒绝消息带 + 前缀教学", () => {
  const disk = "# 库\n## 2026-01-01 案\n"
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add("## 新异类\n理由: 想加\n", disk), baseForCount: disk, diskTplBase: disk, via: "apply_patch" })
  assert.equal(r.allow, false); assert.ok(r.msg.includes("apply_patch") && r.msg.includes("+理由"))
})
check("H2 无理由拒绝带示例行", () => {
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add("## 新节\n"), baseForCount: "", diskTplBase: "" })
  assert.ok(r.msg.includes("示例"))
})
check("H3 普通 write 拒绝不带补丁提示", () => {
  const disk = "# 库\n## 2026-01-01 案\n"
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add("## 新异类\n理由: 想加\n", disk), baseForCount: disk, diskTplBase: disk })
  assert.ok(r.msg && !r.msg.includes("apply_patch"))
})

console.log("== " + pass + " 过 / " + fail + " 败 ==")
process.exit(fail ? 1 : 0)
