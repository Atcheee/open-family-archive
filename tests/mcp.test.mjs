// The MCP server. Two promises above all: nobody who may be alive comes out of it, and nothing is written without a yes from a person.
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createServer as createVite } from 'vite'
import { Client, InMemoryTransport, StreamableHTTPClientTransport } from '@modelcontextprotocol/client'
import { createMcpHandler } from '@modelcontextprotocol/server'

const vite = await createVite({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true }, ssr: { external: ['@modelcontextprotocol/server', 'zod'] } })
const { Tree, mayBeAlive } = await vite.ssrLoadModule('/mcp/tree.js')
const { createServer } = await vite.ssrLoadModule('/mcp/server.js')
const { seed } = await vite.ssrLoadModule('/src/archive.js')
const { standing, checked } = await vite.ssrLoadModule('/src/model.js')
const { exportGedcom } = await vite.ssrLoadModule('/src/gedcom.js')
const folder = mkdtempSync(path.join(tmpdir(), 'ofa-mcp-')), open = []
after(async () => { for (const c of open) await c(); await vite.close(); rmSync(folder, { recursive: true }) })

// A client as an assistant would be. answer: what the person says when asked; undefined = this assistant cannot ask.
// era 'old' speaks the protocol of 2025, 'new' that of 2026.
async function connect(tree, { answer, era = 'old' } = {}) {
  const asked = [], client = new Client({ name: 'test', version: '1' }, { ...answer && { capabilities: { elicitation: { form: {} } } }, ...era === 'new' && { versionNegotiation: { mode: 'auto' } } })
  if (answer) client.setRequestHandler('elicitation/create', async r => { asked.push(r.params.message); return answer })
  if (era === 'new') {
    const handler = createMcpHandler(() => createServer(tree))
    await client.connect(new StreamableHTTPClientTransport(new URL('http://test.local/mcp'), { fetch: (u, i) => handler.fetch(new Request(u, i)) })); open.push(async () => { await client.close(); await handler.close() })
  } else {
    const [a, b] = InMemoryTransport.createLinkedPair(), server = createServer(tree); await server.connect(b); await client.connect(a); open.push(() => client.close())
  }
  const call = async (name, args = {}) => { const r = await client.callTool({ name, arguments: args }); return r.isError ? { error: r.content[0].text } : r.structuredContent }
  return { client, call, asked }
}
const handleOf = async (call, name) => (await call('find_people', { query: name })).people.find(p => p.name === name).person
const level = (tree, id) => standing(tree.db.people.find(p => p.id === id))
const YES = { action: 'accept', content: { confirm: true } }
const erland = { kind: 'show_parent', book: 'birth', where_is_the_page: 'Norrvassla C:3, page 14', exact_words: 'Erland Brandsjö och hans hustru Sigrid Mårtensdotter', says: 'yes' }

test('it says what it is, and every tool tells whether it writes', async () => {
  const { client } = await connect(new Tree()), { tools } = await client.listTools()
  assert.deepEqual(tools.map(t => t.name).sort(), ['check_tree', 'explain_relationship', 'find_people', 'get_overview', 'get_person', 'get_source', 'next_steps', 'record_not_found', 'record_page', 'what_proves'])
  for (const t of tools) assert.equal(t.annotations.readOnlyHint, !t.name.startsWith('record_'), t.name)
  assert.match(client.getInstructions(), /never present a Probable or Unchecked link as a fact/i)
  assert.match((await client.readResource({ uri: 'archive://levels' })).contents[0].text, /Confirmed/)
  assert.match((await client.getPrompt({ name: 'research_session', arguments: { minutes: '30' } })).messages[0].content.text, /30 minutes/)
})

// Asks every tool about everybody and everything, and gives back all that came out.
async function everything(tree) {
  const { call } = await connect(tree), out = [await call('get_overview'), await call('next_steps', { limit: 50 }), await call('check_tree')]
  const people = tree.db.people.map((_, i) => 'P' + (i + 1))
  for (const p of people) out.push(await call('get_person', { person: p }), await call('next_steps', { person: p }), await call('explain_relationship', { a: p, b: 'P1' }))
  for (const [i, p] of tree.db.people.entries()) for (const k of ['father', 'mother']) { const n = tree.db.people.findIndex(q => q.id === p[k]); if (n >= 0) out.push(await call('what_proves', { child: 'P' + (i + 1), parent: 'P' + (n + 1) })) }
  for (let i = 1; i <= tree.db.records.length; i++) out.push(await call('get_source', { source: 'S' + i }))
  for (const p of tree.db.people) out.push(await call('find_people', { query: p.name, limit: 50 }))
  return JSON.stringify(out)
}
test('nobody who may be alive comes out of any tool', async () => {
  const tree = new Tree(), alive = seed.people.filter(p => !p.death && +(/\d{4}/.exec(p.birth || '')?.[0] || 0) > 1920)
  assert.deepEqual(alive.map(p => p.id).sort(), ['gunborg', 'inga', 'jonas', 'katarina', 'lena', 'moa', 'nora', 'tomas', 'viktor'])
  let text = await everything(tree)
  for (const p of alive) { assert.ok(!text.includes(p.name), p.name); assert.ok(!text.includes(p.birth), p.birth) }
  // The first names, once the whole names of the dead are taken out.
  for (const p of seed.people.filter(p => !alive.includes(p))) text = text.replaceAll(p.name, '')
  for (const p of alive) assert.doesNotMatch(text, new RegExp(`(?<!\\p{L})${p.name.split(' ')[0]}(?!\\p{L})`, 'u'), p.name)
  assert.match(text, /a living person/)
})
test('without a sign of an early birth or a death somebody counts as living', () => {
  const now = new Date().getFullYear(), p = (id, more) => ({ id, name: id + ' X', ...more }), db = { people: [p('old', { birth: '1850' }), p('dead', { birth: String(now - 40), death: '2001' }), p('unknown', {}), p('granny', {}), p('mum', { mother: 'granny' }), p('child', { birth: '1900', mother: 'mum' }), p('edge', { birth: String(now - 109) }), p('bride', {})], events: [{ id: 'w', title: 'Marriage', date: '1880', people: ['bride', 'old'] }], records: [], places: [] }
  assert.deepEqual(db.people.filter(x => mayBeAlive(db, x)).map(x => x.id), ['unknown', 'edge'])
})
test('the owner can choose to show the living', async () => {
  const { call } = await connect(new Tree({ living: true })); assert.equal((await call('find_people', { query: 'Nora' })).people[0].name, 'Nora Almlöv')
})

