// The guide: what it asks for, and what an answer may and may not change. A level must never rise without a reason.
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
after(() => vite.close())
const g = await vite.ssrLoadModule('/src/steps.js')
const { seed } = await vite.ssrLoadModule('/src/archive.js')
const { checked, standing, find } = await vite.ssrLoadModule('/src/model.js')
const { exportGedcom, parseGedcom } = await vite.ssrLoadModule('/src/gedcom.js')
const words = { side: s => s === 'father' ? 'Father' : 'Mother', proof: (says, a) => `${says} ${a.citation || ''}`.trim() }
const now = new Date().getFullYear()
// me 1995 <- dad 1965 <- grandad 1900 <- old 1865 <- older 1830
const row = (id, birth, father = '', mother = '', status = g.STATUS.lead, more = {}) => ({ id, name: id + ' X', birth: String(birth || ''), father, mother, status, ...more })
const tree = (change = {}) => checked({ title: 'T', root: 'me', fromFile: true, events: [], records: [], places: [], resources: [],
  people: [row('me', now - 30, 'dad', '', g.STATUS.family), row('dad', now - 60, 'grandad', '', g.STATUS.family), row('grandad', 1900, 'old', '', undefined, { death: '1980' }), row('old', 1865, 'older'), row('older', 1830)].map(p => ({ ...p, ...change[p.id] })) })
const page = more => ({ title: 'Page', kind: 'Birth register', citation: 'Parish C:1, page 2', ...more })
const at = (db, id) => standing(find(db.people, id))

test('the order of the work on one person: whose parent, own entry, second page, parents', () => {
  let db = tree(), s = g.nextStep(db, 'old')
  assert.equal(s.key, 'link'); assert.equal(s.child.id, 'grandad'); assert.equal(s.side, 'father'); assert.equal(s.books[0], 'birth')
  db = g.answerLink(db, s, page({ says: 'yes' }), words).db
  assert.equal(at(db, 'old'), 'named'); assert.match(find(db.people, 'grandad').proof, /^Father: yes/)
  s = g.nextStep(db, 'old'); assert.equal(s.key, 'birth')
  db = g.answerBirth(db, s, page({ birth: '4 Aug 1865', place: 'Here', father: 'older X', mother: 'Anna Y', same: 'place' }), words).db
  assert.equal(at(db, 'older'), 'named'); assert.equal(at(db, 'old'), 'named')
  const mother = find(db.people, find(db.people, 'old').mother); assert.equal(mother.name, 'Anna Y'); assert.equal(standing(mother), 'named')
  s = g.nextStep(db, 'old'); assert.equal(s.key, 'second')
  const r = g.answerSecond(db, s, page({ kind: 'Household register', birth: '4 Aug 1865' }))
  assert.equal(r.how, 'same'); assert.equal(at(r.db, 'old'), 'sure'); assert.deepEqual(r.changed, [['old', 'named', 'sure']])
  assert.equal(g.nextStep(r.db, 'old').key, 'done'); assert.ok(checked(structuredClone(r.db)))
})

test('a page that only fits gives Probable and nothing more', () => {
  const db = tree(), r = g.answerLink(db, g.nextStep(db, 'old'), page({ says: 'fits' }), words)
  assert.equal(at(r.db, 'old'), 'probable'); assert.equal(g.nextStep(r.db, 'old').key, 'link')
})

test('a page with another name changes no level and no parent', () => {
  const db = tree(), r = g.answerLink(db, g.nextStep(db, 'old'), page({ says: 'other' }), words)
  assert.deepEqual(r.changed, []); assert.equal(find(r.db.people, 'grandad').father, 'old'); assert.equal(r.db.records.length, 1); assert.deepEqual(r.db.records[0].people, ['grandad'])
})

test('a weaker page never lowers a level or takes away its reason', () => {
  const db = tree({ old: { status: g.STATUS.named }, grandad: { proof: 'Father: read in the book.' } })
  const r = g.answerLink(db, { key: 'link', p: find(db.people, 'old'), child: find(db.people, 'grandad'), side: 'father' }, page({ says: 'fits' }), words)
  assert.equal(at(r.db, 'old'), 'named'); assert.equal(find(r.db.people, 'grandad').proof, 'Father: read in the book.')
})

test('parents from an entry that only agrees in name and year are Probable', () => {
  const db = tree({ old: { status: g.STATUS.named, father: '' } }), r = g.answerBirth(db, g.nextStep(db, 'old'), page({ birth: '4 Aug 1865', father: 'Per Z', same: 'name' }), words)
  assert.equal(standing(find(r.db.people, find(r.db.people, 'old').father)), 'probable'); assert.equal(at(r.db, 'old'), 'named')
})

