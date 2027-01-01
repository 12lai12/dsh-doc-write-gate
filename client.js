// dsh-doc-write-gate v1.5.4 — client：左栏入口图标 + 整页面板 + 插件页行摘要
// 1.5.1 面板收敛：常驻「已停问的候选」卡删除，改为折叠式「降噪管理」卡（计数徽标＋按需拉取），并新增人侧忽略清单编辑区。
// 形态照本机已验证先例：__ModuleLoader__ 自包含工厂、require 仅宿主 react、无构建无裸 import。
// 官方同风格 = --dsw-alias-* token + light-dark()/color-mix() 回退 + .5px 边框 + 类名前缀 dg-。
// 布局约定（用户定案）：搜索只有一个输入框（名字→搜，绝对路径→直绑）；绑定按钮右列对齐；
// 受管清单按两态分组，命名统一取「验收基准（baseline）」一词：文档基线（followDoc，基准由文档既有结构推导）／显式规约（custom，基准为人工声明的 spec.patterns）。
// 内部 id 自 1.0 起是存储键与面板路由键，改名只动显示文案、绝不动 id，否则既有 store.json 绑定全废。
// 原「内置规范（builtin）」模式与默认判据同一套，1.4 已删除。1.5.0 修：面板旧文案还写着「白名单不叠加标题与表格检查」，与 1.4 实际行为相反。
window.__ModuleLoader__.load({ id: "dsh-doc-write-gate", factory(require) {
  const React = require("react")
  const h = React.createElement
  const API = "/api/doc-write-gate"
  const ZH = (navigator.language || "zh").toLowerCase().indexOf("zh") === 0
  const T = ZH ? {
    panel: "写入闸", managed: "受管文档", searchPh: "输入文件名搜索，或直接粘贴绝对路径",
    bind: "绑定", boundTag: "已绑定", notFound: "没有匹配的文本文档（.md/.txt/.rst/.adoc/.org 等）",
    modes: { followDoc: "文档基线（默认）", custom: "显式规约" },
    modeHint: {
      followDoc: "验收基准＝该文档的既有结构：由当前内容自动推导，无需配置，并随文档演进同步更新。仅拦截可机械判定的破坏——新增一级标题、标题层级深于 h4、表格竖线未收口或同表列数不一致。首次出现的合规写法不拦截，记入待清洗清单（findings），供定期合并时复核。",
      custom: "验收基准＝人工声明的规则集（spec.patterns，逐行正则匹配）：未命中的新增结构行直接拒绝写入，且不记入清单。文档基线层的标题与表格检查同时生效——规约是叠加，非替代（旧版为替代关系，1.4 起已改）。适用于格式需长期锁定的文档；文档结构演进后须同步扩充规则集，否则会持续拒绝合规写入。"
    },
    groupEmpty: "此组暂无文档", enabled: "受管", disabled: "暂停", remove: "解绑",
    specEdit: "编辑 spec", specCheck: "校验", budget: "预算", budgetPh: "结构行上限（留空=关）",
    save: "保存", saved: "已保存", cancel: "取消", stats: "今日判定", denies: "拒绝",
    gateOn: "闸运行中", gateErr: "闸异常（已自动放行，请查日志）", version: "版本",
    mountedAt: "挂载于", channel: "通道", empty: "还没有受管文档。在上面搜索或粘贴路径绑定。",
    gone: "文件当前读不到：绑定保留，恢复后可用", learned: "已记形态", pending: "待清洗",
    candTitle: "反复写入、建议考虑纳入（同一文档最多问两次）", mute: "不再询问",
    candMeta: (w, s) => "写入 " + w + " 次 · 结构行 " + s,
    noiseTitle: "降噪管理", noiseMeta: (d, m, g) => "待你定 " + m + " · 已拒绝 " + d + " · 忽略 " + g,
    secPending: "待你定", secDeclined: "已拒绝", showDec: (n) => "展开回看 " + n + " 条", hideDec: "收起",
    emptyAll: "没有需要处理的项", staleCore: (v) => "面板已是新版，闸内核仍是 " + v + "——完全重启 DSH 后计数才准确",
    tipForget: "清除＝重新计入候选：该文档若再被反复写入，模型会重新询问是否纳管",
    tipGone: "只清文件已不在盘上的记录，无副作用",
    tipAll: "连仍在盘上的拒绝记忆一并抹掉——这些文档日后会重新可被询问",
    tipIgnore: "命中前缀即不再观察、不再询问、不可由模型绑定；至少到盘符/根下一层，已绑定文档不受影响",
    expand: "展开", collapse: "收起", loading: "载入中…",
    mutedTag: (a, d) => d > 0 ? "被拒绝" : "已问满 " + a + "/2",
    forget: "清除记录",
    ignoreTitle: "忽略清单", ignorePh: "粘贴要忽略的目录或文件绝对路径（可一次粘多行）", ignoreAdd: "加入忽略", ignoreDel: "移除", ignoreEmpty: "暂无忽略规则",
    unnoteGone: "清理失效记录", unnoteAll: "清除全部停问", confirmAll: (n) => "再点一次确认清除 " + n + " 条",
    unnoteNone: "没有失效记录可清", unnoted: (n) => "已清除 " + n + " 条",
    selftest: "自检", selfOk: (n) => "链路自检通过 " + n + " 案", selfFail: "链路自检未过"
  } : {
    panel: "Write Gate", managed: "Guarded files", searchPh: "Type a file name to search, or paste an absolute path",
    bind: "Bind", boundTag: "bound", notFound: "No text document matched (.md/.txt/.rst/.adoc/.org)",
    modes: { followDoc: "Document baseline (default)", custom: "Declared spec" },
    modeHint: {
      followDoc: "Validation baseline: the document's own existing structure — derived from its current content, no configuration, and it tracks the document as it evolves. Only mechanically verifiable breakage is blocked: a new h1, a heading deeper than h4, an unclosed table row, or mismatched column counts within one table. A first-time shape is written and recorded in the cleanup list (findings) for the periodic consolidation pass.",
      custom: "Validation baseline: a declared rule set (spec.patterns, matched line by line). Any added structural line outside the rule set is rejected and not recorded. The document-baseline heading and table checks remain in force — a declared spec is layered on top, it does not replace them (earlier builds did; 1.4 changed that). Intended for documents whose format must stay fixed; extend the rule set as the document evolves, or valid edits keep being refused."
    },
    groupEmpty: "none in this group", enabled: "active", disabled: "paused", remove: "Unbind",
    specEdit: "Edit spec", specCheck: "Validate", budget: "Budget", budgetPh: "structural-line cap (empty=off)",
    save: "Save", saved: "Saved", cancel: "Cancel", stats: "checks today", denies: "denied",
    gateOn: "gate running", gateErr: "gate error (calls passed, see logs)", version: "version",
    mountedAt: "mounted", channel: "channel", empty: "No guarded files yet. Search or paste a path above.",
    gone: "file unreadable now; binding kept", learned: "recorded", pending: "to clean",
    candTitle: "Frequently written — consider guarding (asked at most twice)", mute: "Don't ask again",
    candMeta: (w, s) => w + " writes · " + s + " structural lines",
    noiseTitle: "Noise control", noiseMeta: (d, m, g) => m + " awaiting you · " + d + " declined · " + g + " ignored",
    secPending: "Awaiting you", secDeclined: "Declined", showDec: (n) => "show " + n, hideDec: "collapse",
    emptyAll: "nothing to handle", staleCore: (v) => "panel is current, gate core still " + v + " — fully restart DSH for accurate counts",
    tipForget: "Forget puts it back in the pool: further writes make it a candidate again",
    tipGone: "Removes only entries whose file no longer exists",
    tipAll: "Also erases refusal memories for files still on disk — those become askable again",
    tipIgnore: "A matching prefix stops observation, asking and model binding; must reach one level below the root",
    expand: "Expand", collapse: "Collapse", loading: "loading…",
    mutedTag: (a, d) => d > 0 ? "declined" : "asked " + a + "/2",
    forget: "Forget",
    ignoreTitle: "Ignore list", ignorePh: "Paste an absolute directory or file path to ignore", ignoreAdd: "Ignore", ignoreDel: "Remove", ignoreEmpty: "no ignore rules",
    unnoteGone: "Clear stale", unnoteAll: "Clear all muted", confirmAll: (n) => "Click again to clear all " + n,
    unnoteNone: "no stale records", unnoted: (n) => "cleared " + n,
    selftest: "Self-test", selfOk: (n) => "chain self-test passed (" + n + ")", selfFail: "self-test failed"
  }
  const CSS = [
    ".dg-page{font-family:var(--dsw-font-family,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Hiragino Sans GB','Microsoft YaHei','Helvetica Neue',Helvetica,Arial,sans-serif);font-size:13px;line-height:1.5;color:light-dark(#222,#eee);padding:18px clamp(20px,4vw,72px) 10px;display:flex;flex-direction:column;gap:10px;width:100%;height:100%;box-sizing:border-box;overflow:hidden}",
    ".dg-inline{display:flex;flex-direction:column;gap:8px}",
    ".dg-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:10px;padding:2px 6px 24px 2px;scrollbar-width:thin;scrollbar-color:color-mix(in srgb,currentColor 20%,transparent) transparent}",
    ".dg-body::-webkit-scrollbar{width:8px}",
    ".dg-body::-webkit-scrollbar-thumb{background:color-mix(in srgb,currentColor 18%,transparent);border-radius:4px;border:2px solid transparent;background-clip:padding-box}",
    ".dg-body::-webkit-scrollbar-thumb:hover{background:color-mix(in srgb,currentColor 30%,transparent);background-clip:padding-box}",
    ".dg-body::-webkit-scrollbar-track{background:transparent}",
    ".dg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(400px,1fr));gap:8px}",
    ".dg-grid>*{min-width:0}",
    ".dg-hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap}",
    ".dg-hd strong{font-size:14px;font-weight:500}",
    ".dg-badge{border:.5px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:6px;padding:1px 7px;font-size:11px;line-height:1.5;font-variant-numeric:tabular-nums;color:color-mix(in srgb,currentColor 60%,transparent);background:light-dark(#fafafa,#1b1b1c);white-space:nowrap}",
    ".dg-ok{color:color-mix(in srgb,currentColor 60%,transparent)}",
    ".dg-err{color:var(--dsw-alias-state-error-primary,#ff3b30)}",
    ".dg-card{border:.5px solid color-mix(in srgb,currentColor 14%,transparent);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;background:light-dark(#fff,#232324)}",
    ".dg-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}",
    ".dg-hit{display:flex;align-items:center;gap:10px}",
    ".dg-hit .dg-path{flex:1;min-width:0}",
    ".dg-btnfix{min-width:60px;text-align:center;justify-content:center;flex:none}",
    ".dg-name{font-weight:500;font-size:13px}",
    ".dg-path{color:color-mix(in srgb,currentColor 55%,transparent);font-size:11px;word-break:break-all;font-variant-numeric:tabular-nums}",
    ".dg-seg{display:inline-flex;border:.5px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:8px;overflow:hidden}",
    ".dg-seg button{border:0;background:transparent;padding:3px 9px;font:inherit;font-size:12px;cursor:pointer;color:color-mix(in srgb,currentColor 60%,transparent)}",
    ".dg-seg button:hover{background:color-mix(in srgb,currentColor 6%,transparent)}",
    ".dg-seg button.on{background:light-dark(#222,#e8e8e8);color:light-dark(#fff,#222)}",
    ".dg-btn{font:inherit;font-size:12px;font-weight:500;background:light-dark(#fafafa,#1b1b1c);color:light-dark(#222,#eee);border:.5px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:8px;padding:4px 12px;cursor:pointer;box-sizing:border-box;transition:background 140ms}",
    ".dg-btn:hover{background:color-mix(in srgb,currentColor 8%,light-dark(#fafafa,#1b1b1c))}",
    ".dg-input{font:inherit;font-size:12px;color:inherit;background:light-dark(#fafafa,#1b1b1c);border:.5px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:8px;padding:5px 10px;min-height:28px;min-width:0;flex:1;box-sizing:border-box}",
    ".dg-list{display:flex;flex-direction:column;gap:6px}",
    ".dg-item{border:.5px solid color-mix(in srgb,currentColor 12%,transparent);border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;background:light-dark(#fbfbfc,#1d1d1e)}",
    ".dg-item.off{opacity:.55}",
    ".dg-spec{width:100%;min-height:96px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace;font-size:11px;line-height:1.5;border:.5px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:8px;padding:6px;background:light-dark(#f7f7f8,#1b1b1c);color:inherit;box-sizing:border-box;resize:vertical}",
    ".dg-hint{font-size:11px;line-height:1.5;color:color-mix(in srgb,currentColor 55%,transparent)}",
    ".dg-sec{font-size:12px;font-weight:500;color:color-mix(in srgb,currentColor 65%,transparent);display:flex;align-items:center;gap:6px}",
    ".dg-fold{cursor:pointer;user-select:none}",
    ".dg-group{display:flex;flex-direction:column;gap:6px;padding-top:2px}",
    ".dg-suggest{position:relative}",
    ".dg-suggest .dg-input{padding-right:30px}",
    ".dg-suggest .dg-hit{position:relative}",
    ".dg-search-ic{position:absolute;right:9px;top:50%;transform:translateY(-50%);width:14px;height:14px;color:color-mix(in srgb,currentColor 45%,transparent);pointer-events:none}",
    ".dg-dd{position:absolute;top:100%;left:0;right:0;z-index:30;display:flex;flex-direction:column;gap:4px;max-height:320px;overflow:auto;padding:6px;border:.5px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:10px;background:light-dark(#fff,#232324);box-shadow:0 10px 30px rgba(0,0,0,.16)}"
  ].join("\n")
  const PATHISH = /^([a-z]:[\\/]|[\\/])/i
  async function post(seg, body) {
    const r = await fetch(API + "/" + seg, { method: "POST", credentials: "same-origin", cache: "no-store",
      headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) })
    const j = await r.json().catch(() => ({ ok: false, error: "bad json" }))
    if (!r.ok || j.ok === false) throw new Error(j.error || ("HTTP " + r.status))
    return j.value !== undefined ? j.value : j
  }
  function DocGateIcon(props) {
    const p = props || {}
    const size = typeof props === "number" ? props : (p.size != null ? p.size : 18)
    return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true },
      h("rect", { x: 5, y: 3, width: 14, height: 18, rx: 2, stroke: "currentColor", strokeWidth: 1.8 }),
      h("line", { x1: 8, y1: 7, x2: 16, y2: 7, stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" }),
      h("line", { x1: 8, y1: 10.5, x2: 13, y2: 10.5, stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" }),
      h("circle", { cx: 15.2, cy: 15.2, r: 2.6, stroke: "currentColor", strokeWidth: 1.8 }),
      h("line", { x1: 15.2, y1: 12.6, x2: 15.2, y2: 11.2, stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" }))
  }
  function BindingRow({ b, onChange, onRemove }) {
    const [editing, setEditing] = React.useState(false)
    const [specText, setSpecText] = React.useState("")
    const [budget, setBudget] = React.useState(b.budget && b.budget.hard ? String(b.budget.hard) : "")
    const [msg, setMsg] = React.useState("")
    const patch = (p) => onChange(Object.assign({}, b, p))
    const headRow = h("div", { className: "dg-row" },
      h("span", { className: "dg-name" }, b.label || b.path),
      h("span", { className: "dg-badge" + (b.exists ? " dg-ok" : " dg-err") }, b.exists ? T.enabled : T.gone),
      h("span", { style: { flex: 1 } }),
      h("button", { className: "dg-btn", onClick: () => onRemove(b.id) }, T.remove))
    const pathRow = h("div", { className: "dg-path" }, b.path)
    const modeButtons = Object.keys(T.modes).map((m) =>
      h("button", { key: m, className: b.mode === m ? "on" : "", onClick: () => patch({ mode: m }) }, T.modes[m]))
    const modeRow = h("div", { className: "dg-row" },
      h("div", { className: "dg-seg" }, modeButtons),
      h("span", { className: "dg-hint" }, b.pendingFindings ? "(" + T.pending + " " + b.pendingFindings + " 条)" : (b.learnedShapes ? "(" + T.learned + " " + b.learnedShapes + ")" : "")))
    const hintRow = h("div", { className: "dg-hint" }, T.modeHint[b.mode] || T.modeHint.followDoc)
    const budgetInput = h("input", {
      className: "dg-input", style: { width: 70, flex: "none" }, placeholder: T.budgetPh, value: budget,
      onChange: (e) => setBudget(e.target.value),
      onBlur: () => patch({ budget: Number(budget) > 0 ? { hard: Number(budget) } : null })
    })
    const budgetRow = h("div", { className: "dg-row" }, h("span", { className: "dg-sec" }, T.budget), budgetInput)
    let customBlock = null
    if (b.mode === "custom") {
      const editBtn = h("button", { className: "dg-btn", onClick: () => {
        setSpecText(JSON.stringify(b.spec || { patterns: ["^## .+$", "^- .+$"] }, null, 2)); setEditing(!editing)
      } }, T.specEdit)
      const btnRow = h("div", { className: "dg-row" }, editBtn)
      let editor = null
      if (editing) {
        const area = h("textarea", { className: "dg-spec", value: specText, onChange: (e) => setSpecText(e.target.value) })
        const validateBtn = h("button", { className: "dg-btn", onClick: async () => {
          try { const r = await post("validate", { spec: JSON.parse(specText) }); setMsg(r.ok ? "OK" : (r.errors || []).join("; ")) }
          catch (e) { setMsg(String(e.message || e)) }
        } }, T.specCheck)
        const saveBtn = h("button", { className: "dg-btn", onClick: async () => {
          try { const spec = JSON.parse(specText); await post("validate", { spec }); await patch({ spec }); setMsg(T.saved); setEditing(false) }
          catch (e) { setMsg(String(e.message || e)) }
        } }, T.save)
        const msgSpan = msg ? h("span", { className: "dg-hint" }, msg) : null
        const actionRow = h("div", { className: "dg-row" }, validateBtn, saveBtn, msgSpan)
        editor = h("div", { style: { display: "flex", flexDirection: "column", gap: 6, marginTop: 6 } }, area, actionRow)
      }
      customBlock = h("div", null, btnRow, editor)
    }
    return h("div", { className: "dg-item" + (b.enabled ? "" : " off") }, headRow, pathRow, modeRow, hintRow, budgetRow, customBlock)
  }
  function Panel() {
    const [snap, setSnap] = React.useState(null)
    const [err, setErr] = React.useState("")
    const reload = React.useCallback(() => { post("describe").then((v) => { setSnap(v); setErr("") }).catch((e) => setErr(String(e.message || e))) }, [])
    React.useEffect(() => { reload() }, [reload])
    const [self, setSelf] = React.useState(null)
    const [q, setQ] = React.useState("")
    const [hits, setHits] = React.useState(null)
    const applyBindings = async (list) => {
      try { const v = await post("mutate", { bindings: list }); setSnap(v) } catch (e) { alert(String(e.message || e)) }
    }
    const current = (snap && snap.bindings) || []
    const toWire = (b) => ({ id: b.id, path: b.path, label: b.label, mode: b.mode, enabled: b.enabled, budget: b.budget, spec: b.spec, rationaleKeys: b.rationaleKeys })
    const bindPath = (p) => applyBindings(current.concat([{ mode: "followDoc", enabled: true, path: p }]))
    const [open, setOpen] = React.useState(false)
    const [noiseOpen, setNoiseOpen] = React.useState(false)
    const [muted, setMuted] = React.useState(null)
    const [ig, setIg] = React.useState("")
    const [confirmAll, setConfirmAll] = React.useState(false)
    const [showDec, setShowDec] = React.useState(false)
    const [noiseMsg, setNoiseMsg] = React.useState("")
    const pendingN = (snap && snap.mutedPending) || 0
    const mutedTotal = (snap && snap.mutedCount) || 0
    const declinedN = Math.max(0, mutedTotal - pendingN)
    const igN = ((snap && snap.ignore) || []).length
    const mutedRow = (cd) => h("div", { key: cd.path, className: "dg-hit" },
      h("span", { className: "dg-path" }, cd.path),
      h("span", { className: "dg-badge" }, T.mutedTag(cd.asked, cd.declined)),
      h("button", { className: "dg-btn dg-btnfix", onClick: () => bindPath(cd.path) }, T.bind),
      h("button", { className: "dg-btn dg-btnfix", title: T.tipForget, onClick: async () => {
        try { await post("unnote", { path: cd.path }); setMuted(await post("muted", showDec ? { all: true } : {})); reload() } catch (er) { setErr(String(er.message || er)) } } }, T.forget))
    const toggleDec = async () => {
      try { const all = !showDec; setMuted(await post("muted", all ? { all: true } : {})); setShowDec(all) } catch (er) { setErr(String(er.message || er)) }
    }
    const runUnnote = async (all) => {
      try {
        const v = await post("unnote-all", all ? { all: true } : {})
        setSnap(v.snapshot)
        setMuted(await post("muted"))
        setConfirmAll(false)
        setNoiseMsg(v.removed ? T.unnoted(v.removed) : T.unnoteNone)
      } catch (err) { setErr(String(err.message || err)) }
    }
    const toggleNoise = async () => {
      const n = !noiseOpen
      setNoiseOpen(n)
      if (n && muted === null) { try { setMuted(await post("muted")) } catch (e) { setErr(String(e.message || e)); setMuted([]) } }
    }
    const timer = React.useRef(null)
    const leaveTimer = React.useRef(null)
    const cancelLeave = () => { if (leaveTimer.current) { clearTimeout(leaveTimer.current); leaveTimer.current = null } }
    const scheduleLeave = () => { cancelLeave(); leaveTimer.current = setTimeout(() => setOpen(false), 260) }
    const runSearch = (v) => {
      const t = String(v || "").trim()
      if (!t) { setHits(null); setOpen(false); return }
      if (PATHISH.test(t)) { setHits([{ path: t.replace(/[\\/]+/g, "/"), direct: true }]); setOpen(true); return }
      if (t.length < 2) return
      post("search", { q: t }).then((r) => { setHits(r.files); setOpen(true) }).catch(() => { setHits([]); setOpen(true) })
    }
    const onInput = (e) => {
      const v = e.target.value
      setQ(v)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => runSearch(v), 350)
    }
    const closeSuggest = () => { cancelLeave(); setOpen(false); setHits(null); setQ("") }
    const hitRow = (f) => h("div", { key: f.path, className: "dg-hit" },
      h("span", { className: "dg-path" }, f.path),
      f.bound ? h("span", { className: "dg-badge dg-btnfix" }, T.boundTag)
        : h("button", { className: "dg-btn dg-btnfix", onClick: () => { bindPath(f.path); closeSuggest() } }, T.bind))
    const groups = ["followDoc", "custom"].map((m) => {
      const list = current.filter((b) => b.mode === m)
      return h("div", { key: m, className: "dg-group" },
        h("div", { className: "dg-sec" }, T.modes[m], h("span", { className: "dg-badge" }, String(list.length))),
        list.length === 0 ? h("div", { className: "dg-hint" }, T.groupEmpty)
          : h("div", { className: "dg-list dg-grid" }, list.map((b) => h(BindingRow, { key: b.id, b,
              onChange: (nb) => applyBindings(current.map((x) => (x.id === nb.id ? toWire(nb) : toWire(x)))),
              onRemove: (id) => applyBindings(current.filter((x) => x.id !== id).map(toWire)) }))))
    })
    return h("div", { className: "dg-page" },
      h("style", null, CSS),
      h("div", { className: "dg-hd" },
        h("strong", null, T.panel),
        snap ? h("span", { className: "dg-badge" + (snap.guardError ? " dg-err" : " dg-ok") }, snap.guardError ? T.gateErr : T.gateOn) : null,
        snap ? h("span", { className: "dg-badge" }, T.version + " " + snap.version) : null,
        snap ? h("span", { className: "dg-badge" }, T.channel + " " + snap.channel) : null,
        snap ? h("span", { className: "dg-badge" }, T.stats + " " + snap.stats.checked + " / " + T.denies + " " + Object.values(snap.stats.denied || {}).reduce((a, c) => a + c, 0)) : null,
        h("button", { className: "dg-btn", onClick: async () => { try { setSelf(await post("selftest")) } catch (e) { setSelf({ ok: false, cases: [], note: String(e.message || e) }) } } }, T.selftest)),
      self ? h("div", { className: "dg-hint" + (self.ok ? "" : " dg-err") }, self.ok ? T.selfOk(self.total || (self.cases || []).length) : T.selfFail + "：" + (self.cases || []).filter((c) => !c.pass).map((c) => c.name + (c.detail ? "（" + c.detail + "）" : "")).join("；") + (self.note ? " " + self.note : "")) : null,
      err ? h("div", { className: "dg-badge dg-err" }, err) : null,
      snap && snap.mutedPending === undefined ? h("div", { className: "dg-badge dg-err" }, T.staleCore(snap.version)) : null,
      h("div", { className: "dg-body" },
      h("div", { className: "dg-card" },
        h("div", { className: "dg-suggest", onMouseEnter: () => { cancelLeave(); if (hits) setOpen(true) }, onMouseLeave: scheduleLeave, onFocus: () => { cancelLeave(); if (hits) setOpen(true) } },
          h("div", { className: "dg-hit" },
            h("svg", { className: "dg-search-ic", viewBox: "0 0 24 24", fill: "none", "aria-hidden": true },
              h("circle", { cx: 11, cy: 11, r: 6.5, stroke: "currentColor", strokeWidth: 1.8 }),
              h("path", { d: "m16 16 4.2 4.2", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" })),
            h("input", { className: "dg-input", placeholder: T.searchPh, value: q, onChange: onInput, onKeyDown: (e) => { if (e.key === "Enter") runSearch(q) } })),
          open && hits ? h("div", { className: "dg-dd" },
            hits.length === 0 ? h("div", { className: "dg-hint", style: { padding: "4px 6px" } }, T.notFound)
              : hits.map(hitRow)) : null)),
      snap && snap.candidates && snap.candidates.length ? h("div", { className: "dg-card" },
        h("div", { className: "dg-sec" }, T.candTitle),
        h("div", { className: "dg-list" }, snap.candidates.map((cd) => h("div", { key: cd.path, className: "dg-hit" },
          h("span", { className: "dg-path" }, cd.path),
          h("span", { className: "dg-badge" }, T.candMeta(cd.writes, cd.structural)),
          cd.asked > 0 ? h("span", { className: "dg-badge" }, "已问 " + cd.asked + "/2") : null,
          h("button", { className: "dg-btn dg-btnfix", onClick: () => bindPath(cd.path) }, T.bind),
          h("button", { className: "dg-btn dg-btnfix", onClick: async () => { try { await post("note", { path: cd.path, kind: "declined" }); reload() } catch (e) {} } }, T.mute))))) : null,
      h("div", { className: "dg-card" },
        h("div", { className: "dg-sec dg-fold", onClick: toggleNoise }, T.noiseTitle,
          h("span", { className: "dg-badge" }, T.noiseMeta(declinedN, pendingN, igN)),
          h("span", { className: "dg-badge" }, noiseOpen ? T.collapse : T.expand)),
        noiseOpen ? h("div", { className: "dg-list" },
          muted === null ? h("div", { className: "dg-hint" }, T.loading) : null,
          muted !== null && pendingN === 0 && declinedN === 0 && igN === 0 ? h("div", { className: "dg-hint" }, T.emptyAll) : null,
          pendingN > 0 ? h("div", { className: "dg-sec" }, T.secPending, h("span", { className: "dg-badge" }, String(pendingN))) : null,
          muted !== null ? muted.filter((x) => x.declined <= 0).map(mutedRow) : null,
          declinedN > 0 ? h("div", { className: "dg-hit" },
            h("div", { className: "dg-sec", style: { flex: "1 1 auto" } }, T.secDeclined, h("span", { className: "dg-badge" }, String(declinedN))),
            h("button", { className: "dg-btn dg-btnfix", onClick: toggleDec }, showDec ? T.hideDec : T.showDec(declinedN))) : null,
          showDec && muted !== null ? muted.filter((x) => x.declined > 0).map(mutedRow) : null,
          h("div", { className: "dg-sec", style: { marginTop: "8px" } }, T.ignoreTitle, h("span", { className: "dg-badge" }, String(igN))),
          igN === 0 ? h("div", { className: "dg-hint", title: T.tipIgnore }, T.ignoreEmpty) : null,
          ((snap && snap.ignore) || []).map((x) => h("div", { key: x.prefix, className: "dg-hit" },
            h("span", { className: "dg-path" }, x.show || x.prefix),
            h("button", { className: "dg-btn dg-btnfix", onClick: async () => {
              try { const v = await post("ignore", { op: "del", prefix: x.prefix }); setSnap(v.snapshot); setMuted(await post("muted")) } catch (e) { setErr(String(e.message || e)) } } }, T.ignoreDel))),
          h("div", { className: "dg-hit" },
            h("input", { className: "dg-input", placeholder: T.ignorePh, value: ig, onChange: (e) => setIg(e.target.value), style: { flex: "1 1 auto", minWidth: "0" } }),
            h("button", { className: "dg-btn dg-btnfix", title: T.tipIgnore, onClick: async () => {
              try { const v = await post("ignore", { op: "add", prefix: ig }); setSnap(v.snapshot); setIg(""); setMuted(await post("muted")) } catch (e) { setErr(String(e.message || e)) } } }, T.ignoreAdd)),
          noiseMsg ? h("div", { className: "dg-hint" }, noiseMsg) : null,
          h("div", { className: "dg-hit", style: { justifyContent: "flex-end" } },
            h("button", { className: "dg-btn dg-btnfix", title: T.tipGone, onClick: () => runUnnote(false) }, T.unnoteGone),
            h("button", { className: "dg-btn dg-btnfix" + (confirmAll ? " dg-err" : ""), title: T.tipAll, onClick: () => {
              if (confirmAll) { runUnnote(true) } else { setConfirmAll(true); setNoiseMsg("") } } },
              confirmAll ? T.confirmAll(mutedTotal) : T.unnoteAll)))
          : null),
      h("div", { className: "dg-card" },
        h("div", { className: "dg-sec" }, T.managed),
        current.length === 0 ? h("div", { className: "dg-hint" }, T.empty) : null,
        groups)))
  }
  function Summary() {
    const [snap, setSnap] = React.useState(null)
    React.useEffect(() => { post("describe").then(setSnap).catch(() => {}) }, [])
    const n = snap && snap.bindings ? snap.bindings.filter((b) => b.enabled && b.exists).length : 0
    return h("div", { className: "dg-inline" },
      h("style", null, CSS),
      snap ? h("div", { className: "dg-row" },
        h("span", { className: "dg-badge" + (snap.guardError ? " dg-err" : " dg-ok") }, snap.guardError ? T.gateErr : T.gateOn),
        h("span", { className: "dg-badge" }, n + " 份受管"),
        h("span", { className: "dg-badge" }, T.denies + " " + Object.values(snap.stats.denied || {}).reduce((a, c) => a + c, 0))) : null)
  }
  return {
    inject: ["slots"],
    apply(ctx) {
      ctx.slots.inject("sidebar.panellist", () =>
        ctx.slots.register({ name: "sidebar.panellist", id: "dsh-doc-write-gate", order: 40, label: () => T.panel }, DocGateIcon))
      ctx.slots.inject("main", () =>
        ctx.slots.register({ name: "main", key: "dsh-doc-write-gate" }, Panel))
      ctx.slots.inject("plugins.row.config", () =>
        ctx.slots.register({ name: "plugins.row.config", key: "dsh-doc-write-gate#doc-write-gate" },
          (props) => (props && props.view === "summary" ? h(Summary, null) : h(Panel, null))))
    }
  }
} })
