// doc-write-gate v1.4 判定核回归 —— node tests/run-tests.mjs，全绿打 OK，否则退出码 1
// 1.4 口径：拒绝权只留零歧义机械违规（标题越界·表格未收口·同表列数不齐·规约未命中·超硬预算）；骨架差异与账实降级为 notes 清单。
import { evaluate, findTarget, addedLines, parsePatch, countStructural, countHeadings, structSig, raggedBlocks, extractRefs, shape } from "../lib/judge.js"
import assert from "node:assert/strict"

let pass = 0, fail = 0
function check(name, fn) {
  try { fn(); pass++; console.log("[过] " + name) }
  catch (e) { fail++; console.log("[败] " + name + " :: " + e.message) }
}
const B = (o) => Object.assign({ id: "t", rel: "D:/x/t.md", key: "d:/x/t.md", mode: "followDoc", enabled: true }, o)
const add = (content, disk) => addedLines(content, disk === undefined ? "" : disk)
const hasNote = (r, code) => (r.notes || []).some((n) => n.code === code)

// —— A. 基础口径 ——
check("A1 无理由新增结构行 → 放行（1.4 取消强制理由）", () => {
  const r = evaluate({ binding: B({}), addedText: add("## 新节\n内容\n"), baseForCount: "旧文", diskTplBase: "旧文" })
  assert.equal(r.allow, true)
})
check("A2 纯删除 → 放行", () => {
  const r = evaluate({ binding: B({}), addedText: add("旧文", "旧文\n## 被删节"), baseForCount: "旧文", diskTplBase: "旧文" })
  assert.equal(r.allow, true)
})
check("A3 纯散文新增（无结构行）→ 放行且无清单", () => {
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add("# 库\n正文一段自由散文，标点很多。\n", "# 库\n"), baseForCount: "# 库\n", diskTplBase: "# 库\n" })
  assert.equal(r.allow, true); assert.ok(!r.notes)
})
check("A4 存量行原样重写不算净新增（行差过滤）", () => {
  const disk = "# 库\n## 节\n- 既有条目\n"
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add(disk, disk), baseForCount: disk, diskTplBase: disk })
  assert.equal(r.allow, true); assert.equal(countStructural(add(disk, disk)), 0)
})
check("A5 理由行永不强制（requireRationale 已随内置规范删除）", () => {
  const r = evaluate({ binding: B({ requireRationale: true }), addedText: add("## 新节\n内容\n"), baseForCount: "", diskTplBase: "" })
  assert.equal(r.allow, true); assert.notEqual(r.code, "GATE-E-NO-REASON")
})
check("A6 历史 rationaleKeys 字段不再影响判定", () => {
  const r = evaluate({ binding: B({ requireRationale: true, rationaleKeys: ["备注"] }), addedText: add("## 节\n- 条目\n"), baseForCount: "", diskTplBase: "" })
  assert.equal(r.allow, true)
})
check("A7 首写无契约（盘 null）→ 放行且无清单", () => {
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add("## 首写节\n- 条目\n", null), baseForCount: null, diskTplBase: null })
  assert.equal(r.allow, true); assert.ok(!r.notes)
})

