// Saving in the browser. Only the reader's own changes are written, not the whole archive with its pictures.
// The saved form is {v:2, all, from, title, root, changed:{people:{id:{field:value}}}, added:{people:[...]}, deleted:{people:{id:fingerprint}}}.
// null means that a field was emptied. A tree that was opened from a file is saved whole, because it is not a change to the archive.
// Each version of the archive has its own key. When the key is new, the changes under the earlier keys are carried over (see carry).
// Nothing under an earlier key is ever overwritten. The copy that the first version of the app wrote (all data, under the plain key) is still read.
import {checked,storage,storedKeys} from './model'

const KINDS={people:'id',records:'id',events:'id',places:'name'}
const PICTURE={people:'photo',records:'image'}
const SEED_PICTURE='seed:'
// Titles of the archive itself that an early version of the app stored as if the reader had written them.
const OLD_TITLES=[]
const empty=x=>x==null||x===''
const same=(a,b)=>a===b||(empty(a)&&empty(b))||(!!a&&!!b&&typeof a==='object'&&typeof b==='object'&&JSON.stringify(a)===JSON.stringify(b))
const byKey=(rows,key)=>new Map(rows.map(x=>[x[key],x]))
// Rows that the reader made have a random id.
const own=id=>/^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[\da-f]{4}-[\da-f]{12}$/.test(id||'')
// A picture file of the served build. Its name changes when the picture is made again, so the archive's current one is used.
const served=s=>/^\/assets\//.test(s||'')

function difference(row,old) {
  let out
  for(const k of new Set([...Object.keys(row),...Object.keys(old)])) {
    if(k==='thumb'||same(row[k],old[k])) continue
    (out??={})[k]=row[k]??null
  }
  return out
}
// A short sign for what an item of the archive said, to see later whether it has changed. Pictures are left out: their addresses change with every build.
export function fingerprint(row) {
  const text=JSON.stringify(Object.entries(row).filter(([k,v])=>!empty(v)&&!['thumb','photo','image'].includes(k)).sort(([a],[b])=>a<b?-1:1))
  let h=2166136261
  for(let i=0;i<text.length;i++) h=Math.imul(h^text.charCodeAt(i),16777619)
  return (h>>>0).toString(36)+text.length
}
// Rows that equal the archive's own rows are replaced by them, so that pictures are held once and later saves stay small.
export function reuse(db,seed) {
  const next={...db}
  for(const [kind,key] of Object.entries(KINDS)) {
    const seeds=byKey(seed[kind],key),pic=PICTURE[kind]
    next[kind]=db[kind].map(row=>{
      const old=seeds.get(row[key])
      if(!old||old===row) return row
      if(pic&&(served(row[pic])||row[pic]===SEED_PICTURE)&&old[pic]) row={...row,[pic]:old[pic]}
      if(!difference(row,old)) return old
      if(kind!=='records') return row
      const {thumb,...rest}=row
      return old.thumb&&rest.image===old.image?{...rest,thumb:old.thumb}:rest
    })
  }
  return next
}
export function pack(db,seed,from) {
  if(db.fromFile) return {v:2,all:true,from,whole:withoutSeedPictures(db,seed)}
  // all: everything from earlier versions is in here, so they need not be looked at again.
  const out={v:2,all:true,from,changed:{},added:{},deleted:{}}
  if(db.title!==seed.title) out.title=db.title
  if(db.root!==seed.root) out.root=db.root
  for(const [kind,key] of Object.entries(KINDS)) {
    const seeds=byKey(seed[kind],key)
    for(const row of db[kind]) {
      const old=seeds.get(row[key])
      seeds.delete(row[key])
      if(!old) (out.added[kind]??=[]).push(row)
      else {const d=old!==row&&difference(row,old);if(d) (out.changed[kind]??={})[row[key]]=d}
    }
    for(const [id,row] of seeds) (out.deleted[kind]??={})[id]=fingerprint(row)
  }
  return out
}
function withoutSeedPictures(db,seed) {
  const next={...db}
  for(const [kind,pic] of Object.entries(PICTURE)) {
    const seeds=byKey(seed[kind],'id')
    next[kind]=db[kind].map(row=>row[pic]&&row[pic]===seeds.get(row.id)?.[pic]?{...row,[pic]:SEED_PICTURE,thumb:undefined}:row)
  }
  return next
}