test('two birthdays that differ never give Confirmed', () => {
  const db = tree({ old: { status: g.STATUS.named, birth: '4 Aug 1865' } }), s = { key: 'second', p: find(db.people, 'old') }
  for (const [day, how] of [['5 Aug 1865', 'one'], ['4 Sep 1865', 'one'], ['4 Aug 1866', 'differ'], ['5 Sep 1865', 'differ']]) {
    const r = g.answerSecond(db, s, page({ birth: day })); assert.equal(r.how, how, day); assert.equal(at(r.db, 'old'), 'named', day)
  }
  const unchecked = tree({ old: { birth: '4 Aug 1865' } })
  assert.equal(at(g.answerSecond(unchecked, { p: find(unchecked.people, 'old') }, page({ birth: '4 Aug 1865' })).db, 'old'), 'lead')
})

test('closed books are never asked for', () => {
  const db = tree({ dad: { status: g.STATUS.lead } })
  assert.equal(g.nextStep(db, 'dad').key, 'ask')
  const s = g.nextStep(db, 'grandad'); assert.equal(s.key, 'link'); assert.equal(s.shut, true); assert.deepEqual(s.books, ['inventory'])
  const r = g.answerAsk(db, g.nextStep(db, 'dad')); assert.equal(at(r.db, 'dad'), 'family')
  assert.equal(g.closed(now - 70), false); assert.equal(g.closed(now - 69), true)
})

test('the books fit the year', () => {
  assert.deepEqual(g.booksFor(1800, 'link'), ['birth', 'household'])
  assert.deepEqual(g.booksFor(1720, 'link'), ['birth', 'tax', 'court'])
  assert.deepEqual(g.booksFor(1660, 'birth'), ['tax', 'court'])
  assert.deepEqual(g.booksFor(1800, 'link', { inventory: 1850 }), ['birth', 'household', 'inventory'])
  assert.deepEqual(g.booksFor(now - 20, 'link'), [])
  assert.equal(g.booksFor(1800, 'second')[0], 'household'); assert.equal(g.booksFor(1700, 'second')[0], 'death')
})

test('years that cannot be right come first', () => {
  const key = change => { const db = tree(change); return Object.keys(change).map(id => g.nextStep(db, id)).concat(g.nextStep(db, 'grandad')).filter(s => s.key === 'odd').flatMap(s => s.odd.map(x => x.key)) }
  assert.ok(key({ old: { birth: '1905' } }).includes('parent younger'))
  assert.ok(key({ old: { birth: '1890' } }).includes('parent too young'))
  assert.ok(key({ old: { birth: '1810' } }).includes('parent too old'))
  assert.ok(key({ old: { death: '1890' } }).includes('parent dead'))
  assert.ok(key({ old: { death: '1850' } }).includes('dead before born'))
  assert.deepEqual(key({ old: { death: '1899' } }), [], 'a father may die the year before')
})

test('what was not found is written down, and the guide goes on', () => {
  let db = tree(); const s = g.nextStep(db, 'old'); db = g.setAside(db, s, 'Looked in C:1').db
  assert.match(find(db.people, 'old').notes, /Looked in C:1/); assert.equal(g.nextStep(db, 'old').key, 'birth')
  assert.equal(g.nextStep(g.askAgain(db, 'old'), 'old').key, 'link')
})

test('the lines of a proof are kept apart', () => {
  const w = words.side
  assert.equal(g.proofWith('Father and mother: from the family.', 'father', 'new.', w), 'Father: new.\nMother: From the family.')
  assert.equal(g.proofWith('Mother: old.', 'father', 'new.', w), 'Father: new.\nMother: old.')
  assert.equal(g.proofWith('', 'mother', 'new.', w), 'Mother: new.')
})

test('the list begins with whoever is nearest and has everybody once', () => {
  const list = g.todo(seed); assert.ok(list.length > 5)
  assert.ok(list.every((x, i) => !i || list[i - 1].path.length <= x.path.length)); assert.equal(new Set(list.map(x => x.p.id)).size, list.length)
  assert.ok(list.find(x => x.p.id === 'sigrid' && x.key === 'link')); assert.deepEqual(list.filter(x => x.key === 'odd').map(x => x.p.id), ['svenh'])
})

test('people from another program are unchecked, and our own file keeps its levels', () => {
  const other = parseGedcom('0 HEAD\n0 @A@ INDI\n1 NAME Me /X/\n1 FAMC @F@\n0 @B@ INDI\n1 NAME Dad /X/\n0 @F@ FAM\n1 HUSB @B@\n1 CHIL @A@\n0 TRLR\n')
  assert.deepEqual(other.people.map(standing), ['family', 'lead'])
  const level = db => Object.fromEntries(db.people.map(p => [p.name, [standing(p), p.proof || '']]))
  assert.deepEqual(level(parseGedcom(exportGedcom(seed))), level(seed))
})
