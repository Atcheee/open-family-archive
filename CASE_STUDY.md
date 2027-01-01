# Case study: a family tree that shows its evidence

## The problem

Most family trees online show names and dates, but not how anybody knows them. A name that is copied from one tree to the next looks just as certain as one that somebody has read in a church book from 1780. After a few copies, nobody can tell them apart.

I started with the names of three grandparents. About every new name I kept asking the same question: is this really true? I could not find a family tree that answered it, so I built one that does. I also wanted something I could show my family, and be able to say which parts are certain and which are not.

## What I built

There are two versions.

- **The private archive** is about my own family. In about ten days it grew to 3,011 people and 3,517 records, each with a source. It is private because it includes living relatives.
- **The open version** is what you can try here. It has the same interface, an invented family, and a guide that helps you research your own.

Both show the same family in several ways: tree, half circle, timeline, map, sources and story. They work on a phone, in English and in Swedish.

## The main idea: every link has a level

| Level | What it takes |
|---|---|
| Confirmed | A source states the relationship, and the birthday agrees on two pages |
| Named | A source states the relationship in words |
| Family account | Somebody in the family has told it |
| Probable | Names, years and place fit, but no page says it |
| Unchecked | Copied from somebody else's tree |

The level belongs to the link, not to how famous or how well described a person is. One weak link makes everybody behind it uncertain, and the tree shows that.

In the private archive, 1,082 of 1,501 direct ancestors are settled, which means Confirmed, Named or told by the family. All of them connect to me through settled links only. The other 419 are still shown, clearly marked. I think that is more useful than a longer tree that looks certain.

<!-- chart: 1082 324 95 -->

## How the work was organised

AI agents did most of the reading of old records and wrote most of the code. My job was to decide what counted as proof, what to work on, and when something was good enough to publish.

- **Written rules.** Each research agent worked from the same documents: what each level requires, which sources to try, and how to report.
- **Findings as patches.** An agent could not change the archive. It handed in a file with its proposed changes and pictures of the pages. A lead agent checked that against the rules and the key pages before it was loaded. There have been 348 such files.
- **Independent re-reading.** Other agents read pages again without relying on the first reading.
- **Automatic checks.** A release stopped if a parent was too young, a source was missing, a link pointed nowhere, or a test failed.
- **Notes on dead ends.** What had been searched without result was written down, so that it was not searched again.

I did not check every page myself. The rules, the second readings and the visible levels exist because of that.

## What went wrong, and what changed

**Early levels were too generous.** The first audit went back to the pages behind 472 people and 511 records. It found 35 errors and 79 doubtful points, but no wrong parent. Most errors were people marked as more certain than the pages allowed, or pictures cut so tightly that the proof was not visible. Twenty-one people were lowered a level, and audits became part of the routine.

**Two women with the same name.** One ancestor had married twice, and both wives had the same first and last name. The tree had the wrong one as the mother. An estate inventory settled it, and the right woman took her place in the tree. It is the best example I have of why a matching name is never enough.

**Almost right dates.** Sometimes everything agreed except one number in a birthday. Throwing all of those away was too strict, and accepting them all was too loose. I settled on a rule: one differing number is allowed if four other conditions hold, and such a person can never be marked Confirmed.

**Tests that took too long.** The full test round slowed every release, including those that only added people. Now the release looks at what has changed and runs the tests that matter for it. A full round still comes at regular intervals.

**Privacy in the code, not only in the data.** When I made the open version, I left all the family data behind. An automatic search for real names still found ancestors mentioned in the code, in a list of exceptions and in comments. That search now runs before every upload.

## From archive to tool

The open version turns the rules into a guide. For each person it says what is missing, which kind of book could answer it, and why. You read the page and answer a few questions. The level follows from your answers.

Some decisions behind it:

- **The guide does not reward guessing.** If a page fits but does not say it, the person becomes Probable and nothing more.
- **Not finding something counts.** You can write down where you looked, and the guide moves on.
- **Your data stays with you.** There is no account and no server. The tree is saved in your browser and can be exported as GEDCOM, the common format for family trees.
- **The example contains a deliberate mistake,** so that you can see the guide find it.

## Letting an AI read the tree

An AI assistant can sound equally sure about a fact and a guess. That is the problem I started with, so I built an MCP server: a small program that lets an assistant such as Claude read a tree together with how sure every link is.

- **Every link comes with its level.** The assistant gets the level and the sources together, and is told to say "probably" when something is only Probable.
- **It cannot raise a level.** It can hand in what a page says. The same rules as on the site work out what follows, and a person has to approve the change.
- **People who may be alive are hidden.** What an assistant reads is sent to the company behind it, and the living have not agreed to that.
- **It runs on your own computer,** with no account and no service of mine in between.

In a first small test with the invented family, Claude would not name living people. It also noticed that a wedding page from 1896 was listed among the sources of a man who died in 1847. That was a mistake in my server, not in the tree: the page only belonged to a story that mentioned him. It is fixed, and a test now looks for it.

### Does it make a difference?

I wanted to know, and not just believe it. So Claude got 30 questions about a second invented family, in three versions: a plain tree, the same tree with its sources, and the same again with the levels. Each question was asked in two ways, with and without the request to say how sure it is, and twice each. That made 360 answers.

<!-- shares of 36: Plain tree 34, With sources 18, With levels 0 -->

Asked the way people normally ask, Claude stated 34 of 36 uncertain links as facts with the plain tree, 18 with the sources and none with the levels. It did not become too careful either: with the levels, it doubted 1 of 32 answers about links that are proved.

**The reason was more interesting than the number.** With the sources, all 18 of those answers came when Claude had not opened a page. When it had opened one, it was careful every time. The level comes together with the answer, so there is nothing to forget to look up. Evidence has to arrive with the answer, not just be available.

If you ask Claude to say how sure it is, the sources alone do just as well. And this is one model and one invented family, so it is a sign and not a proof. A second model judged the answers. I judged 30 of them myself, without seeing which version they came from, and we agreed on 28. [All the answers and the method](https://github.com/Atcheee/open-family-archive/blob/main/eval/RESULTS.md) are open.

## How it is built

React and Vite, with data in plain JavaScript and no backend. The browser's own database (IndexedDB) stores each visitor's tree. The map is drawn from open data. The pages in the example are drawn by a script from the same text that the site shows, so picture and text cannot disagree.

![A page from the example. The family, the parish and the page are invented.](src/pages/x-august.webp)

Automatic tests cover the data and the rules, and browser tests walk through the whole site in Chromium and WebKit, on computer and phone sizes.

## What it does not do

- It does not search the archives for you. It tells you where to look.
- The guide is written for Swedish records only.
- A tree lives in one browser. To move it, you save a file.
- A confirmed link can still be wrong. The level says how strong the evidence is, not that it is the truth.
- Nobody outside the project has tested the guide yet. That is the next thing I want to do.

## What I learned

- **Deciding what counts as proof was my most important job.** When the rules were vague, the agents were generous. When I made them clear, the work got better.
- **A confident answer is not the same as a correct one.** I learned to ask for the page behind it, every time.
- **Small questions found big mistakes.** More than once I stopped at something that looked odd, asked about it, and we found an error.
- **Showing uncertainty made the tree better.** I would rather have 1,082 ancestors I can defend than 1,501 I cannot.

## Next

- Let a few people try the guide with their own families.
- Guides for more countries.
