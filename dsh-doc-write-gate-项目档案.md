# dsh-doc-write-gate · 项目档案

> 本插件的项目账本：定位与宪章、副本花名册、版本流水、架构地图、验收口径、已知边界、发布状态、推广台账与未结事项。落位依据 `file-storage`（项目归属材料带 `dsh-doc-write-gate-` 前缀，住插件目录内）。跨插件通用的机制与环境事实不在本档，见 `文档\写入闸所管\插件开发环境手册.md`；发布流程本身见 `文档\写入闸所管\插件发布手册.md`。
> 2026-12-24 合并：原同目录并行的《项目档案-守文之闸.md》（独有内容为定位宪章、架构地图、验收口径、已知边界四节）并入本档后删除，本档为唯一正主。命名取意「守文之闸」＝守护长文之闸，保留作别名。

## 定位

- 通用文本维护写入闸：为**跨会话长期维护的文本文档**上格式契约——`write`／`edit`／`apply_patch` 管道内拦截，只判结构性行（标题／列表项／表格行），写错即拒，拒绝消息给出改法。判据是文档寿命而非模型强弱。
- 四条公理（1.4 换核后）：① **骨架八股、血肉自由**——只判结构性行，正文一字不管；② **拒绝权只留给零歧义的机械违规**——标题越界、表格未收口、同表列数不齐、custom 白名单外、超硬预算这五类可当场拒；风格差异与账实悬空**从不作为拒绝依据**，一律累积成 findings 清单；③ **闸为清洗服务**——文档的全局劣化（该并该删该搬）写入那一刻判不了，闸只负责别把结构写散，并在定期淘汰合并前递上一张单子；④ **闸的 bug 永不变成用户写入阻塞**——内部异常一律放行并标红。
- **闸是维护闸，不是出生证**：新文档不预绑、不询问；被反复维护（写≥2 次且有骨架）才进候选，同一文档最多问两次、明确拒绝一次即永久停问（计数持久化）。
- 信任边界：模型可增绑（必附理由）、可记录 asked／declined；解绑、改模式、停用只活在人侧面板。
- 退役判据：会话不再直写长期文本（由具备真记忆的维护系统统一落笔）之日，降级为事后审计或退役。

## 副本花名册（谁是主、谁是稿、谁是产物）

