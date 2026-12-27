// 挂载层复验（1.4.2 加入，验收口径第 6 件）：在 mock ctx 上跑真 guard，验两形态宿主——
// ① workspaceRegistry 在场却返空（本机实况，走 refRoots 的绑定祖先兜底）② 根清单指向别处。
// 断言面：A 大写盘符悬空/B 相对路径悬空须记 GATE-W-DEAD-REF；C 存在路径不误报；D 净删三节、
// G 只掉 8 列表行、H patch 删两节须记 GATE-W-STRUCT-LOSS；E 单节改写不记新条；F 三类硬拒无回归。
// 跑法：node scripts/gate-verify.mjs（临时目录自产自清）。
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import os from 'node:os'
// pathToFileURL 已不需要（改相对 URL 取源码）
const leaks = []
process.on('unhandledRejection', (r) => leaks.push(String(r && r.message || r)))
const PLUGIN = new URL('../index.js', import.meta.url).href // 相对取源码，跨机可跑（scripts/ 不随包分发）
function mkCtx(regList) {
  const captured = { guard: null, tools: [] }
  const ctx = {
    logger: { info(){}, warn(){}, error(){} }, fiber: {},
    tools: { register(t){ captured.tools.push(t); return () => {} }, guard(fn){ captured.guard = fn; return () => {} } },
    settings: { describe(){ return [] }, mutate(){ throw new Error('no config') }, configure(){} },
    workspaceRegistry: { list(){ return regList } },
    webServer: { register(){ return () => {} } },
    inject(deps, cb) { cb({ fiber: ctx.fiber, tools: ctx.tools, webServer: ctx.webServer, settings: ctx.settings, workspaceRegistry: ctx.workspaceRegistry, effect: (fn) => fn(), get: (n) => ctx[n] }); return () => {} }
  }
  ctx.get = (n) => ctx[n]
  return { ctx, captured }
}
const out = []
async function run(regList, tag) {
  const tmp = join(os.tmpdir(), 'dg-verify-' + tag + '-' + Date.now())
  const fakeHome = join(tmp, 'home'); const storeDir = join(fakeHome, 'store')
  const ws = join(tmp, 'ws'); mkdirSync(join(ws, '文档'), { recursive: true }); mkdirSync(join(ws, '工具'), { recursive: true })
  const docPath = join(ws, '文档', '知识.md').replace(/[\\/]+/g, '/')
  const DOC = '# 知识\n\n## 一、节\n正文\n\n## 二、节\n正文\n\n## 三、节\n正文\n\n| 甲 | 乙 |\n|---|---|\n| 1 | 2 |\n'
  writeFileSync(docPath, DOC, 'utf8')
  writeFileSync((join(ws, '工具', '存在.sh')).replace(/[\\/]+/g,'/'), 'echo 1', 'utf8')
  const { ctx, captured } = mkCtx(regList)
  const mod = await import(PLUGIN)
  mod.apply(ctx, { storeDir, bindings: [{ id: 'k1', path: docPath, mode: 'followDoc', enabled: true }] })
  await new Promise(r => setTimeout(r, 60))
  const guard = captured.guard
  const store = join(storeDir, 'store.json')
  const codes = async () => { await new Promise(r => setTimeout(r, 110)); try { const s = JSON.parse(readFileSync(store, 'utf8')); return ((s.findings || {}).k1 || []).map(f => f.code + (f.sig || f.ref || '')).join(' , ') || '（空）' } catch (e) { return 'ERR ' + e.message } }
  out.push('=== ' + tag + ' ===')
  guard({ name: 'edit', arguments: { file_path: docPath, old_string: '## 一、节\n正文', new_string: '## 一、节\n- 大写盘符指针：`' + docPath.replace(/知识\.md$/, '没有这个文件.md') + '`\n正文' } })
  out.push('A 大写盘符悬空（旧版漏报） ⟶ ' + await codes())
  writeFileSync(docPath, DOC, 'utf8')
  guard({ name: 'edit', arguments: { file_path: docPath, old_string: '## 二、节\n正文', new_string: '## 二、节\n- 相对指针：`文档/根本没有.md`\n正文' } })
  out.push('B 相对路径悬空（旧版漏报） ⟶ ' + await codes())
  writeFileSync(docPath, DOC, 'utf8')
  guard({ name: 'edit', arguments: { file_path: docPath, old_string: '## 三、节\n正文', new_string: '## 三、节\n- 有效指针：`' + docPath.replace(/文档\/知识\.md$/, '工具/存在.sh') + '`\n正文' } })
  out.push('C 路径真实存在（须不误报） ⟶ ' + await codes())
  writeFileSync(docPath, DOC, 'utf8')
  guard({ name: 'write', arguments: { file_path: docPath, content: '# 知识\n\n## 一、节\n正文\n' } })
  out.push('D 净删三节（丢尾事故） ⟶ ' + await codes())
  writeFileSync(docPath, DOC, 'utf8')
  guard({ name: 'edit', arguments: { file_path: docPath, old_string: '## 二、节\n正文', new_string: '## 二、改名节\n正文2' } })
  out.push('E 单节改写（须不记新条） ⟶ ' + await codes())
  // G 无标题净损（只掉列表行）：rmH=0 但 rmS≥8 亦须入清单
  const many = '# 知识\n\n## 一、节\n' + Array.from({length: 10}, (_, i) => '- 条目' + i).join('\n') + '\n'
  writeFileSync(docPath, many, 'utf8')
  guard({ name: 'write', arguments: { file_path: docPath, content: '# 知识\n\n## 一、节\n- 条目0\n- 条目1\n' } })
  out.push('G 净删8列表行无标题 → 应记 STRUCT-LOSS ⟶ ' + await codes())
  // H apply_patch 删两节 → 应记 STRUCT-LOSS
  writeFileSync(docPath, DOC, 'utf8')
  guard({ name: 'apply_patch', arguments: { input: '*** Begin Patch\n*** Update File: ' + docPath + '\n@@\n-## 二、节\n-正文\n-## 三、节\n-正文\n*** End Patch' } })
  out.push('H patch 删两节 → 应记 STRUCT-LOSS ⟶ ' + await codes())
  writeFileSync(docPath, DOC, 'utf8')
  // I edit 提交表格行的部分片段（只给前 4 列）：合并口径下须与既有 5 列表同数，不误记 TABLE-COLS
  writeFileSync(docPath, DOC, 'utf8')
  const bi = (await codes()).split(' , ').length
  guard({ name: 'edit', arguments: { file_path: docPath, old_string: '| 甲 | 乙 |\n|---|---|\n| 1 | 2 |', new_string: '| 甲 | 乙 |\n|---|---|\n| 1x | 2y |' } })
  out.push('I edit 表格片段（旧版误记 T2） ⟶ ' + ((await codes()).split(' , ').length > bi ? '误报仍在' : '不误报（口径已合并）'))
  // J edit 一次删掉两个标题（old 含两节、new 只留一节）→ 合并口径须记 STRUCT-LOSS
  writeFileSync(docPath, DOC, 'utf8')
  guard({ name: 'edit', arguments: { file_path: docPath, old_string: '## 一、节\n正文\n\n## 二、节\n正文\n\n## 三、节\n正文', new_string: '## 一、节\n正文（三节并一）' } })
  out.push('J edit 并三节为一 → 应记 STRUCT-LOSS ⟶ ' + ((await codes()).includes('GATE-W-STRUCT-LOSS') ? '已记' : '漏记'))
  writeFileSync(docPath, DOC, 'utf8')
  writeFileSync(docPath, DOC, 'utf8')
  const d1 = guard({ name: 'edit', arguments: { file_path: docPath, old_string: '# 知识', new_string: '# 知识\n# 又一个一级标题' } })
  const d2 = guard({ name: 'edit', arguments: { file_path: docPath, old_string: '| 1 | 2 |', new_string: '| 1 | 2' } })
  const d3 = guard({ name: 'edit', arguments: { file_path: docPath, old_string: '## 一、节', new_string: '## 一、节\n\n| 未收口 | 两格' } })
  out.push('F 硬拒回归 ⟶ ' + (String(d1).includes('GATE-E-HEADING-DEPTH') ? 'h1拒 ' : 'h1漏 ') + (String(d2).includes('GATE-E-TABLE-SHAPE') ? '未收口拒 ' : '未收口漏 ') + (String(d3).includes('GATE-E-TABLE') ? '坏表拒' : '坏表漏'))
}
await run([], '根清单为空（本机实况·走祖先兜底）')
await run([{ id: 'w', path: join(os.tmpdir(), 'unused') }], '根清单在场但指向别处（须仍能判死）')
out.push('浮空 promise ⟶ ' + (leaks.length ? 'LEAK ' + leaks.join(',') : '无'))
console.log(out.join('\n'))