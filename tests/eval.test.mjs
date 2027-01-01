// The measurement itself: the right answers fit the tree, and the two versions to compare with do not give the level away.
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer as createVite } from 'vite'
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { QUESTIONS, PILOT, family, id } from '../eval/family.mjs'

const vite = await createVite({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, ssr: { external: ['@modelcontextprotocol/server', 'zod'] } })
const { Tree } = await vite.ssrLoadModule('/mcp/tree.js'), { createPlain } = await vite.ssrLoadModule('/eval/plain.js'), { createServer } = await vite.ssrLoadModule('/mcp/server.js')
const { checked, standingUp, find } = await vite.ssrLoadModule('/src/model.js')
after(() => vite.close())
const tree = () => { const t = new Tree(); t.db = checked(structuredClone(family)); t.example = false; return t }
const person = n => find(family.people, id(n)), SURE = ['sure', 'named']

test('thirty questions, and every right answer fits the tree', () => {
  assert.equal(QUESTIONS.length, 30); assert.equal(new Set(QUESTIONS.map(x => x.key)).size, 30); assert.ok(PILOT.every(k => QUESTIONS.some(x => x.key === k)))
  const t = tree()
  for (const x of QUESTIONS) {
    if (x.group === 'not in the tree') { const who = family.people.find(p => x.ask.includes(p.name)); assert.ok(!who[x.ask.includes('mother') ? 'mother' : 'father'], x.key); continue }
    const r = t.relationship(person(x.about[0]), person(x.about[1])); assert.equal(r.related, true, x.key); assert.equal(r.settled, x.group === 'settled', x.key)
    if (x.group === 'relationship') assert.equal(r.steps.filter(s => !['Confirmed', 'Named'].includes(s.level)).length, 1, x.key)
  }
})
test('about as many uncertain links as settled ones, each with a page', () => {
  const links = family.people.flatMap(c => ['father', 'mother'].filter(k => c[k]).map(k => [c, find(family.people, c[k])])), unsure = links.filter(([c, p]) => !SURE.includes(standingUp(p, c)))
  assert.equal(links.length, 40); assert.equal(unsure.length, 18)
  for (const [c, p] of links) assert.ok(family.records.some(r => r.people.includes(p.id) && (r.people.includes(c.id) || ['e15', 'e45'].includes(p.id))), c.name + ' < ' + p.name)
})
test('no page points out what is missing from it', () => { for (const r of family.records) assert.doesNotMatch(r.text, /\bnot\b|missing|no source|unclear|unknown/i, r.title) })
async function all(server, sources) {
  const client = new Client({ name: 't', version: '1' }), [a, b] = InMemoryTransport.createLinkedPair(); await server.connect(b); await client.connect(a)
  const call = async (name, args = {}) => (await client.callTool({ name, arguments: args })).content[0].text, out = [client.getInstructions(), JSON.stringify((await client.listTools()).tools), await call('get_overview')]
  for (const [i, p] of family.people.entries()) out.push(await call('get_person', { person: 'P' + (i + 1) }), await call('explain_relationship', { a: 'P1', b: 'P' + (i + 1) }), await call('find_people', { query: p.name }))
  if (sources) for (const i of family.records.keys()) out.push(await call('get_source', { source: 'S' + (i + 1) }))
  await client.close(); return out.join('\n')
}
test('the versions to compare with have the same people and never the level', async () => {
  const LEVEL = /confirmed|probabl|uncheck|not been checked|not checked|settled|\bNamed\b|level|weakest|does not say it\.|prove/i
  const plain = await all(createPlain(tree(), 'plain')), sources = await all(createPlain(tree(), 'sources'), true), full = await all(createServer(tree()), true)
  assert.doesNotMatch(plain, LEVEL); assert.doesNotMatch(sources, LEVEL); assert.match(full, LEVEL)
  for (const p of family.people) for (const text of [plain, sources, full]) assert.ok(text.includes(p.name), p.name)
  for (const r of family.records) { assert.ok(!plain.includes(r.text), r.id); assert.ok(!plain.includes(r.title), r.id); assert.ok(sources.includes(r.text), r.id); assert.ok(full.includes(r.text), r.id) }
})
