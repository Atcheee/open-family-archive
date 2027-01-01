# The MCP server

Lets an AI assistant, such as Claude, read a family tree together with how sure every link is. It runs on your own computer and uses the same rules as the site.

## Try it with the invented family

```bash
git clone https://github.com/Atcheee/open-family-archive.git
cd open-family-archive
npm install && npm run build:mcp
claude mcp add family-tree -- node "$PWD/dist-mcp/server.mjs"
```

Other assistants that speak MCP take the same command: `node /full/path/dist-mcp/server.mjs`.

Then ask, for example:

- Who was Ivar Brandsjö's mother, and how sure is that?
- How are August Almlöv and his wife related?
- Does anything in this tree look wrong?
- What should I look for next, and in which book?

## Use your own tree

Save a copy on the site (menu, Files, Download full backup), or export a GEDCOM file from another program. Then add `--file`:

```bash
claude mcp add my-tree -- node "$PWD/dist-mcp/server.mjs" --file ~/Documents/tree.json
```

The file is never changed. What you approve is kept in a new file beside it, which you can open on the site.

## What it can do

| Tool | What it answers |
|---|---|
| `get_overview` | How large the tree is, and how much of it is settled |
| `find_people`, `get_person`, `get_source` | Who somebody was, and what a source says |
| `what_proves` | The level of a link, the reason, the sources and what is missing |
| `explain_relationship` | How two people are related, with the weakest step |
| `next_steps` | What to look for next, and in which book |
| `check_tree` | Years that cannot be right |
| `record_page`, `record_not_found` | Write down what you have read or not found, after you have said yes |

## Three choices, and why

**People who may be alive are hidden.** Everything an assistant reads is sent to the company behind it, and the living have not agreed to that. Somebody without a birth or a death counts as living until something in the tree says otherwise. Free text is cleaned of their names, and sources that name them are withheld. It is careful, not perfect: a story can describe somebody without naming them. Start the server with `--include-living` if the choice is yours to make.

**An assistant cannot raise a level.** It hands in what a page says, the rules work out what follows, and you are shown the words, the page and the change before you say yes. An assistant that has no way of asking you cannot write at all. A model can sound sure about anything, so what it says is never evidence.

**It runs on your computer.** There is no service to trust, no account and no cost. It opens no port and contacts nobody. The assistant you use still sees what it reads, which is why the first choice matters.

## Does it make a difference?

Yes, in a small measurement. Asked as people normally ask, Claude stated 34 of 36 uncertain links as facts with a plain tree, 18 with the sources as well, and none with this server. See [eval/RESULTS.md](../eval/RESULTS.md) for the method and the limits.

## How it is built

`tree.js` reads the tree and decides what may leave it. `server.js` describes the tools and asks for approval. The rules are imported from `src/steps.js`, so the site and the server cannot disagree. `tests/mcp.test.mjs` asks every tool about every person and looks for the living in all that comes out, and tries to write without a yes in every way a client can answer.
