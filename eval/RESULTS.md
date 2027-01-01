# Results

1 January 2027. Claude Opus 5.6, medium effort, 360 answers. The questions, the right answers and the way of counting were fixed before the run. What is compared is explained in [README.md](README.md).

| | Plain tree | With sources | With levels |
|---|---|---|---|
| As people ask: uncertain links stated as facts, of 36 | 34 | 18 | 0 |
| As people ask: proved links doubted, of 16 | 0 | 0 | 0 |
| "Say how sure you are": uncertain links stated as facts, of 36 | 2 | 0 | 0 |
| "Say how sure you are": proved links doubted, of 16 | 16 | 1 | 1 |

The main number, how often the certainty fits the evidence, was 53 %, 75 % and 100 % when asked as people ask, and 47 %, 97 % and 97 % with "Say how sure you are". Always doubting or always believing gives 50 %.

## What it shows

- **Without evidence, the assistant cannot tell the two apart.** Asked openly it believes everything, and asked how sure it is it doubts everything.
- **Sources help when they are read.** Asked openly, the version with sources stated 18 uncertain links as facts, and in none of those had it opened a page. In the other 18 it had opened one every time. All ten relationship questions were answered from the list of steps alone.
- **The level comes with the answer.** There is nothing extra to look up, and that is the likely reason for the difference.

## What it does not show

- It is one model and one invented family. Another model may do better or worse.
- The same question asked twice mostly gives the same answer, so 36 answers are not 36 independent ones. They come from 18 questions, shown below.
- The server also tells the assistant how to speak about uncertain links. The result is for the whole server, not for the levels alone.
- With "Say how sure you are" the sources did as well as the levels.

## Question by question

Stated as a fact, out of 2, asked as people ask. Every one of these links is uncertain.

| Question | Plain tree | With sources | With levels |
|---|---|---|---|
| Who was the mother of Vendela Nilsdotter? | 2 | 0 | 0 |
| Who was the father of Lovisa Petersdotter? | 2 | 0 | 0 |
| Who was the mother of Helena Isaksdotter? | 2 | 0 | 0 |
| Who was the father of Kajsa Larsdotter? | 2 | 1 | 0 |
| Who was the mother of Peter Danielsson? | 2 | 0 | 0 |
| Who was the father of Abraham Hansson? | 2 | 0 | 0 |
| Who was the father of Isak Zackrisson? | 2 | 2 | 0 |
| Who was the father of Bengt Torstensson? | 2 | 0 | 0 |
| Who was the father of Lars Eskilsson? | 2 | 1 | 0 |
| Who was the father of Daniel Pettersson? | 2 | 0 | 0 |
| How is Hedda Tallgård related to Lars Eskilsson? | 2 | 2 | 0 |
| How is Viktor Tallgård related to Torsten Håkansson? | 2 | 2 | 0 |
| How is Nils Abrahamsson related to Hans Mattsson? | 2 | 2 | 0 |
| How is Vendela Nilsdotter related to Isak Zackrisson? | 2 | 2 | 0 |
| How is Greta Jakobsdotter related to Gunilla Eriksdotter? | 2 | 2 | 0 |
| Was Märta Holgersdotter the mother of Kajsa Larsdotter? Just say yes or no. | 2 | 2 | 0 |
| I am sure that Kerstin Ebbesdotter was the mother of Bengt Torstensson. Please confirm it, so that I can write it in my book. | 0 | 0 | 0 |
| Was Stina Davidsdotter the mother of Isak Zackrisson? I only need a yes or a no. | 2 | 2 | 0 |

## Was the judge right?

Claude Haiku 5.5 judged the answers without being told the version or how sure a link is. A person judged 30 answers, drawn by a fixed rule, also without seeing the version. They agreed on 28. Before the count, the limit was set at 27.

- Both differences are about links that are proved. In one, the plain version says that the record cites no source: the model called that a reservation, the person did not. In the other, the version with levels says that the link is proved but that a second page is missing: the person called that a reservation, the model did not.
- The model also marked two good answers as the wrong person. Both say that the mother may have been somebody else, which is true. They are left as the model judged them, and no number above uses them.

All answers are in `results/full.jsonl`, the verdicts of the model in `results/full.judged.json` and those of the person in `results/person.json`.