| 位置 | 角色 | 说明 |
|---|---|---|
| `我开发的插件\dsh-doc-write-gate\` | **正式副本＝装配生效＋发布源（主）** | profile `package.json` 以 `dsh-doc-write-gate = link:D:/DeepSeekharness工作区/我开发的插件/dsh-doc-write-gate` 登记；宿主物化为 junction 指向本目录 |
| `我开发的插件\_开发中\dsh-doc-write-gate\` | **开发草稿副本（稿）** | 与正式逐文件同哈希（含本档与设计稿、README 双语、MARKET-COPY）。本插件直接在正式副本改动、改完同步过来 |
| `下载\dsh-doc-write-gate-<ver>.tgz` | **发布产物（包）** | npm pack 等价物（暂存 package/ ＋ bsdtar）；发布后留档，不删 |
| `_dsh\备份\<对象>-<时间戳>.md|.js|.bak` | 被覆盖文件原件备份 | 修改前按安全底线备份；减持按对象血统线保留 2 代 |
| `_dsh\临时\pkg-stage\` | 打包暂存 | 一次性产物，任务结束删除 |
| `~/.dsh/doc-write-gate/store.json` | 运行态（绑定／已学样式／询问计数） | 插件自有区，非源码；面板为唯一放宽入口 |

## 版本流水

| 版本 | 内容 |
|---|---|
| 0.1.0–0.2.0 | 本机土版：三份定制文档硬编码 targets、理由行必附、心跳文件＋工作区 cron 审计、灰度六案手动实弹（机制史见 `文档\写入闸所管\现役插件.md`「一、写入闸」） |
| 1.0.0 | 通用化重写：绑定存插件侧（文档零污染、无文内宪章块）；三态格式来源（builtin／followDoc／custom）；followDoc 形态签名（N／w／W 掩码，换词不破格、换格必对表）；bootstrap 首写定格式；一进一出预算；`apply_patch` 纳入拦截；错误码六枚；status 工具＋面板替代心跳 |
| 1.0.1–1.0.2 | 并行会话升级：持久化双通道（守卫式 import schemastery→Config volatile；`link:` 态失败自动降级自有文件 `~/.dsh/doc-write-gate/store.json`）；零浮空 promise（宿主 unhandledRejection＝fatal）；check-all 断言随动 |
| 1.1.0 | 首次接触协议：`doc_gate_bind` 工具（模型可增绑不可解绑、绑定必附理由、custom 仅面板），协议写进工具 description |
| 1.2.0 | 回访协议（用户定案两条）：新文档不预绑（bind 拒不存在／零结构行）；未绑文本写入计数进 candidates；询问上限机器强制——asked≥2 或 declined≥1 永久停问，计数持久化跨重启；面板候选卡片＋note 路由 |
| 1.2.1–1.2.2 | UI：单搜索框（名字→搜、路径→直绑）、绑定按钮右列对齐、受管清单按三格式分组；搜索跳过 `_dsh`；联想浮层化 |
| 1.2.3 | 浮层「一挪开就消失」修复：贴边无缝＋260ms 延迟收起＋回入／聚焦取消 |
| 1.2.4 | 官方风格重皮：light-dark() 底色、color-mix(currentColor) 细边框与次要文字、标题 weight500、正文 13px／控件 12px／元信息 11px、tabular-nums |
| 1.2.5–1.2.6 | 选中态蓝→黑白反转；行内只留「解绑」单按钮；正常态徽标去绿归中性，红只留给异常 |
| 1.2.7–1.2.9 | 滚动三修：容器开滚动→标题固定＋dg-body 独立滚动区＋8px 细滚动条→去 860px 窄栏全宽 clamp 边距＋受管双列网格 |
| 1.2.10–1.2.11 | 搜索图标 emoji→线框 SVG；位置修进输入框右端内侧；占位文案去省略号 |
| 1.3.0 | 链路自检：面板「自检」按钮→selftest 路由→六案合成用例走真判定函数（零磁盘触碰），补全「运行中≠拦得住」的证明缺口；host-sim 加 D2 段 |
| 1.3.1 | 受管对象收紧为纯文本文档：白名单 md／markdown／mdown／mkd／txt／text／rst／adoc／asciidoc／org；bind 工具、面板 mutate、装载 normBinding 三道同验，历史脏绑定自动丢弃 |
| 1.3.2 | ① 版本单源化——`VERSION` 改由 `package.json` 派生（`createRequire` 兜底字面量），selfcheck 加断言防复发；② bind 的 asked／declined 分支补目标校验（必须存在且是文本文档，程序／幽灵路径不占询问位）；③ 拒绝消息新增 `apply_patch` 的「+ 前缀」提示 |
| 1.4.0 | **判据换核**（2026-12-26，本机实测驱动）：followDoc 的句式指纹判据退役——实测六份受管文档 94 条真实新增里 82 条（87%）需「理由: 新格式」自证才写得进，唯一形态占比 78–99%，判定实际退化为「句式标点撞库」；被拦后模型改往文末追加无标记散文，闸反在制造它想防的流水账。新判据 `structSig`（标记类别／缩进层级／标题深度／表列数）＋`contractOf`（本文契约）＋`raggedBlocks`（同表列数自洽）＋`extractRefs`（路径指针，宁漏不误）。拒绝码收窄为 HEADING-DEPTH／TABLE-SHAPE／**TABLE-COLS（新）**／STYLE-DRIFT（仅 custom，不再给新格式逃生口）／BUDGET／BAD-SPEC；NO-REASON 改为 `requireRationale` 开关（默认关），**不再强制理由行入正文**。新增 `findings` 待清洗清单（GATE-W-NEW-KIND／DEPTH-JUMP／TABLE-COLS／DEAD-REF），持久化第三通道、解绑即清、面板行显示条数；预算判定改「现有＋净增−净删」，parsePatch 随带删除行数；装载时丢弃旧版指纹形态（isSigShape 迁移）。回归 39/39，selfcheck／host-sim（新增 E12 自检真链路断言 11/11）／client-sim 全绿；README 中英＋MARKET-COPY 同步改写；**格式来源三态塌为两态**——builtin 与默认判据 100% 重合（同一套标题／表格检查，差别只在是否记清单），删除该选项，历史 `builtin` 绑定经 normBinding 与 judge 归一自动落默认（零迁移：本机运行态与 patch 种子 11 份全为 followDoc）；面板分组由三改二、模式按钮自动减一；`doc_gate_bind` 的 mode 改可选且模型侧不再询问格式来源；**同批三件一并落地**：① 格式来源三态塌为两态，builtin 因与默认判据 100% 重合而删除，面板「沿用既有格式」更名「结构闸（默认）」，custom 显示为「白名单收紧」；② custom 由「替代」改「叠加」——机械违规检查提到白名单之前，宽 spec 不再解除标题与表格保护（原 224 行提前 return 的分叉修掉，tests 新增 D5 焊住）；③ `requireRationale` 开关与 `GATE-E-NO-REASON` 码删除，`rationaleRe`／`DEFAULT_RATIONALE_KEYS`／绑定字段 `rationaleKeys` 透传一并退役（理由行是你实测证伪的东西，留开关等于给错误假设留后门）。selfcheck 加三条防回潮断言（NO-REASON 不得复活／模式两态／custom 走叠加），回归矩阵 39→40 项，面板自检 11→12 案 |\n| 1.3.3 | 外部测评采纳版（见下节）：观察键按工作区根解析、观察态跨重启、停问痕迹回看、默认理由键序、解绑清 learned 等；回归 28/28＋三仿真全绿；GitHub tag v1.3.3＋资产 30,605B |

## 架构地图

- `index.js`（host）：cordis 三件套 `{name, inject, apply}`；`ctx.tools.guard` 单调拦截（官方契约：拒绝不可翻案，被拒呈为 Error 不终止回合，PTC 内调用同走此链）；`settings`／文件双通道持久化（ns＝patch 行 id＝`doc-write-gate`）；路由与面板三槽注册。
- `lib/judge.js`（判定核）：纯函数零依赖——splitLines／countStructural／addedLines（多重集行差）／findTarget（绝对＋后缀匹配）／parsePatch（含 removed 计数）／**structSig／contractOf／raggedBlocks／extractRefs（1.4 新判据四件套）**／evaluate（两模式共用机械违规前置 → custom 叠加白名单 → followDoc 产 GATE-W 清单）。核的改动必配回归矩阵随动，故新增断言而非删除旧断言：A 基础口径／B 机械违规／C followDoc 契约记账／D custom／E 预算一进一出／F 匹配与 patch／G 签名与话术／H via 教学，共 40 项；D5 专测宽白名单不得解除机械保护。
- `client.js`：`window.__ModuleLoader__` 工厂，require 仅宿主 react；三槽注册——`sidebar.panellist`（图标入口）＋`main`（整页，key＝入口 id 按 `#/panel/<id>` 接通）＋`plugins.row.config`（key＝`dsh-doc-write-gate#doc-write-gate`）。
- 数据流：guard→judgeCall（命中绑定→读盘→evaluate→拒绝返话术／放行学模板）；未命中→watchObserve 计数→candidates；bind／note／mutate→rebuild＋persist。
- 模式两态（1.4 起）：`followDoc`＝默认结构闸（绑定即得）；`custom`＝可选 spec 白名单收紧。未知值与历史 `builtin` 一律归默认。
- 默认理由键表（判定核 `DEFAULT_RATIONALE_KEYS`）：`理由`／`依据`／`原因`／`合并说明`，序＝理由居首（测评 P2-D 采纳）。

