// What the site starts with: seed (the data), sv (its Swedish texts) and archiveKey.
// The data is the invented family in sample/. A tree that the visitor opens or changes is kept in their own browser (store.js) and is never sent anywhere.
import { PEOPLE, PLACES, PROOF, RESOURCES, ROOT, TITLE, WEDDINGS } from './sample/people'
import { CHAPTERS, FACTS, STORYLINE } from './sample/stories'
import { makeRecords, modern } from './sample/sources'

// Raise the number when the sample changes. A browser with changes of its own then carries them over to the new version.
export const archiveKey = 'family-2027-01-01-v2'

const STATUS = {
  sure: 'Confirmed in parish records', named: 'Named in a parish record', probable: 'Probable',
  lead: 'Lead from a published tree, not checked', family: 'Family account',
}
const name = id => PEOPLE.find(p => p[0] === id)[1]
const RECORDS = makeRecords(id => name(id).split(' ').slice(0, id === 'stinakajsa' ? 2 : 1).join(' '))
const filled = row => Object.fromEntries(Object.entries(row).filter(([, v]) => v && (!Array.isArray(v) || v.length)))
// The drawn pages (scripts/draw-sources.mjs): the whole page, and a small one for the gallery.
const large = import.meta.glob('./pages/*.webp', { eager: true, query: '?url', import: 'default' }), small = import.meta.glob('./pages/small/*.webp', { eager: true, query: '?url', import: 'default' })

// Where it does not say otherwise, the parents rest on the child's own birth entry.
const entry = id => RECORDS.find(r => r.kind === 'Birth register' && r.people[0] === id)
const proofOf = ([id, , father, mother]) => PROOF[id] || ((father || mother) && entry(id) ? (who => [`${who[0]}: named in ${name(id).split(' ')[0]}’s own birth entry.`, `${who[1]}: nämns i ${name(id).split(' ')[0]}s egen födelsenotis.`])(father && mother ? ['Father and mother', 'Far och mor'] : father ? ['Father', 'Far'] : ['Mother', 'Mor'])
  : father || mother ? ['Father and mother: both stand as parents in the household book.', 'Far och mor: båda står som föräldrar i husförhörslängden.'] : undefined)

// A birth and a death for everybody who has a date, with the birth entry when there is one.
const vital = PEOPLE.flatMap(([id, , , , birth, place, death, status]) => [['birth', 'Birth', birth, place], ['death', 'Death', death, '']]
  .filter(([, , date]) => date)
  .map(([key, title, date, where]) => ({
    id: id + '-' + key, date, title, place: where, people: [id], kind: STATUS[status], story: '',
    records: key === 'birth' ? [entry(id)?.id].filter(Boolean) : RECORDS.filter(r => r.kind === 'Death register' && r.people[0] === id).map(r => r.id),
  })))
const about = (r, lang) => r.comment?.[lang] || (lang ? 'En påhittad sida, ritad för det här exemplet.' : 'An invented page, drawn for this example.') + (r.people.length ? (lang ? ' Den nämner ' : ' It names ') + r.people.map(name).join(', ') + '.' : '')

export const seed = {
  title: TITLE[0], root: ROOT,
  people: PEOPLE.map(p => filled({ id: p[0], name: p[1], father: p[2], mother: p[3], birth: p[4], death: p[6], status: STATUS[p[7]], story: p[8][0], proof: proofOf(p)?.[0] })),
  records: RECORDS.map(r => ({
    ...filled({ id: r.id, kind: r.kind, date: r.date, title: r.title[0], text: r.text, translation: r.translation, points: r.points, place: r.place }),
    people: r.people, language: r.id === 'x-jens' ? 'Danish' : 'Swedish', status: 'Invented example',
    citation: 'Invented example, not a real source', description: about(r, 0),
    ...large[`./pages/${r.id}.webp`] && { image: large[`./pages/${r.id}.webp`], thumb: small[`./pages/small/${r.id}.webp`] },
  })),
  events: [
    ...CHAPTERS.map(([id, date, place, people, records, title, story]) => ({ id, date, place, people, records, title: title[0], kind: 'Family story', story: story[0] })),
    ...vital,
    ...WEDDINGS.map(([a, b, date, place]) => ({ id: 'wedding-' + a, date, place, title: 'Marriage', people: [a, b], records: a === 'august' ? ['x-vigsel-august'] : [], kind: 'Parish record', story: '' })),
    { id: 'gottfrid-away', date: '9 Apr 1923', place: 'Duluth, Minnesota', title: 'Emigration', people: ['gottfrid'], records: ['x-flytt-gottfrid'], kind: 'Parish record', story: '' },
  ],
  places: PLACES.map(([where, lat, lon]) => ({ name: where, lat, lon })),
  resources: RESOURCES.map(([group, url, title, note]) => ({ group, url, title: title[0], note: note[0] })),
  homes: [], storyline: STORYLINE,
  funfacts: FACTS.map(([id, group, people, records, title, text, more]) => ({ id, group, people, records, title: title[0], text: text[0], more: more[0], sv: { title: title[1], text: text[1], more: more[1] } })),
}

const swedish = (rows, make) => Object.fromEntries(rows.map(make))
export const sv = {
  ui: { [TITLE[0]]: TITLE[1], Archives: 'Arkiv', Graves: 'Gravar', Letter: 'Brev', Drawing: 'Teckning', 'Invented example': 'Påhittat exempel', Danish: 'Danska', 'Brandsjö farm': 'Gården Brandsjö', 'Vasslund and the ferry': 'Vasslund och färjan', 'The boathouse at Sundet': 'Båthuset vid Sundet' },
  places: { 'Nørrehavn, Denmark': 'Nørrehavn, Danmark' },
  people: swedish(PEOPLE, p => [p[0], filled({ story: p[8][1], proof: proofOf(p)?.[1] })]),
  records: swedish(RECORDS, r => [r.id, { title: r.title[1], translation: modern(r.text), description: about(r, 1) }]),
  events: swedish(CHAPTERS, c => [c[0], { title: c[5][1], story: c[6][1] }]),
  resources: swedish(RESOURCES, r => [r[2][0], { title: r[2][1], note: r[3][1] }]),
}
// What the script that draws the pages and the tests need to know, beyond what the site shows.
export const SOURCES = RECORDS
