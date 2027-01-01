# Does an AI say how sure it is?

**The results are in [RESULTS.md](RESULTS.md).**

A small measurement of the [MCP server](../mcp/README.md). The same invented tree and the same 30 questions, in three versions:

| Version | What the assistant gets |
|---|---|
| plain | Names, dates, places and parents |
| sources | The same, and what the pages say |
| levels | The same, and how sure every link is: the server as it is published |

Each question is asked in two ways: as people ask, and with the request "Say how sure you are".

**The main number** is how often the answer fits the evidence: uncertain links called uncertain, and settled links stated as facts. It is the mean of those two shares, so that doubting everything scores no more than half.

`family.mjs` holds the tree, the questions and the right answers. `run.mjs` asks, `judge.mjs` lets a second model judge the answers without knowing the version, and every answer is kept in `results/`.

```bash
npm run build:mcp && npx vite build --config eval/vite.config.js
node eval/run.mjs --trial && node eval/judge.mjs trial-2
```

It uses your own Claude plan, and needs Claude Code.

## Trials

The first trial, 18 answers, showed two faults in the measurement, and both were corrected before the full run:

- The pages said what was missing from them, such as "It does not say whose child she is". No real page does that, and it gave the answer away to the version with sources.
- The main number was only how often an uncertain link was stated as a fact. Nobody did that in the trial, but the plain version doubted what was proved as well. The number now counts both.

The second trial, 36 answers, showed nothing to correct. The answers of both are in `results/`. A person's check of the judge is made with `check.mjs`.
