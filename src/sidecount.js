// How far back each side of the family is sure: one side for each grandparent of the starting person. Everything the site says about it comes from sidesSure().
// Generations are counted from the starting person: the parents are 1, the grandparents 2.
//
// Every place in the tree has the weakest status on the way from the grandparent up to it, itself included, so one probable link makes everything above it probable.
// What the family told counts as named. Somebody who stands in several places counts by the best way there, and by the farthest place of that way.
// The starting person's parents and grandparents are mostly living or told by the family, and that alone takes nothing away from the line above them. If one of them is only probable or an unchecked lead, the whole side is.
import {find,lineage,looseUp,per,standing,year} from './model'

export const STEPS=['sure','named','probable','lead']
const SURE=1
const rank=p=>{const s=standing(p);return s==='family'?SURE:s?STEPS.indexOf(s):3}
// As the parent of this child: at best probable when that step is.
const rankUp=(p,child)=>looseUp(child)?Math.max(2,rank(p)):rank(p)
// The rule itself: a place is as weak as the weakest on the way there.
const weakest=(way,own)=>Math.max(way,own)

// How many different people stand above each one in this tree, by the same rule, counted from that person: {all,sure,probable,lead}. sure = confirmed, named or told by the family all the way. Who the reader is changes nothing here, because the reader's own exception (above) lies between confirmed and named.
export function aboveEach(nodes) {
  const people=new Map(nodes.map(n=>[n.p.id,n.p])),ways=new Map()
  const of=id=>{
    if(ways.has(id)) return ways.get(id)
    const best=new Map(),p=people.get(id),put=(k,w)=>{if(!(best.get(k)<=w)) best.set(k,w)};ways.set(id,best)
    for(const k of [p.father,p.mother]) if(people.has(k)) {const own=rankUp(people.get(k),p);put(k,own);for(const [x,w] of of(k)) put(x,weakest(own,w))}
    return best
  }
  return new Map([...people.keys()].map(id=>[id,counted([...of(id).values()])]))
}
// Every place in the tree with its weakest on the way there from the starting person.
const placesFrom=(db,root)=>per(db,'placesFrom:'+root,()=>{
  const weak=new Map(),at=new Map(lineage(db,root).nodes.map(n=>[n.path,n.p]))
  return lineage(db,root).nodes.map(({p,path})=>{const own=rankUp(p,path&&at.get(path.slice(0,-1))),w=!path?0:weakest(weak.get(path.slice(0,-1)),path.length<3&&own<=SURE?0:own);weak.set(path,w);return {p,path,w}})
})
// The same count for a part of the tree, for the facts: side = the path it begins with ('' = everybody). people = each person once, by the best way there; for '' that is what aboveEach says of the starting person.
// gens = the places of each generation: {gen,of,sure,probable,lead}; deepest = how far back the sure ones go, the same as the farthest reach in sidesSure.
// Who stands above the starting person on a side, each once.
export const everybody=(db,side='',root=db.root)=>per(db,'everybody:'+root+':'+side,()=>new Set(placesFrom(db,root).filter(x=>x.path&&x.path.startsWith(side)).map(x=>x.p.id)))
// Who of them is sure: confirmed, named or told by the family all the way, by the best way there. As many as tallyOf(...).people.sure.
export const surely=(db,side='',root=db.root)=>per(db,'surely:'+root+':'+side,()=>new Set(placesFrom(db,root).filter(x=>x.path&&x.path.startsWith(side)&&x.w<=SURE).map(x=>x.p.id)))
export function tallyOf(db,side='',root=db.root) {
  const on=placesFrom(db,root).filter(x=>x.path&&x.path.startsWith(side)),best=new Map(),gens=[]
  for(const {p,path,w} of on) {
    if(!(best.get(p.id)<=w)) best.set(p.id,w)
    const g=gens[path.length]??={gen:path.length,of:2**(path.length-side.length),ways:[]};g.ways.push(w)
  }
  const near=on.filter(x=>x.w<=SURE&&x.path.length<=2).map(x=>x.path.length),far=sidesSure(db,root).filter(s=>s.at.startsWith(side)).map(s=>s.reach[SURE]?.gen||0)
  return {people:counted([...best.values()]),deepest:Math.max(0,...near,...far),gens:gens.filter(Boolean).map(({ways,...g})=>({...g,...counted(ways)}))}
}
const counted=ways=>({all:ways.length,sure:ways.filter(w=>w<=SURE).length,probable:ways.filter(w=>w===2).length,lead:ways.filter(w=>w===3).length})

// For each side, in the order of the tree:
//   at       the path of the grandparent ('00', '01', '10', '11'); head = that person
//   reach    for each of STEPS, how far the line goes when nothing weaker than that is on it: {gen,p,path,year,oldest}. p stands farthest back, at path. year = the earliest year of birth so far, and oldest = whose it is: often not p.
//            null for a step that adds nobody. Counted over every place, not once for each person: somebody can stand near by a probable way and farther back by an unchecked one.
//   full     the last generation where a sure person stands in every place (0 = none)
//   people   the different people from the grandparent up, the grandparent included, counted as in aboveEach
//   gens     for each generation from the grandparent: {gen,places,sure}; sure = the places where a sure person stands
export const sidesSure=(db,root=db.root)=>per(db,'sidesSure:'+root,()=>{
  const sides=new Map()
  for(const {p,path,w} of placesFrom(db,root)) {
    if(path.length<2) continue
    if(path.length===2) sides.set(path,{at:path,head:p,best:new Map(),spots:[],filled:[]})
    const {best,spots,filled}=sides.get(path.slice(0,2)),had=best.get(p.id);spots.push({p,path,w})
    if(!had||w<had.w||w===had.w&&path.length>had.path.length) best.set(p.id,{p,path,w})
    if(w<=SURE) filled[path.length]=(filled[path.length]||0)+1
  }
  return [...sides.values()].map(({at,head,best,spots,filled})=>{
    const all=[...best.values()],born=x=>+year(x.p.birth)||9999
    const reach=STEPS.map((_,w)=>{
      const on=spots.filter(x=>x.w<=w)
      if(!on.length||w>SURE&&!all.some(x=>x.w===w)) return null
      const far=on.reduce((a,b)=>b.path.length>a.path.length||b.path.length===a.path.length&&born(b)<born(a)?b:a),first=on.reduce((a,b)=>born(b)<born(a)?b:a)
      return {gen:far.path.length,p:far.p,path:far.path,year:born(first)<9999?born(first):null,oldest:first.p}
    })
    const gens=[];for(let g=2;filled[g];g++) gens.push({gen:g,places:2**(g-2),sure:filled[g]})
    return {at,head,people:counted(all.map(x=>x.w)),reach,full:gens.findLast(x=>x.sure===x.places)?.gen||0,gens}
  })
})
// The people on the way from the starting person to a place, the parent first and the one at the place last.
export const chainOf=(db,path,root=db.root)=>{let p=find(db.people,root);return [...path].map(b=>p=find(db.people,b==='0'?p.father:p.mother))}
