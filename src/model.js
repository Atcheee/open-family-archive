export const uid = () => crypto.randomUUID()
// Lookups are prepared once per version of the data and thrown away with it. An edit makes a new db object and new row lists, so nothing goes stale.
const maps = new WeakMap(), derived = new WeakMap()
export function find(rows, id) {
  if(rows.length<40) return rows.find(x => x.id === id)
  let hit=maps.get(rows)
  if(hit?.size!==rows.length) {
    hit={size:rows.length,map:new Map()}
    for(const x of rows) if(!hit.map.has(x.id)) hit.map.set(x.id,x)
    maps.set(rows,hit)
  }
  return hit.map.get(id)
}
export function per(db, name, make) {
  let kept=derived.get(db)
  if(!kept) derived.set(db,kept={})
  return kept[name]??=make()
}
// Which records, events and children belong to a person. The order follows the archive.
export const links = db => per(db,'links',()=>{
  const out={records:new Map(),events:new Map(),children:new Map()}
  const add=(map,key,x)=>{const a=map.get(key);if(a)a.push(x);else map.set(key,[x])}
  const viaEvents=new Map()
  for(const e of db.events) {
    for(const id of new Set(e.people)) add(out.events,id,e)
    for(const r of e.records||[]) {
      let s=viaEvents.get(r)
      if(!s) viaEvents.set(r,s=new Set())
      e.people.forEach(id=>s.add(id))
    }
  }
  for(const r of db.records) for(const id of new Set([...r.people,...viaEvents.get(r.id)||[]])) add(out.records,id,r)
  for(const p of db.people) for(const id of new Set([p.father,p.mother])) if(id) add(out.children,id,p)
  return out
})
// How well a person is proved: 'sure', 'named' (named in a parish record), 'probable', 'lead' (copied from a published tree, not checked), 'family' (told by the family, not looked up in a record) or '' (no status).
export const standing = p => {
  const s=p?.status||''
  return /^Lead/.test(s)?'lead':s==='Probable'?'probable':/^Named/.test(s)?'named':s==='Family account'?'family':/^Confirmed/.test(s)?'sure':''
}
// Somebody may be well proved while only the step up to the parents in the archive is probable (parentLink on the child). The parents may be proved along another line, so their own status says nothing about this step.
export const looseUp = p => p?.parentLink==='Probable'
const loosened = (s,child) => looseUp(child)&&s!=='lead'?'probable':s
// How sure the step is between a parent and a child: as the parent of this child, and as a child of the parents.
export const standingUp = (parent,child) => loosened(standing(parent),child)
export const standingDown = child => loosened(standing(child),child)
export const initials = name => name.trim().split(/\s+/).filter((_,i,a)=> !i || i===a.length-1).map(s=>s[0]).join('').toUpperCase()
export const year = s => String(s||'').match(/\d{4}/)?.[0] || ''
export const years = p => [year(p.birth),year(p.death)].filter(Boolean).join(' – ')
export const byDate = (a,b) => (year(a.date)||'9999').localeCompare(year(b.date)||'9999') || (a.date||'').localeCompare(b.date||'')
export const fold = s => String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
export const httpURL = url => /^https?:\/\//i.test(url) ? url : undefined
// A picture is either packed into the page (data URL) or, in the served build, a file under /assets/.
export const photoURL = s => /^data:image\/(?:png|webp|jpeg|gif);base64,/i.test(s) || /^\/(?:[\w.-]+\/)+[\w.-]+\.(?:png|webp|jpe?g|gif)$/i.test(s) ? s : undefined
export const distinct = a => [...new Set(a.filter(Boolean))]
export const who = (db,ids) => (ids||[]).map(id=>find(db.people,id)).filter(Boolean)
export const linked = (db,id) => links(db).records.get(id)||[]

export const lineage = (db, root=db.root, limit=22) => per(db,'lineage:'+root+':'+limit,()=>ancestry(db,root,limit))
function ancestry(db, root, limit) {
  const people = new Map(db.people.map(p=>[p.id,p]))
  const nodes = [], paths = new Map()
  function visit(id, path, ancestors) {
    const p = people.get(id)
    if(!p || ancestors.includes(id) || path.length>=limit || nodes.length>=80000) return
    const route = [...ancestors,id]
    if(!paths.has(id)) paths.set(id,[])
    paths.get(id).push(route)
    nodes.push({p,path})
    if(p.father) visit(p.father,path+'0',route)
    if(p.mother) visit(p.mother,path+'1',route)
  }
  visit(root,'',[])
  return {nodes,paths,depth:nodes.reduce((n,x)=>Math.max(n,x.path.length+1),1)}
}
export function relation(path) {
  if(path==null) return 'Relative'
  if(!path) return 'You'
  const role = path.endsWith('0')?'father':'mother'
  if(path.length===1) return 'Your '+role
  if(path.length===2) return (path[0]==='0'?'Paternal':'Maternal')+' grand'+role
  return (path.length===3?'Great':(path.length-2)+'× great')+'-grand'+role
}

