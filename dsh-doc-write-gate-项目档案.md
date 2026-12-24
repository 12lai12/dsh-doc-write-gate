# dsh-doc-write-gate · 项目档案

> 本插件的项目账本：定位、副本花名册、版本流水、发布状态与未结事项。落位依据 `file-storage`（项目归属材料带 `dsh-doc-write-gate-` 前缀，住插件目录内）。

## 定位

- 通用文本维护写入闸：跨会话长期维护文档的格式契约验收插件（write/edit/apply_patch 管道内拦截，只判结构性行）。
- 判据是文档寿命不是模型强弱；闸管协议存在性，不评内容成色。

## 副本花名册（谁是主、谁是稿、谁是产物）

| 位置 | 角色 | 说明 |
|---|---|---|
| `我开发的插件\dsh-doc-write-gate\` | **正式副本＝装配生效＋发布源（主）** | profile `package.json` 以 `dsh-doc-write-gate = link:D:/DeepSeekharness工作区/我开发的插件/dsh-doc-write-gate` 登记；宿主物化为 junction `~/.dsh/profiles/desktop/node_modules/dsh-doc-write-gate`。改这里即改运行实例（index.js 改动须完全重启 DSH 生效，client.js 刷新页面即可）。发布 GitHub/npm/dsh-market 也从这里出。 |
| `我开发的插件\_开发中\dsh-doc-write-gate\` | **开发草稿副本（稿）** | 与正式逐文件哈希同步（`file-storage`：草稿置于 `_开发中\<插件名>\`）。改动先在这里做实验的情况没有——本插件直接在正式副本改、改完同步过来；两边永远同哈希。同步命令见档案末。 |
| `下载\dsh-doc-write-gate-<ver>.tgz` | **发布产物（包）** | npm pack 等价物（暂存 package/ + bsdtar）；发布后留档，不删。 |
| `_dsh\备份\<对象>-<时间戳>.md|.js|.bak` | 被覆盖文件原件备份 | 修改前按安全底线备份；减持按对象血统线保留 2 代。 |
| `_dsh\临时\pkg-stage\` | 打包暂存 | 一次性产物，任务结束删除。 |
| `~/.dsh/doc-write-gate/store.json` | 运行态（绑定/学习/询问计数） | 插件自有区，非源码；面板为唯一放宽入口。 |

## 版本流水

- `1.3.0`：index.js `const VERSION` 声明值，长期挂载运行版。
- `1.3.1`：仅 package.json 升过、代码未同步——**双轨漂移**（状态面板读 index 常量显示 1.3.0，包声明 1.3.1），2026-12-24 全量测试发现。
- `1.3.2`（2026-12-24 发布版）：①版本单源化——VERSION 改由 package.json 派生（createRequire 兜底字面量），selfcheck 加断言防复发；②bind 的 asked/declined 分支补目标校验（必须存在且是文本文档，程序/幽灵路径不占询问位）；③拒绝消息新增 apply_patch「+ 前缀」教学（`via` 参数贯穿 judge）与 NO-REASON 示例行；④README 中英「净删除与改写一律放行」修正为「改写结构行按净新增验收」（文档-行为不符，活体实测确证）。回归：单测 27/27、selfcheck、host-sim（含 E7/E8 新用例）、client-sim 全绿。

## 发布状态

- GitHub：✅ `github.com/12lai12/dsh-doc-write-gate`——main 首推 `af1e4d0`（20 文件）；release `v1.3.2`（id 495915991）挂资产 `dsh-doc-write-gate-1.3.2.tgz`（28,663B）。
- npm：✅ **已发布（2026-12-24 热点网络）**——REST 三段式：不通期两次 PUT 悬置→热点后带 `_id`/`readme` 的 PUT 返回 success:true→registry 生成 `0.0.0-stage` 占位（stub 明文＝已提交评审）→数分钟后放行，`dist-tags.latest=1.3.2`。踩坑记录：①packument 缺 `_id` 报 400；②对已 staged 版本重发 PUT 报 409（勿重发，等评审）；③granular token 不能 unpublish（403，本例无须）；④metadata 终态先行、tarball 边缘传播有延迟，以按 `dist.tarball` 实下载＋sha1 比对为准（本地件 sha1=6d60d0a9…）。**终验（09:55Z 发布 → 约 3 分钟后放行）**：`dist-tags.latest=1.3.2`、按 `dist.tarball` 实下载 sha1=6d60d0a9… 与本地件一致——npm 通道闭环。npmmirror 已三次触发 sync（jobs 6b2cebfc… 等），镜像仍显示 stage 缓存，市场装机口径待镜像刷新后自然可用；国内装机若被 pnpm『新包未满 24h』hold 拦，按维护手册行 71 并进 `minimumReleaseAgeExclude` 首条。
- dsh-market：✅ 收录 PR **awesome-dsh-plugin/awesome-dsh-plugin#26157**（fork 分支 `add-doc-write-gate`，条目 commit d100059，category=docs，含 guard/路由披露）。Discover 长描述取 `MARKET-COPY.md`。
- 本机装载闭环：升级后完全重启 DSH 一次才算发布验收（档案纪律，doc-work PUBLISH-DELIVERY 同款）。

## 全量测试结论（2026-12-24 活体＋静态）

- 静态：单元 24/24（1.3.1 源码）、selfcheck/host-sim/client-sim 全绿。
- 活体（挂载 1.3.0）：候选/回访上限/出生证/拒绝矩阵/学习回环/apply_patch/统计/持久化全对；真实受管文档违规写被拒且零改动。
- 已修的不符项：改写措辞、asked 校验、apply_patch 教学、版本漂移。如实保留的边界：管道外直改不覆盖（README 已声明）；面板死绑定标记已有（`client.js:116` 的 gone 徽章），非缺陷。

## 未结事项

- 面板残留测试绑定 `mmy1cwfc2`（gate-test-A.md，已删文件→exists:false）：模型不可解绑，待用户在面板手动移除；两条测试询问计数（同文件与 `D:/不存在/幽灵.md`）留在 asked 表，500 键上限内无害。
- 修码后完全重启 DSH，并用 `doc_gate_status` 验 version=1.3.2（版本单源生效的闭环证据）。

## 同步口径

- 正式 → 稿：源码与文档 8 类文件 Copy-Item + Get-FileHash 逐一对齐（除各自独有的角色说明文件外全同即合格：正式独有以下《项目档案》与《MARKET-COPY》，稿独有以下《副本说明》）；禁止反向（稿→正式）单飞。
- 回归执行器：本机无 PATH node，用 `ELECTRON_RUN_AS_NODE=1` + `D:\DeepSeekharness\DeepSeek Harness.exe`（v24）跑 tests/scripts。