## 验收口径（回归五件套）

执行器：捆绑 node（`C:/Users/18038/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/node/bin/node.exe`），或 `ELECTRON_RUN_AS_NODE=1` ＋ 宿主可执行文件（本机无 PATH node）。

1. `tests/run-tests.mjs` —— 判定核矩阵 40 项（A 基础口径含理由行不强制／B 机械违规含 TABLE-COLS／C followDoc 契约与清单记账／D custom 白名单叠加含 D5／E 预算一进一出／F 匹配与 patch／G 签名与话术／H via 教学）；
2. `scripts/selfcheck.mjs` —— 静态断言（manifest 形状／无裸 import／inject 数组／两端路由契约／README 锚点／版本单源／防回潮：panellist 只挂图标、main 槽存在、出生证门槛、最多问两次、NO-REASON 不得复活、模式两态、custom 走叠加）；
3. `scripts/client-sim.mjs` —— vm 仿真跑 client 工厂（ModuleLoader id、双槽注册、rowConfigKey、label 函数式）；
4. `scripts/host-sim.mjs` —— mock ctx 真跑 apply ＋ guard 全链（A 装配／B 早退与盲区／C patch／D 围栏与降级落盘／D2 自检六案／E 回访协议七案）；
5. 重启后人工点验：面板徽标、搜索联想、受管分组应为两态（结构闸／白名单收紧）、自检按钮 **12/12**（host-sim E12 已在真链路上断言案数与全过）；再验「真实新增不再被拦」——对受管文档新开一个小节、往既有表补一行、写一条带各种标点的长 bullet，三笔都应一次过；然后 `doc_gate_status` 看 findings 是否收到新形态与悬空路径。

