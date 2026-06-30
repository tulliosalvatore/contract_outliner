# Contract Outliner

A modular tool that guides an in-house counsel through **building a contract by
stacking clauses like blocks** — no blank-page drafting. The user picks a
contract type, assembles its index from suggested clauses, and drafts each
clause either by hand or through a guided yes/no question flow that assembles
the clause text. The finished draft can be reviewed via chat and exported to
Word or PDF.

## The flow

1. **Gallery** — pick one of 10 contract types (framed cards).
2. **Builder** — left pane is the contract index; right pane is a palette of
   10–25 suggested clauses. Click or drag clauses in, reorder by dragging the
   ⠿ handle.
3. **Clause editor** — open any clause and either:
   - *Draft from scratch* in a free-form editor, or
   - *Guided drafting*: answer yes/no questions (plus a free-notes field) and
     the assistant assembles the clause text, condensing answers into one
     paragraph or splitting them as appropriate.
4. **Review & export** — read the assembled document, chat with it to ask
   questions or request edits, and export to **Word** or **PDF**.

Drafts are saved automatically in the browser (localStorage), so you can close
the tab and resume later.

## Running locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build
```

## Architecture notes

- **Frontend-only prototype.** React + Vite + TypeScript, hash-routed.
- **LLM is mocked** behind a single interface (`src/llm/index.ts`). The mock
  (`src/llm/mock.ts`) produces plausible questions, jurisdiction-neutral clause
  prose, and chat replies offline. To use real Claude, implement `LlmClient`
  against a small backend proxy (the API key must stay server-side) and return
  it from `src/llm/index.ts` — no UI changes required.
- **Jurisdiction-neutral** output by design, with a standing disclaimer on the
  review page.
- **Data model** lives in `src/types.ts`; contract/clause definitions in
  `src/data/contractTypes.ts` (edit here to add or change contract types and
  their suggested clauses).

## Where to customise

| Want to… | Edit |
| --- | --- |
| Add/modify contract types or clause lists | `src/data/contractTypes.ts` |
| Change guided questions | `src/llm/mock.ts` (`QUESTION_BANK`) |
| Wire the real Claude API | `src/llm/index.ts` |
| Tweak Word/PDF output | `src/export/exporters.ts` |
