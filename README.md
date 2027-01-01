# dsh-doc-write-gate

<p align="center"><a href="README.zh.md">中文</a> | English</p>

> **What it saves you:** long-lived docs drift a little with every AI edit — broken heading levels, torn tables — and cleaning that up after the fact is often half a day. This gate turns *after-the-fact cleanup* into an *at-write-time check*: only provable breakage is blocked, everything else accumulates in a cleanup list. **Want your own variant?** The whole validator is a single `index.js` (MIT) — adapt the rules to your own doc protocol.

A pre-write validator for documents that stay under maintenance across sessions. When `write`, `edit`, or `apply_patch` adds net-new structural lines — headings, list items, table rows — to a bound file, the gate **blocks only mechanically verifiable breakage** (heading out of range, a table torn apart, whitelist violation, hard budget overflow); stylistic drift and dangling references are never blocked — they accumulate in a **cleanup list** (`findings`) that you read during periodic consolidation. Scope: this plugin validates document **structure**, not content. It does not judge wording, accuracy, or taste, and it does not lock files — edits made outside the tool pipeline are not covered. The trigger for using it is document lifespan (maintained across sessions), not model quality.

> v1.4 replaced the judging core. The previous followDoc mode compared new lines against a per-sentence fingerprint: measured on real documents under active maintenance, 87% of legitimate additions had to self-declare a format change before they could be written, and blocked models fell back to appending unmarked prose at the end of the file — which is exactly the rambling the gate was meant to prevent. Denials are now narrowed; everything else became a list.

## Features