## 已知边界

- 盲区：`pwsh`／终端重定向／外部编辑器不经工具管道，拦不住（README 公开口径）；受管文档须保持经 write／edit／apply_patch 写入。**这是明示的设计取舍**——协议闸非文件锁，防无意劣化不防刻意拆除，合法出口（净删除／降级／重排）刻意留开。
- 判定／拒绝计数只存内存（重启清零），它是「本次运行」仪表；绑定、已学样式、询问计数走持久化通道。
- 相对路径按后缀最长匹配命中绑定，同名文件多工作区并存时取先绑者；重要文档用绝对路径。
- `link:` 联接挂载态下 schemastery 解析失败→自动走文件通道（`configCapable:false` 属预期，不是故障）。
- 已记形态与待清洗清单存插件侧（settings／store.json），不写入用户文档；解绑即清。1.3.x 遗留的句式指纹长串在 1.4 装载时被 isSigShape 过滤丢弃，等价于「已记形态从零开始」——本文第一次用到的标记类别会再提示一次，属预期。
- 面板改绑定、改文件路径后**须完全重启 DSH**：运行态只在装载时读一次存储。

## 外部测评采纳（2026-12-24，v1.3.2 测评 → v1.3.3）

- 原件：`文档\插件评测\dsh-doc-write-gate-外部测评报告-20261224.md`（知微 lead，Lenovo 机 npm 安装态）。矩阵 22 项全对，结论：判没问题，问题在**发现层**。
- 已修（全部源码逐行证实为真）：P1-A 观察键只认绝对路径→按 workspaceRegistry 根解析；P1-B 观察态重启归零→跨门槛即 persist、装载回灌；P1-C 停问无痕→snapshot.muted＋面板回看卡；P2-D 默认理由键提示「合并说明」打头→改「理由」居首（四键兼容不变）；P2-F 解绑不清 learned→rebuild 收敛。
- 声明修正（用户拍板）：README 中英＋MARKET-COPY 把「pwsh 可绕过」从中性边界改写为**明示设计取舍**（口径同「已知边界」）。
- 有据不改：P2-E rationaleKeys 替换语义（保持，rules 摘要可见化）；P2-G 读盘失败降 bootstrap（先上 stats.unreadable 计数，模板快照入绑定列为后续）；P3-J 大文档线性成本（测评实测毫秒级，留档不改）。
- 测评者自撤回两条旧结论（判定基线滞后／绕过是缺陷），与本档案口径一致。