// —— B. 零歧义机械违规 ——
check("B1 h1 再现 → HEADING-DEPTH", () => {
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add("# 又一个一级\n", "# 库\n## 节\n"), baseForCount: "# 库\n## 节\n", diskTplBase: "# 库\n## 节\n" })
  assert.equal(r.allow, false); assert.equal(r.code, "GATE-E-HEADING-DEPTH")
})
check("B2 h5/h6 拦，h4 放", () => {
  const disk = "# 库\n## 节\n"
  assert.equal(evaluate({ binding: B({ mode: "followDoc" }), addedText: add("##### 过深\n", disk), baseForCount: disk, diskTplBase: disk }).code, "GATE-E-HEADING-DEPTH")
  assert.equal(evaluate({ binding: B({ mode: "followDoc" }), addedText: add("#### 合适\n", disk), baseForCount: disk, diskTplBase: disk }).allow, true)
})
check("B3 表格未收口 → TABLE-SHAPE", () => {
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add("| a | b\n", "# 库\n"), baseForCount: "# 库\n", diskTplBase: "# 库\n" })
  assert.equal(r.allow, false); assert.equal(r.code, "GATE-E-TABLE-SHAPE")
})
check("B4 同表块列数不齐 → TABLE-COLS", () => {
  const disk = "# 库\n\n| 甲 | 乙 |\n|---|---|\n| 1 | 2 |\n"
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add("\n| 新甲 | 新乙 |\n|---|---|\n| 只有一格 |\n", disk), baseForCount: disk, diskTplBase: disk })
  assert.equal(r.allow, false); assert.equal(r.code, "GATE-E-TABLE-COLS")
})
check("B5 空行隔开的另一张表不误伤", () => {
  const disk = "# 库\n\n| 甲 | 乙 |\n|---|---|\n| 1 | 2 |\n"
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add("\n| 新表头 | 二 | 三 |\n|---|---|---|\n| 1 | 2 | 3 |\n", disk), baseForCount: disk, diskTplBase: disk })
  assert.equal(r.allow, true)
})
// —— C. followDoc 骨架契约：差异记账，不拦写 ——
const KB = "# 知识库\n\n## 2026-01-01 案一\n- **结论**：A\n- **依据**：B\n\n## 2026-02-03 案二\n- **结论**：C\n\n| 日期 | 事项 |\n|---|---|\n| 2026-01-01 | 开案 |\n"
check("C1 新开小节 → 放行且无清单（旧版在此 DRIFT）", () => {
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add(KB + "\n## 2026-12-26 案三\n- **结论**：E\n", KB), baseForCount: KB, diskTplBase: KB })
  assert.equal(r.allow, true); assert.ok(!r.notes)
})
check("C2 句式与标点完全不同的新 bullet → 放行且无清单", () => {
  const added = add(KB + "\n- **换核定案（2026-12-26 拍板）**：拒绝权收窄到「标题层级＋表格结构」，其余降级为清单；见 `插件开发环境手册` 第五节。\n", KB)
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: added, baseForCount: KB, diskTplBase: KB })
  assert.equal(r.allow, true); assert.ok(!r.notes)
})
check("C3 本文首次出现的标记类别 → 放行 + NEW-KIND + 回传学习形态", () => {
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add(KB + "\n1. 首次有序列表\n", KB), baseForCount: KB, diskTplBase: KB })
  assert.equal(r.allow, true); assert.ok(hasNote(r, "GATE-W-NEW-KIND")); assert.ok(Array.isArray(r.learn) && r.learn.includes("O."))
})
check("C4 已学形态不再重复记账", () => {
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add(KB + "\n1. 又一次有序\n", KB), baseForCount: KB, diskTplBase: KB, learned: ["O."] })
  assert.equal(r.allow, true); assert.ok(!hasNote(r, "GATE-W-NEW-KIND"))
})
check("C5 标题深度跳跃 → 放行 + DEPTH-JUMP 清单", () => {
  const disk = "# 库\n## 节\n"
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add("#### 直接跳到四级\n", disk), baseForCount: disk, diskTplBase: disk })
  assert.equal(r.allow, true); assert.ok(hasNote(r, "GATE-W-DEPTH-JUMP"))
})
check("C6 新表列数与既有表不同 → 放行 + TABLE-COLS 清单", () => {
  const added = add(KB + "\n| 版本 | 现象 | 处置 |\n|---|---|---|\n| 1.4 | 换核 | 已实施 |\n", KB)
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: added, baseForCount: KB, diskTplBase: KB })
  assert.equal(r.allow, true); assert.ok(hasNote(r, "GATE-W-TABLE-COLS"))
})
check("C7 悬空路径记入清单，存在则不记", () => {
  const added = add(KB + "\n- 指针: `文档/写入闸所管/环境说明.md` 与 `D:/注定不存在/甲.md`\n", KB)
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: added, baseForCount: KB, diskTplBase: KB, exists: (x) => String(x).indexOf("注定不存在") < 0 })
  assert.equal(r.allow, true)
  const dead = (r.notes || []).filter((n) => n.code === "GATE-W-DEAD-REF")
  assert.equal(dead.length, 1); assert.ok(dead[0].ref.includes("注定不存在"))
})
check("C8 extractRefs 宁漏不误：含通配与空格的串不收", () => {
  const refs = extractRefs("- 见 `文档/写入闸所管/*.md` 与 `D:/a b/c.md`\n- 目录 D:/DeepSeekharness工作区/文档\n")
  assert.ok(!refs.some((s) => s.includes("*")))
  assert.ok(refs.some((s) => s.endsWith("/文档")))
})
check("C9 未注入根名单时相对串不抽（判定核不再自带目录名）", () => {
  const refs = extractRefs("- 见 `docs/知识.md` 与 `./相对.md`\n")
  assert.ok(!refs.some((s) => s.startsWith("docs/")), "硬编码根已移除")
  assert.ok(refs.some((s) => s === "./相对.md"), "./ 起手恒认")
})
check("C10 注入根名单后该根起手才认", () => {
  const refs = extractRefs("- 见 `docs/知识.md` 与 `notes/其他.md`\n", ["docs"])
  assert.ok(refs.some((s) => s === "docs/知识.md"))
  assert.ok(!refs.some((s) => s === "notes/其他.md"))
})
check("C11 注入名含正则元字符不致崩", () => {
  const refs = extractRefs("- 见 `a+b/x.md`\n", ["a+b"])
  assert.ok(refs.some((s) => s === "a+b/x.md"))
})

