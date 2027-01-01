// The countries of the ancestors: how many countries, how many people from each, and the chosen countries lit in the tree.
// It counts the country somebody was born in, the same one as the flag shows. A flag cut in two tells about the parents and is not counted twice.
import React from 'react'
import {GlobeHemisphereWest} from '@phosphor-icons/react'
import {find,lineage,per,standing} from './model'
import {t} from './i18n'
import {countryWord,Flag,landOf} from './flags'
import {trusted} from './trust'

// Unchecked leads are never counted or lit here, also when the tree shows them, and nobody who is reached only through one.
const checked=(db,focus)=>per(db,'checked:'+focus,()=>{
  const ids=d=>new Set(lineage(d,focus).nodes.map(n=>n.p.id)),kept=ids(trusted(db,'checked'))
  return {kept,left:new Set([...ids(db)].filter(id=>!kept.has(id)))}
})

// {id -> code}, and for each country how many ancestors, and how many of them only have an assumed country. The starting person is not an ancestor.
// some = which people to count, with a name for it (the side of the family that is chosen).
export const landsOf=(db,focus,side='all',some=()=>true)=>per(db,'lands:'+focus+':'+side,()=>{
  const by=new Map(),seen=new Set([focus]);let unknown=0
  const {kept,left}=checked(db,focus)
  for(const id of kept) {
    if(seen.has(id)||!some(id)) continue
    seen.add(id);const {code,assumed}=landOf(db,find(db.people,id))
    if(!code){unknown++;continue}
    const x=by.get(code)||{code,n:0,assumed:0};x.n++;if(assumed) x.assumed++;by.set(code,x)
  }
  return {list:[...by.values()].sort((a,b)=>b.n-a.n),unknown,all:seen.size-1,left:left.size}
})
// Whether somebody is from one of the chosen countries. Brothers, sisters and husbands or wives in the chart count too.
export const fromOne=(db,codes,id,focus)=>{const p=find(db.people,id);return standing(p)!=='lead'&&!checked(db,focus).left.has(id)&&codes.has(landOf(db,p).code)}

export function LandChoice({lands,chosen,choose,num}) {
  const {list,unknown,left}=lands,most=list[0]?.n||1
  return <div className="land-choice">
    <p>{t('Choose a country to light up everybody who was born there.')}</p>
    <div role="group" aria-label={t('Countries')}>{list.map(({code,n,assumed})=>{
      const on=chosen.has(code)
      return <button key={code} aria-pressed={on} data-land={code} onClick={()=>{const next=new Set(chosen);on?next.delete(code):next.add(code);choose(next)}}>
        <svg viewBox="-9 -6 18 12" aria-hidden="true"><Flag land={code} x={0} y={0}/></svg><b>{countryWord(code)}</b>
        <span className="land-n">{num(n)}</span>
        <span className="land-bar" aria-hidden="true"><i style={{width:Math.max(1.5,n/most*100)+'%'}}/></span>
        {assumed>0&&<small>{t('{n} of them probably',{n:num(assumed)})}</small>}</button>})}</div>
    {unknown>0&&<p className="land-unknown">{t(unknown===1?'{n} ancestor without a known country':'{n} ancestors without a known country',{n:num(unknown)})}</p>}
    <p className="land-unknown">{left>0&&t('Unchecked leads are not counted.')+' '}{t('Where no birthplace is known, the country where somebody lived counts.')} {t('The countries follow today’s borders, not those of the time.')}</p>
    {chosen.size>0&&<button className="link land-clear" onClick={()=>choose(new Set())}>{t('Show everybody the same')}</button>}
  </div>
}
export const landTitle=(lands,chosen)=>chosen.size===1?countryWord([...chosen][0]):chosen.size?t('{n} countries chosen',{n:chosen.size}):t(lands.list.length===1?'{n} country':'{n} countries',{n:lands.list.length})
export function LandButton({title,on,open,toggle,children}) {
  return <div className="pop-anchor"><button className={'quiet lands'+(on?' chosen':'')} aria-expanded={open} title={title} aria-label={t('Countries')+': '+title} onClick={toggle}><GlobeHemisphereWest weight={on?'fill':'regular'}/><span>{title}</span></button>
    {open&&<div className="pop up right land-card">{children}</div>}</div>
}