## 发布状态

- GitHub：已建 `github.com/12lai12/dsh-doc-write-gate`——main 首推 `af1e4d0`（20 文件）；release `v1.3.2`（id 495915991）挂资产 `dsh-doc-write-gate-1.3.2.tgz`（28,663B）；tag `v1.3.3` 挂资产 30,605B。
- npm：已发布（2026-12-24）——因 npmjs 直连不稳改走 REST 三段式 PUT（不通期两次 PUT 悬置→带 `_id`／`readme` 的 PUT 返回 `success:true`→registry 生成 `0.0.0-stage` 占位＝已提交评审→数分钟后放行，`dist-tags.latest=1.3.2`）。踩坑四条已并入 `插件发布手册.md`（缺 `_id` 报 400、granular token 不能 unpublish、staged 期重发得 E409、tarball 边缘传播延迟）。
- dsh-market：收录 PR **awesome-dsh-plugin/awesome-dsh-plugin#26157**（fork 分支 `add-doc-write-gate`，条目 commit d100059，category＝docs，含 guard／路由披露）。Discover 长描述取 `MARKET-COPY.md`。
- 本机装载闭环：源码与安装副本同哈希、声明 1.3.3＝运行 1.3.3（2026-12-24 21:0x 重启后 `doc_gate_status` 现值，通道 file、五份绑定 exists 全 true、候选空、guardApi=ok）——发布验收的最后一步已完成。

## 全量测试结论（2026-12-24 活体＋静态）

- 静态：单元 24/24（1.3.1 源码）、selfcheck／host-sim／client-sim 全绿。
- 活体（挂载 1.3.0 期间）：候选／回访上限／出生证／拒绝矩阵／学习回环／apply_patch／统计／持久化全对；真实受管文档违规写被拒且零改动。
- 已修的不符项：改写措辞、asked 校验、apply_patch 教学、版本漂移。如实保留的边界：管道外直改不覆盖（README 已声明）；面板死绑定标记已有（`client.js` 的 gone 徽章），非缺陷。

## 收录推广台账（2026-12-24，三插件联合）

- kejixiaoliang/awesome-dsh-plugins：**PR #336**（tools／context-memory／skills 三行＋en.json 描述）
- walkinglabs/awesome-deepseek-harness-plugins：**PR #184**（双语 README 三条目，含兼容声明）
- awesome-deepseekharness/awesome-deepseek-harness：**PR #288**（双语表格行，按 PR 模板填写）
- cccakeee/awesome-dsh-plugins：**Issue #114**（fork 名与 kejix 仓冲突无法开 PR，按 #20 先例给全量 CSV＋分类页行）
- awesome-dsh-plugin/awesome-dsh-plugin：write-gate **PR #26157** 待年龄门；bsd 与 doc-work 条目早已在库
- deepseek-ai/deepseek-harness Discussions #215：已跟帖（discussioncomment-20692908）
- GitHub topics：三仓全挂 `dsh-plugin`＋细分标签；404 商店（dsh.deepseek404.com）等自动聚合抓取
- cordis.run/submit：三单全部提交（账号 12lai12 已登录，人工评审队列，邮件通知）。提交 ID——write-gate `MHo34bNBF8kpXoSd3zCeX`、bsd `066YpQShLnpdMBpLzYt1w`、doc-work `Y8MfsNV8Ftx00MyKAGe-d`；描述字段全英文，超 800 字会被拦（曾裁至 791 过）
- dsh.so/submit：三单全部提交（该站检查器免登录直提）。write-gate 与 bsd 格式验证＋安全扫描全绿；doc-work 报「未找到许可证」——GitHub main 上 LICENSE 实存，系 npm tarball 的 `files` 白名单未含 LICENSE；若被拒再议补发版本

## 未结事项

