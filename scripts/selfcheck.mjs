// doc-write-gate 发布前静态自检：node scripts/selfcheck.mjs，全绿打 OK
import { readFileSync, existsSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import assert from "node:assert/strict"
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
const host = readFileSync(join(root, "index.js"), "utf8")
const client = readFileSync(join(root, "client.js"), "utf8")
const judge = readFileSync(join(root, "lib/judge.js"), "utf8")
const patchSrc = readFileSync(join(root, "cordis.patch.yml"), "utf8")

// 1. package.json 形状
assert.equal(pkg.type, "module", "type:module")
assert.ok(pkg.dsh?.bundle?.patch, "dsh.bundle.patch")
assert.equal(pkg.dsh.client.platform, "web", "client.platform")
assert.ok(pkg.dsh.client.inject.includes("@deepseek-ai/dsh-client-ui-sidebar"), "client inject sidebar")
assert.ok(pkg.dsh.client.inject.includes("@deepseek-ai/dsh-client-ui-plugin-manager"), "client inject plugin-manager")
assert.ok(!pkg.dependencies || !Object.keys(pkg.dependencies).length, "运行时零依赖")
assert.ok(pkg.keywords.includes("dsh-plugin"), "keywords 含 dsh-plugin")
assert.ok(/engines/.test(JSON.stringify(pkg)), "engines 声明")
for (const f of ["index.js", "client.js", "lib/judge.js", "cordis.patch.yml", "README.md", "README.zh.md", "LICENSE", "icon.svg"]) assert.ok(pkg.files.includes(f) || pkg.files.some((x) => f.startsWith(x.replace(/\/$/, ""))), "files 覆盖 " + f)
for (const f of ["README.md", "README.zh.md", "icon.svg", "LICENSE"]) assert.ok(existsSync(join(root, f)), "存在 " + f)

// 2. host：无裸 import（只许 node: 与相对 ./），inject 字符串数组，导出三件套
const hostImports = [...host.matchAll(/^import\s[^\n]*?from\s+"([^"]+)"/gm)].map((m) => m[1])
assert.ok(hostImports.every((i) => i.startsWith("node:") || i.startsWith("./")), "host 无裸 import")
assert.ok(/export const inject = \[[^\]]*\]/.test(host), "inject 是数组字面量")
assert.ok(/export const name = "doc-write-gate"/.test(host), "name 导出")
assert.ok(host.includes("ctx.tools.guard"), "guard 挂载")
assert.ok(host.includes("doc_gate_status"), "状态工具")
assert.ok(host.includes("doc_gate_bind"), "绑定工具")
assert.ok(host.includes("runSelfTest"), "链路自检函数")
assert.ok(readFileSync(join(root, "README.zh.md"), "utf8").includes("回访协议"), "zh README 有回访协议")
assert.ok(readFileSync(join(root, "README.md"), "utf8").includes("Revisit Protocol"), "en README 有 revisit")
assert.ok(host.includes("同一文档最多问两次"), "回访协议与询问上限在描述里")
assert.ok(host.includes("闸是维护闸，不是出生证"), "新文档不预绑的门槛在码里")
assert.ok(host.includes("模型可增绑，不可解绑"), "信任边界在描述里")
assert.ok(host.includes('/api/doc-write-gate'), "路由前缀")
assert.ok(!host.includes("文档/写入闸所管"), "零工作区硬编码话术")
assert.ok(!/heartbeatPath.*必须/.test(host), "心跳为可选")
assert.ok(host.includes("export const Config"), "Config 导出存在（可为 undefined 降级）")
assert.ok(host.includes("catch { z = null }"), "schemastery 守卫式导入")
assert.ok(!/[^t]\n\s+s\.mutate\(/.test(host) && host.includes("await Promise.resolve(s.mutate"), "mutate 必须 await（防浮空 promise 打挂宿主）")
assert.ok(!/persist\(\)\s*[^c)]/.test(host.replace(/await persist\(\)/g, "OK")) || host.includes("persistSafe"), "persist 调用点全接住")
assert.ok(host.includes("storeDir"), "文件通道目录可配（测试不污染真实 home）")
assert.ok(host.includes("export function _evaluate"), "check-all 兼容垫片在位（C入口/F闸 契约）")
assert.ok(host.includes("cur.guardApi === \"ok\""), "心跳先读后写（常态 ok 零 I/O）")
assert.ok(host.includes('createRequire(import.meta.url)("./package.json")'), "版本单一来源：从 package.json 派生")
assert.ok(host.includes('const VERSION = PKG_VERSION || "' + pkg.version + '"'), "兜底字面量与包版本一致（升版本两处同步）")
assert.ok(host.includes("询问位不为程序路径而占"), "asked/declined 校验扩展名")
assert.ok(host.includes("先写后问"), "asked/declined 校验文件在盘")
assert.ok(!judge.includes("GATE-E-NO-REASON") && !judge.includes("requireRationale"), "防回潮：理由行强制已随内置规范一并删除")
assert.ok(judge.includes('binding.mode === "custom" ? "custom" : "followDoc"'), "防回潮：模式两态，builtin 不得复活")
assert.ok(judge.indexOf("两种模式一律先过") < judge.indexOf('if (mode === "custom")'), "防回潮：custom 走叠加——机械检查在白名单之前")
assert.ok(host.includes('watch: z.dict'), "观察态进 Config（settings 通道可持久）")
assert.ok(host.includes("function rulesOf"), "快照带验收口径摘要")
assert.ok(host.includes("function mutedList"), "停问档案可回看")
assert.ok(client.includes("mutedTitle"), "面板有已停问卡")

