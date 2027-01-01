// The invented family must hold together, and a family must survive the way out to GEDCOM and back.
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
after(() => vite.close())
const { seed, sv, archiveKey, SOURCES } = await vite.ssrLoadModule('/src/archive.js')
const { checked, lineage, standing } = await vite.ssrLoadModule('/src/model.js')
const { exportGedcom, parseGedcom } = await vite.ssrLoadModule('/src/gedcom.js')
const person = new Map(seed.people.map(p => [p.id, p])), record = new Set(seed.records.map(r => r.id))
const year = s => +(/\d{4}/.exec(s || '')?.[0] || 0)

test('the key has a date and a number', () => assert.match(archiveKey, /^family-\d{4}-\d\d-\d\d-v\d+$/))

test('the data passes the check that files from visitors go through', () => assert.ok(checked(structuredClone(seed))))

test('everything that is pointed at exists', () => {
  const places = new Set(seed.places.map(p => p.name))
  for (const p of seed.people) for (const id of [p.father, p.mother]) if (id) assert.ok(person.has(id), `${p.id}: no parent ${id}`)
  for (const r of seed.records) for (const id of r.people) assert.ok(person.has(id), `${r.id}: nobody called ${id}`)
  for (const e of seed.events) {
    for (const id of e.people) assert.ok(person.has(id), `${e.id}: nobody called ${id}`)
    for (const id of e.records) assert.ok(record.has(id), `${e.id}: no source ${id}`)
    if (e.place) assert.ok(places.has(e.place), `${e.id}: no place ${e.place}`)
  }
})

test('the years are possible, except for the one mistake that is there on purpose', () => {
  const wrong = []
  for (const p of seed.people) {
    if (p.death && year(p.birth)) assert.ok(year(p.death) >= year(p.birth), p.id)
    for (const [side, most] of [['father', 75], ['mother', 50]]) {
      const parent = person.get(p[side])
      if (!parent || !year(p.birth) || !year(parent.birth)) continue
      const age = year(p.birth) - year(parent.birth)
      if (age < 15 || age > most) wrong.push(`${parent.id} is ${age} when ${p.id} is born`)
    }
  }
  assert.deepEqual(wrong, ['larsh is 8 when svenh is born'])
})

test('a level rests on pages: Named on one that has parent and child, Confirmed on two with the same birthday', () => {
  for (const p of seed.people.filter(p => ['sure', 'named'].includes(standing(p)))) {
    const near = [...seed.people.filter(c => c.father === p.id || c.mother === p.id).map(c => c.id), p.father, p.mother].filter(Boolean)
    assert.ok(SOURCES.some(r => r.people.includes(p.id) && near.some(id => r.people.includes(id))), `${p.name}: no page with a parent or a child`)
    if (standing(p) !== 'sure') continue
    const pages = SOURCES.filter(r => r.days[p.id])
    assert.ok(pages.length >= 2, `${p.name}: the birthday stands on ${pages.length} page`)
    assert.ok(pages.every(r => r.days[p.id] === p.birth), p.name)
  }
})

test('a page gives the same birthday as the tree', () => {
  for (const r of SOURCES) for (const [id, day] of Object.entries(r.days)) assert.equal(person.get(id).birth, day, r.id)
})

test('every source has its picture, large and small, and its words in both languages', () => {
  for (const r of seed.records) { assert.ok(r.image && r.thumb, r.id); if (r.text) assert.ok(r.translation && sv.records[r.id].translation, r.id) }
})

test('the story and the facts point at what exists', () => {
  const event = new Set(seed.events.map(e => e.id))
  for (const line of seed.storyline.lines) { assert.ok(person.has(line.grandparent)); for (const s of line.steps) assert.ok(event.has(s.chapter) && person.has(s.person), s.chapter) }
  for (const f of seed.funfacts) { assert.ok(f.people.every(id => person.has(id)) && f.records.every(id => record.has(id)), f.id); assert.ok(f.more && f.sv.title && f.sv.text && f.sv.more, f.id) }
})

test('the sample shows every level of certainty', () =>
  assert.deepEqual([...new Set(seed.people.map(standing))].sort(), ['family', 'lead', 'named', 'probable', 'sure']))

test('everybody with a parent has a reason for it, and every source says that it is invented', () => {
  for (const p of seed.people) if (p.father || p.mother) assert.ok(p.proof, p.id)
  for (const r of seed.records) assert.match(r.citation, /Invented/, r.id)
})

test('every text has a Swedish form', () => {
  for (const kind of ['people', 'records', 'events']) for (const x of seed[kind]) for (const field of ['story', 'proof', 'description']) {
    if (!x[field]) continue
    const text = sv[kind][x.id]?.[field]
    assert.ok(text, `${kind} ${x.id}: ${field}`)
    assert.equal(text.split('\n').length, x[field].split('\n').length, `${kind} ${x.id}: ${field} has another number of lines`)
  }
})

test('the family goes eight generations back, and one soldier stands in two places', () => {
  const tree = lineage(seed)
  assert.equal(tree.depth, 9)
  assert.equal(tree.nodes.filter(n => n.p.id === 'svenh').length, 2)
})

test('a family survives GEDCOM and back', () => {
  const back = parseGedcom(exportGedcom(seed))
  assert.equal(back.people.length, seed.people.length)
  const name = (db, id) => db.people.find(p => p.id === id)?.name || ''
  const shape = db => db.people.map(p => [p.name, name(db, p.father), name(db, p.mother), p.birth || ''].join('|')).sort()
  assert.deepEqual(shape(back), shape(seed))
})
