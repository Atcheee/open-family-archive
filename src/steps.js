// What to do next about a person, and what a page that has been found changes. Nothing is drawn here (NextStep.jsx does that).
// The level of a person says how sure the step to their child is: 'named' when a page says it in words, 'sure' when the birthday also stands on two pages that agree.
// So the work on one person goes: show whose parent it is, find their own birth entry, find the birthday on a second page, and then their parents.
import {find,lineage,links,per,standing,uid,update,year} from './model'
import {readerOf} from './reader'
import {heldBack,mayLive} from './bookroute'
import {outside} from './marriedin'

export const STATUS={sure:'Confirmed in parish records',named:'Named in a parish record',probable:'Probable',lead:'Lead from a published tree, not checked',family:'Family account'}
// Swedish church books are closed for seventy years.
const CLOSED=70
const thisYear=()=>new Date().getFullYear()
export const closed=y=>!!y&&y>thisYear()-CLOSED
// The years that the books cover, as a rule. Many parishes begin later, or have lost a volume.
export const FIRST={church:1686,household:1750,parish:1895,inventory:1734,taxFrom:1642,taxTo:1820}

const born=p=>+year(p?.birth),died=p=>+year(p?.death)
const eventOf=(db,p,title)=>(links(db).events.get(p.id)||[]).find(e=>e.title===title)
export const birthPlace=(db,p)=>eventOf(db,p,'Birth')?.place||''
const pagesOf=(db,p)=>links(db).records.get(p.id)||[]
// The person's own birth entry: a page of the birth register where they stand first.
export const ownEntry=(db,p)=>pagesOf(db,p).find(r=>r.kind==='Birth register'&&r.people[0]===p.id)
// The child through whom somebody is an ancestor, and on which side.
export function childOf(db,p) {
  const at=per(db,'stepPaths',()=>{const m=new Map();for(const n of [...lineage(db,readerOf(db)).nodes].sort((a,b)=>a.path.length-b.path.length)) if(!m.has(n.p.id)) m.set(n.p.id,n.path);return m}).get(p.id)
  if(!at) return null
  let c=find(db.people,readerOf(db));for(const bit of at.slice(0,-1)) c=find(db.people,c[bit==='0'?'father':'mother'])
  return {child:c,side:at.endsWith('0')?'father':'mother',path:at}
}

// Years that cannot be right, or hardly. {key, a, b}: a and b are the two people it is about.
export function oddities(db,p) {
  const out=[],add=(key,a,b,n)=>out.push({key,a,b,n})
  if(born(p)&&died(p)&&died(p)<born(p)) add('dead before born',p)
  if(born(p)&&died(p)&&died(p)-born(p)>110) add('very old',p,null,died(p)-born(p))
  for(const side of ['father','mother']) {
    const q=find(db.people,p[side]);if(!q||!born(p)) continue
    const age=born(q)?born(p)-born(q):null
    if(age!==null&&age<14) add(age<0?'parent younger':'parent too young',q,p,age)
    else if(age!==null&&age>(side==='mother'?52:80)) add('parent too old',q,p,age)
    if(died(q)&&born(p)>died(q)+(side==='father'?1:0)) add('parent dead',q,p)
  }
  return out
}

// Which books can answer a question about a year. The first is the one to begin with.
export function booksFor(y,what,{inventory}={}) {
  const list=[]
  if(what==='second') {
    if(!y||y>=FIRST.church) list.push(y&&y+15>=FIRST.household?'household':'death','moving')
    if(!list.includes('death')) list.push('death')
    return list
  }
  if(closed(y)) return inventory?['inventory']:[]
  if(!y||y>=FIRST.church) list.push('birth')
  if(!y||y>=FIRST.household-15) list.push('household')
  if(inventory&&inventory>=FIRST.inventory) list.push('inventory')
  if(what!=='birth'&&y&&y<FIRST.household) list.push('tax','court')
  if(what==='birth'&&y&&y<FIRST.church) list.push('tax','court')
  return list
}

