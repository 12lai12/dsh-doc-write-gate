# dsh-doc-write-gate · 项目档案

> 本插件的项目账本：定位与宪章、副本花名册、版本流水、架构地图、验收口径、已知边界、发布状态、推广台账与未结事项。落位依据 `file-storage`（项目归属材料带 `dsh-doc-write-gate-` 前缀，住插件目录内）。跨插件通用的机制与环境事实不在本档，见 `文档\写入闸所管\插件开发环境手册.md`；发布流程本身见 `plugin-release` 技能。
> 2026-12-24 合并：原同目录并行的《项目档案-守文之闸.md》（独有内容为定位宪章、架构地图、验收口径、已知边界四节）并入本档后删除，本档为唯一正主。命名取意「守文之闸」＝守护长文之闸，保留作别名。

## 定位

- 通用文本维护写入闸：为**跨会话长期维护的文本文档**上格式契约——`write`／`edit`／`apply_patch` 管道内拦截，只判结构性行（标题／列表项／表格行），写错即拒，拒绝消息给出改法。判据是文档寿命而非模型强弱。
- 四条公理（1.4 换核后）：① **骨架八股、血肉自由**——只判结构性行，正文一字不管；② **拒绝权只留给零歧义的机械违规**——标题越界、表格未收口、同表列数不齐、显式规约未命中、超硬预算这五类可当场拒；风格差异与账实悬空**从不作为拒绝依据**，一律累积成 findings 清单；③ **闸为清洗服务**——文档的全局劣化（该并该删该搬）写入那一刻判不了，闸只负责别把结构写散，并在定期淘汰合并前递上一张单子；④ **闸的 bug 永不变成用户写入阻塞**——内部异常一律放行并标红。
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
| 1.4.1 | 心跳默认落位（2026-12-27）：种子中性化把 `heartbeatFile` 置空后心跳静默断供、audit 误报 `[GATE未加载]`——留空语义由「不写」改为「默认 `<storeDir>/gate-heartbeat.json`」，观测面不再可静默关闭；audit／check-all 读点同批换址，待重启生效 |
| 1.4.2 | **账实修盲＋删除侧账目**（2026-12-27，本机活体实测驱动）：① `refExists` 两条根因令悬空引用清单近乎全盲——盘符正则 `/^[a-z]:\//` 缺 `i`（文档按 Windows 惯例写大写 `D:\`，串因此掉进相对分支），而该分支依赖 `workspaceRegistry.list()`，本宿主**服务在场却返空**，旧代码遇空一律判「存在」。修法＝正则加 `i` 并认 UNC；新增 `refRoots()`，根清单为空时以「已绑定文档的祖先目录（盘符下第 1–4 层）」充当候选根（绑定路径必为绝对路径，工作区根必是其祖先）。② 新增删除侧账目 **`GATE-W-STRUCT-LOSS`**：一次提交净删 ≥2 个标题或 ≥8 个结构行即入 `findings`（只记不拦），补上「12-25 `tools.read` 静默截断致整档丢三个 `##` 节」这类事故在闸内零痕迹的缺口——判定核加 `countHeadings`、`parsePatch` 随带 `removedHeads`，`write`／`edit`／`apply_patch` 三入口全接，记账点在 `finish` 内故三种模式通用（custom 亦记）。③ README 中英与 `package.json` 描述同步（顺带改掉 1.4 遗留的「三种格式来源」旧表述），并写明 `GATE-W-DEPTH-JUMP` 的实际触发边界。回归 40→**48 项**（新增 I1–I8），selfcheck／host-sim 全绿（E12 断言改「全过＋下限」，不再写死案数）；另用挂载层复验脚本跑两形态宿主（根清单为空／根清单指向别处）验 A–J 十案，结果见「全量测试结论」；④ **edit 判定改「装回原文」口径**——旧写法只拿 `new_string` 片段与 `old_string` 作差，判定看到的是残缺行：提交 5 列表格行的前 4 列即被误记 `T4`（同日实测，改《现役插件》名册行时撞上），跨 old/new 边界拼出的行更完全不在眼里。修法＝在盘上定位 `old_string` 首次出现处、拼出合并全文再与磁盘做差（与 `write` 分支同口径），锚点找不到时退回片段判定 |
| 1.5.0 | **命名与对外文案定版**（2026-12-27，用户判「结构闸／白名单收紧」两名不成立——默认模式同样在做结构闸，而白名单也不是「收紧」这么轻）：显示名改为**文档基线／显式规约**，统一术语「验收基准（baseline）」，内部 id `followDoc`／`custom` 不动（存储键与路由键，动则既有绑定全废）。改动面：`client.js` 两态名与 modeHint、`index.js` 两个工具 description 与 `rulesOf`、`locale` 两份 meta、README 中英（新增「验收基准／Validation baselines」对照节）、MARKET-COPY（新增「市场条目字段」节存中英 description 与三条「它会做什么」，编号重排为六节）。**顺带修一处反向文案**：面板 modeHint 自 1.4.0 起仍写「白名单模式当前不叠加默认的标题与表格检查」，与 1.4 实际行为完全相反——用户「定位感觉不准」的直觉即源于此。另删除市场简介里的变更日志口吻（「理由行不再强制」类历史句），只保留当下语义。**同批修掉三处随包本机痕迹与一处鲁棒性退化**（由发布前打包核验逼出）：① `judge.js` 的 `REF_ROOTS` 曾把本机工作区顶层目录名（文档／下载／工具／_dsh／我开发的插件）硬编码进判定核——换一台机器账实清单即天然失明，且把私人目录结构随包分发；改为 `extractRefs(text, rootNames)` 由调用方注入，未注入时只认盘符起手与 `./..` 起手（宁少认不误认），`refTopNames()` 从候选根现推名单，元字符经转义（tests 新增 C9–C11）。② `SKIP_DIRS` 去掉 `_dsh` 精确项，改由「以 `.` 或 `_` 起手即跳过」的前缀规则承担——**行为变更**：面板文件搜索不再进入 `_开发中` 一类目录，绑那里的文档请粘贴绝对路径（面板本就支持）。③ 复验暴露 `refRoots()` 兜底的祖先方向错了：旧写法从**盘符向下数固定四层**，绑定一深（如临时目录下）就取到 `C:/Users/18038/AppData/Local` 这类无关目录，导致 B 案相对路径由「漏判存在」退化为「漏抽取」；改为从**绑定文件所在目录向上取四级**，工作区根必在其祖先链上。复验脚本 A–J 十案恢复全中 |
| 1.5.1 | **面板收敛＋忽略清单**（2027-01-01，用户判「已停问候选常驻面板只增不减，界面装不下」）：① **停问列表换驱动源**——旧 `mutedList()` 遍历观察态 `watch`，观察条目一旦被 `WATCH_MAX` 淘汰或重启未回灌就从面板蒸发，实测 `asked` 11 条而面板只见 6 条：既堆积又漏显示，两病同源。新 `mutedEntries()` 由 `asked` 记忆驱动，`noteAsk` 随带展示路径。② **面板删常驻「已停问的候选」卡**，改折叠式「降噪管理」卡：标题行只占一行（已停问 N · 忽略规则 M），点开才走 `muted` 路由按需取；每行给「绑定／清除记录」（`unnote` 连观察态一并清，该文档日后重新从零计起）。快照不再常驻 `muted` 数组，只出 `mutedCount`／`ignoredRules`。③ **新增人侧忽略清单** `state.ignore`（`[{prefix, at}]`，入 Config volatile 与 store.json）：目录级前缀一次让一类路径安静，命中即不观察、不入候选、不可记录询问、不可由模型绑定；`ignoreAdd` 拒绝对盘符根一刀切（至少到下一层）；已绑定者优先级高于忽略。④ **修 `asked` 淘汰**：旧写法纯按 `lastAt` 踢 500 键外的最旧条目，会把 `declined` 记录踢出记忆、令该文档复活为可问候选；现抽成 `pruneAsked()` 按价值分级（未决询问→问满沉默→declined 最后踢）。⑤ **修 `pathKey` 不归一 `.`／`..`**：store.json 实测存在形如「`盘:/甲/../甲工作区/…环境说明.md`」的未折叠怪键，同一文件可攒两条观察记录。⑥ **两段工具描述重写**（970→597 字）：清掉 1.5.0 已废的「白名单外」「custom（自定义 spec）」「builtin 已于 1.4 删除」旧口径与理念文案（「珍贵是挣来的」「吃自己的狗粮」），并把「写入前调 doc_gate_status」改为「要判断是否候选或取 findings 时调，不必每次写入前调」——旧句诱导每次写入拉整份快照。selftest 15→20 案，host-sim 加 E13（忽略端到端）／E14（清除记忆），tests 51 项全过；**面板与装载改动须完全重启 DSH 生效** |
| 1.5.2 | **停问两态分离＋一键清除**（2027-01-01，用户看 1.5.1 实况后判「已拒绝的没必要再列出来」）：① `mutedEntries(includeDeclined)` 分两态——明确拒绝＝终态，记忆留着才永不再问，但**默认不进清单**（只计入 `mutedCount`）；问满两次而用户未表态＝沉默，仍列出（那是可能改主意、也最该回收的询问位）。快照加 `mutedPending`；本机实况由「8 条占屏」变为「已拒绝 7 · 待你定 1」，展开默认只见 1 条，另给「展开已拒绝 N 条（仅回看，不会再来问）」按需回看。② **一键清除两档** `unnote-all`：默认档只清「文件已不在盘上」的失效记录（本机 8 条中 3 条即此类，清除零副作用），`all:true` 才连在盘的拒绝记忆一并抹掉，面板侧需二次确认（按钮转红「再点一次确认清除 N 条」）——清掉在盘的拒绝记忆等于让该文档重新可被询问，与「拒绝即永静」相反，故不可一键直达。③ 忽略规则登记时同存 `show`（用户输入原样），面板不再显示归一小写串；`mutedEntries` 回落路径做盘符大写，修掉 `d:/…gate-test-a.md` 这类显示瑕疵。④ host-sim 加 E15（两档清除端到端：失效被清、在盘不误伤、全清才动记忆），client-sim 新增**渲染段**（真跑 Panel，断言折叠态不列清单、已拒绝折成一条按钮、两档清除钮在位、全清需二次确认）——经用户批准扩此验证器，面板行为自此不必每次靠手点。⑤ **降噪卡重排**（用户看实况判「东西搞得不是让人很理解」）：展开区改为两个带计数的小节（待你定／已拒绝），批量动作沉到卡底右对齐、危险档只在确认时转红；**解释文字一律退出正文行**，改挂按钮与输入框的 `title` 悬浮（`forgetHint`／`unnoteHint`／`ignoreHint`／`mutedTitle`／`mutedEmpty`／`showDeclined` 六个死键随之删除，selfcheck 加断言禁止解释文字重回正文）；三态全零时合并为一行空态；**新增前后端版本错配提示**——`snap.mutedPending` 缺失即红字「面板已是新版，闸内核仍是 X」，杜绝 1.5.2 前端配 1.5.1 内核时那种「已拒绝 0 · 待你定 0」的假零（本机实拍即此状）。四件套全绿 |

