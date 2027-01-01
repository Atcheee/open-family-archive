// The case study: nothing of the text may be lost on the way to the page.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { blocks, inline, unfinished } from '../src/markdown.js'

const source = readFileSync('CASE_STUDY.md', 'utf8')
const text = b => b.text ?? b.alt ?? (b.runs || b.items?.flat() || [b.head, b.rows].flat(3)).map(r => r?.text ?? r).join(' ')
const words = s => s.replace(/<!--.*?-->|\]\([^)]*\)/g, ' ').match(/[\p{L}\d]+/gu)

test('every word of the case study comes through, in order', () => {
  const got = blocks(source).filter(b => b.k !== 'chart').flatMap(b => words(text(b)) || [])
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
  assert.ok(source.includes(`${a.toLocaleString('en-GB')} of ${(a + b + c).toLocaleString('en-GB')} direct ancestors`)); assert.ok(source.includes(`other ${b + c} are`))
})
