const one = (n, tag) => n?.children.find(x => x.tag === tag);
const all = (n, tag) => n?.children.filter(x => x.tag === tag) || [];
const ptr = s => /^@([^@]+)@$/.exec(s || '')?.[1];
const uniq = a => [...new Set(a.filter(Boolean))];
const textOf = n => {
  if (!n) return '';
  let s = n.value || '';
  for (const c of n.children) {
    if (c.tag === 'CONT') s += '\n' + c.value;
    if (c.tag === 'CONC') s += c.value;
  }
  return s.replace(/@@/g, '@');
};
const tags = {BIRT:'Birth', DEAT:'Death', MARR:'Marriage', BURI:'Burial', BAPM:'Baptism', CHR:'Christening', CENS:'Census', RESI:'Residence', EMIG:'Emigration', IMMI:'Immigration', DIV:'Divorce', OCCU:'Occupation', EVEN:'Event', ADOP:'Adoption', GRAD:'Graduation', RETI:'Retirement', NATU:'Naturalization', PROB:'Probate', WILL:'Will'};
// How sure somebody is, as it stands in a file. Nobody here has checked what comes from another program, so without the word a person is unchecked.
const LEVELS = {sure:'Confirmed in parish records',named:'Named in a parish record',probable:'Probable',lead:'Lead from a published tree, not checked',family:'Family account'};
const coord = s => {
  const m = /^([NSEW])?\s*([-+]?\d+(?:\.\d+)?)\s*([NSEW])?$/i.exec(s || '');
  if (!m) return undefined;
  return /[SW]/i.test((m[1] || '') + (m[3] || '')) ? -Math.abs(Number(m[2])) : Number(m[2]);
};

