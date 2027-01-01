// A family tree as an AI may read it. Everything that leaves here says how sure it is, and nobody who may be alive is named unless the owner of the tree has asked for it.
// The rules are the site's own (src/steps.js, src/levels.js, src/model.js), so the site and the server cannot disagree.
import {existsSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import {archiveKey,seed} from '../src/archive'
import {find,fold,lineage,linked,links,per,standing,standingUp,year,checked} from '../src/model'
import {parseGedcom} from '../src/gedcom'
import {fromBackup} from '../src/store'
import {LEVELS,statusMeaning,statusWord} from '../src/levels'
import {answerBirth,answerLink,answerSecond,childOf,nextStep,oddities,setAside,todo} from '../src/steps'
import {BOOKS,LATE_TEXT,ODD,ORDER,lateInventory,stepTitle,where,why,words} from '../src/steptexts'
import {FIRST} from '../src/steps'
import {t,val} from '../src/i18n'

export const HIDDEN='a living person'
const MOST=60e6,AGE=110

// ---- Who may be alive. Stricter than on the site, because what an AI reads is sent to the company behind it: without a sign of an early birth or a death, somebody counts as living.
// The latest year somebody can have been born: their own date, or fourteen years before a child or a wedding.
export const latestBirth=(db,p)=>{
  const memo=per(db,'mcp:born',()=>new Map());if(memo.has(p.id)) return memo.get(p.id)
  memo.set(p.id,Infinity)
  const own=+year(p.birth),kids=links(db).children.get(p.id)||[],events=links(db).events.get(p.id)||[]
  const y=own||Math.min(...kids.map(k=>latestBirth(db,k)-14),...events.filter(e=>e.title==='Marriage'&&+year(e.date)).map(e=>+year(e.date)-14),...events.filter(e=>+year(e.date)).map(e=>+year(e.date)),Infinity)
  memo.set(p.id,y);return y
}
export const mayBeAlive=(db,p)=>!p.death&&!(links(db).events.get(p.id)||[]).some(e=>['Death','Burial'].includes(e.title))&&latestBirth(db,p)>new Date().getFullYear()-AGE

export class Tree {
  constructor({file,living=false}={}) {
    this.file=file;this.living=living;this.example=!file;this.out=null;this.db=file?Tree.read(file):seed
    // Short handles instead of the ids of the file, which may be names.
    this.handles=new Map();this.back=new Map()
  }
  static read(file) {
    const text=readFileSync(file,'utf8');if(text.length>MOST) throw Error('The file is too large.')
    return /\.json$/i.test(file)?fromBackup(JSON.parse(text),seed):{...checked(parseGedcom(text)),fromFile:true}
  }
  handle(kind,id) {
    const key=kind+id;if(!this.handles.has(key)) {const list=this.db[kind==='P'?'people':'records'];this.handles.set(key,kind+(list.findIndex(x=>x.id===id)+1));this.back.set(this.handles.get(key),id)}
    return this.handles.get(key)
  }
  person(handle) {
    const n=/^P(\d+)$/i.exec(String(handle).trim()),p=n&&(find(this.db.people,this.back.get('P'+n[1]))||this.db.people[n[1]-1])
    if(!p) throw Error(`There is nobody with the handle ${handle}. Use find_people first.`)
    this.handle('P',p.id);return p
  }
  hidden(p) {return !this.living&&mayBeAlive(this.db,p)}
  get root() {return find(this.db.people,this.db.root)}
  // The way from the starting person to an ancestor, or null.
  pathOf(p) {return p.id===this.db.root?'':childOf(this.db,p)?.path??null}
  relation(p) {const at=this.pathOf(p);return at===null?'':at===''?'the starting person':kin(at)+' of the starting person'}
  nameOf(p) {return this.hidden(p)?HIDDEN+(this.relation(p)?` (${this.relation(p)})`:''):p.name}
  // Free text may name somebody who lives: their full names and first names are taken out. The whole name of somebody who is dead stays, also when the first name is the same.
  clean(text) {
    if(!text||this.living) return text||''
    const {all,keep}=per(this.db,'mcp:names',()=>{
      const alive=this.db.people.filter(p=>mayBeAlive(this.db,p)),full=new Set(alive.map(p=>p.name)),keep=new Set(this.db.people.filter(p=>!mayBeAlive(this.db,p)&&/\s/.test(p.name)&&!full.has(p.name)).map(p=>p.name))
      const words=[...new Set([...keep,...alive.flatMap(p=>[p.name,p.name.split(/\s+/)[0],p.called])])].filter(w=>w&&w.length>2).sort((a,b)=>b.length-a.length)
      return {keep,all:words.length?new RegExp('(?<![\\p{L}])(?:'+words.map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}])','gu'):null}
    })
    return all?text.replace(all,x=>keep.has(x)?x:'[living person]'):text
  }
  brief(p) {
    if(this.hidden(p)) return {person:this.handle('P',p.id),name:this.nameOf(p),hidden:true}
    return {person:this.handle('P',p.id),name:p.name,...p.birth&&{born:p.birth},...p.death&&{died:p.death},level:this.level(standing(p)),...this.relation(p)&&{relation:this.relation(p)}}
  }
  level(s) {return s?statusWord(s):'No level'}
  // A source that names somebody who lives is not shown at all.
  closedSource(r) {return r.people.some(id=>{const p=find(this.db.people,id);return p&&this.hidden(p)})}
  source(r,full) {
    const head={source:this.handle('S',r.id),title:this.clean(r.title),kind:val(r.kind)||'',...r.date&&{date:r.date},where:this.clean(r.citation)||'not stated'}
    return full?{...head,...r.url&&{link:r.url},...r.description&&{about:this.clean(r.description)},...r.text&&{text:this.clean(r.text)},...r.translation&&r.translation!==r.text&&{translation:this.clean(r.translation)},people:r.people.map(id=>find(this.db.people,id)).filter(Boolean).map(p=>this.brief(p))}:head
  }
  recordOf(handle) {
    const n=/^S(\d+)$/i.exec(String(handle).trim()),r=n&&this.db.records[n[1]-1];if(!r) throw Error(`There is no source with the handle ${handle}.`)
    if(this.closedSource(r)) throw Error('This source names somebody who may be alive, so it is not shown.')
    return r
  }

  // ---- What can be asked
  overview() {
    const up=[...new Map(lineage(this.db).nodes.filter(n=>n.path).map(n=>[n.p.id,n.p])).values()],n=s=>up.filter(p=>standing(p)===s).length
    return {tree:this.example?this.db.title:this.living?this.db.title:'A family tree from a file',example:this.example,people:this.db.people.length,sources:this.db.records.length,
      living_people:this.living?'shown':`${this.db.people.filter(p=>this.hidden(p)).length} who may be alive are hidden`,
      direct_ancestors:{all:up.length,settled:n('sure')+n('named')+n('family'),...Object.fromEntries(LEVELS.map(([s])=>[statusWord(s),n(s)]))},
      generations_back:lineage(this.db).depth-1,starting_person:this.brief(this.root),
      levels:Object.fromEntries(LEVELS.map(([s])=>[statusWord(s),statusMeaning(s)]))}
  }
  search(query,most=20) {
    const q=fold(query).split(/\s+/).filter(Boolean),hit=this.db.people.filter(p=>!this.hidden(p)&&q.every(w=>fold([p.name,p.called,p.birth,p.death,...(links(this.db).events.get(p.id)||[]).map(e=>e.place)].join(' ')).includes(w)))
    return {found:hit.length,people:hit.slice(0,most).map(p=>this.brief(p)),...hit.length>most&&{note:`Only the first ${most} are shown. Add a year or a place.`},...!this.living&&{living:'People who may be alive are never listed in a search.'}}
  }
  show(p) {
    if(this.hidden(p)) return {...this.brief(p),note:'This person may be alive. Nothing more is shown. The owner of the tree can start the server with --include-living.',parents:this.parents(p)}
    const events=(links(this.db).events.get(p.id)||[]).filter(e=>!e.story&&!e.people.some(id=>{const q=find(this.db.people,id);return q&&this.hidden(q)})),records=linked(this.db,p.id),open=records.filter(r=>!this.closedSource(r)),told=new Set((links(this.db).events.get(p.id)||[]).filter(e=>!e.story).flatMap(e=>e.records||[])),own=r=>r.people.includes(p.id)||told.has(r.id),near=open.filter(r=>!own(r)),s=nextStep(this.db,p.id)
    return {...this.brief(p),level_means:statusMeaning(standing(p))||'Nobody has said how sure this is.',
      parents:this.parents(p),children:(links(this.db).children.get(p.id)||[]).map(c=>this.brief(c)),
      events:events.map(e=>({what:val(e.title),...e.date&&{date:e.date},...e.place&&{place:e.place}})),
      ...p.story&&{story:this.clean(p.story)},...p.facts&&{facts:this.clean(p.facts).split('\n')},...p.proof&&{how_the_parents_are_known:this.clean(p.proof).split('\n')},...p.notes&&{notes:this.clean(p.notes)},
      sources:open.filter(own).map(r=>this.source(r)),
      // A page can stand beside somebody only because a story mentions them both. It proves nothing about this person.
      ...near.length&&{pages_about_others:{note:'These belong to a story that mentions this person. They do not name this person and prove nothing about them.',sources:near.map(r=>this.source(r))}},...records.length>open.length&&{withheld:`${records.length-open.length} source(s) name somebody who may be alive`},
      ...s.key!=='done'&&{next_step:this.step(s)}}
  }
  parents(p) {return Object.fromEntries(['father','mother'].map(k=>{const q=find(this.db.people,p[k]);return [k,q?{...this.brief(q),this_link:this.level(standingUp(q,p))}:null]}))}
  // What shows that one is the child of the other.
  proof(child,parent) {
    const side=['father','mother'].find(k=>child[k]===parent.id)
    if(!side) return child.father&&['father','mother'].some(k=>parent[k]===child.id)?this.proof(parent,child):{linked:false,note:`In this tree ${this.nameOf(parent)} is not a parent of ${this.nameOf(child)}. Try explain_relationship.`}
    const s=standingUp(parent,child),both=this.db.records.filter(r=>r.people.includes(child.id)&&r.people.includes(parent.id)),open=both.filter(r=>!this.closedSource(r)),line=(child.proof||'').split('\n').filter(x=>(side==='father'?/^(Father|Far)\b/:/^(Mother|Mor|Father and mother|Far och mor)\b/).test(x)),step=nextStep(this.db,parent.id)
    return {linked:true,child:this.brief(child),parent:this.brief(parent),as:side,level:this.level(s),level_means:statusMeaning(s)||'Nobody has said how sure this is.',settled:['sure','named','family'].includes(s),
      reason:this.clean(line.join(' '))||'No reason is written down.',sources_that_name_both:open.map(r=>this.source(r,true)).map(({people,...r})=>r),
      ...both.length>open.length&&{withheld:`${both.length-open.length} source(s) name somebody who may be alive`},
      ...step.key==='link'&&step.child.id===child.id&&{what_is_missing:this.step(step)},
      say:['sure','named'].includes(s)?'A source states this.':s==='family'?'This rests on what the family has told, not on a source.':s==='probable'?'Say “probably”. No page that has been read says it outright.':'Say that this has not been checked. Do not present it as a fact.'}
  }
  relationship(a,b) {
    const climb=p=>{const m=new Map([[p.id,[p]]]),q=[p];for(const x of q) for(const k of ['father','mother']) {const u=find(this.db.people,x[k]);if(u&&!m.has(u.id)) {m.set(u.id,[...m.get(x.id),u]);q.push(u)}}return m}
    if(a.id===b.id) return {related:true,how:'They are the same person.'}
    const A=climb(a),B=climb(b),shared=[...A.keys()].filter(id=>B.has(id)),d=id=>A.get(id).length+B.get(id).length,least=Math.min(...shared.map(d)),near=shared.filter(id=>d(id)===least)
    if(!near.length) {
      const together=(links(this.db).children.get(a.id)||[]).some(c=>[c.father,c.mother].includes(b.id)),wed=(links(this.db).events.get(a.id)||[]).some(e=>e.title==='Marriage'&&e.people.includes(b.id))
      return {related:false,how:wed?'They were married to each other. The tree shows no common ancestor.':together?'They had children together. The tree shows no common ancestor.':'The tree shows no common ancestor. They may still be related: the tree only knows what has been found.'}
    }
    const up=A.get(near[0]),down=B.get(near[0]),steps=way=>way.slice(1).map((parent,i)=>({child:this.nameOf(way[i]),parent:this.nameOf(parent),level:standingUp(parent,way[i])})),all=[...steps(up),...steps(down)],rank=['lead','','probable','family','named','sure'],weak=all.reduce((w,x)=>rank.indexOf(x.level)<rank.indexOf(w.level)?x:w,all[0])
    const unsure=all.filter(x=>!['sure','named','family'].includes(x.level))
    return {related:true,how:`${this.nameOf(a)} is ${cousins(up.length-1,down.length-1,near.length,wayOf(up),wayOf(down))} ${this.nameOf(b)}.`,...up.length>1&&down.length>1&&{through:near.map(id=>this.brief(find(this.db.people,id)))},
      steps:all.map(x=>({...x,level:this.level(x.level)})),weakest_link:{...weak,level:this.level(weak.level)},
      settled:!unsure.length,say:unsure.length?`The relationship is not settled: ${unsure.length} of ${all.length} steps are only ${[...new Set(unsure.map(x=>this.level(x.level).toLowerCase()))].join(' or ')}. Say so.`:'Every step is settled.',
      ...shared.length>near.length&&near.length<3&&{note:'They may be related in more ways than this, the nearest one.'}}
  }
  // A step in words, without the names and years of the living.
  step(s) {
    // The whole name, so that nobody is taken for somebody else with the same first name.
    const mask=p=>p&&(this.hidden(p)?{...p,name:HIDDEN,called:HIDDEN,birth:'',death:''}:{...p,called:p.name}),shown={...s,p:mask(s.p),child:mask(s.child),odd:s.odd?.map(x=>({...x,a:mask(x.a),b:mask(x.b),n:x.n}))}
    if(s.child&&this.hidden(s.child)||s.key!=='link'&&this.hidden(s.p)) {shown.year=0;shown.place=''}
    const title=stepTitle(shown)
    return {person:this.handle('P',s.p.id),kind:KIND[s.key],do:title,why:why(shown),...s.key==='odd'&&{what_is_wrong:this.hidden(s.p)?['The years of somebody who may be alive do not fit.']:shown.odd.map(x=>[x.a,x.b].some(p=>p?.name===HIDDEN)?'The years do not fit those of somebody who may be alive.':ODD[x.key](x))},
      ...s.books?.length&&{where:where(shown),books:s.books.map(id=>{const late=lateInventory(id,s),b=BOOKS[id];return {book:id,name:b.name,what_it_shows:t(b.text,{a:FIRST.taxFrom,b:FIRST.taxTo})+(late?' '+LATE_TEXT:''),read_it_at:late?ORDER:b.link}})}}
  }
  stepOf(p) {const s=nextStep(this.db,p.id);return s.key==='done'?null:s}
  steps(most=10) {const list=todo(this.db);return {open:list.length,order:'The nearest generation first: whoever is nearest carries everybody further back.',steps:list.slice(0,most).map(s=>({...this.step(s),about:this.brief(s.p)}))}}
  check() {
    const list=this.db.people.flatMap(p=>oddities(this.db,p).map(x=>[p,x])),seen=list.filter(([p,x])=>![p,x.a,x.b].some(q=>q&&this.hidden(q)))
    return {found:list.length,problems:seen.map(([p,x])=>({person:this.handle('P',p.id),problem:ODD[x.key]({...x,a:x.a&&{...x.a,called:x.a.name},b:x.b&&{...x.b,called:x.b.name}}),about:[x.a,x.b].filter(Boolean).map(q=>this.brief(q))})),...list.length>seen.length&&{hidden:`${list.length-seen.length} more concern somebody who may be alive.`},note:'These are years that cannot be right, or hardly. They do not say which of the years is wrong.'}
  }

  // ---- What can be changed: only through the rules, and only after a person has said yes (server.js asks).
  // Works out what an answer would change, and changes nothing.
  plan(p,a) {
    const s=nextStep(this.db,p.id),now=KIND[s.key]
    if(now!==a.kind) throw Error(s.key==='done'?`There is nothing more to do about ${this.nameOf(p)}.`:`The next step for ${this.nameOf(p)} is “${now}”: ${this.step(s).do}. Do that first.`)
    const book=BOOKS[a.book];if(!s.books.includes(a.book)) throw Error(`That book does not answer this step. Use one of: ${s.books.join(', ')}.`)
    const page={...a,kind:book.kind,title:book.kind+': '+(s.child||p).name,citation:a.where_is_the_page,text:a.exact_words,url:a.link},how=s.key==='link'?answerLink(this.db,s,page,words):s.key==='birth'?answerBirth(this.db,s,page,words):answerSecond(this.db,s,page)
    return {s,how,changes:how.changed.map(([id,from,to])=>{const q=find(how.db.people,id);return `${this.hidden(q)?HIDDEN:q.name}: ${from?this.level(from):'new in the tree'} → ${this.level(to)}`})}
  }
  planNotFound(p,note) {const s=nextStep(this.db,p.id);if(s.key==='done') throw Error(`There is nothing more to do about ${this.nameOf(p)}.`);return {s,how:setAside(this.db,s,`${new Date().toISOString().slice(0,10)}. Looked for and not found: ${note}`)}}
  // Kept in a new file beside the old one. The file that was opened is never written to.
  save(db) {
    this.db=db;if(this.example) return 'Kept until the server stops. The example is not saved.'
    if(!this.out) {const {dir,name}=path.parse(this.file);for(let i=1;!this.out;i++) {const f=path.join(dir,`${name}.updated${i>1?'-'+i:''}.json`);if(!existsSync(f)) this.out=f}}
    writeFileSync(this.out+'.part',JSON.stringify({...db,fromFile:true}));renameSync(this.out+'.part',this.out)
    return `Saved in a new file: ${path.basename(this.out)}, beside the one that was opened. Open it on the site to go on there.`
  }
}
export const KIND={odd:'check_years',ask:'ask_the_family',link:'show_parent',birth:'birth_entry',second:'second_page',parents:'find_parents',done:'done'}
export {archiveKey}