// —— D. custom 规则集（未命中仍拒，不再给新格式逃生口） ——
check("D1 规约未命中 → DRIFT 且新格式声明无效", () => {
  const binding = B({ mode: "custom", spec: { patterns: ["^#{2}\\s", "^-\\s"] } })
  assert.equal(evaluate({ binding, addedText: add("## 合法\n- 合法\n", ""), baseForCount: "", diskTplBase: "" }).allow, true)
  const r = evaluate({ binding, addedText: add("### 规约外\n理由: 新格式——想用\n", ""), baseForCount: "", diskTplBase: "" })
  assert.equal(r.allow, false); assert.equal(r.code, "GATE-E-STYLE-DRIFT")
})
check("D5 宽规则集也拦得住表格写坏（叠加而非替代）", () => {
  const binding = B({ mode: "custom", spec: { patterns: ["^.*$"] } })
  assert.equal(evaluate({ binding, addedText: "| a | b \n", baseForCount: "", diskTplBase: "" }).code, "GATE-E-TABLE-SHAPE")
  assert.equal(evaluate({ binding, addedText: "# 又开一级\n", baseForCount: "", diskTplBase: "" }).code, "GATE-E-HEADING-DEPTH")
  assert.equal(evaluate({ binding, addedText: "| 甲 | 乙 |\n| 1 | 2 |\n| 3 |\n", baseForCount: "", diskTplBase: "" }).code, "GATE-E-TABLE-COLS")
})
check("D2 spec 缺失 → BAD-SPEC", () => {
  assert.equal(evaluate({ binding: B({ mode: "custom", spec: null }), addedText: add("## a\n") }).code, "GATE-E-BAD-SPEC")
})
check("D3 非法正则 → BAD-SPEC", () => {
  assert.equal(evaluate({ binding: B({ mode: "custom", spec: { patterns: ["^(", "$"] } }), addedText: add("## a\n") }).code, "GATE-E-BAD-SPEC")
})
check("D4 headingMax 越界 → DRIFT", () => {
  const binding = B({ mode: "custom", spec: { patterns: ["^#{2,4}\s"], headingMax: 3 } })
  assert.equal(evaluate({ binding, addedText: add("#### 超设定\n", "# 库\n## 节\n"), baseForCount: "# 库\n## 节\n", diskTplBase: "# 库\n## 节\n" }).code, "GATE-E-STYLE-DRIFT")
})