// Puts the reader's changes on top of the archive. A field the reader changed keeps the reader's value and every other field is the archive's.
// An edit to something that is no longer in the archive is left out.
export function apply(saved,base,seed=base) {
  const next={...base},mine=new Set()
  if(saved.title&&!OLD_TITLES.includes(saved.title)) next.title=saved.title
  for(const [kind,key] of Object.entries(KINDS)) {
    const changed={...saved.changed?.[kind]},gone=saved.deleted?.[kind],now=byKey(base[kind],key),seeds=byKey(seed[kind],key),added=[]
    // Something the reader added that the archive has since got under the same name counts as a change to it.
    for(const row of saved.added?.[kind]||[]) if(now.has(row[key])) changed[row[key]]={...row,...changed[row[key]]};else added.push(row)
    if(!Object.keys(changed).length&&!added.length&&!gone) continue
    let rows=base[kind].map(row=>{
      const d=changed[row[key]]
      if(!d) return row
      const own={...row,...d}
      for(const k in own) if(own[k]===null) delete own[k]
      if(kind==='records'&&'image' in d) delete own.thumb
      if(kind==='people') mine.add(own.id)
      return own
    })
    if(gone) {
      // Deleted items stay away only while the archive says the same about them, and never when a child still points to them.
      const needed=kind==='people'?new Set([...rows,...added].filter(p=>!gone[p.id]).flatMap(p=>[p.father,p.mother])):new Set()
      rows=rows.filter(row=>{const old=seeds.get(row[key]);return !(gone[row[key]]&&old&&gone[row[key]]===fingerprint(old)&&!needed.has(row[key]))})
    }
    if(kind==='people') added.forEach(p=>mine.add(p.id))
    next[kind]=[...rows,...added]
  }
  joinBirths(next,saved)
  const ids=new Set(next.people.map(p=>p.id)),seeds=byKey(seed.people,'id')
  if(saved.root&&ids.has(saved.root)) next.root=saved.root
  else if(!ids.has(next.root)) next.root=seed.root
  const links=fix=>next.people=next.people.map(p=>{
    if(!mine.has(p.id)) return p
    const out={...p}
    for(const side of ['father','mother']) if(out[side]&&fix(out[side])) out[side]=seeds.get(p.id)?.[side]||''
    return out
  })
  links(id=>!ids.has(id))
  try {return checked(next)}
  catch {
    // The archive's new parents and the reader's do not fit together (someone would be their own ancestor): the archive's are used.
    links(()=>true)
    return checked(next)
  }
}
// The editor adds a birth or death event together with the date. When the archive has got its own event since, there is still only one.
function joinBirths(next,saved) {
  const extra=new Set((saved.added?.events||[]).filter(e=>bare(e)&&e.people.length===1).map(e=>e.id))
  if(!extra.size) return
  const keys=e=>e.title+'|'+e.people[0],theirs=new Map(next.events.filter(e=>!extra.has(e.id)&&e.people.length===1&&['Birth','Death'].includes(e.title)).map(e=>[keys(e),e]))
  const dates=new Map()
  next.events=next.events.filter(e=>{const t=extra.has(e.id)&&theirs.get(keys(e));if(t) dates.set(t.id,e.date);return !t})
  if(dates.size) next.events=next.events.map(e=>dates.has(e.id)?{...e,date:dates.get(e.id)}:e)
}
const bare=e=>['Birth','Death'].includes(e.title)&&!e.place&&!e.story&&!e.records?.length

export function unpack(saved,seed) {
  if(!saved.v) return reuse(checked(saved),seed)
  if(saved.whole) return {...checked(reuse(saved.whole,seed)),fromFile:true}
  return apply(saved,seed)
}
// A backup file holds the reader's changes beside the data, so an old backup does not bring back old research.
export const backupOf=(db,seed,key)=>db.fromFile?db:{...db,readerChanges:pack(db,seed,key)}
export function fromBackup({readerChanges,...data},seed) {
  return readerChanges?.v===2&&!readerChanges.whole?apply(readerChanges,seed):{...reuse(checked(data),seed),fromFile:true}
}