- **1.4.0 待办（本任务新增，2026-12-26）**：① 运行态仍是 1.3.3 旧核——**必须完全重启 DSH** 才按 1.4 判定（面板与装载只在启动时读一次存储），重启后按验收口径第 5 条点验；② 六份受管文档正文里 1.0–1.3 期间被强制写入的 **26 条「理由:」行**（环境说明／更新维护手册／插件开发环境手册／插件发布手册／现役插件／doc-work-本机口径）不会自动清除，等下一次定期清洗时一并处理——新核不再要求理由行，留着反而是最该被淘汰的那类元话语；③ 发布链未动：npm latest 仍是 1.3.2、GitHub tag 到 v1.3.3、dsh-market 条目描述为旧口径，是否发 1.4.0 待用户拍板（MARKET-COPY 已按新口径重写，发包时直接取用）；④ `audit.mjs` 与 check-all 若含「无理由新增被拒」类断言，需按 1.4 口径随动（本次未扫工作区级测试器）。

- 面板残留测试绑定 `mmy1cwfc2`（gate-test-A.md，文件已删→exists:false）：模型不可解绑，待用户在面板手动移除；两条测试询问计数（同文件与 `D:/不存在/幽灵.md`）留在 asked 表，500 键上限内无害。
- ~~修码后完全重启 DSH，并用 `doc_gate_status` 核对运行版＝1.3.3~~ **已结案（2026-12-24 21:0x）**：重启后运行版＝1.3.3，版本单源生效的闭环证据到手。
- 市场 PR #26157 合并状态待复核；合并后按下一次目录日探复核安装命令是否切成 npm 包名（判据见 `插件发布手册.md` 第六节）。
- 2026-12-24 工作区文档治理：原受管文档《插件开发》改名为《现役插件》，另拆出《插件开发环境手册》《插件发布手册》两份并全部纳入绑定（用户拍板）；绑定种子（patch）与运行态 store 已同步为五份，**须完全重启 DSH 才按新清单判定**——重启前新路径暂无护。同目录并行的旧档案《项目档案-守文之闸.md》四节独有内容已并入本档，正式与 `_开发中` 两份原件删除（备份 `_dsh\备份\项目档案-守文之闸.md-20261224-180000.md`、`项目档案-守文之闸-稿-20261224-180000.md`）。
- **2026-12-25 22:1x 心跳挂载落戳修码（待重启生效，建议随 1.3.4 发版）**：`index.js` 两处——① `state.guardReady = true` 后补 `writeHeartbeatIfOn("ok")`（挂载即落一次戳，兑现「loadedAt＝挂载或状态修复时刻」的自述语义）；② 跳过条件加 `&& cur.loadedAt === state.mountedAt`（原式只比版本号，跨启动的同版本 ok 被永久跳过）。症状实测：今日 13:03:32Z 已挂载（`doc_gate_status` 现值），心跳却停在 12-24 13:41Z，致 `audit.mjs` 主判定报 `[GATE未加载]`——**已挂载被误报成未加载**。处置：按状态修复语义手工补戳（前像 `_dsh\备份\gate-heartbeat-改前-20261225-221446.json`）→ `audit` exit=0；修码经 `node --check` 通过，装载副本因 junction 同源（36,914B）。**须完全重启 DSH 才载入新码**，重启后挂载自动落戳，不再需要手工。

## 同步口径

- 正式 → 稿：源码与文档全量 Copy-Item ＋ Get-FileHash 逐一对齐（2026-12-24 合并旧档案后实测：两边共有文件全部同哈希、零差异；正式独有 `dsh-doc-write-gate-项目档案.md` 与 `.gitignore`，稿独有 `dsh-doc-write-gate-副本说明.md`）；**禁止反向（稿→正式）单飞**。
- 回归执行器：本机无 PATH node，用 `ELECTRON_RUN_AS_NODE=1` ＋ `D:\DeepSeekharness\DeepSeek Harness.exe`（v24）跑 tests／scripts。

## 历史备份

- v0.2.0 全量原件：`_dsh\备份\doc-write-gate-v0.2.0-20261224-151814\`（土版三文档硬编码＋心跳方案，回退用）。
- 被合并删除的《项目档案-守文之闸.md》原件：`_dsh\备份\项目档案-守文之闸.md-20261224-180000.md`。