- Bound per file, works across workspaces: search by file name in the panel (scans registered workspaces for .md/.txt/.rst, skipping directories whose name starts with `.` or `_`) or paste an absolute path.
- **Blocks only unambiguous mechanical violations** (this is the default; the former built-in charter mode used the exact same rules and was removed in 1.4):
  - a new `#` H1 (one per document) or a heading deeper than h4;
  - a table row not closed with a pipe; a table block whose column counts disagree within one commit (it renders broken);
  - declared spec (opt-in tightening): a `patterns` rule set and optional `headingMax` **applied on top of** the baseline rules, never instead of them; the rule set is declared by a human in the panel and the gate never widens it. See [Validation baselines](#validation-baselines).
  - optional line budget: evaluated as `current + added − removed`, so an in-commit merge still fits (one in, one out).
- **The document baseline records instead of blocking**: the first appearance of a marker kind, a heading-depth jump, a table whose column count matches no existing table, or a commit that nets out two or more headings (or eight or more structural lines) all land in `findings`. The same shape is not reported twice.
- **Reference check**: path/file pointers cited in new lines that do not exist on disk are recorded (`GATE-W-DEAD-REF`). Extraction is deliberately conservative — drive-letter or known top-level roots only, no globs — so it under-reports rather than nags. When the host exposes no workspace list, candidate roots fall back to the ancestors of bound files (fixed in 1.4.2: an uppercase drive letter used to slip past the absolute-path test and leave this check nearly blind).
- Judged against the resulting text, not the submitted fragment: an `edit` is reinserted into the file on disk before the diff is taken (since 1.4.2), so submitting part of a table row is no longer mistaken for a table of another width.
- Structural lines only (headings, list items, table rows); prose is untouched. Deletions, reordering (multiset diff yields nothing new) and demoting content out of structural lines always pass — a large net deletion is only listed, never blocked, because merging sections is exactly what a cleanup pass does.
- Structured rejection text: code + offending lines + fix. A denial does not end the model's turn; resubmit after fixing.
- Single source of truth: the panel and `doc_gate_status` read the same snapshot (version, bindings, day counters, last denial, per-binding `findings` and `rules`). The heartbeat file is an optional advanced knob.
- State lives plugin-side and never enters the managed document: settings when installed from npm (no restart to persist), `~/.dsh/doc-write-gate/store.json` in linked development mode. The cleanup list follows the same rule and is cleared on unbind.
- No mandatory rationale line, and no switch for it either. "every addition must carry a rationale" is a cleanup-time judgement, not a mechanically provable violation; the short-lived `requireRationale` flag was removed along with the charter mode.
- Internal errors fail open: the write goes through and the failure is flagged.

## Validation baselines

Every binding is judged against a **baseline**: the definition of which shapes this file may contain. Two are available, selected per file in the panel.

| | Document baseline (default) | Declared spec |
|---|---|---|
| Internal id | `followDoc` | `custom` |
| Where the baseline comes from | derived automatically from the file's existing structure on disk | declared by you as `spec.patterns` (one regex per added structural line) with optional `headingMax` |
| A shape the file has never used | written; recorded once as `GATE-W-NEW-KIND`, `GATE-W-TABLE-COLS` or `GATE-W-DEPTH-JUMP` | rejected as `GATE-E-STYLE-DRIFT`; nothing is recorded |
| Maintenance cost | none — it tracks the document as the document grows | manual — the rule set has to be extended as the document evolves |
| Heading and table checks | in force | in force as well: since 1.4 a declared spec is layered on top, it never replaces them |
| Who may change it | the gate binds new files this way, and a model may only ever bind this | panel only; a model cannot select, widen or unbind it |
| Use it for | living documents: knowledge bases, project archives, handbooks | frozen formats: delivery templates, ledgers with a fixed header, files where a new shape is itself the signal you want |

Two consequences worth knowing before you pick. A permissive rule set is not a disabled gate: with `patterns: ["^.*$"]` the heading and table checks still reject breakage, only the whitelist becomes inert. And a rule set that lags behind the document will keep refusing valid edits — for a file still growing, stay on the document baseline.

## Requirements & Install

- DSH ≥ 0.3.0-rc.1.
- Install from the plugins page (package name or local path), then fully restart DSH once.

## Usage

1. Open the gate panel from the left rail: search or paste a path → bind, and the file lands on the document baseline. Switch a file to a declared spec, set a budget, or add `headingMax` only when you actually need the format frozen — and keep the rule set updated afterwards.
2. From then on hard violations get rejected; ordinary maintenance (adding an entry, opening a section, correcting an old conclusion) goes through untouched.
3. Before a cleanup pass, have the model call `doc_gate_status` and read each binding's `findings` — dangling paths and newly introduced shapes pile up there, and working the list beats rereading the whole file.

## The cleanup list (why nothing is blocked for taste)

The real decay in cross-session documents is global: entries that should be merged, facts that should be dropped, sections that should move. None of that is decidable at the moment of a single write. Pretending otherwise locks out good content. So the gate takes only the local half of the job:

- **Rejected at write time**: anything mechanically provable to be broken.
- **Recorded after the write**: anything a human must judge.
- **Always allowed**: deleting, merging, reordering — the cleanup actions themselves. A commit that removes two or more headings is listed, so an accidental truncation leaves a trace instead of vanishing unnoticed.

## Revisit Protocol (new files and the asking cap)

The gate protects existing text — **protection is earned, not presumed**:

- **New files are never bound or asked about**: write freely first. `doc_gate_bind` rejects paths that do not exist or hold no structural line.
- **The gate watches who is actually being maintained**: an unbound file written 2+ times with a skeleton shows up in `candidates` (also visible in the panel, with bind / mute buttons).
- **The model may ask at most twice**: record every ask with `outcome=asked`; two asks permanently mute the file, and one explicit `declined` mutes it forever. Counters persist across restarts.
- **Muted files stop crowding the panel**: the "Noise control" card is one collapsed line (`N declined · M unanswered · K ignore rules`); the list is fetched only when you expand it, and it is driven by the ask memory rather than the observation state, so nothing silently disappears after a restart.
- **A refusal is terminal**: files you explicitly declined are counted but not listed — keeping that memory is what guarantees they are never asked about again, and the panel never grows. Expand "Show N declined" to review them; only files where the model asked twice with no answer are listed by default, since that is the case where you might change your mind.
- **Two bulk actions**: "Clear stale" removes only entries whose file no longer exists (free of side effects); "Clear all muted" needs a second confirming click, because it also erases refusal memories — those files become askable again. Per-row "Forget" does the same for one file.
- **Ignore list**: register a directory or file prefix in the panel (at least one level below the root). A match stops observation, removes it from candidates and blocks model binding — one rule silences a whole class of paths (archives, scratch output). Bound files outrank ignore rules, and only a human can edit the list.
- Users can bind/unbind/change modes in the panel anytime — loosening constraints is a human-only lever; the model can only add bindings, and must justify them.

## Error Codes

Denials (the write does not happen):

| Code | Trigger | Fix |
|---|---|---|
| GATE-E-HEADING-DEPTH | A new h1, or a heading deeper than h4 | Drop the level; fold into a parent section |
| GATE-E-TABLE-SHAPE | Table row not closed with `|` | Close the row |
| GATE-E-TABLE-COLS | Column counts disagree inside one table block of the same commit | Align the columns; start a separate table after a blank line |
| GATE-E-STYLE-DRIFT | custom bindings only (after the mechanical checks pass): outside `spec.patterns` or beyond `headingMax` | Conform, or add the shape to the spec in the panel |
| GATE-E-BUDGET | `current + added − removed` exceeds the hard budget | Merge or delete an equal number of lines in the same commit |
| GATE-E-BAD-SPEC | custom spec missing or containing an invalid regex | Repair the spec or switch source |

List codes (write succeeds; accumulated in `findings`):

| Code | Meaning |
|---|---|
| GATE-W-NEW-KIND | First use of a marker kind in this document |
| GATE-W-DEPTH-JUMP | Heading nested deeper than one level past the document's own deepest — observable only while the document has not yet reached h4, since h5+ is denied outright |
| GATE-W-TABLE-COLS | New table matches no existing column count (possibly an orphan row) |
| GATE-W-DEAD-REF | A path cited in the new content does not exist |
| GATE-W-STRUCT-LOSS | One commit nets out two or more headings, or eight or more structural lines — check it was not an accidental truncation |

## Boundaries

- Coverage is the tool pipeline (`write`/`edit`/`apply_patch`). Direct edits from `pwsh` or an external editor bypass it — **a deliberate trade-off, not an oversight**: this is a write-protocol coach for agents, not a file lock. The legitimate escape hatches (deletion, demotion, reordering) stay open on purpose, and the only loosening levers (unbind / spec / budget) live on the human side of the panel.
- List codes are heuristic and may misreport. That is precisely why they never block a write — they hand you a sheet at cleanup time.
- Dead references resolve against the workspace roots of the binding; a renamed or moved target is reported as dangling for a human to decide (fix the pointer, or drop the entry).
- Relative paths bind by longest suffix match; for important documents use absolute paths.
- Recorded shapes and the cleanup list live plugin-side, cleared on unbind; the document itself stays untouched — no inline charter block, no forced rationale lines.
- After changing bindings or paths in the panel, fully restart DSH: the runtime reads storage once at load.

## Advanced Config (cordis.patch.yml `config`)

`bindings` (seed on first mount), `heartbeatFile` (default: `<storeDir>/gate-heartbeat.json`), `storeDir` (file channel directory, default `~/.dsh/doc-write-gate`).

## License

MIT


---

> ⭐ If this project saved you an afternoon, or sparked an idea — please leave a Star. It's the simplest way to keep these tools maintained.