test('a link is told with its level, its reason and its sources', async () => {
  const { call } = await connect(new Tree()), id = async n => handleOf(call, n)
  const sure = await call('what_proves', { child: await id('Jon Hjelm'), parent: await id('Sven Hjelm') })
  assert.equal(sure.settled, true); assert.ok(sure.sources_that_name_both.length >= 2); assert.match(sure.say, /A source states/)
  const maybe = await call('what_proves', { child: await id('Ivar Brandsjö'), parent: await id('Sigrid Mårtensdotter') })
  assert.equal(maybe.level, 'Probable'); assert.equal(maybe.settled, false); assert.match(maybe.say, /probably/); assert.equal(maybe.what_is_missing.kind, 'show_parent')
  const lead = await call('what_proves', { child: await id('Sven Hjelm'), parent: await id('Lars Hjelm') }); assert.match(lead.say, /not been checked/)
  assert.equal((await call('what_proves', { child: await id('Sven Hjelm'), parent: await id('Jon Hjelm') })).child.name, 'Jon Hjelm', 'the wrong way round is turned')
})
test('a page that only shares a story with somebody is not given as their source', async () => {
  const { call } = await connect(new Tree()), r = await call('get_person', { person: await handleOf(call, 'Sven Hjelm') }), titles = l => l.map(x => x.title)
  assert.ok(!titles(r.sources).includes('The soldier marries the farmer’s daughter')); assert.ok(titles(r.pages_about_others.sources).includes('The soldier marries the farmer’s daughter')); assert.match(r.pages_about_others.note, /prove nothing/)
  for (const p of seed.people) { const x = await call('get_person', { person: 'P' + (seed.people.indexOf(p) + 1) }); for (const s of x.sources || []) { const rec = seed.records[+s.source.slice(1) - 1]; assert.ok(rec.people.includes(p.id) || seed.events.some(e => !e.story && e.people.includes(p.id) && e.records?.includes(rec.id)), `${p.id} ${rec.id}`) } }
})
test('relationships in words, with the weakest step', async () => {
  const { call } = await connect(new Tree()), how = async (a, b) => call('explain_relationship', { a: await handleOf(call, a), b: await handleOf(call, b) })
  for (const [a, b, words] of [['Sven Hjelm', 'Jon Hjelm', 'the father of'], ['Jon Hjelm', 'Ulrika Svensdotter', 'a brother or sister of'], ['August Almlöv', 'Tilda Jöransdotter', 'a second cousin of'], ['Gottfrid Almlöv', 'Rune Almlöv', 'an uncle or aunt of'], ['Rune Almlöv', 'Gottfrid Almlöv', 'a nephew or niece of'], ['Johannes Torkelsson', 'Edvard Almlöv', 'a paternal grandfather of'], ['Jon Hjelm', 'Tilda Jöransdotter', 'a great-uncle or aunt of'], ['Stina Kajsa Jonsdotter', 'Tilda Jöransdotter', 'a first cousin once removed of']]) assert.equal((await how(a, b)).how.replace(a, '').replace(b + '.', '').trim(), 'is ' + words, `${a} and ${b}`)
  const far = await how('Hemming Assarsson', 'August Almlöv'); assert.equal(far.settled, false); assert.equal(far.weakest_link.level, 'Unchecked')
  assert.equal((await how('August Almlöv', 'Hjalmar Lindevall')).related, false)
  assert.match((await how('Ivar Brandsjö', 'Hulda Vasslund')).how, /married/)
})
test('the mistake in the example is found', async () => {
  const { call } = await connect(new Tree()), r = await call('check_tree'); assert.equal(r.found, 1); assert.match(r.problems[0].problem, /Lars Hjelm would have been 8 years old when Sven Hjelm was born/)
})