// —— E. 硬预算 ——
check("E1 超预算净增 → BUDGET", () => {
  const big = "# t\n" + "- 条目\n".repeat(11)
  const r = evaluate({ binding: B({ budget: { hard: 12 } }), addedText: add(big + "- 再来\n", big), baseForCount: big, diskTplBase: big, removedCount: 0 })
  assert.equal(r.allow, false); assert.equal(r.code, "GATE-E-BUDGET")
})
check("E2 预算内 → 放行", () => {
  const small = "# t\n- 条目\n"
  assert.equal(evaluate({ binding: B({ budget: { hard: 12 } }), addedText: add(small + "- 新\n", small), baseForCount: small, diskTplBase: small }).allow, true)
})
check("E3 一进一出（净增≤0）不受预算限制", () => {
  const big = "# t\n" + "- 条目\n".repeat(11)
  const content = big.replace("- 条目\n", "") + "- 合并后的新条目\n"
  const r = evaluate({ binding: B({ budget: { hard: 12 } }), addedText: add(content, big), baseForCount: big, diskTplBase: big, removedCount: 1 })
  assert.equal(r.allow, true)
})
// —— F. 目标匹配与 patch（核外契约不变） ——
check("F1 绝对路径整串/altKeys 命中", () => {
  const bindings = [{ key: "d:/ws/文档/a.md", altKeys: ["d:/real/a.md"], enabled: true, id: "1" }]
  assert.equal(findTarget("D:\\WS\\文档\\A.md", bindings), bindings[0])
  assert.equal(findTarget("d:/real/a.md", bindings), bindings[0])
  assert.equal(findTarget("d:/elsewhere/a.md", bindings), null)
})
check("F2 相对路径后缀命中", () => {
  const bindings = [{ key: "d:/ws/文档/a.md", enabled: true, id: "1" }, { key: "d:/ws2/其他/a.md", enabled: true, id: "2" }]
  assert.equal(findTarget("文档/a.md", bindings), bindings[0])
})
check("F3 停用绑定不命中", () => {
  assert.equal(findTarget("d:/ws/a.md", [{ key: "d:/ws/a.md", enabled: false, id: "1" }]), null)
})
check("F4 apply_patch 只抽 + 行", () => {
  const patch = "*** Begin Patch\n*** Update File: 文档/a.md\n@@\n-旧行\n+## 新节\n 上下文行\n+理由: 修\n*** End Patch"
  const segs = parsePatch(patch)
  assert.equal(segs.length, 1); assert.equal(segs[0].file, "文档/a.md")
  assert.ok(segs[0].text.includes("## 新节")); assert.ok(!segs[0].text.includes("上下文行"))
  assert.equal(countStructural(segs[0].text), 1)
})

// —— G. 结构签名与话术 ——
check("G1 句式完全不同的同标记行 → 同签名", () => {
  assert.equal(structSig("- 短"), structSig("- **很长的引导词**：含 (括号)、`代码`，还有多个词段 拼在一起。"))
})
check("G2 标题深度与表列数参与签名", () => {
  assert.notEqual(structSig("## 甲"), structSig("### 甲"))
  assert.notEqual(structSig("| a | b |"), structSig("| a | b | c |"))
})
check("G3 raggedBlocks 对规整表返回空", () => {
  assert.deepEqual(raggedBlocks("| 甲 | 乙 |\n|---|---|\n| 1 | 2 |\n"), [])
})
check("G4 拒绝消息带错误码·文档名·新口径声明", () => {
  const r = evaluate({ binding: B({ mode: "followDoc", rel: "E:/kb/知识.md" }), addedText: "# 再现\n", baseForCount: "# 库\n", diskTplBase: "# 库\n" })
  assert.ok(r.msg.includes("GATE-E-HEADING-DEPTH") && r.msg.includes("E:/kb/知识.md"))
  const r2 = evaluate({ binding: B({ mode: "followDoc" }), addedText: "| a | b \n", baseForCount: "", diskTplBase: "" })
  assert.ok(r2.msg.includes("零歧义"))
})
check("G5 退役的 shape 仍可调用（兼容旧 learned 数据）", () => {
  assert.equal(typeof shape("- 甲: 乙"), "string")
})