// 3. client：ModuleLoader id、require 白名单、rowConfigKey、label 函数
assert.ok(client.includes('id: "dsh-doc-write-gate"'), "ModuleLoader id")
const requires = [...client.matchAll(/require\("([^"]+)"\)/g)].map((m) => m[1])
assert.ok(requires.every((r) => r === "react"), "require 白名单仅 react")
assert.ok(client.includes("dsh-doc-write-gate#doc-write-gate"), "rowConfigKey")
assert.ok(client.includes("sidebar.panellist"), "左栏面板槽")
assert.ok(client.includes("plugins.row.config"), "插件页槽")
assert.ok(client.includes('name: "main"'), "main 整页槽")
assert.ok(client.includes("DocGateIcon))"), "panellist 只挂图标入口，整页在 main 槽")
const locZh = JSON.parse(readFileSync(join(root, "locale/zh.json"), "utf8"))
const locEn = JSON.parse(readFileSync(join(root, "locale/en.json"), "utf8"))
assert.equal(locZh.meta.detail, "README.zh.md", "zh meta.detail 官方声明")
assert.equal(locEn.meta.detail, "README.md", "en meta.detail 官方声明")

// 4. patch 形状与 rowConfigKey 一致性
assert.ok(/- insert:/.test(patchSrc), "insert 包装")
assert.ok(/id: doc-write-gate/.test(patchSrc), "行 id")
assert.ok(/name: 'dsh-doc-write-gate'/.test(patchSrc), "name=包名")
;(() => { const ks = [...patchSrc.matchAll(/^\s{8}(\w+):/gm)].map((m) => m[1]); const dup = ks.filter((k, i) => ks.indexOf(k) !== i); assert.deepEqual(dup, [], "patch config 层禁止重复键（YAML 重复键=整包解析失败=不挂载，2026-12-24 实案）") })()
assert.ok(client.includes("dsh-doc-write-gate#doc-write-gate"), "key=包名#行id")

// 5. 两端契约：client fetch 的每个路由 host 都注册
for (const seg of ["describe", "search", "validate", "mutate", "note", "selftest"]) {
  assert.ok(host.includes('"' + seg + '"'), "host 路由 " + seg)
  assert.ok(client.includes('post("' + seg + '"'), "client 调用 " + seg)
}
console.log("OK")