## 架构地图

- `index.js`（host）：cordis 三件套 `{name, inject, apply}`；`ctx.tools.guard` 单调拦截（官方契约：拒绝不可翻案，被拒呈为 Error 不终止回合，PTC 内调用同走此链）；`settings`／文件双通道持久化（ns＝patch 行 id＝`doc-write-gate`）；路由与面板三槽注册。
- `lib/judge.js`（判定核）：纯函数零依赖——splitLines／countStructural／addedLines（多重集行差）／findTarget（绝对＋后缀匹配）／parsePatch（含 removed 计数）／**structSig／contractOf／raggedBlocks／extractRefs（1.4 新判据四件套）**／evaluate（两模式共用机械违规前置 → custom 叠加规则集 → followDoc 产 GATE-W 清单）。核的改动必配回归矩阵随动，故新增断言而非删除旧断言：A 基础口径／B 机械违规／C followDoc 契约记账／D custom／E 预算一进一出／F 匹配与 patch／G 签名与话术／H via 教学，共 40 项；D5 专测宽规则集不得解除机械保护。
- `client.js`：`window.__ModuleLoader__` 工厂，require 仅宿主 react；三槽注册——`sidebar.panellist`（图标入口）＋`main`（整页，key＝入口 id 按 `#/panel/<id>` 接通）＋`plugins.row.config`（key＝`dsh-doc-write-gate#doc-write-gate`）。
- 数据流：guard→judgeCall（命中绑定→读盘→evaluate→拒绝返话术／放行学模板）；未命中→watchObserve 计数→candidates；bind／note／mutate→rebuild＋persist。
- 模式两态（1.4 起），**显示名 1.5.0 定版为「验收基准」两态**：`followDoc`＝**文档基线**（默认，基准由文档既有结构推导，新绑定一律此值）；`custom`＝**显式规约**（基准为面板声明的 spec.patterns，叠加于默认之上而非替代）。内部 id 自 1.0 起是 store.json 存储键与面板路由键，**改名只动显示文案、绝不动 id**，否则既有绑定全废。未知值与历史 `builtin` 一律归默认。
- 默认理由键表（判定核 `DEFAULT_RATIONALE_KEYS`）：`理由`／`依据`／`原因`／`合并说明`，序＝理由居首（测评 P2-D 采纳）。

