// The filter of the tree: everybody, without the unchecked leads, or only those who are sure.
// A line stops at the first person who is hidden, and everybody behind that person goes too, however well proved: the way to them is not.
import React from 'react'
import {Funnel} from '@phosphor-icons/react'
import {find,lineage,looseUp,per,standing} from './model'
import {t} from './i18n'
import {Mark} from './parts'

const KEY='open-family-archive-trust'
// level, the choice, the word on the button, what it shows, and the marks that are left.
export const TRUST=[
  ['all','Everybody##trust','Filter##tree','Also what is only a lead from a published family tree.',['sure','named','family','probable','lead']],
  ['checked','Without the unchecked','Without the unchecked','Lines stop where only an unchecked lead goes on.',['sure','named','family','probable']],
  ['sure','Only the sure','Only the sure','Lines go only as far as every step is proved in a source, or told by the family.',['sure','named','family']],
]
export const storedTrust=()=>{try{const s=localStorage.getItem(KEY);if(TRUST.some(x=>x[0]===s)) return s}catch{/* storage is blocked */}return 'all'}
export const keepTrust=s=>{try{localStorage.setItem(KEY,s)}catch{/* the choice lasts until the page closes */}}
export const marksLeft=level=>TRUST.find(x=>x[0]===level)[4]
export const trustWord=level=>t(TRUST.find(x=>x[0]===level)[1])
const hides=(level,p)=>level!=='all'&&!!p&&['lead',...level==='sure'?['probable']:[]].includes(standing(p))

// The archive as the tree sees it with the filter on: the hidden stay in the list, but nobody is their child or parent and they have no wedding.
// cut = the parents who are hidden and not unknown, so that nobody is asked to add them.
export const trusted=(db,level)=>level==='all'?db:per(db,'trusted:'+level,()=>{
  const gone=new Set(db.people.filter(p=>hides(level,p)).map(p=>p.id))
  return {...db,events:db.events.flatMap(e=>!e.people.some(id=>gone.has(id))?[e]:e.title==='Marriage'?[]:[{...e,people:e.people.filter(id=>!gone.has(id))}]),people:db.people.map(p=>{
    const cut=['father','mother'].filter(s=>p[s]&&(gone.has(p.id)||gone.has(p[s])||level==='sure'&&looseUp(p)))
    return cut.length?{...p,...Object.fromEntries(cut.map(s=>[s,null])),cut}:p
  })}
})
// Whether the tree can show what was asked for with the filter on. focus = where it begins, top = where a line of descendants begins, path = a place in it.
export const reaches=(db,level,{focus,top,path})=>level==='all'||[focus,top].every(id=>!hides(level,id&&find(db.people,id)))
  &&(path==null||!lineage(db,focus).nodes.some(n=>n.path===path)||lineage(trusted(db,level),focus).nodes.some(n=>n.path===path))
const count=(db,focus)=>per(db,'count:'+focus,()=>new Set(lineage(db,focus).nodes.map(n=>n.p.id)).size)

export function TrustChoice({db,focus,level,choose}) {
  const all=count(db,focus)
  return <div className="trust-choice" role="group" aria-label={t('Who is shown')}>{TRUST.map(([id,name,,says,marks])=>{
    const n=all-count(trusted(db,id),focus)
    return <button key={id} aria-pressed={id===level} onClick={()=>choose(id)}>
      <span className="trust-name"><b>{t(name)}</b><span className="trust-marks">{marks.map(s=><Mark key={s} s={s}/>)}</span></span>
      <small>{t(says)}{id!=='all'&&<> {t(n===1?'{n} ancestor is hidden.':'{n} ancestors are hidden.',{n})}</>}</small></button>})}</div>
}
export function TrustButton({level,open,toggle,children}) {
  return <div className="pop-anchor"><button className={'quiet trust'+(level!=='all'?' chosen':'')} aria-expanded={open} title={level!=='all'?trustWord(level):t('Filter##tree')} aria-label={t('Who is shown')+': '+t(TRUST.find(x=>x[0]===level)[1])} onClick={toggle}><Funnel weight={level==='all'?'regular':'fill'}/><span>{t(TRUST.find(x=>x[0]===level)[2])}</span></button>
    {open&&<div className="pop up right trust-card"><small>{t('Who is shown')}</small>{children}</div>}</div>
}