const aside=(p,key)=>!!p.aside?.includes(key)
// {key, p, child, side, books, year, place, missing}. key: odd, ask, link, birth, second, parents or done.
export function nextStep(db,id) {
  const p=find(db.people,id);if(!p||heldBack(db,p)) return {key:'done',p}
  const step=(key,more)=>({key,p,...more}),odd=aside(p,'odd')?[]:oddities(db,p)
  if(odd.length) return step('odd',{odd})
  const s=standing(p),root=p.id===readerOf(db),up=childOf(db,p),y=born(p),place=birthPlace(db,p),missing=['father','mother'].filter(k=>!find(db.people,p[k]))
  const parents=()=>missing.length&&!aside(p,'parents')?step('parents',{missing,year:y,place,books:closed(y)?[]:booksFor(y,'parents'),entry:ownEntry(db,p)}):step('done')
  if(root) return parents()
  // Somebody who married in belongs to another family.
  if(outside(db,p.id)) return step('done')
  const settled=s==='sure'||s==='named',recent=closed(y)||!y&&mayLive(db,p)
  if(s==='sure') return parents()
  if(up&&!settled) {
    // Is there a page to look for? The child's entry, when it is open, or the list of heirs after somebody who has died.
    const c=born(up.child),books=booksFor(c||(y?y+28:0),'link',{inventory:died(p)})
    if(books.length&&!aside(p,'link')) return step('link',{...up,year:c,place:birthPlace(db,up.child),books,shut:closed(c)})
    if(s!=='family'&&!books.length&&!aside(p,'ask')) return step('ask',{...up})
  }
  if(!up&&!settled&&recent&&s!=='family'&&!aside(p,'ask')) return step('ask')
  if(!recent&&!ownEntry(db,p)&&!aside(p,'birth')) return step('birth',{year:y,place,books:booksFor(y,'birth'),side:up?.side})
  if(s==='named'&&ownEntry(db,p)&&!aside(p,'second')) return step('second',{year:y,place,books:booksFor(y,'second')})
  return parents()
}

// What there is to do in the whole tree, the nearest generation first. Each ancestor once.
export const todo=db=>per(db,'stepList',()=>{
  const seen=new Set()
  return [...lineage(db,readerOf(db)).nodes].sort((a,b)=>a.path.length-b.path.length||(a.path<b.path?-1:1)).filter(n=>!seen.has(n.p.id)&&seen.add(n.p.id)).map(n=>({...nextStep(db,n.p.id),path:n.path})).filter(x=>x.key!=='done')
})

// ---- What an answer changes. Every one gives a whole new tree back, and a list of whose level has changed: [id, before, after].
const fields=(db,id,more)=>({...db,people:db.people.map(p=>p.id===id?{...p,...more}:p)})
const SIDE={father:/^(?:Father|Far)\s*:/i,mother:/^(?:Mother|Mor)\s*:/i},BOTH=/^(?:Father and mother|Far och mor)\s*:\s*/i
// The line of a proof that is about one of the parents is replaced; the other one stays.
export function proofWith(old,side,line,word) {
  const lines=(old||'').split('\n').filter(Boolean).flatMap(x=>BOTH.test(x)?['father','mother'].map(s=>word(s)+': '+x.replace(BOTH,'').replace(/^./,c=>c.toUpperCase())):[x])
  const rest=lines.filter(x=>!SIDE[side].test(x)),mine=word(side)+': '+line,father=rest.filter(x=>SIDE.father.test(x)),others=rest.filter(x=>!SIDE.father.test(x))
  return (side==='father'?[mine,...rest]:[...father,mine,...others]).join('\n')
}
const ORDER=['','lead','probable','family','named','sure']
const better=(now,next)=>ORDER.indexOf(next)>ORDER.indexOf(now)
const levels=(a,b)=>b.people.flatMap(p=>{const old=find(a.people,p.id),x=old?standing(old):'',y=standing(p);return x===y?[]:[[p.id,x,y]]})
const page=(a,people,extra)=>({id:uid(),title:a.title,kind:a.kind,date:a.date||'',people,status:'Original record',citation:a.citation||'',...a.url?{url:a.url}:{},...a.text?{text:a.text}:{},...extra})
const done=(before,db,record)=>({db,record,changed:levels(before,db)})

// A page about whose parent somebody is. says: 'yes' = it says so in words, 'fits' = it agrees but does not say it, 'other' = it names somebody else.
export function answerLink(db,step,a,words) {
  const {p,child,side}=step,record=page(a,a.says==='other'?[child.id]:[child.id,p.id])
  let next=update(db,'records',record)
  if(a.says==='other') return done(db,next,record.id)
  const to=a.says==='yes'?'named':'probable',now=standing(p)
  if(better(now,to)) next=fields(next,p.id,{status:STATUS[to]})
  // A weaker page never takes away what a stronger one has shown.
  if(a.says==='yes'||better(now,to)) next=fields(next,child.id,{proof:proofWith(child.proof,side,words.proof(a.says,a),words.side)})
  return done(db,next,record.id)
}