// ---- Words for relationships
const great=n=>n<1?'':n===1?'great-':`${n}× great-`
// 'father', 'mother’s father', 'great-grandfather'
export const kin=path=>path.length===1?(path==='0'?'father':'mother'):path.length===2?(path[0]==='0'?'paternal ':'maternal ')+(path[1]==='0'?'grandfather':'grandmother'):great(path.length-2)+(path.endsWith('0')?'grandfather':'grandmother')
const wayOf=way=>way.slice(1).map((p,i)=>way[i].father===p.id?'0':'1').join('')
const NTH=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth']
// up = steps from the first to the shared ancestor, down = from the other.
function cousins(up,down,shared,wayUp,wayDown) {
  if(!up) return (down===1?'the ':'a ')+kin(wayDown)+' of'
  if(!down) return (up===1?'a child':up===2?'a grandchild':`a ${great(up-2)}grandchild`)+' of'
  if(up===1&&down===1) return (shared>1?'a brother or sister':'a half-brother or half-sister')+' of'
  if(up===1) return `${down>2?'a':'an'} ${great(down-2)}uncle or aunt of`
  if(down===1) return `a ${great(up-2)}nephew or niece of`
  const n=Math.min(up,down)-1,gap=Math.abs(up-down)
  return `a ${shared<2?'half ':''}${NTH[n]||n+'th'} cousin${gap?` ${gap===1?'once':gap===2?'twice':gap+' times'} removed`:''} of`
}