// —— H. via 教学 ——
check("H1 违规消息不再出现理由行教学", () => {
  const r = evaluate({ binding: B({ requireRationale: true, mode: "followDoc" }), addedText: "##### 过深\n", baseForCount: "", diskTplBase: "", via: "apply_patch" })
  assert.equal(r.code, "GATE-E-HEADING-DEPTH"); assert.ok(!r.msg.includes("理由"))
})
check("H2 普通 write 拒绝不带补丁提示", () => {
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: "##### 深\n", baseForCount: "# 库\n", diskTplBase: "# 库\n" })
  assert.ok(r.msg && !r.msg.includes("apply_patch"))
})
check("H3 列数不齐的拒绝给出改法", () => {
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: "| 甲 | 乙 |\n|---|---|\n| 一格 |\n", baseForCount: "", diskTplBase: "" })
  assert.ok(r.msg.includes("统一") || r.msg.includes("空一行"))
})

// —— I. 1.4.2 删除侧账目（只记不拦） ——
check("I1 countHeadings 只数标题行", () => {
  assert.equal(countHeadings("# 库\n## 节\n- 条目\n| a | b |\n正文\n"), 2)
})
check("I2 parsePatch 带出删除的标题数", () => {
  const segs = parsePatch("*** Begin Patch\n*** Update File: 文档/a.md\n@@\n-## 旧节\n-正文\n-| 甲 | 乙 |\n+## 新节\n*** End Patch")
  assert.equal(segs[0].removedHeads, 1); assert.equal(segs[0].removed, 2)
})
check("I3 净删两个标题 → 放行并记 STRUCT-LOSS", () => {
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: "", baseForCount: "", diskTplBase: "", learned: [], removedCount: 5, removedHeadings: 2 })
  assert.equal(r.allow, true); assert.ok(hasNote(r, "GATE-W-STRUCT-LOSS"))
})
check("I4 单节改写 → 不惊动删除清单", () => {
  const disk = "# 库\n## 节\n- 既有条目\n"
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: add(disk + "\n- 新增一条\n", disk), baseForCount: disk, diskTplBase: disk, learned: ["L0-"], removedCount: 1, removedHeadings: 1 })
  assert.equal(r.allow, true); assert.ok(!(r.notes || []).some((n) => n.code === "GATE-W-STRUCT-LOSS"))
})
check("I5 无标题净损但掉 8 结构行 → 记 STRUCT-LOSS", () => {
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: "", baseForCount: "", diskTplBase: "", learned: [], removedCount: 8, removedHeadings: 0 })
  assert.ok(hasNote(r, "GATE-W-STRUCT-LOSS"))
})
check("I6 custom 模式同样记删除账（叠加而非替代）", () => {
  const r = evaluate({ binding: B({ mode: "custom", spec: { patterns: ["^.*$"] } }), addedText: "", baseForCount: "", diskTplBase: "", learned: [], removedCount: 0, removedHeadings: 3 })
  assert.equal(r.allow, true); assert.ok(hasNote(r, "GATE-W-STRUCT-LOSS"))
})
check("I7 h5 新增仍走硬拒而非深度清单", () => {
  const disk = "# 库\n## 节\n#### 深\n"
  const r = evaluate({ binding: B({ mode: "followDoc" }), addedText: "##### 又深\n", baseForCount: disk, diskTplBase: disk, learned: [] })
  assert.equal(r.allow, false); assert.equal(r.code, "GATE-E-HEADING-DEPTH")
})
check("I8 深度清单仅在文档未达 h4 时可见", () => {
  const shallow = "# 库\n## 节\n", deep = "# 库\n#### 节\n"
  const a = evaluate({ binding: B({ mode: "followDoc" }), addedText: "#### 跳到四级\n", baseForCount: shallow, diskTplBase: shallow, learned: [] })
  const b = evaluate({ binding: B({ mode: "followDoc" }), addedText: "#### 又一个四级\n", baseForCount: deep, diskTplBase: deep, learned: [] })
  assert.ok(hasNote(a, "GATE-W-DEPTH-JUMP")); assert.ok(!(b.notes || []).some((n) => n.code === "GATE-W-DEPTH-JUMP"))
})

console.log("== " + pass + " 过 / " + fail + " 败 ==")
process.exit(fail ? 1 : 0)