for (const era of ['old', 'new']) {
  test(`a page is recorded after a yes, by the rules (${era} protocol)`, async () => {
    const tree = new Tree(), { call, asked } = await connect(tree, { answer: YES, era }), r = await call('record_page', { person: await handleOf(call, 'Sigrid Mårtensdotter'), ...erland })
    assert.equal(r.saved, true, JSON.stringify(r)); assert.deepEqual(r.changes, ['Sigrid Mårtensdotter: Probable → Named']); assert.equal(level(tree, 'sigrid'), 'named')
    assert.equal(asked.length, 1); assert.match(asked[0], /Norrvassla C:3, page 14/); assert.match(asked[0], /hans hustru Sigrid Mårtensdotter/); assert.match(asked[0], /Probable → Named/)
  })
  test(`without a yes nothing changes (${era} protocol)`, async () => {
    for (const answer of [{ action: 'decline' }, { action: 'cancel' }, { action: 'accept', content: { confirm: false } }, undefined]) {
      const tree = new Tree(), before = tree.db, { call } = await connect(tree, { answer, era })
      const r = await call('record_page', { person: await handleOf(call, 'Sigrid Mårtensdotter'), ...erland }).catch(e => ({ error: e.message }))
      assert.notEqual(r.saved, true, JSON.stringify(answer)); assert.equal(tree.db, before); assert.equal(level(tree, 'sigrid'), 'probable')
      const n = await call('record_not_found', { person: await handleOf(call, 'Sigrid Mårtensdotter'), where_they_looked: 'Norrvassla E:1' }).catch(e => ({ error: e.message })); assert.notEqual(n.saved, true); assert.equal(tree.db, before)
    }
  })
}
test('the assistant cannot talk its way past the rules', async () => {
  const tree = new Tree(), { call, asked } = await connect(tree, { answer: YES }), who = await handleOf(call, 'Sigrid Mårtensdotter'), bad = async (more, re) => assert.match((await call('record_page', { person: who, ...erland, ...more })).error, re)
  await bad({ says: undefined }, /says/); await bad({ kind: 'second_page', birthday: '4 Aug 1871' }, /next step/); await bad({ book: 'tax' }, /does not answer/); await bad({ exact_words: '' }, /./); await bad({ level: 'sure' }, /./); await bad({ person: 'P999' }, /nobody/)
  assert.equal(asked.length, 0); assert.equal(level(tree, 'sigrid'), 'probable')
  const fits = await call('record_page', { person: who, ...erland, says: 'fits' }); assert.deepEqual(fits.changes, ['No level has changed.']); assert.equal(level(tree, 'sigrid'), 'probable')
})

test('a file: read, never changed, and the answer kept in a new one', async () => {
  const file = path.join(folder, 'mine.ged'), text = exportGedcom(seed); writeFileSync(file, text); writeFileSync(path.join(folder, 'mine.updated.json'), 'not ours')
  const tree = new Tree({ file }), { call } = await connect(tree, { answer: YES }), who = await handleOf(call, 'Sigrid Mårtensdotter')
  const r = await call('record_not_found', { person: who, where_they_looked: 'Norrvassla E:1, 1890 to 1899' }); assert.equal(r.saved, true); assert.match(r.file, /mine\.updated-2\.json/)
  const again = await call('record_not_found', { person: await handleOf(call, 'Sigrid Mårtensdotter'), where_they_looked: 'Norrvassla F:2' }); assert.match(again.file, /mine\.updated-2\.json/)
  assert.equal(readFileSync(file, 'utf8'), text); assert.equal(readFileSync(path.join(folder, 'mine.updated.json'), 'utf8'), 'not ours')
  assert.deepEqual(readdirSync(folder).sort(), ['mine.ged', 'mine.updated-2.json', 'mine.updated.json'])
  const saved = JSON.parse(readFileSync(path.join(folder, 'mine.updated-2.json'), 'utf8')); assert.ok(checked(structuredClone(saved))); assert.match(saved.people.find(p => p.name === 'Sigrid Mårtensdotter').notes, /E:1, 1890[\s\S]*F:2/)
  assert.ok(new Tree({ file: path.join(folder, 'mine.updated-2.json') }).db.people.length === seed.people.length)
})
test('a file from another program does not give away the living either', async () => {
  const file = path.join(folder, 'other.ged'); writeFileSync(file, '0 HEAD\n0 @I1@ INDI\n1 NAME Zelda /Quist/\n1 FAMC @F1@\n0 @I2@ INDI\n1 NAME Ottokar /Quist/\n1 FAMC @F2@\n0 @I3@ INDI\n1 NAME Balthasar /Quist/\n1 BIRT\n2 DATE 1890\n1 NOTE Father of Ottokar, who lives in Falun.\n0 @F1@ FAM\n1 HUSB @I2@\n1 CHIL @I1@\n0 @F2@ FAM\n1 HUSB @I3@\n1 CHIL @I2@\n0 TRLR\n')
  const text = await everything(new Tree({ file })); assert.doesNotMatch(text, /Zelda|Ottokar/); assert.match(text, /Balthasar Quist/)
})
