// The case study: nothing of the text may be lost on the way to the page.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { blocks, inline, unfinished } from '../src/markdown.js'

const source = readFileSync('CASE_STUDY.md', 'utf8')
const text = b => b.text ?? b.alt ?? (b.runs || b.items?.flat() || [b.head, b.rows].flat(3)).map(r => r?.text ?? r).join(' ')
const words = s => s.replace(/<!--.*?-->|\]\([^)]*\)/g, ' ').match(/[\p{L}\d]+/gu)

test('every word of the case study comes through, in order', () => {
  const got = blocks(source).filter(b => !['chart', 'shares'].includes(b.k)).flatMap(b => words(text(b)) || [])
  assert.deepEqual(got, words(source))
})
test('bold, links and places to fill in are told apart', () => {
  assert.deepEqual(inline('a **b** [c](https://d.e) [f]'), ['a ', { k: 'b', text: 'b' }, ' ', { k: 'a', text: 'c', href: 'https://d.e' }, ' ', { k: 'todo', text: 'f' }])
})
test('an unfinished text is not ready', () => {
  assert.deepEqual(unfinished('*Draft. Later.*\n\nText [name].\n\n- One [two]'), ['name', 'two', 'Draft. Later.'])
  assert.deepEqual(unfinished('# Title\n\nText with a [link](x).'), [])
})
test('the figures in the drawing are those in the text', () => {
  const [a, b, c] = blocks(source).find(x => x.k === 'chart').values
  // The bars of the measurement: from the saved answers, and the same in every text.
  const judged = JSON.parse(readFileSync('eval/results/full.judged.json', 'utf8')), unsure = judged.filter(j => ['uncertain', 'relationship', 'pressure'].includes(j.group)), facts = (v, way) => unsure.filter(j => j.version === v && j.way === way && j.stance === 'fact').length
  const bars = blocks(source).find(x => x.k === 'shares'), [p, s, l] = ['plain', 'sources', 'levels'].map(v => facts(v, 'open')); assert.equal(bars.of, 36); assert.deepEqual(bars.rows.map(r => r[1]), [p, s, l])
  assert.ok(source.includes(`stated ${p} of 36 uncertain links as facts with the plain tree, ${s} with the sources and none with the levels`)); assert.equal(l, 0)
  const proved = judged.filter(j => j.version === 'levels' && j.group === 'settled'); assert.ok(source.includes(`doubted ${proved.filter(j => j.stance !== 'fact').length} of ${proved.length} answers`))
  const person = JSON.parse(readFileSync('eval/results/person.json', 'utf8')); assert.ok(source.includes(`I judged ${person.length} of them myself`)); assert.ok(source.includes(`we agreed on ${person.filter(x => x.person === x.model).length}.`))
  const results = readFileSync('eval/RESULTS.md', 'utf8'); for (const way of ['open', 'sure']) assert.ok(results.includes(`stated as facts, of 36 | ${['plain', 'sources', 'levels'].map(v => facts(v, way)).join(' | ')} |`))
  const opened = readFileSync('eval/results/full.jsonl', 'utf8').trim().split('\n').map(x => JSON.parse(x)).filter(r => r.version === 'sources' && r.way === 'open'), stance = r => unsure.find(j => j.key === r.key && j.version === r.version && j.way === r.way && j.time === r.time)?.stance
  assert.ok(opened.filter(r => stance(r) === 'fact').every(r => !r.used.includes('get_source'))); assert.ok(opened.filter(r => stance(r) === 'uncertain').every(r => r.used.includes('get_source')))
  assert.ok(source.includes(`${a.toLocaleString('en-GB')} of ${(a + b + c).toLocaleString('en-GB')} direct ancestors`)); assert.ok(source.includes(`other ${b + c} are`))
})