## 验收口径（回归六件套）

执行器：捆绑 node（`C:/Users/18038/.dsh/dsh-runtimes/dsh-primary-runtime/dependencies/node/bin/node.exe`），或 `ELECTRON_RUN_AS_NODE=1` ＋ 宿主可执行文件（本机无 PATH node）。

1. `tests/run-tests.mjs` —— 判定核矩阵 48 项（A 基础口径含理由行不强制／B 机械违规含 TABLE-COLS／C followDoc 契约与清单记账／D custom 规则集叠加含 D5／E 预算一进一出／F 匹配与 patch／G 签名与话术／H via 教学／**I 删除侧账目与深度清单边界**）；
2. `scripts/selfcheck.mjs` —— 静态断言（manifest 形状／无裸 import／inject 数组／两端路由契约／README 锚点／版本单源／防回潮：panellist 只挂图标、main 槽存在、出生证门槛、最多问两次、NO-REASON 不得复活、模式两态、custom 走叠加）；
3. `scripts/client-sim.mjs` —— vm 仿真跑 client 工厂（ModuleLoader id、双槽注册、rowConfigKey、label 函数式）；
4. `scripts/host-sim.mjs` —— mock ctx 真跑 apply ＋ guard 全链（A 装配／B 早退与盲区／C patch／D 围栏与降级落盘／D2 自检真链路（1.4.2 起 15 案，断言改「全过＋下限 ≥12」）／E 回访协议七案）；
5. `scripts/gate-verify.mjs` —— 挂载层活体复验（1.4.2 加入）：mock ctx 上跑真 guard，两形态宿主各验 A–H 八案（A 大写盘符悬空／B 相对路径悬空须记 DEAD-REF；C 存在路径不误报；D 净删三节、G 只掉 8 列表行、H patch 删两节须记 STRUCT-LOSS；E 单节改写不记新条；F 三类硬拒无回归；并断言零浮空 promise）。**判据**：两形态输出一致且 `浮空 promise ⟶ 无`。这条专补「单测过了但挂载层拿不到根清单」那类只在真装配里暴露的盲面。
6. 重启后人工点验：面板徽标、搜索联想、受管分组应为两态（文档基线／显式规约）、自检按钮 **15/15**（host-sim E12 已在真链路上断言全过；案数随判据增补浮动，故只设下限）；再验「真实新增不再被拦」——对受管文档新开一个小节、往既有表补一行、写一条带各种标点的长 bullet，三笔都应一次过；然后 `doc_gate_status` 看 findings 是否收到新形态、悬空路径与净删账目（1.4.2 三类软项齐了才算过）。

## 已知边界