// The person's own birth entry. same: 'birthday' = a later page gives the same birthday, 'place' = a later page names the parish or the farm and only one child fits, 'name' = only the name and the year agree.
// father and mother are the names on the page. Somebody who is in the tree already is kept and gets the level that the page gives.
export function answerBirth(db,step,a,words) {
  const {p}=step,to=a.same==='name'?'probable':'named',people=[p.id]
  let next=db
  const more={}
  for(const side of ['father','mother']) {
    const name=(a[side]||'').trim(),q=find(next.people,p[side]);if(!name) continue
    if(q) {if(better(standing(q),to)) next=fields(next,q.id,{status:STATUS[to]});people.push(q.id)}
    else {const id=uid();next=update(next,'people',{id,name,status:STATUS[to]});more[side]=id;people.push(id)}
    more.proof=proofWith(more.proof??p.proof,side,words.proof(to==='named'?'yes':'fits',a),words.side)
  }
  next=update(next,'people',{...find(next.people,p.id),...more,birth:a.birth})
  // For a brother or sister of an ancestor the own entry is also what shows whose child it is.
  if(!childOf(db,p)&&people.length>1&&better(standing(p),to)) next=fields(next,p.id,{status:STATUS[to]})
  const e=next.events.find(e=>e.title==='Birth'&&e.people.length===1&&e.people[0]===p.id),record=page({...a,kind:'Birth register',date:a.birth},people)
  next=update(next,'records',record)
  if(e) next=update(next,'events',{...e,place:a.place||e.place,records:[...new Set([...e.records||[],record.id])]})
  return done(db,next,record.id)
}

const MONTHS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
// '4 Aug 1871' as [4, 8, 1871], or null when it is no whole date.
export function wholeDay(s) {
  const m=/^(\d{1,2})\s+([a-z]{3})[a-z]*\.?\s+(\d{4})$/i.exec((s||'').trim()),month=m?MONTHS.indexOf(m[2].toLowerCase())+1:0
  if(!month||+m[1]<1||+m[1]>new Date(+m[3],month,0).getDate()) return null
  return [+m[1],month,+m[3]]
}
// How two birthdays agree: 'same', 'one' (only the day or only the month differs: often a slip of the pen), 'differ', or '' when one of them is no whole date.
export function agree(a,b) {
  const x=wholeDay(a),y=wholeDay(b);if(!x||!y) return ''
  const n=x.filter((v,i)=>v!==y[i]).length
  return !n?'same':n===1&&x[2]===y[2]?'one':'differ'
}
// A second page with the birthday.
export function answerSecond(db,step,a) {
  const {p}=step,how=agree(p.birth,a.birth),record=page(a,[p.id])
  let next=update(db,'records',record)
  if(how==='same'&&standing(p)==='named') next=fields(next,p.id,{status:STATUS.sure})
  return {...done(db,next,record.id),how}
}
// Parents who are added without the child's own entry. says: 'yes' or 'fits' for a page, 'family' when somebody in the family has told it.
export function answerParents(db,step,a,words) {
  const {p}=step,told=a.says==='family',to=told?'family':a.says==='yes'?'named':'probable',people=[p.id],more={}
  let next=db
  for(const side of step.missing) {
    const name=(a[side]||'').trim();if(!name) continue
    const id=uid();next=update(next,'people',{id,name,status:STATUS[to]});more[side]=id;people.push(id)
    more.proof=proofWith(more.proof??p.proof,side,words.proof(a.says,a),words.side)
  }
  next=update(next,'people',{...find(next.people,p.id),...more})
  if(told) return done(db,next,null)
  const record=page(a,people);return done(db,update(next,'records',record),record.id)
}
// The family says that it is right.
export const answerAsk=(db,step)=>done(db,fields(db,step.p.id,{status:STATUS.family}))
// Looked for and not found: written down where, so that nobody does it again, and the guide goes on to the next question.
export function setAside(db,step,note) {
  const p=find(db.people,step.p.id)
  return done(db,fields(db,p.id,{aside:[...new Set([...p.aside||[],step.key])],...note?{notes:[p.notes,note].filter(Boolean).join('\n')}:{}}))
}
// Everything that was set aside about somebody is asked again.
export const askAgain=(db,id)=>fields(db,id,{aside:undefined})
