// The sides of the family: one for each of the starting person's four grandparents, whoever the starting person is.
// A side is a bit: 1 = father's father, 2 = father's mother, 4 = mother's father, 8 = mother's mother.
import {find,per} from './model'
import {readerOf} from './reader'
import {callName,kin,named,t,whose} from './i18n'

const BITS={'00':1,'01':2,'10':4,'11':8}
export const MASKS={all:15,'0':3,'1':12,...BITS}
const KEY='open-family-archive-side'
export const storedSide=()=>{try{const s=localStorage.getItem(KEY);return s in MASKS?s:'all'}catch{return 'all'}}
export const keepSide=s=>{try{localStorage.setItem(KEY,s)}catch{/* the choice lasts until the page closes */}}

// Worked out once for each version of the data: person -> bits. Someone who is not attached to a grandparent has none.
const sides=db=>per(db,'sides',()=>{
  const bits=new Map(),heads={},root=find(db.people,readerOf(db))
  const parents={'0':find(db.people,root?.father),'1':find(db.people,root?.mother)}
  for(const [a,parent] of Object.entries(parents)) if(parent) for(const [b,k] of [['0','father'],['1','mother']]) {
    const head=find(db.people,parent[k])
    if(!head) continue
    heads[a+b]=head
    const queue=[head],seen=new Set()
    for(const p of queue) {
      if(seen.has(p.id)) continue
      seen.add(p.id);bits.set(p.id,(bits.get(p.id)||0)|BITS[a+b])
      for(const id of [p.father,p.mother]) {const q=id&&find(db.people,id);if(q) queue.push(q)}
    }
  }
  for(const [a,parent] of Object.entries(parents)) if(parent) bits.set(parent.id,(bits.get(parent.id)||0)|MASKS[a])
  if(root) bits.set(root.id,15)
  // Relatives: the children of people on a side, and those who are married to them. Direct ancestors keep the sides of their own line.
  const direct=new Set(bits.keys()),weddings=db.events.filter(e=>e.title==='Marriage'&&e.people.length>1)
  const give=(id,more)=>{const had=bits.get(id)||0;if(direct.has(id)||(had|more)===had) return false;bits.set(id,had|more);return true}
  for(let again=true;again;) {
    again=false
    for(const p of db.people) if(give(p.id,(bits.get(p.father)||0)|(bits.get(p.mother)||0))) again=true
    for(const e of weddings) {const all=e.people.reduce((n,id)=>n|(bits.get(id)||0),0);for(const id of e.people) if(give(id,all)) again=true}
  }
  return {bits,heads,parents}
})
export const sideOf=(db,id)=>sides(db).bits.get(id)||0
// A record or an event belongs to the sides of the people it lists.
export const sidesOf=(db,item)=>item.people.reduce((n,id)=>n|sideOf(db,id),0)

// The part of the archive that a view lists. Links to other people and records still go through the whole db.
export const shownPart=(db,side)=>side==='all'?db:per(db,'part:'+side,()=>{
  const mask=MASKS[side],on=x=>sidesOf(db,x)&mask
  return {...db,people:db.people.filter(p=>sideOf(db,p.id)&mask),records:db.records.filter(on),events:db.events.filter(on)}
})

// The grandfathers also show the name of the family. Where the archive's own texts are told to another reader (tale, reader.js) only the name is right.
export const headName=(db,path)=>(db.tale?'':kin(path)+' ')+callName(sides(db).heads[path])
// By name, because the tree starts from the archive's own person until the reader has chosen: 'Pappas sida' would then be true for that person only.
const half=(db,a)=>t('{name} side',{name:whose(callName(sides(db).parents[a]))})
export function choices(db) {
  const {heads}=sides(db),out=[['all',t('All##sides')]]
  for(const a of ['0','1']) {
    const own=[a+'0',a+'1'].filter(p=>heads[p])
    if(!own.length) continue
    out.push([a,half(db,a)])
    for(const p of own) out.push([p,headName(db,p)+(p.endsWith('0')?' · '+named(heads[p]).split(' ').at(-1):''),true])
  }
  return out
}
export function sideName(db,side) {
  if(side==='all') return t('All##sides')
  if(side.length===1) return sides(db).parents[side]?half(db,side):t('All##sides')
  return sides(db).heads[side]?headName(db,side):t('All##sides')
}
// The line under a chapter: 'Morfar Berndts sida', or 'Tobias sida' when both lines of that parent are in it.
export function sideLine(db,item) {
  const n=sidesOf(db,item),out=[]
  for(const a of ['0','1']) {
    if((n&MASKS[a])===MASKS[a]) out.push(sideName(db,a))
    else for(const p of [a+'0',a+'1']) if(n&BITS[p]) out.push(t('{name} side',{name:whose(headName(db,p))}))
  }
  return out.join(' · ')
}