- 盲区：`pwsh`／终端重定向／外部编辑器不经工具管道，拦不住（README 公开口径）；受管文档须保持经 write／edit／apply_patch 写入。**这是明示的设计取舍**——协议闸非文件锁，防无意劣化不防刻意拆除，合法出口（净删除／降级／重排）刻意留开。
- 判定／拒绝计数只存内存（重启清零），它是「本次运行」仪表；绑定、已学样式、询问计数走持久化通道。
- 相对路径按后缀最长匹配命中绑定，同名文件多工作区并存时取先绑者；重要文档用绝对路径。
- `link:` 联接挂载态下 schemastery 解析失败→自动走文件通道（`configCapable:false` 属预期，不是故障）。
- 已记形态与待清洗清单存插件侧（settings／store.json），不写入用户文档；解绑即清。1.3.x 遗留的句式指纹长串在 1.4 装载时被 isSigShape 过滤丢弃，等价于「已记形态从零开始」——本文第一次用到的标记类别会再提示一次，属预期。
- **判定分片风险（1.4.2 已修）**：`edit` 若只提交一行的片段，旧口径会按片段判形态——表格行的部分列会被当成另一列数的表。修后按合并全文判，但**建议仍整行提交**：合并取的是 `old_string` 在盘上的首次出现，若你在一次提交里多处改动同一文档，非首处的那段仍按片段计。
- 面板改绑定、改文件路径后**须完全重启 DSH**：运行态只在装载时读一次存储。
- **`GATE-W-DEPTH-JUMP` 覆盖面比名字窄（2026-12-27 实测）**：判据要求新增标题深度 > 本文既有最深 +1，而 h5/h6 早在硬拒区间外被抢下——故只有**尚未出现过 h4** 的文档新增 h4 时才可能触发；文档一旦到过 h4，此项永久静默（实测：既有 h4 的文档写 h6 → 得 `GATE-E-HEADING-DEPTH`，清单不增）。1.4.2 只在 README 写明边界、不改判据：跳跃的信息量本就只在骨架未成形时存在，改成「局部父子错位」判定则要依赖已丢失的提交上下文。
- **删除侧账目是痕迹不是保险**：`GATE-W-STRUCT-LOSS` 按净删计量（同提交一进一出不触发），只入清单不回滚；真丢内容仍靠 `_dsh\备份\` 前像。标题计数阈值为 2，正是为了不惊动「单节改名」这类正常维护。
- 悬空引用判定仍受根清单制约：`refRoots()` 兜底取自**已绑定文档的祖先**，指向未绑定区域的相对指针照旧漏判（宁漏不误的原则未变）；宿主若哪天提供可用 `workspaceRegistry`，优先走宿主清单。

## 外部测评采纳（2026-12-24，v1.3.2 测评 → v1.3.3）

- 原件：`文档\插件评测\dsh-doc-write-gate-外部测评报告-20261224.md`（知微 lead，Lenovo 机 npm 安装态）。矩阵 22 项全对，结论：判没问题，问题在**发现层**。
- 已修（全部源码逐行证实为真）：P1-A 观察键只认绝对路径→按 workspaceRegistry 根解析；P1-B 观察态重启归零→跨门槛即 persist、装载回灌；P1-C 停问无痕→snapshot.muted＋面板回看卡；P2-D 默认理由键提示「合并说明」打头→改「理由」居首（四键兼容不变）；P2-F 解绑不清 learned→rebuild 收敛。
- 声明修正（用户拍板）：README 中英＋MARKET-COPY 把「pwsh 可绕过」从中性边界改写为**明示设计取舍**（口径同「已知边界」）。
- 有据不改：P2-E rationaleKeys 替换语义（保持，rules 摘要可见化）；P2-G 读盘失败降 bootstrap（先上 stats.unreadable 计数，模板快照入绑定列为后续）；P3-J 大文档线性成本（测评实测毫秒级，留档不改）。
- 测评者自撤回两条旧结论（判定基线滞后／绕过是缺陷），与本档案口径一致。

## 发布状态

- **1.5.2（2027-01-01，三通道同发）**：
  - **门禁**：四件套全绿（selfcheck／host-sim 含 E13-E15／client-sim 含新增渲染段／tests 51 项）；随包 11 文件解包核验，无 scripts／tests／本档案；扫随包文件零账户名——顺手把 selftest 合成路径里的私有目录名换成中性词；心跳 version=1.5.2、guardApi=ok。
  - **GitHub**：`main → 14bddf9`，附身标签 `v1.5.2 → 14bddf9`（标签对象 `e0a32a7c`）；SSH 推送，`ls-remote` 三向对账一致后才继续。
  - **npm**：`dist-tags.latest = 1.5.2`，tarball 48,505B、sha1 `8e8346f7258034c8c0724f72fa548803adbc0f07`；三判据齐备（latest 已切＝线上 shasum＝下载件 SHA1，制品端点 200）。传播耗时约 1 分钟（round 0-2 仍 1.5.0，round 3 就绪）。npm CLI 本机无常驻，现下 npm@12.2.3 解出使用。
  - **npmmirror**：sync 受理 id `6b3780b5d20fdc60e7837bcf`；95 秒后复核 latest=1.5.2、shasum 与 npm 一致。
  - **dsh-market**：新开更新 PR **#28862**（fork 分支 `gate-1.5.2`，条目 commit `83ffb9e4`，changedFiles=1、+2/−2 即两行描述）——#26157／#27116 均已 MERGED，按手册不往旧分支追加。待维护者合并，合并后由每日探测（cron `23 2 * * *`）把 install 切成 npm 包名。
  - **一次操作失误（如实记）**：解 npm CLI 时 `tar -xzf` 落进 `_dsh\临时\` 里**上次发布残留的同名 `package` 目录**，随后 `Rename-Item` 把混合目录整体改名成 `npmcli`——插件暂存件与 npm CLI 内容并置，插件的 LICENSE／README.md／package.json 被 npm 同名件覆盖。源码原件俱在、无实质损失；已删混入的四个插件文件复原。**教训**：造暂存树与解第三方包不得共用同一层目录名，须各用带版本号的独立目录（本次已改 `stage-152`／`unpack-152`）。
  - **发布链路本机化（同日，用户提「每次要读去写去、不知发没发、令牌会到期」）**：npm CLI 常驻 `工具\npm\cli\`（12.2.3），`工具\npm\publish.npmrc` 只留 `${NPM_TOKEN}` 占位、令牌运行时注入，不再产生临时 npmrc；一键脚本 `_dsh\scripts\plugin-release\publish.ps1`（门禁→独占暂存→痕迹扫描→打包→publish→三判据轮询→镜像 sync 复核→结论表，另有 `-CheckOnly`／`-NoPublish`）；免令牌通道已备好 `.github/workflows/publish.yml`（commit `a56806c`，tag 触发、`id-token: write`、托管 runner），`npm trust github` 绑定**未执行**——官方要求账户先开 2FA，且带 bypass-2FA 的 granular 令牌不能跑 trust 命令，待用户确认。**写脚本时踩一处**：npm 的 `--config` 是 `-c <key=value>` 而非文件开关，指定配置须用 `--userconfig`，已修并把该坑记进 skill 第四节。
  - **免令牌发布已绑定（同日，用户按一次 passkey）**：`npm login --auth-type=web` 拿会话后，`npm trust github` 逐包绑定，三包全部成功并回读核验——`dsh-doc-write-gate` 关系 id `f98ce940`／`dsh-bulk-session-delete` `86735171`／`dsh-plugin-doc-work` `ccdc2998`，均 `type: github`、`file: publish.yml`、`permissions: publish, stage publish`。分工实况：助手开终端发命令、答 `y`、按回车、回读核验；**用户只做一次密钥触碰**，同会话内后两包零验证。两处坑已记进 `plugin-release` 第五节：`trust` 子命令不认 `--userconfig` 开关（须走 `NPM_CONFIG_USERCONFIG`），且非真终端下直接 `EOTP` 退出而不等认证。
  - **公开仓既有本机标识（非本次引入）**：本档案在 HEAD 里含账户名两处、工作区名三处（1.4.2／1.5.x 的执行器与复验记录）；本次新增行已中性化。是否把本档案与设计稿摘出 git 跟踪、或改写历史清除，待用户拍板。

- **1.5.4（2027-01-01，修忽略清单的整段粘贴缺陷）**：
  - **现象（用户实拍）**：把两条路径一起粘进「粘贴要忽略的…」框并点加入忽略，面板「忽略 1」下显示成一行连写的两串，同时顶栏报红「忽略前缀必须是绝对路径（盘符或 / 起手）」；盘上 `store.json` 的 `ignore[0].prefix` 实测为 `d:/…/dsh-doc-write-gate d:/…/_dsh/skills` 一整串——**一条永不匹配任何真实路径的死规则**。
  - **根因两处叠加**：① `client.js:315` 那个框是单行 `input`，浏览器把多行粘贴的换行压成空格；② `ignoreAdd` 只校验「是否盘符或 `/` 起手」，整串照样通过。二者缺一不成事，故两处都补。
  - **改法**：新增 `splitIgnorePaths()`，按「空白后紧跟绝对路径起手」拆条（`/\s+(?=(?:[a-z]:[\\/]|\/))/i` ＋ 先按换行拆），路径**自带的空格不误断**（`D:/My Docs/x` 仍是一条）；`ignoreAdd` 改批量语义，返回 `added`／`dup`／`bad`，全失败才报错并逐条列出原因。占位文案加「可一次粘多行」。
  - **回归**：host-sim 新增 E16——两条并排粘贴须拆成 2 条独立规则、拆出的规则真能让该目录退出候选、含空格路径不被误拆、重复条目报「已在清单内」而非静默吞；selfcheck 加防回潮断言（`splitIgnorePaths` 不得被删）。四件套本机全绿（tests 51/0）。
  - **待办**：用户面板里那条死规则须由本人点「移除」（模型不可改忽略清单，属设计边界）；重启装载 1.5.4 后再整段粘贴即自动拆条。发版走 CI，待用户重启后打 tag。

- **1.5.3（2027-01-01，首发走 CI 免令牌）**：
  - **改动内容**：清 1.5.0 定版后的旧术语残留——判定核、README.zh、selftest 案名、回归矩阵、自检防回潮断言里的「白名单」一律改为**显式规约／规则集／规约未命中**（共 20 处）；刻意保留 10 处不动，因其非该义：版本流水里对当时口径的引述、`client.js` 引述旧文案以说明修过什么、设计史稿（标注保留不删）、`require` 允许列表、扩展名与 npm `files` 清单。`package.json` 的 description 原停在 1.4 之前（「沿用既有／自定义 spec」），同步改写为两态现名。
  - **门禁**：四件套本机全绿（tests 51/0、selfcheck OK、HOST-SIM-OK、CLIENT-SIM-OK＋渲染段）；版本单源的兜底字面量按自检要求随 `package.json` 同步（`index.js:35`），漏改即自检判红。
  - **CI 抓出一处本机测不出的缺陷**：`host-sim.mjs:160` 用 `/^[a-z]:/i` 判「候选路径已解析为绝对」，本机 Windows 恒真、ubuntu runner 恒假——**验证器自己的平台假设，插件本体两种根形式都收**。改写成 `/^([a-z]:[\\/]|[\\/])/i` 后重推。首次运行 53135181320 因此红（10 秒），删远端 tag 重建后 53135338044 全绿（1m1s）。
  - **免令牌通路确证**：runner 日志里 `setup-node` 显示 `NODE_AUTH_TOKEN: XXXXX-XXXXX-XXXXX-XXXXX`（占位串），即机上没有任何 npm 令牌，`+ dsh-doc-write-gate@1.5.3` 纯靠 OIDC 完成。绑定关系 id `f98ce940`。
  - **npm 三判据**：`latest=1.5.3`；线上 shasum ＝ 下载件 SHA1 ＝ `d5b762b21a057c7519d73c412b917e2ab5698c0b`；制品 49,115B 下载校验一致。
  - **GitHub**：`main → e54f208`，`v1.5.3 → e54f208`（重建后）。
  - **npmmirror**：sync 受理 id `6b3795b6420d2690e0c015cc`；后台轮询至 round=6（约 3 分钟）追平——`latest=1.5.3`、shasum 与 npm 线上一致。
  - **待办**：本机运行态仍是 1.5.2（插件按 `link:` 装载，术语改动须完全重启 DSH 才在面板与工具描述上生效）；另两包 workflow 已就位但未实跑，各自下次发版自然验证。

- **1.5.0（2026-12-27，三通道同发）**：
  - **运行态先行核验**：本机 18:0x 第二次重启后 `doc_gate_status`＝**1.5.0**、通道 file、五绑定齐、guardError 无；`rules` 摘要不再出现「拒：拒：」；真机两笔活体验证——写一条大写盘符悬空指针确实进 `findings`（修盲生效），提交 5 列表格行的前 4 列不再新增误记条目（edit 合并口径生效）。面板 selftest 路由需登录态（同源 POST 得 401），故 15/15 取自装载层同一条 handler。
  - **GitHub**：`main → 526c48d`，附身标签 `v1.5.0 → 526c48d`（标签对象 `a29f14ef`）；推送走 SSH，`ls-remote` 三向对账一致后才继续。
  - **npm**：`dist-tags.latest = 1.5.0`。三条判据齐备——packument 含 1.5.0 且 latest 已切；线上 `dist.shasum` ＝ 本地 tarball SHA1 ＝ 下载件 SHA1（`875325c71e6f7bb78749601dd569521a5f8aa078`）；制品端点 GET 200。执行器为捆绑 node ＋ 临时解包的 npm-cli 12.2.3（本机无 npm CLI），`--userconfig` 隔离全局 npmrc。元数据切换有约 2 分钟延迟，**期间未重发**（后台轮询判据）。
  - **npmmirror**：PUT `/-/package/dsh-doc-write-gate/syncs` 受理，id `6b30e4f3726620cf26906d78`（state waiting）；追平复核判据见手册第五节。
  - **dsh-market**：收录 PR **#26157 已 MERGED**（`merged_at` 2026-12-26T16:21:28Z，merged_by `fkysly`，merge commit `d6721b7`）——**12-30 本档曾误改为「CLOSED 未合并」，01-01 用 `pulls/<n>` 的 `merged`／`merged_at` 字段复核推翻，原记「已 MERGED」才是对的**；误因见下方判据条（GitHub API 对已合并 PR 的 `state` 同样返回 `closed`，只看 `state` 必错判）。本次**新开 PR #27116 亦已 MERGED**（`merged_at` 2026-12-27T19:51:33Z，merge commit `fc4fb59`）——fork 分支 `update-doc-write-gate-150`，commit `d77d847`，条目 blob `684d1cd2df76be9ac12229b04764a939e0808b4b`，仅改 `description.en`／`description.zh`（url／name／category 不变）。合并后由目录侧日探切安装源。**踩坑**：Contents API 的 PUT 必须打自己的 fork（`12lai12/awesome-dsh-plugin`），打上游同名路径虽可读却回 404。
  - **凭据（口径自 2026-12-27 变更）**：npm 令牌常驻 `工具\令牌\npm.md`（一行裸值，后缀 `.md`）——发布时读它拼临时 npmrc，用后只删 npmrc，**令牌文件常驻不删、不核验、不挂「待轮换」未结项**；本次临时 npmrc 与 npmcache 已删并核验不存在，仓库内 grep 令牌串 0 命中。纪律全文见 `plugin-release` 第一节。

- **1.4.0（2026-12-26，npm＋GitHub＋dsh-market 三通道同发）**：
  - **GitHub**：`main → 63f4a57`，附身标签 `v1.4.0 → 63f4a57`；推送走 **SSH**（`git@github.com:12lai12/…`）——本机 git 配了 `url.https://ghfast.top/https://github.com/.insteadOf https://github.com/`，该加速代理**不收 push**，https 直推必失败；推后以 `ls-remote` 显式验 refs 为准（本地仓根本没有 remote 条目，只有一条 insteadOf，别指望 `git push origin`）。
  - **npm**：`dist-tags.latest = 1.4.0`。三条判据齐备——packument 含 1.4.0 且 latest 已切、线上 `dist.shasum` ＝ 本地 tarball SHA1 ＝ 下载件 SHA1（`e276ed49d5c9d78204af942c8954538192f1b95b`）、制品端点 GET 200。制品在发布后约 3 分钟（第 8 轮）才 200，属既有「边缘传播延迟」，**不可据此重发**。
  - **发布方式变更（重要）**：向已有包追加版本**不能再走 1.3.2 那套手工整包 PUT**——registry 回 `403 You cannot publish over the previously published versions: 1.3.3`，即把原样带回的历史版本判成改写。本机无 npm CLI（`D:pnpm` 不存在、node 目录只有 node.exe），改为从 registry 取 `npm@12.2.3` tarball 解到临时目录，用捆绑 node 跑其 `bin/npm-cli.js publish <tgz> --userconfig <临时npmrc> --cache <临时cache>` 发布；`--no-git-checks` 在 npm 12 已是非法开关（EUNKNOWNCONFIG），须去掉。
  - **随包内容修正**：`cordis.patch.yml` 此前带本机绝对路径（6 条绑定种子＋心跳路径）且已随 1.3.2/1.3.3 发出去过（撤不回，granular token 无删除权限）；1.4.0 起改为占位示例、`bindings: []`、`heartbeatFile: ''`，另修掉 selftest 用例里一处工作区路径——包内 grep 本机标识 **0 处**。本机绑定不受影响：通道 file 且存储有记录时挂载忽略 seed。`package.json` 补 `publishConfig`（手册第二节本有要求，此前缺失）。
  - **dsh-market**：PR **#26157 已 MERGED（2026-12-27 用 `gh pr view` 复核更正，本条原记「仍 open」已过期）**，按「同分支追加 commit 即更新 PR」用 GitHub Contents API 改写 fork 分支上的 `data/plugins/12lai12__dsh-doc-write-gate.yml`（新 commit `7bc471f8`，PR head 已随之更新、changed_files=1）；中英 description 换成 1.4 口径（只拦可机械证明的坏／风格与悬空引用改记清单／理由行不再强制）。未新建 PR、未动他人条目。**踩坑**：`git clone --depth 1` 该 fork 在本机 120s 不返，改走 Contents API 秒级完成。
  - **npmmirror**：按手册 PUT `/-/package/dsh-doc-write-gate/syncs` 触发两次（`6b2f96b2`、`6b2f977e`，state waiting）。截至本条记录镜像 `latest` 仍为 **1.3.3**（**已过时**：1.5.0 与 1.5.2 发布时均已复核追平，见对应条目），国内侧（DSH 默认走镜像）安装暂取旧版，追平判据见手册第五节。
  - **凭据纪律**：本次两枚令牌只落 `_dsh\临时\` 的三个临时文件（npm token、GH token、userconfig npmrc），发后已删除并核验不存在；未写进任何仓库文件、脚本、README、本档案或对话回显。GitHub 推送与 fork 改写分别走 SSH 密钥与 API。~~**待用户处置**：两枚令牌已在会话正文出现过，建议在账户侧轮换或撤销~~（12-27 凭据口径变更作废，令牌改常驻 `工具\令牌\npm.md`）。
- GitHub：已建 `github.com/12lai12/dsh-doc-write-gate`——main 首推 `af1e4d0`（20 文件）；release `v1.3.2`（id 495915991）挂资产 `dsh-doc-write-gate-1.3.2.tgz`（28,663B）；tag `v1.3.3` 挂资产 30,605B。
- npm：已发布（2026-12-24）——因 npmjs 直连不稳改走 REST 三段式 PUT（不通期两次 PUT 悬置→带 `_id`／`readme` 的 PUT 返回 `success:true`→registry 生成 `0.0.0-stage` 占位＝已提交评审→数分钟后放行，`dist-tags.latest=1.3.2`）。踩坑四条当时并入《插件发布手册》（缺 `_id` 报 400、granular token 不能 unpublish、staged 期重发得 E409、tarball 边缘传播延迟）。
- dsh-market：收录 PR **awesome-dsh-plugin/awesome-dsh-plugin#26157**（fork 分支 `add-doc-write-gate`，条目 commit d100059，category＝docs，含 guard／路由披露）。Discover 长描述取 `MARKET-COPY.md`。
- 本机装载闭环：源码与安装副本同哈希、声明 1.3.3＝运行 1.3.3（2026-12-24 21:0x 重启后 `doc_gate_status` 现值，通道 file、五份绑定 exists 全 true、候选空、guardApi=ok）——发布验收的最后一步已完成。

## 全量测试结论（2026-12-24 活体＋静态）

- 静态：单元 24/24（1.3.1 源码）、selfcheck／host-sim／client-sim 全绿。
- 活体（挂载 1.3.0 期间）：候选／回访上限／出生证／拒绝矩阵／学习回环／apply_patch／统计／持久化全对；真实受管文档违规写被拒且零改动。
- 已修的不符项：改写措辞、asked 校验、apply_patch 教学、版本漂移。如实保留的边界：管道外直改不覆盖（README 已声明）；面板死绑定标记已有（`client.js` 的 gone 徽章），非缺陷。

### 活体实测（2026-12-27，v1.4.1 运行实例 → 改出 1.4.2）

- 判定面 18 案（对《环境说明》真档下探针，跑完按 85,679B 备份原样复原，探针零残留、绑定数未变）：新增 h1／h5／h6 全拒；表格未收口拒；同表列数不齐拒；`apply_patch` 注入 h1 一样拒；新开小节、首次有序列表、新列数表格、非受管文件写入全放行——**拒绝权确实收窄到零歧义机械违规，换核目标兑现**。
- 记账面查出两处：`GATE-W-DEAD-REF` 对大写盘符与相对路径**双漏报**（仅刻意写小写 `d:/` 才记上），根因即版本流水 1.4.2 ①；净删整节零记录（当时 `removedCount` 唯一消费点是默认关闭的预算）。两项均在 1.4.2 修掉。
- 挂载层复验（两形态宿主 × A–J，即 `scripts/gate-verify.mjs`）：A 大写盘符悬空、B 相对路径悬空 → 均记 `GATE-W-DEAD-REF`；C 路径真实存在 → 不误报；D 净删三节 → 记 `GATE-W-STRUCT-LOSS`（R2/5）；G 只掉 8 列表行无标题 → 记（R0/8）；H patch 删两节 → 记（R2/2）；E 单节改写 → 不记新条；F 硬拒三类无回归；I `edit` 提交表格行片段不再误记列数；J `edit` 把三节并为一节 → 记 STRUCT-LOSS；全程零浮空 promise。
- 绑定侧越权五案全拒且无副作用：已受管、模型偷设 `custom`、缺 reason、程序文件、无骨架新档。
- 性能：50KB（85,679B）全文单次判定 **0.51ms**（`addedLines` 0.26 ＋ `contractOf` 0.26），对写入无感。
- 状态面同源核对：`store.json` 6,636B ＋ `.bak` ＋ `.tmp` 原子写；心跳 `lastDeny` 与实测末次拒绝一致；`channel:file`／`configCapable:false` 属 `link:` 态预期。

## 收录推广台账（2026-12-24，三插件联合）

- **第三方 awesome 清单四路已全部放弃并清理完毕（2026-12-30 用户拍板，不再跟进）**：四个 fork 全删（`awesome-dsh-plugins`／`awesome-dsh-plugins-1`／`awesome-deepseek-harness`／`awesome-deepseek-harness-plugins`），随之 kejixiaoliang #336 与 walkinglabs #184 均实测转 CLOSED、deepseekharness #288 早已 CLOSED 未合并；唯一残留是开在**上游**的 cccakeee Issue #114（删本方 fork 不影响，要撤须去上游）。第四个删时 gh 回 403 缺 `delete_repo`，按新授权口径改注入 classic 一次删成——口径见 `plugin-release` 第一节。#184 那条评审指出的递归删除缺陷已修并随 `dsh-plugin-doc-work` 0.1.17 出厂，账见该项目档案，与投稿无关。
- awesome-dsh-plugin/awesome-dsh-plugin：write-gate **PR #26157 与后继 #27116 均已 MERGED**（`merged_at` 分别 12-26T16:21Z／12-27T19:51Z，merged_by 均 `fkysly`，merge commit `d6721b7`／`fc4fb59`）——**本条 12-30 曾记成「CLOSED 未合并」，属误判**：GitHub API 对已合并 PR 的 `state` 也返回 `closed`，当时只读 `state` 未读 `merged_at`，01-01 经面板缓存提示后复核纠正。条目在库已实测确认：`data/plugins/12lai12__dsh-doc-write-gate.yml` 1582B、`12lai12__dsh-plugin-doc-work.yml` 728B、`12lai12__dsh-bulk-session-delete.yml` 641B，三单齐备，「待复核」结案。此仓 fork 按用户口径**保留**（主发通道）
- deepseek-ai/deepseek-harness Discussions #215：已跟帖（discussioncomment-20692908）
- GitHub topics：三仓全挂 `dsh-plugin`＋细分标签；404 商店（dsh.deepseek404.com）等自动聚合抓取
- cordis.run/submit：三单全部提交（账号 12lai12 已登录，人工评审队列，邮件通知）。提交 ID——write-gate `MHo34bNBF8kpXoSd3zCeX`、bsd `066YpQShLnpdMBpLzYt1w`、doc-work `Y8MfsNV8Ftx00MyKAGe-d`；描述字段全英文，超 800 字会被拦（曾裁至 791 过）
- dsh.so/submit：三单全部提交（该站检查器免登录直提）。write-gate 与 bsd 格式验证＋安全扫描全绿；doc-work 报「未找到许可证」——GitHub main 上 LICENSE 实存，系 npm tarball 的 `files` 白名单未含 LICENSE——**该成因已于 dsh-plugin-doc-work 0.1.17 修复**（白名单补 `LICENSE`，解包 80 项），账见该项目档案 v0.1.17 条

## 未结事项

- **1.4.0 待办（本任务新增，2026-12-26）**：① ~~运行态仍是 1.3.3 旧核~~ **已结案（2026-12-27）**：当天 08:0x 重启后 `doc_gate_status` 报运行版 **1.4.1**，判据换核已活体生效（本轮 18 案即跑在 1.4.1 上）；**1.4.2 同理待下一次完全重启才生效**——本会话内运行实例仍是 1.4.1，重启后按验收口径第 5 条点验（自检 15/15 ＋ 对受管文档写一条大写盘符悬空指针应进 `findings`）；② 受管文档正文里 1.0–1.3 期间被强制写入的「理由:」行不会自动清除（现存受管五份＝环境说明／更新维护手册／插件开发环境手册／现役插件／doc-work-本机口径；12-26 盘点时为六份 26 条，《插件发布手册》已废止删除、其内条目随册消失，剩余条数以清洗现扫为准），等下一次定期清洗时一并处理——新核不再要求理由行，留着反而是最该被淘汰的那类元话语；③ 发布链**已结（2027-01-01）**：本条原记「npm latest 仍是 1.3.2、tag 到 v1.3.3」早已过期——1.4.0／1.5.0 系他轮次发出，1.4.2 的内容随 1.5.0 一并发；2027-01-01 发 **1.5.2**，三通道判据齐备（见《发布状态》）。MARKET-COPY 描述已随 1.5.2 行为同步；④ `audit.mjs` 与 check-all 若含「无理由新增被拒」类断言，需按 1.4 口径随动（本次未扫工作区级测试器）。

- **2026-12-26 发布知识单一入口改造**：《插件发布手册.md》已废止删除（原件留档 `_dsh\备份\插件发布手册.md-20261226-185830.md`，另有 12-24 两份历史副本），发布流程改由技能 `plugin-release` 承担——用户判断：同一主题两份正文既重复又耗上下文。已清活引用共 18 处：`presets.patch.yml` 工作区约定行、`check-all.mjs` 六处（含 DOC／SECTIONS 键、E数字种子判据、F 闸四案重写为五案）、`record-notes` 归位表三处、`file-storage` 落位行、本档四处、`doc-work` 归档档案一处、四份受管文档八处引用（全部经闸放行，顺带成为 1.4 的追加活体证据）。**待用户在面板解绑该文档的绑定**（现成死绑定 exists=false，模型侧不可解绑）。**待生效**：presets 的约定行改动需重跑 `_dsh\scripts\workspace\preset-apply.mjs` 或重启才进系统提示，否则模型仍被告知去读已删除的手册。skill 未吸收的约 20 条细则（凭据放置与令牌三要件、双仓 payload 对账、聚合站台账、发布物卫生、跨机四类坑）留在备份原件里，遇到再按节捞回并就地并入 skill。
- 面板残留测试绑定 `mmy1cwfc2`（gate-test-A.md，文件已删→exists:false）：模型不可解绑，待用户在面板手动移除；两条测试询问计数（同文件与 `D:/不存在/幽灵.md`）留在 asked 表——1.5.1 起面板「降噪管理」卡可直接清除（`unnote` 连观察态一并清），不必等 500 键淘汰；淘汰本身也已改成 declined 最后踢。
- ~~修码后完全重启 DSH，并用 `doc_gate_status` 核对运行版＝1.3.3~~ **已结案（2026-12-24 21:0x）**：重启后运行版＝1.3.3，版本单源生效的闭环证据到手。
- ~~市场 PR #26157 合并状态待复核~~ **已结案（2027-01-01）**：#26157 与 #27116 均 MERGED（见《收录推广台账》），剩项只有「按下一次目录日探复核安装命令是否切成 npm 包名」（判据见 `plugin-release` 第五节）。
- 2026-12-24 工作区文档治理：原受管文档《插件开发》改名为《现役插件》，另拆出《插件开发环境手册》《插件发布手册》两份并全部纳入绑定（用户拍板）；绑定种子（patch）与运行态 store 已同步为五份，**须完全重启 DSH 才按新清单判定**——重启前新路径暂无护。同目录并行的旧档案《项目档案-守文之闸.md》四节独有内容已并入本档，正式与 `_开发中` 两份原件删除（备份 `_dsh\备份\项目档案-守文之闸.md-20261224-180000.md`、`项目档案-守文之闸-稿-20261224-180000.md`）。
- **2026-12-25 22:1x 心跳挂载落戳修码（待重启生效，建议随 1.3.4 发版）**：`index.js` 两处——① `state.guardReady = true` 后补 `writeHeartbeatIfOn("ok")`（挂载即落一次戳，兑现「loadedAt＝挂载或状态修复时刻」的自述语义）；② 跳过条件加 `&& cur.loadedAt === state.mountedAt`（原式只比版本号，跨启动的同版本 ok 被永久跳过）。症状实测：今日 13:03:32Z 已挂载（`doc_gate_status` 现值），心跳却停在 12-24 13:41Z，致 `audit.mjs` 主判定报 `[GATE未加载]`——**已挂载被误报成未加载**。处置：按状态修复语义手工补戳（前像 `_dsh\备份\gate-heartbeat-改前-20261225-221446.json`）→ `audit` exit=0；修码经 `node --check` 通过，装载副本因 junction 同源（36,914B）。**须完全重启 DSH 才载入新码**，重启后挂载自动落戳，不再需要手工。

## 同步口径

- 正式 → 稿：源码与文档全量 Copy-Item ＋ Get-FileHash 逐一对齐（2026-12-24 合并旧档案后实测：两边共有文件全部同哈希、零差异；正式独有 `dsh-doc-write-gate-项目档案.md` 与 `.gitignore`，稿独有 `dsh-doc-write-gate-副本说明.md`）；**禁止反向（稿→正式）单飞**。
- 2026-12-26：稿独有的《副本说明》已删并入本节——稿目录（`_开发中\dsh-doc-write-gate\`）角色＝开发草稿、非运行实例非发布源，同步只走正式→稿单向。
- 回归执行器：本机无 PATH node，用 `ELECTRON_RUN_AS_NODE=1` ＋ `D:\DeepSeekharness\DeepSeek Harness.exe`（v24）跑 tests／scripts。

## 历史备份

- v0.2.0 全量原件：`_dsh\备份\doc-write-gate-v0.2.0-20261224-151814\`（土版三文档硬编码＋心跳方案，回退用）。
- 被合并删除的《项目档案-守文之闸.md》原件：`_dsh\备份\项目档案-守文之闸.md-20261224-180000.md`。
