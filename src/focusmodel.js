// Who stands around one person, and the way from the starting person to them. No React and no drawing here.
import {find,lineage,links,looseUp,per,standing} from './model'
import {families} from './Descendants'
import {moment} from './story'
import {aboveEach} from './sidecount'
import {readerOf} from './reader'

// Birth order. Unknown dates stand last; people born the same year without a day keep the order of the archive.
const order=db=>per(db,'order',()=>new Map(db.people.map((p,i)=>[p.id,i])))
const byBirth=db=>(a,b)=>(moment(a.birth)??1e9)-(moment(b.birth)??1e9)||order(db).get(a.id)-order(db).get(b.id)
const kidsOf=(db,id)=>id&&links(db).children.get(id)||[]
const kept=(db,name,id,make)=>{const m=per(db,name,()=>new Map());if(!m.has(id)) m.set(id,make());return m.get(id)}

// peers = the brothers and sisters with the person in their own place among them. unions = every husband or wife in order, with the children they have together;
// children whose other parent is not in the archive come last, with p = null.
export const nearest=(db,id)=>kept(db,'nearest',id,()=>{
  const p=find(db.people,id),sorted=list=>[...new Set(list)].sort(byBirth(db)),kids=sorted(kidsOf(db,id)),unions=[]
  for(const other of families(db).partners.get(id)?.keys()||[]) {
    const q=find(db.people,other)
    if(q) unions.push({p:q,wedding:links(db).events.get(id)?.find(e=>e.title==='Marriage'&&e.people.includes(other)),kids:kids.filter(k=>k.father===other||k.mother===other)})
  }
  const first=u=>moment(u.wedding?.date)??moment(u.kids[0]?.birth)??1e9
  unions.sort((a,b)=>first(a)-first(b))
  const rest=kids.filter(k=>!unions.some(u=>u.kids.includes(k)))
  if(rest.length) unions.push({p:null,kids:rest})
  return {peers:sorted([p,...kidsOf(db,p.father),...kidsOf(db,p.mother)]),unions,kids}
})
// The person a number of steps up: '01' = the father's mother.
export function above(db,id,path) {
  for(const bit of path) id=find(db.people,id)?.[bit==='0'?'father':'mother']
  return id&&find(db.people,id)||null
}
// How many people there are in the tree beyond a person, counted as on the cards of the Antavla (aboveEach): each one once, also those who are reached along two lines.
export const beyond=(db,id)=>kept(db,'beyond',id,()=>aboveEach(lineage(db,id).nodes).get(id)||{all:0,sure:0,probable:0,lead:0})
export const isAncestor=(db,id)=>lineage(db,readerOf(db)).paths.has(id)
// A line or an edge that is not proved: 'probable' is dashed, 'lead' is dotted. A line that belongs to several people is never drawn as better proved than the weakest of them.
export const kindOf=(...people)=>{const s=people.filter(Boolean).map(standing);return s.includes('lead')?'lead':s.includes('probable')?'probable':''}
// The step between a couple and this child: probable when only that step is.
export const stepKind=(child,...people)=>kindOf(...people)||(looseUp(child)?'probable':'')

// What b is to a.
export function stepOf(db,a,b) {
  const p=find(db.people,a),q=find(db.people,b)
  if(!p||!q||a===b) return null
  if(p.father===b||p.mother===b) return 'parent'
  if(q.father===a||q.mother===a) return 'child'
  if(p.father&&p.father===q.father||p.mother&&p.mother===q.mother) return 'sibling'
  return families(db).partners.get(a)?.has(b)?'mate':null
}
// ---- The way from the starting person, as a list of people. An ancestor is always reached through parents only.
export function pathOf(db,way) {
  let path=''
  for(let i=1;i<way.length;i++) {const p=find(db.people,way[i-1]);if(p.father===way[i]) path+='0';else if(p.mother===way[i]) path+='1';else return null}
  return path
}
export function wayTo(db,id) {
  const straight=lineage(db,readerOf(db)).paths.get(id)
  if(straight) return straight[0]
  // The fewest steps, over parents, brothers and sisters, children and marriages, in that order.
  const from=per(db,'ways',()=>{
    const from=new Map([[readerOf(db),null]]),queue=[readerOf(db)]
    for(const a of queue) {
      const p=find(db.people,a),kids=kidsOf(db,a).map(k=>k.id)
      for(const b of [p.father,p.mother,...kidsOf(db,p.father).map(k=>k.id),...kidsOf(db,p.mother).map(k=>k.id),...kids,...families(db).partners.get(a)?.keys()||[]])
        if(b&&!from.has(b)&&find(db.people,b)){from.set(b,a);queue.push(b)}
    }
    return from
  })
  const way=[id]
  while(from.get(way[0])) way.unshift(from.get(way[0]))
  return way
}
export const goodWay=(db,way,id)=>Array.isArray(way)&&way[0]===readerOf(db)&&way.at(-1)===id&&way.every((x,i)=>!i||stepOf(db,way[i-1],x))&&(!isAncestor(db,id)||pathOf(db,way)!=null)
// One step on: the way the reader has walked is kept, and never makes a detour.
export function stepTo(db,way,id) {
  if(way.includes(id)) return way.slice(0,way.indexOf(id)+1)
  for(let i=0;i<way.length&&(!i||stepOf(db,way[i-1],way[i])==='parent');i++) if(stepOf(db,way[i],id)==='parent') return [...way.slice(0,i+1),id]
  if(isAncestor(db,id)) return wayTo(db,id)
  const i=way.findIndex(x=>stepOf(db,x,id))
  return i<0?wayTo(db,id):[...way.slice(0,i+1),id]
}
