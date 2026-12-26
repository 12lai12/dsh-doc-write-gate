# doc-write-gate v1.0 设计草案（未定稿）

> 【本稿为 1.0 设计史，保留不删】1.4 起判据已换核：句式指纹拒绝退役、理由行不再强制、格式来源三态塌为「默认结构闸＋可选 spec 白名单」（builtin 因与默认判据完全同一已删除）。现行口径见 `dsh-doc-write-gate-项目档案.md` 与 README。

## 定位
通用文本维护写入闸：给「跨会话长期维护的文本」上格式契约。当前模型没有真正的跨会话内化记忆与工作区自规性，长文本靠会话直写就会沉积流水账；本插件把写入协议变成硬约束。判定者是宿主拦截件，改错的是写入模型本身：写错即拒，拒绝消息给出改法。
判据是文本寿命，不是模型强弱。退役信号：会话直写长寿文本的场景消失（记忆系统接管维护）。

## 三条设计公理
1. 骨架八股，血肉自由——只约束结构性行（标题/列表/表格），普通正文不判。
2. 闸管协议，不管成色——格式契约闸判；理由写得好不好留给归并通读（人或未来的记忆系统）。
3. 闸的 bug 永不变成用户的写入阻塞——内部异常一律放行+标错，绝不拦正常写入。

## 数据模型：跨工作区绑定
- 绑定项 binding = { id, absPath, label?, mode: builtin|followDoc|custom, spec?(custom 模式内联), budget?, enabled }
- 持久化：dsh-settings 命名空间 'doc-write-gate'（跨工作区、跨重启；具体接口待 research-bridge 结论）；bundle config 只留兜底。
- 面板内按文件名搜索候选（宿主提供搜索路由，限定文本扩展名，深度受限，跳过 node_modules/.git/点目录），点选即绑定。
- 路径校验：绑定时读盘验文件存在；文件消失时该绑定降级为观察态（红点），不炸闸。

## 格式来源三态（每份文档独立选择）
- builtin：插件内置规范模板（知识文档宪章标准版：理由行必附、结构行形态白名单、新小节须声明归属章节、可选一进一出预算）。由现有三份文档规则提炼，但更正式、文档专属话术不进代码。
- followDoc（默认）：沿用既有文档格式——闸归纳盘上已有结构行生成模板（日期/数字/引词归一化），净新增结构行须与本文格式连续；确属新格式时，带「理由:新格式声明」放行并学进模板（学习式接纳，声明留痕）。
- custom：用户自带 spec（面板有校验按钮，解析错误即时红显并指行；spec 解析失败该文档降为「仅理由行」并标红，不放行不管）。
- 防篡改：三态下 spec 块本身的任何改动（含纯删改写）都强制理由行——这是 Δ≤0 放行的唯一例外。

## 拒绝消息（面向模型的产品正文）
错误码 + 违规行号 + 本次该怎么改，例：
- GATE-E-NO-REASON：净新增 N 个结构行无理由 → 指格式。
- GATE-E-STYLE-DRIFT：第 x 行偏离本文格式 → 给出最接近的既有模板。
- GATE-E-BUDGET：超预算 → 要求同提交内先归并等量结构行。
- GATE-E-SPEC-TAMPER：改宪章未带理由。
- GATE-E-BAD-SPEC：spec 解析失败（附行号）。

## 判定引擎（纯函数核，直接继承 v0.2.0）
- 拦截 write / edit / apply_patch（patch 取 + 行的结构行计数）。
- Δ = 提交文本 − 磁盘文本；读盘失败从严。Δ≤0 放行（归并永远不受阻）。
- pwsh/computer 维持声明性盲区，写进 README「边界」。
- guard 注册：官方契约已证实单调拒绝不可逆（dsh-tools README）；disposer 接法按 testkit 先例。

## 状态与自检
- doc_gate_status 工具（defineTool）：挂载版本、绑定清单与各自状态、当日判定/拒绝计数、干跑一案。面板仪表同源。
- 心跳文件降为可选高级项（默认关）。
- scripts/selfcheck.mjs（静态断言）+ tests/run-tests.mjs（判定引擎单测：六案+防篡改+三态+归纳）+ GitHub Actions。

## 工程与发布
- 包名不换 dsh-doc-write-gate，版本直升 1.0.0。
- engines.dsh 给区间；compatibility.dshReleases 表；dsh.client={platform:'web', immediately:true, inject:[ui-plugin-manager…]}。
- 零运行时依赖（JS-YAML 若需解析 custom spec，改内置迷你解析或 JSON；倾向 JSON block 零依赖）。
- README 双语（中文主、English 全量镜像）；locale zh/en 面板文案；LICENSE MIT；icon.svg。
- UI 严格官方风格：原生 DOM + Shadow DOM + --dsh-* token 回退（bulk-session-delete 同法）。
- 完成标准：本机重挂实弹验收，用户实际使用感受过关后才发 GitHub。

## 待定
- 宿主搜索路由能拿到哪些工作区（ctx 服务名待 research-bridge 回示）。
- custom spec 用 JSON block 还是 YAML。