export function parseGedcom(text) {
  if (typeof text !== 'string') throw new TypeError('GEDCOM must be a string');
  const top = [], stack = [];
  for (const line of text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/)) {
    const m = /^(\d+)\s+(?:(@[^@]+@)\s+)?([^\s]+)(?:\s(.*))?$/.exec(line);
    if (!m) continue;
    const level = Number(m[1]);
    const node = {id:ptr(m[2]), tag:m[3].toUpperCase(), value:m[4] || '', children:[]};
    if (level === 0) top.push(node);
    else if (stack[level - 1]) stack[level - 1].children.push(node);
    stack.length = level; stack[level] = node;
  }
  const index = new Map(top.filter(n => n.id).map(n => [n.id, n]));
  const head = top.find(n => n.tag === 'HEAD');
  const records = [], recordMap = new Map(), places = [], events = [];
  const notes = n => all(n, 'NOTE').map(x => textOf(index.get(ptr(x.value)) || x)).filter(Boolean).join('\n');
  const sources = (node, ids) => all(node, 'SOUR').map(source => {
    const sourceId = ptr(source.value), original = index.get(sourceId);
    const id = sourceId || 'source-' + (records.length + 1);
    let r = recordMap.get(id);
    if (!r) {
      r = {id, title:textOf(one(original, 'TITL')) || (sourceId || textOf(source)) || 'Source', people:[]};
      const fields = {date:textOf(one(original, 'DATE')) || textOf(one(one(original, 'DATA'), 'DATE')), citation:textOf(one(source, 'PAGE')) || textOf(one(original, 'AUTH')) || textOf(one(original, 'PUBL')), url:textOf(one(original, '_URL')) || textOf(one(original, 'WWW')), text:textOf(one(original, 'TEXT')) || textOf(one(one(source, 'DATA'), 'TEXT'))};
      for (const [k,v] of Object.entries(fields)) if (v) r[k] = v;
      recordMap.set(id,r); records.push(r);
    }
    r.people = uniq([...r.people,...ids]); return id;
  });
  const addEvent = (node, ids, person) => {
    const placeNode = one(node,'PLAC'), place = textOf(placeNode), map = one(placeNode,'MAP');
    const lat = coord(textOf(one(map,'LATI'))), lon = coord(textOf(one(map,'LONG')));
    if (place && lat !== undefined && lon !== undefined && !places.some(p => p.name === place)) places.push({name:place,lat,lon});
    const date = textOf(one(node,'DATE'));
    const event = {id:textOf(one(node,'_UID')) || 'event-' + (events.length + 1), title:textOf(one(node,'TYPE')) || tags[node.tag], date, place, people:ids, records:sources(node,ids)};
    const story = notes(node); if (story) event.story = story;
    events.push(event);
    if (person && node.tag === 'BIRT' && date && !person.birth) person.birth = date;
    if (person && node.tag === 'DEAT' && date && !person.death) person.death = date;
    return event;
  };
  const people = top.filter(n => n.tag === 'INDI' && n.id).map(node => {
    const p = {id:node.id, name:textOf(one(node,'NAME')).replace(/\//g,'').replace(/\s+/g,' ').trim() || 'Unknown', status:LEVELS[textOf(one(node,'_LEVEL'))] || LEVELS.lead, records:[]};
    const names = one(node,'NAME'), called = textOf(one(names,'NICK')) || textOf(one(names,'_RUFNAME')) || textOf(one(node,'_RUFNAME')); if (called) p.called = called;
    const note = notes(node); if (note) p.notes = note;
    const story = textOf(one(node, '_STORY')); if (story) p.story = story;
    const proof = textOf(one(node, '_PROOF')); if (proof) p.proof = proof;
    p.records.push(...sources(node,[p.id]));
    for (const event of node.children.filter(n => tags[n.tag])) p.records.push(...addEvent(event,[p.id],p).records);
    p.records = uniq(p.records); return p;
  });
  const personMap = new Map(people.map(p => [p.id,p]));
  for (const family of top.filter(n => n.tag === 'FAM')) {
    const father = ptr(one(family,'HUSB')?.value), mother = ptr(one(family,'WIFE')?.value);
    const ids = uniq([father,mother]).filter(id => personMap.has(id));
    const children = uniq([...all(family,'CHIL').map(n => ptr(n.value)), ...top.filter(n => n.tag === 'INDI' && all(n,'FAMC').some(c => ptr(c.value) === family.id)).map(n => n.id)]);
    for (const id of children) { const p = personMap.get(id); if (!p) continue; if (father && !p.father) p.father = father; if (mother && !p.mother) p.mother = mother; }
    for (const event of family.children.filter(n => tags[n.tag])) {
      const result = addEvent(event,ids);
      for (const id of ids) personMap.get(id).records = uniq([...personMap.get(id).records,...result.records]);
    }
    for (const rid of sources(family,ids)) for (const id of ids) personMap.get(id).records = uniq([...personMap.get(id).records,rid]);
  }
  for (const source of top.filter(n => n.tag === 'SOUR' && n.id && !recordMap.has(n.id))) {
    sources({children:[{value:'@' + source.id + '@',tag:'SOUR',children:[]}]}, []);
  }
  // The one the tree begins with is the visitor, as a rule. Nobody has to look themselves up in a book.
  if (people[0]?.status === LEVELS.lead) people[0].status = LEVELS.family;
  return {title:textOf(one(head,'_TITLE')) || textOf(one(head,'FILE')) || 'Imported family tree', root:people[0]?.id || '', people, events, places, records};
}

export function exportGedcom(db) {
  const people = db.people || [], events = db.events || [], records = db.records || [], places = db.places || [];
  const lines = ['0 HEAD','1 SOUR FamilyTree','1 GEDC','2 VERS 5.5.1','1 CHAR UTF-8'];
  const write = (level,tag,raw) => {
    const parts = String(raw ?? '').replace(/@/g,'@@').split(/\r\n|\r|\n/);
    lines.push(level + ' ' + tag + (parts[0] ? ' ' + parts[0] : ''));
    for (const part of parts.slice(1)) lines.push((level + 1) + ' CONT' + (part ? ' ' + part : ''));
  };
  if (db.title) write(1,'_TITLE',db.title);
  const ids = new Map(), used = new Set();
  const register = (key,prefix,i) => {
    let id = String(key ?? '');
    if (!/^[A-Za-z0-9_.:-]+$/.test(id) || used.has(id)) id = prefix + (i + 1);
    while (used.has(id)) id += '_';
    used.add(id); ids.set(prefix + ':' + key,id);
  };
  people.forEach((p,i) => register(p.id,'I',i)); records.forEach((r,i) => register(r.id,'S',i));
  const ref = (prefix,id) => ids.get(prefix + ':' + id);
  const families = new Map();
  for (const p of people) {
    if (!p.father && !p.mother) continue;
    const key = JSON.stringify([p.father || '',p.mother || '']);
    if (!families.has(key)) families.set(key,{father:p.father,mother:p.mother,children:[],events:[]});
    families.get(key).children.push(p.id);
  }
  const eventTag = e => Object.keys(tags).find(t => tags[t].toLowerCase() === String(e.title || '').toLowerCase()) || 'EVEN';
  for (const event of events.filter(e => (e.people || []).length > 1)) {
    const members = event.people.filter(id => ref('I',id)); if (members.length < 2) continue;
    let family = [...families.values()].find(f => members.includes(f.father) && members.includes(f.mother));
    if (!family) {family = {father:members[0],mother:members[1],children:[],events:[]}; families.set('event:' + families.size,family);}
    family.events.push(event);
  }
  const writeSources = (level,sourceIds) => {for (const id of uniq(sourceIds || [])) if (ref('S',id)) lines.push(level + ' SOUR @' + ref('S',id) + '@');};
  const writeEvent = e => {
    const tag = eventTag(e); lines.push('1 ' + tag);
    if (tag === 'EVEN' && e.title) write(2,'TYPE',e.title);
    if (e.id) write(2,'_UID',e.id);
    if (e.date) write(2,'DATE',e.date);
    if (e.place) {
      write(2,'PLAC',e.place); const p = places.find(x => x.name === e.place);
      if (p && p.lat != null && p.lon != null && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lon))) {
        lines.push('3 MAP'); write(4,'LATI',(Number(p.lat) < 0 ? 'S' : 'N') + Math.abs(Number(p.lat))); write(4,'LONG',(Number(p.lon) < 0 ? 'W' : 'E') + Math.abs(Number(p.lon)));
      }
    }
    if (e.story) write(2,'NOTE',e.story); writeSources(2,e.records);
  };
  const sorted = [...people].sort((a,b) => (b.id === db.root) - (a.id === db.root));
  for (const p of sorted) {
    lines.push('0 @' + ref('I',p.id) + '@ INDI'); write(1,'NAME',p.name || 'Unknown'); if (p.called) write(2,'NICK',p.called);
    if (p.notes) write(1,'NOTE',Array.isArray(p.notes) ? p.notes.join('\n') : p.notes);
    if (p.story) write(1,'_STORY',p.story);
    const level = Object.keys(LEVELS).find(k => LEVELS[k] === p.status); if (level) write(1,'_LEVEL',level);
    if (p.proof) write(1,'_PROOF',p.proof);
    writeSources(1,[...(p.records || []), ...records.filter(r => (r.people || []).includes(p.id)).map(r => r.id)]);
    const own = events.filter(e => (e.people || []).length === 1 && e.people[0] === p.id);
    for (const e of own) writeEvent(e);
    if (p.birth && !own.some(e => eventTag(e) === 'BIRT')) writeEvent({title:'Birth',date:p.birth});
    if (p.death && !own.some(e => eventTag(e) === 'DEAT')) writeEvent({title:'Death',date:p.death});
  }
  let number = 0;
  for (const f of families.values()) {
    let id = 'F' + (++number); while (used.has(id)) id += '_'; used.add(id);
    lines.push('0 @' + id + '@ FAM');
    if (ref('I',f.father)) lines.push('1 HUSB @' + ref('I',f.father) + '@');
    if (ref('I',f.mother)) lines.push('1 WIFE @' + ref('I',f.mother) + '@');
    for (const child of f.children) if (ref('I',child)) lines.push('1 CHIL @' + ref('I',child) + '@');
    for (const e of f.events) writeEvent(e);
  }
  for (const r of records) {
    lines.push('0 @' + ref('S',r.id) + '@ SOUR'); write(1,'TITL',r.title || 'Source');
    if (r.date) write(1,'DATE',r.date); if (r.citation) write(1,'AUTH',r.citation); if (r.url) write(1,'_URL',r.url); if (r.text) write(1,'TEXT',r.text);
  }
  lines.push('0 TRLR'); return lines.join('\n') + '\n';
}
