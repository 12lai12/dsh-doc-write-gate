# dsh-doc-write-gate

<p align="center"><a href="README.zh.md">中文</a> | English</p>

A write-protocol plugin for long-lived documents. When `write`, `edit`, or `apply_patch` adds net-new structural lines to a bound file, it **blocks only mechanically provable breakage** (heading out of range, a table torn apart, whitelist violation, hard budget overflow); stylistic drift and dangling references are never blocked — they accumulate in a **cleanup list** (`findings`) for your periodic consolidation pass. The trigger for using it is document lifespan (maintained across sessions), not model quality.

> v1.4 replaced the judging core. The previous followDoc mode compared new lines against a per-sentence fingerprint: measured on real documents under active maintenance, 87% of legitimate additions had to self-declare a format change before they could be written, and blocked models fell back to appending unmarked prose at the end of the file — which is exactly the rambling the gate was meant to prevent. Denials are now narrowed; everything else became a list.

## Features

- Bound per file, works across workspaces: search by name in the panel (scans registered workspaces for .md/.txt/.rst) or paste an absolute path.
- **Blocks only unambiguous mechanical violations** (this is the default; the former built-in charter mode used the exact same rules and was removed in 1.4):
  - a new `#` H1 (one per document) or a heading deeper than h4;
  - a table row not closed with a pipe; a table block whose column counts disagree within one commit (it renders broken);
  - custom spec (opt-in tightening): a `patterns` whitelist and optional `headingMax` **applied on top of** the default rules (the whitelist is set by a human — the gate never widens it on its own). A loose spec no longer removes heading and table protection.
  - optional line budget: evaluated as `current + added − removed`, so an in-commit merge still fits (one in, one out).
- **Default mode records instead of blocking**: the first appearance of a marker kind, a heading-depth jump, or a table whose column count matches no existing table all land in `findings`. The same shape is not reported twice.
- **Reference check**: path/file pointers cited in new lines that do not exist on disk are recorded (`GATE-W-DEAD-REF`). Extraction is deliberately conservative — drive-letter or known top-level roots only, no globs — so it under-reports rather than nags.
- Structural lines only (headings, list items, table rows); prose is untouched. Pure deletions, reordering (multiset diff yields nothing new) and demoting content out of structural lines always pass.
- Structured rejection text: code + offending lines + fix. A denial does not end the model's turn; resubmit after fixing.
- Single source of truth: the panel and `doc_gate_status` read the same snapshot (version, bindings, day counters, last denial, per-binding `findings` and `rules`). The heartbeat file is an optional advanced knob.
- State lives plugin-side and never enters the managed document: settings when installed from npm (no restart to persist), `~/.dsh/doc-write-gate/store.json` in linked development mode. The cleanup list follows the same rule and is cleared on unbind.
- No mandatory rationale line, and no switch for it either. "every addition must carry a rationale" is a cleanup-time judgement, not a mechanically provable violation; the short-lived `requireRationale` flag was removed along with the charter mode.
- Internal errors fail open: the write goes through and the failure is flagged.

## Requirements & Install

- DSH ≥ 0.3.0-rc.1.
- Install from the plugins page (package name or local path), then fully restart DSH once.

## Usage

1. Open the gate panel from the left rail: search or paste a path → bind and you get the default gate; tighten with a budget or a spec whitelist only if you need it.
2. From then on hard violations get rejected; ordinary maintenance (adding an entry, opening a section, correcting an old conclusion) goes through untouched.
3. Before a cleanup pass, have the model call `doc_gate_status` and read each binding's `findings` — dangling paths and newly introduced shapes pile up there, and working the list beats rereading the whole file.

## The cleanup list (why nothing is blocked for taste)

The real decay in cross-session documents is global: entries that should be merged, facts that should be dropped, sections that should move. None of that is decidable at the moment of a single write. Pretending otherwise locks out good content. So the gate takes only the local half of the job:

- **Rejected at write time**: anything mechanically provable to be broken.
- **Recorded after the write**: anything a human must judge.
- **Always allowed**: deleting, merging, reordering — the cleanup actions themselves.

## Revisit Protocol (new files and the asking cap)

The gate protects existing text — **protection is earned, not presumed**:

- **New files are never bound or asked about**: write freely first. `doc_gate_bind` rejects paths that do not exist or hold no structural line.
- **The gate watches who is actually being maintained**: an unbound file written 2+ times with a skeleton shows up in `candidates` (also visible in the panel, with bind / mute buttons).
- **The model may ask at most twice**: record every ask with `outcome=asked`; two asks permanently mute the file, and one explicit `declined` mutes it forever. Counters persist across restarts.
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
| GATE-W-DEPTH-JUMP | Heading nested deeper than the document has ever gone |
| GATE-W-TABLE-COLS | New table matches no existing column count (possibly an orphan row) |
| GATE-W-DEAD-REF | A path cited in the new content does not exist |

## Boundaries

- Coverage is the tool pipeline (`write`/`edit`/`apply_patch`). Direct edits from `pwsh` or an external editor bypass it — **a deliberate trade-off, not an oversight**: this is a write-protocol coach for agents, not a file lock. The legitimate escape hatches (deletion, demotion, reordering) stay open on purpose, and the only loosening levers (unbind / spec / budget) live on the human side of the panel.
- List codes are heuristic and may misreport. That is precisely why they never block a write — they hand you a sheet at cleanup time.
- Dead references resolve against the workspace roots of the binding; a renamed or moved target is reported as dangling for a human to decide (fix the pointer, or drop the entry).
- Relative paths bind by longest suffix match; for important documents use absolute paths.
- Recorded shapes and the cleanup list live plugin-side, cleared on unbind; the document itself stays untouched — no inline charter block, no forced rationale lines.
- After changing bindings or paths in the panel, fully restart DSH: the runtime reads storage once at load.

## Advanced Config (cordis.patch.yml `config`)

`bindings` (seed on first mount), `heartbeatFile` (optional), `storeDir` (file channel directory, default `~/.dsh/doc-write-gate`).

## License

MIT