// family-2026-12-24-v88 and family-2026-12-24-v88:edits
const version=k=>{const m=/^family-(\d{4})-(\d\d)-(\d\d)-v(\d+)(:edits)?$/.exec(k);return m?{key:k.replace(':edits',''),n:+(m[1]+m[2]+m[3])*1e5+ +m[4],edits:!!m[5]}:null}
// What can be told apart in a full copy of an earlier archive: the rows the reader made, and who they are parents of. An edited text cannot be told
// from research that has changed since, so it stays in the stored copy only.
function ownRows(data) {
  const out={changed:{people:{}},added:{}}
  for(const kind of ['people','records','events']) out.added[kind]=data[kind].filter(x=>own(x.id))
  for(const p of data.people) if(!own(p.id)) for(const side of ['father','mother']) if(own(p[side])) (out.changed.people[p.id]??={})[side]=p[side]
  return out
}
async function carry(key,seed) {
  const now=version(key)?.n,earlier=new Map()
  for(const v of (await storedKeys()).map(version)) if(v&&v.n<now&&(v.edits||!earlier.has(v.n))) earlier.set(v.n,v)
  const list=[]
  for(const v of [...earlier.values()].sort((a,b)=>b.n-a.n)) {
    const saved=await storage(v.key+(v.edits?':edits':''))
    if(!saved) continue
    list.unshift(saved)
    if(saved.all) break
  }
  if(!list.length) return {db:null,carried:0}
  const last=list.at(-1),known=new Set(seed.people.map(p=>p.id))
  // A family tree from a file has nothing in common with the archive. It stays as it is.
  if(last.whole&&!last.whole.people.some(p=>known.has(p.id))) return {db:unpack(last,seed),carried:0,save:true}
  let db=seed
  for(const saved of list) {
    const data=saved.whole||(!saved.v&&saved)
    if(!data) db=apply(saved,db,seed)
    else if(data.people?.some(p=>known.has(p.id))) db=apply(ownRows(data),db,seed)
  }
  db=reuse(db,seed)
  return {db,carried:changes(db,seed).length,save:true}
}
// A tree of the visitor's own lies on a shelf of its own, under a key without a version. So neither the example nor a new version of it can take its place.
const OWN='own-tree'
export const save=(key,db,seed)=>db.fromFile?storage(OWN,pack(db,seed,key)):storage(key+':edits',pack(db,seed,key))
export const loadOwn=async seed=>{const saved=await storage(OWN);return saved?.whole?unpack(saved,seed):null}
// Which of the two was shown last.
const SHOWN='open-family-archive-shown'
export const lastShown=()=>{try{return localStorage.getItem(SHOWN)}catch{return null}}
export const keepShown=which=>{try{localStorage.setItem(SHOWN,which)}catch{/* it is asked again the next time */}}
// {db, carried}: db is null when the reader has changed nothing; carried is the number of changes that came from an earlier version.
export async function load(key,seed) {
  const saved=await storage(key+':edits')||await storage(key)
  if(saved) return {db:unpack(saved,seed),carried:0}
  const got=await carry(key,seed)
  if(got.save) await save(key,got.db,seed)
  return got
}

// The reader's own changes as a list: {kind, id, type, row, old, fields, also}. A birth or death event that only follows the date of a person is in also.
export function changes(db,seed) {
  const out=[]
  if(db.title!==seed.title||db.root!==seed.root) out.push({kind:'tree',id:'tree',type:'changed',row:db,old:seed,fields:['title','root'].filter(k=>db[k]!==seed[k]),also:[]})
  for(const [kind,key] of Object.entries(KINDS)) {
    const seeds=byKey(seed[kind],key)
    for(const row of db[kind]) {
      const id=row[key],old=seeds.get(id)
      seeds.delete(id)
      if(old===row) continue
      const d=old&&difference(row,old)
      if(!old) out.push({kind,id,type:'added',row,fields:[],also:[]})
      else if(d) out.push({kind,id,type:'changed',row,old,fields:Object.keys(d),also:[]})
    }
    for(const [id,old] of seeds) out.push({kind,id,type:'deleted',row:old,old,fields:[],also:[]})
  }
  const people=new Map(out.filter(c=>c.kind==='people').map(c=>[c.id,c]))
  return out.filter(c=>{
    if(c.kind!=='events'||c.row.people.length!==1||!['Birth','Death'].includes(c.row.title)) return true
    const p=people.get(c.row.people[0]),field=c.row.title.toLowerCase()
    if(!p||!(p.type==='added'||p.fields.includes(field))||!(c.type==='added'?bare(c.row):c.fields.length===1&&c.fields[0]==='date')) return true
    p.also.push(c)
    return false
  })
}
// The data without one of the changes.
export function drop(db,seed,change) {
  const next={...db}
  for(const {kind,id,type} of [change,...change.also]) {
    if(kind==='tree'){next.title=seed.title;next.root=seed.root;continue}
    const key=KINDS[kind],rows=byKey(next[kind],key)
    if(type==='added') rows.delete(id)
    else rows.set(id,seed[kind].find(x=>x[key]===id))
    // The archive's order first, then what the reader added.
    const order=new Set(seed[kind].map(x=>x[key]))
    next[kind]=[...seed[kind].filter(x=>rows.has(x[key])).map(x=>rows.get(x[key])),...[...rows.values()].filter(x=>!order.has(x[key]))]
    if(type!=='added'||kind==='places') continue
    // Nothing may point to a person or a record that is gone.
    const without=list=>list?.includes(id)?list.filter(x=>x!==id):list,seeds=byKey(seed.people,'id')
    if(kind==='people') {
      next.people=next.people.map(p=>p.father===id||p.mother===id?{...p,...Object.fromEntries(['father','mother'].filter(s=>p[s]===id).map(s=>[s,seeds.get(p.id)?.[s]||'']))}:p)
      for(const k of ['records','events']) next[k]=next[k].map(x=>x.people.includes(id)?{...x,people:without(x.people)}:x)
    }
    if(kind==='records') next.events=next.events.map(e=>e.records?.includes(id)?{...e,records:without(e.records)}:e)
    if(next.root===id) next.root=seed.root
  }
  return reuse(checked(next),seed)
}
