# dsh-doc-write-gate

<p align="center"><a href="README.zh.md">中文</a> | English</p>

A write-protocol validation plugin for long-lived documents. When `write`, `edit`, or `apply_patch` adds net-new structural lines to a bound file, the gate checks them against the file's declared format contract and rejects non-conforming writes with an error code and a concrete fix. The criterion is document lifespan, not model capability.

## Features

- Per-file binding, cross-workspace: search .md/.txt/.rst under registered workspaces in the panel, or paste an absolute path.
- Three style sources, chosen per file:
  - Built-in charter: rationale line required; new headings limited to h2–h4; pipe-aligned tables.
  - Follow document style (default): the skeleton is induced from the file's existing structural lines (digit/date/word-run masking); new lines must match it. A genuinely new style is admitted by declaring `理由: 新格式——<why>` and is then learned into the template.
  - Custom spec: a `patterns` regex whitelist, optional `headingMax`.
- Structural lines only (headings, list items, table rows); prose is unrestricted; pure deletions always pass; rewriting an existing structural line counts as a net addition and needs a rationale line (moving content out of structural lines passes as a pure deletion).
- Optional line budget: once the cap is reached, growth requires equal consolidation in the same commit.
- Structured rejection text: code + offending lines + fix. A denial does not end the model's turn.
- One status source for the panel and the `doc_gate_status` tool. Heartbeat file is opt-in.
- State is stored plugin-side (settings on npm installs — saves apply without restart; `~/.dsh/doc-write-gate/store.json` otherwise), never inside your documents.
- Internal gate errors pass the call through and flag themselves; the gate never blocks normal writes on its own bug.

## Requirements & Install

- DSH ≥ 0.3.0-rc.1. Fully restart DSH once after install.

## Usage

1. Open *Write Gate* in the left sidebar: search or paste a path → bind → pick a style source → optionally set a budget.
2. Structural additions to bound files are validated from then on.
3. Status: panel header or the `doc_gate_status` tool.

## Revisit Protocol (new files and the asking cap)

The gate maintains existing text — **precious is an earned status, not a presumption**. Therefore:

- **New files are never bound or asked about**: write freely first. `doc_gate_bind` rejects paths that don't exist or contain no structural lines (the gate is a maintenance gate, not a birth certificate).
- **The gate watches what keeps getting maintained**: unbound text files written 2+ times with real structure surface in `doc_gate_status` → `candidates` (also shown in the panel with one-click bind / don't-ask-again).
- **The model asks at most twice**: only when a file is a candidate with `asked<2` may the model ask whether to guard it and which style source (built-in charter / follow the file's own style; custom specs are human-panel only). Every ask is recorded via `outcome=asked`; **two asks and it's permanently silent**. An explicit refusal (`outcome=declined`) stops asking forever. Counters persist across restarts — a new session won't nag you again.
- Users can bind/unbind/change modes in the panel anytime — loosening constraints is a human-only hand; the model may only add bindings, always with a reason.

## Error Codes

| Code | Trigger | Fix |
|---|---|---|
| GATE-E-NO-REASON | Net-new structural lines without a rationale line | Add `理由: <why it belongs here>` and resubmit |
| GATE-E-STYLE-DRIFT | New lines deviate from the template/whitelist | Conform, or declare `理由: 新格式——<why>` |
| GATE-E-HEADING-DEPTH | Heading outside h2–h4 (built-in charter) | Re-level or merge into a parent section |
| GATE-E-TABLE-SHAPE | Table row not pipe-aligned (built-in charter) | Close the row with `|` |
| GATE-E-BUDGET | Budget reached and the commit still grows | Consolidate an equal number of lines in the same commit |
| GATE-E-BAD-SPEC | Custom spec missing or contains an invalid regex | Fix the spec in the panel or switch source |

## Boundaries

- Covers `write`/`edit`/`apply_patch` only; shell or external-editor writes bypass the tool pipeline — **a deliberate trade-off, not an oversight**: the gate standardizes how documents are written, it does not lock the file system. It guards against unintentional drift from casual agent writes, not against deliberate removal. Legitimate escape hatches stay open on purpose (pure deletions always pass, demoting structural lines counts as deletion, reordering never triggers); hard controls — unbinding, spec, budget — are human-only. It is a protocol coach for agent writes, not a document police.
- Validates protocol presence, not rationale quality.
- Relative paths bind by longest-suffix match; prefer absolute paths for critical files.
- Learned styles and bindings live plugin-side and are cleared on unbind.

## Advanced Config (cordis.patch.yml `config`)

`bindings` (first-mount seed), `heartbeatFile` (off by default), `storeDir` (default `~/.dsh/doc-write-gate`).

## License

MIT