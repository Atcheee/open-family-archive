// What the person cards of the Antavla and the Stamtavla have in common: the colour of the side of the family, the portrait, the birthplace and the rings of a wedding.
import React,{memo,useEffect,useRef} from 'react'
import {X} from '@phosphor-icons/react'
import {find,links,standing,year,years} from './model'
import {sideOf} from './sides'
import {Face,Photo} from './parts'
import {Peek} from './pictures'
import {Name,weakWord} from './Status'
import {heldBack} from './bookroute'
import {initialsOf,loc,named,place,shortName,showDate,t} from './i18n'

// One colour for each of the four grandparents. Somebody who belongs to several of them, or to none, has the neutral one.
const SIDES={1:'side-a',2:'side-b',4:'side-c',8:'side-d'}
export const sideClass=(db,id)=>SIDES[sideOf(db,id)]||'side-n'
// 'Född i Solhöjden'. The archive keeps the place with the birth itself, so it is a birthplace wherever it is filled in; where it is not, there is no line.
// The same rule as on the person's page, for the living and the dead alike. country = what the family has told, for somebody whose place is not known.
export const bornIn=(db,p)=>!p||heldBack(db,p)?'':links(db).events.get(p.id)?.find(e=>e.title==='Birth'&&e.place)?.place||p.country||''
export const bornText=(db,p)=>{const at=bornIn(db,p);return at&&(at===p.country?t(at):place(at))}
export const birthplace=(db,p)=>{const at=bornText(db,p);return at?t('Born in {place}',{place:at}):''}
// The wedding of two people, when the archive has one: enough to draw the rings.
export const weddingIn=(db,a,b)=>a&&b&&links(db).events.get(a.id)?.find(e=>e.title==='Marriage'&&e.people.includes(b.id))||null
// The wedding that may be opened and told about.
export const weddingOf=(db,a,b)=>{const e=weddingIn(db,a,b);return e&&!heldBack(db,a)&&!heldBack(db,b)?e:null}

// The round portrait: a real picture, or else the initials on the colour of the side. Never a drawn face.
export const Portrait=({p,size,style,className=''})=><span aria-hidden="true" className={'portrait '+className} style={{width:size,height:size,...style}}><Photo loading="lazy" decoding="async" src={p.photo} fallback={initialsOf(p)}/></span>

// Two rings in each other: this couple has a wedding in the archive. x and y are the middle of the sign; the place to tap is 44 pixels.
export const Rings=()=><svg className="ring-sign" viewBox="0 0 26 16" aria-hidden="true"><rect width="26" height="16" rx="8"/><circle cx="9.4" cy="8" r="5.6"/><circle cx="16.6" cy="8" r="5.6"/></svg>
export const RingButton=memo(function RingButton({db,e,x,y,dim,lang,open}) {
  const [a,b]=e.people.map(id=>find(db.people,id))
  const cls='rings'+(dim?' dim':''),style={transform:`translate(${x-22}px,${y-22}px)`}
  // For somebody under 18 there are rings, but nothing to open.
  if(!weddingOf(db,a,b)) return <span className={cls+' still'} data-wed={e.id} style={style}><Rings/></span>
  return <button className={cls} data-wed={e.id} style={style} aria-label={t('Show the wedding of {a} and {b}',{a:shortName(a),b:shortName(b)})} onClick={ev=>{ev.stopPropagation();open(e.id)}}><Rings/></button>
})
// What the archive says of the wedding: the date, the place, the text if there is one, and the way to the record.
export function WeddingPanel({db,id,openPerson,openRecord,close}) {
  const box=useRef(null),e=find(db.events,id)
  useEffect(()=>{box.current?.focus({preventScroll:true})},[id])
  if(!e) return null
  const couple=e.people.map(x=>find(db.people,x)).filter(Boolean),records=(e.records||[]).map(x=>find(db.records,x)).filter(Boolean)
  return <div className="pop beside wedding" ref={box} tabIndex={-1} role="group" aria-label={loc('events',e,'title')} onKeyDown={ev=>{if(ev.key==='Escape'){ev.stopPropagation();close()}}}>
    <div className="beside-head"><div className="beside-name"><b><Rings/>{loc('events',e,'title')}</b><small>{[showDate(e.date)||t('Undated'),place(e.place)].filter(Boolean).join(' · ')}</small></div>
      <button className="round" aria-label={t('Close')} onClick={close}><X/></button></div>
    {e.story&&<p>{loc('events',e,'story')}</p>}
    <section>{couple.map(q=><Peek key={q.id} p={q}><button className="row" onClick={()=>openPerson(q.id)}><Face p={q}/><span title={named(q)}><Name as="span" bare p={q}>{shortName(q)}</Name><small>{[years(q),weakWord(q)].filter(Boolean).join(' · ')}</small></span></button></Peek>)}</section>
    <section><h3>{t('Artifacts')}</h3>{records.map(r=><button className="row record" key={r.id} onClick={()=>openRecord(r.id)}><span>{loc('records',r,'title')}<small>{showDate(r.date)}</small></span></button>)}
      {!records.length&&<small>{t('No source in the archive.')}</small>}</section>
  </div>
}

// How much a card shows follows the zoom in clear steps. cuts = the zoom where each step begins, from far out and inwards. A step that has been taken stays until the zoom is 6 % below it,
// so two fingers that only move the tree never change a card.
export function stepAt(k,cuts,was) {
  let s=0
  while(s<cuts.length&&k>=cuts[s]*(was>s?.94:1)) s++
  return s
}
