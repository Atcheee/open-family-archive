// The first page: the seven places become a tree that the rest of the site can use.
import test, { after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
after(() => vite.close())
const { emptyAnswers, hint, isOpen, nextPlace, treeFrom } = await vite.ssrLoadModule('/src/newtree.js')
const { checked, standing } = await vite.ssrLoadModule('/src/model.js')
const { exportGedcom, parseGedcom } = await vite.ssrLoadModule('/src/gedcom.js')
const fill = rows => { const a = emptyAnswers(); for (const [k, [name, birth = '', place = '']] of Object.entries(rows)) a[k] = { name, birth, place }; return a }
const by = (db, name) => db.people.find(p => p.name === name)

test('a whole tree of seven', () => {
  const db = treeFrom(fill({ '': ['Ada Ek', '1990', 'Falun'], 0: ['Bo Ek', '12 Mar 1960'], 1: ['Cia Alm', '1962'], '00': ['Dan Ek'], '01': ['Eva Ros', '1935', 'Mora'], 10: ['Finn Alm'], 11: ['Gun Berg'] }))
  assert.ok(checked(structuredClone(db)))
  assert.equal(db.people.length, 7)
  assert.equal(db.people[0].name, 'Ada Ek')
  assert.equal(db.root, by(db, 'Ada Ek').id)
  assert.equal(by(db, 'Ada Ek').father, by(db, 'Bo Ek').id)
  assert.equal(by(db, 'Bo Ek').mother, by(db, 'Eva Ros').id)
  assert.equal(by(db, 'Cia Alm').father, by(db, 'Finn Alm').id)
  assert.ok(db.people.every(p => standing(p) === 'family'))
  assert.match(db.title, /Ek/)
})

test('a birth has its place, with or without a date, and only once', () => {
  const db = treeFrom(fill({ '': ['Ada', '1990', 'Falun'], 0: ['Bo', '', 'Mora'] }))
  assert.deepEqual(db.events.map(e => [e.title, e.date, e.place]).sort(), [['Birth', '', 'Mora'], ['Birth', '1990', 'Falun']])
})

test('somebody under an empty place is left out, never left hanging', () => {
  const a = fill({ '': ['Ada'], '00': ['Dan'], 1: ['Cia'] })
  assert.equal(isOpen(a, '00'), false)
  assert.deepEqual(treeFrom(a).people.map(p => p.name), ['Ada', 'Cia'])
})

test('the questions pass over the parents of somebody who is not known', () => {
  const a = fill({ '': ['Ada'], 1: ['Cia'] })
  assert.equal(nextPlace(a, ''), '0')
  assert.equal(nextPlace(a, '1'), '10')
  assert.equal(nextPlace(a, '11'), null)
})

test('years that cannot be right', () => {
  const a = fill({ '': ['Ada', '1990'], 0: ['Bo', '1985'], 1: ['Cia', 'long ago'] })
  assert.equal(hint(a, '0'), 'too late')
  assert.equal(hint(a, '1'), 'no year')
  assert.equal(hint(a, ''), '')
  a[0].birth = '1960'
  assert.equal(hint(a, '0'), '')
})

test('the new tree can be taken out as GEDCOM', () => {
  const db = treeFrom(fill({ '': ['Ada Ek', '1990'], 0: ['Bo Ek', '1960'] })), back = parseGedcom(exportGedcom(db))
  assert.deepEqual(back.people.map(p => p.name).sort(), ['Ada Ek', 'Bo Ek'])
  assert.equal(by(back, by(db, 'Ada Ek').name).father, by(back, 'Bo Ek').id)
})