export function checked(db) {
  if(!db?.people?.length || !Array.isArray(db.people) || !find(db.people,db.root)) throw Error('This file needs a starting person.')
  for(const key of ['people','events','records','places']) {
    const rows=db[key]
    if(!Array.isArray(rows)) throw Error('Missing '+key+' in this file.')
    const ids=new Set()
    for(const row of rows) {
      const id=key==='places'?row.name:row.id
      if(!id || typeof id!=='string' || ids.has(id)) throw Error('Missing or repeated identifier in '+key+'.')
      ids.add(id)
      for(const field of ['name','called','title','date','story','text','translation','notes','proof','facts','links','birth','death','place','citation','status','url','photo','image','father','mother','kind','language','description']) {
        if(row[field]!=null && typeof row[field]!=='string') throw Error('Invalid '+field+' in '+key+'.')
      }
      if(!(key==='people'||key==='places'?row.name:row.title)?.trim()) throw Error('Missing a name or title.')
      if(key==='places' && (![row.lat,row.lon].every(Number.isFinite) || Math.abs(row.lat)>90 || Math.abs(row.lon)>180)) throw Error('Check the map coordinates.')
      if(key==='people') row.photo=photoURL(row.photo)
      if(key==='records') row.image=photoURL(row.image)
      for(const field of ['people','records']) {
        if(row[field]!=null && (!Array.isArray(row[field]) || row[field].some(x=>typeof x!=='string'))) throw Error('Invalid links in '+key+'.')
      }
      if(key==='events'||key==='records') row.people??=[]
      if(key==='events') row.records??=[]
    }
  }
  const graph=new Map(db.people.map(p=>[p.id,p]))
  const done=new Set(), stack=new Set()
  function check(id) {
    if(!id || done.has(id)) return
    const p=graph.get(id)
    if(!p) throw Error('A parent is missing from this tree.')
    if(stack.has(id)) throw Error('A person cannot be their own ancestor.')
    if(p.father && p.father===p.mother) throw Error('Choose a different person for each parent.')
    stack.add(id)
    check(p.father);check(p.mother)
    stack.delete(id);done.add(id)
  }
  db.people.forEach(p=>check(p.id))
  for(const p of db.people) {
    for(const id of p.records||[]) {
      const r=find(db.records,id)
      if(r&&!r.people.includes(p.id)) r.people.push(p.id)
    }
    delete p.records
  }
  if(typeof db.title!=='string') db.title='Family Tree'
  return db
}

export function update(db, kind, value, link) {
  // Only the rows that change are copied. The rest, pictures included, is shared with the version before.
  const next={...db}
  const add=(kind,row)=>{next[kind]=[...next[kind],row]}
  const change=(kind,row,fields)=>{if(row) next[kind]=next[kind].map(x=>x===row?{...x,...fields}:x)}
  const key=kind==='places'?'name':'id'
  const prev=next[kind].find(x=>x[key]===value[key])
  if(prev) change(kind,prev,kind==='records'&&value.image!==prev.image?{...value,thumb:undefined}:value)
  else add(kind,{...value})
  if(link) change('people',find(next.people,link.child),{[link.side]:value.id})
  if(kind==='people'){
    for(const [field,title] of [['birth','Birth'],['death','Death']]){
      const e=next.events.find(e=>e.people.length===1&&e.people[0]===value.id&&e.title===title)
      if(e) change('events',e,{date:value[field]||''})
      else if(value[field]) add('events',{id:uid(),title,date:value[field],place:'',people:[value.id],records:[]})
    }
  }
  if(kind==='events' && value.people.length===1 && ['Birth','Death'].includes(value.title)){
    change('people',find(next.people,value.people[0]),{[value.title.toLowerCase()]:value.date})
  }
  return checked(next)
}

export function download(data, name, type='application/json') {
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([data],{type}))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export const storedKeys=()=>storage(null)
// Reads the entry, or writes it when db is given. Without a key: the list of keys.
export function storage(key,db) {
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('open-family-archive',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('trees')
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{
      const store=req.result
      const tx=store.transaction('trees',db?'readwrite':'readonly')
      const table=tx.objectStore('trees')
      const op=key===null?table.getAllKeys():db?table.put(db,key):table.get(key)
      tx.oncomplete=()=>{store.close();resolve(op.result)}
      tx.onabort=()=>{store.close();reject(tx.error)}
    }
  })
}
