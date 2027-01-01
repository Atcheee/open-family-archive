# Open family archive

A family tree that shows how sure each link is, and why. Work in progress.

- Every person has a level: confirmed, named, probable or unchecked. The page of a person says what the level rests on.
- Several views of the same family: a focus view, a pedigree chart, a fan chart, a descendant tree, a timeline, a map, sources and a story.
- Starts from an empty tree: you, your parents and your grandparents, one question at a time.
- Says what to look for next about each person, which book can answer it, and changes the level by the answers the visitor gives about the page.
- Opens GEDCOM files from other programs and exports them again.
- English and Swedish.
- An MCP server that lets an AI assistant read the tree with how sure every link is: see [mcp/README.md](mcp/README.md).
- No account and no server. What a visitor adds stays in their own browser, and can be saved to a file.

The example family is invented.

## Run it

```bash
npm install
npm run dev
npm test
npm run build
npm run test:browser   # walks through the built site in Chromium and WebKit (npx playwright-core install chromium webkit)
npm run draw           # draws the pages of the invented sources again
```

## Where things are

- `src/sample/`: the invented family, its sources and its stories. `src/archive.js` turns them into the data that the site reads.
- `scripts/draw-sources.mjs`: draws the pages in `src/pages` from the same words that the site shows as text.
- `src/Start.jsx` and `src/newtree.js`: the first page, and the tree that it makes.
- `src/steps.js` and `src/NextStep.jsx`: the guide to the next step. The rules and their tests (`tests/steps.test.mjs`) come first, the dialogs after.
- `src/store.js`: keeps the visitor's own tree and their changes to the example in the browser (IndexedDB), apart from each other.
- `src/gedcom.js`: reads and writes GEDCOM.
- `src/i18n.js`: the words in both languages.
- `src/Tree.jsx`, `Focus.jsx`, `Fan.jsx`, `Whole.jsx`: the forms of the tree.

The story behind it: [CASE_STUDY.md](CASE_STUDY.md). It is also a page on the site.

## Licence

The code is under the [MIT licence](LICENSE). Map data and typefaces have licences of their own: see [DATA_LICENSES.md](DATA_LICENSES.md).
