// How far back each side of the family is sure, in one look: four lines from the starting person upwards, as in the tree. The numbers come from sidecount.js.
// Two things that are easy to mix up are drawn in two ways. The LINE is the longest unbroken chain. The tint behind it is as wide as the generation is full, so a long line that ends in two people out of a thousand looks like the thread it is.
import React,{useEffect,useId,useRef,useState} from 'react'
import {ArrowBendUpLeft,CaretDown,X} from '@phosphor-icons/react'
import {find,standing,years} from './model'
import {Shape} from './parts'
import {Name,Sure,ask,statusWord} from './Status'
import {STEPS,chainOf,sidesSure} from './sidecount'
import {callName,getLang,kin,named,t,whose} from './i18n'
import './suresides.css'

const SIDE={'00':'side-a','01':'side-b','10':'side-c','11':'side-d'},ROW=18,TOP=12
const number=n=>n.toLocaleString(getLang()==='sv'?'sv-SE':'en-GB')
const sureOf=s=>s.reach[1]
const until=r=>r?.year?t('to {year}',{year:r.year}):''
const fullText=s=>s.full?t('Every place is sure up to generation {n}',{n:s.full}):t('No generation is complete')
const said=s=>[kin(s.at)+' '+callName(s.head)+': '+[t('{n} sure generations',{n:sureOf(s)?.gen||0}),until(sureOf(s))].filter(Boolean).join(', '),fullText(s)].join('. ')

// One line with what stands behind it. up(g) = the height of a generation.
function Column({s,most}) {
  const high=TOP+most*ROW,up=g=>high-g*ROW,[,named,probable,lead]=s.reach,ends=[['probable',probable],['lead',lead]].filter(([,r])=>r)
  let from=named?.gen||0
  return <span className="sides-line" style={{height:high}} aria-hidden="true">
    <svg viewBox={`0 0 100 ${high}`} preserveAspectRatio="none">
      {s.gens.map(g=><rect key={g.gen} data-gen={g.gen} x={50-46*g.sure/g.places} y={up(g.gen)-ROW/2} width={92*g.sure/g.places} height={ROW-1}/>)}
      {named&&<path className="stroke" d={`M50 ${high}V${up(named.gen)}`}/>}
      {ends.map(([k,r])=>{const a=from;from=Math.max(from,r.gen);return from>a&&<path key={k} className={'stroke '+k} d={`M50 ${up(a)}V${up(r.gen)}`}/>})}
    </svg>
    {ends.map(([k,r],i)=>r.gen>(ends[i-1]?.[1]||named||{gen:0}).gen&&<svg key={k} className={'sides-end point '+k} data-end={k} viewBox="-6 -6 12 12" style={{top:up(r.gen)}}><Shape s={k}/></svg>)}
  </span>
}
const ROWS={sure:'Confirmed only',named:'Named too',probable:'Probable too',lead:'Unchecked too'}
// The answer to 'who is this, and how do I get from me to them?': one row for each generation, from the parent up to the one farthest back.
function Chain({db,root,r,id,show,openPerson}) {
  const box=useRef(null)
  useEffect(()=>{const e=box.current.parentElement,high=e.getBoundingClientRect().height;e.scrollIntoView({block:high>innerHeight*.6?'start':'nearest'})},[r])
  return <div className="sides-chain" id={id} ref={box}>
    <p>{t('From {a} to {b}',{a:callName(find(db.people,root)),b:named(r.p)})}</p>
    <ol>{chainOf(db,r.path,root).map((p,i)=><li key={i}><button type="button" data-p={p.id} onClick={()=>openPerson(p.id)}><i>{i+1}</i><Name as="span" p={p}/><em>{years(p)}</em></button></li>)}</ol>
    <button type="button" className="button primary" onClick={show}>{t('Show in tree')}</button>
  </div>
}
function Detail({db,root,s,id,step,setStep,go,openPerson}) {
  const far=sureOf(s),last=far&&s.gens.find(g=>g.gen===far.gen)
  return <div className={'sides-detail '+SIDE[s.at]} id={id} role="group" aria-label={kin(s.at)+' '+callName(s.head)}>
    <p className="sides-cols" aria-hidden="true"><span>{t('farthest back')}</span><span>{t('generation##column')}</span><span>{t('oldest born')}</span></p>
    {STEPS.map((k,i)=>{const r=s.reach[i],on=step===k;return r&&<div key={k} className="sides-row"><button type="button" data-step={k} data-to={r.path} aria-expanded={on} aria-controls={on?id+k:undefined} aria-label={t(ROWS[k])+': '+[t('{n} generations##between',{n:r.gen}),until(r)].filter(Boolean).join(', ')+'. '+t('The way to {name}',{name:named(r.p)})} onClick={()=>setStep(on?'':k)}><Sure s={k}/><span><b>{t(ROWS[k])}</b><small>{named(r.p)}<CaretDown aria-hidden="true"/></small></span><em>{r.gen}</em><em>{r.year||'–'}</em></button>
      {on&&<Chain {...{db,root,r,openPerson}} id={id+k} show={()=>go(r.p.id,r.path,{side:s.at,step:k})}/>}</div>})}
    <p>{fullText(s)}.{last&&last.sure<last.places&&' '+t('In generation {n}: {sure} of {all} places.',{n:last.gen,sure:number(last.sure),all:number(last.places)})}</p>
  </div>
}
// go(id,path,seen) shows somebody at that place in the tree; seen = {side,step}, what was open here, and start = the same when the reader comes back.
export function SidesSure({db,root=db.root,go,openPerson,start}) {
  const sides=sidesSure(db,root),[{side:open,step},setSeen]=useState(start||{side:'',step:''}),id=useId(),chosen=sides.find(s=>s.at===open)
  if(!sides.some(s=>s.reach.some(Boolean))) return null
  const most=Math.max(...sides.flatMap(s=>s.reach.map(r=>r?.gen||0))),high=TOP+most*ROW,name=callName(find(db.people,root))
  return <section className="sides-sure" aria-labelledby={id+'h'}>
    <h2 id={id+'h'}>{t('Sure generations back from {name}',{name})}</h2>
    <div className="sides-field">
      <div className="sides-scale" style={{height:high}} aria-hidden="true">{Array.from({length:Math.floor(most/5)},(_,i)=>(i+1)*5).map(g=><i key={g} style={{bottom:g*ROW}}><span>{g}</span></i>)}</div>
      {sides.map(s=>{const far=sureOf(s);return <div key={s.at} className={'sides-col '+SIDE[s.at]} data-side={s.at}>
        <button type="button" className="sides-open" aria-expanded={open===s.at} aria-controls={open===s.at?id+'d':undefined} aria-label={said(s)} onClick={()=>setSeen({side:open===s.at?'':s.at,step:''})}>
          <strong>{far?.gen||0}</strong><span>{t('sure##generations')}</span><span className="sides-year">{until(far)||' '}</span>
          <Column {...{s,most}}/>
          <b>{callName(s.head)}</b><small>{kin(s.at).toLowerCase()}</small>
        </button>
        {far&&<button type="button" className="sides-far" data-to={far.path} style={{'--up':far.gen*ROW+'px'}} aria-label={t('The way to {name}',{name:named(far.p)})+', '+statusWord(standing(far.p))} title={named(far.p)} onClick={()=>setSeen({side:s.at,step:'named'})}><svg className={'point '+standing(far.p)} viewBox="-6 -6 12 12" aria-hidden="true"><Shape s={standing(far.p)}/></svg></button>}
      </div>})}
    </div>
    {chosen&&<Detail key={open} {...{db,root,s:chosen,id:id+'d',step,go,openPerson}} setStep={step=>setSeen({side:open,step})}/>}
    <div className="sides-key"><p><svg viewBox="0 0 26 12" aria-hidden="true"><path className="stroke" d="M0 6H26"/></svg>{t('Sure: Confirmed or Named all the way')}</p><p><svg viewBox="0 0 26 12" aria-hidden="true"><path className="cone" d="M0 12H26V8H20V4H15V0H11V4H6V8H0z"/></svg>{t('Width: how full the generation is')}</p></div>
  </section>
}
// The four numbers in the key of the tree. A tap opens the drawing.
export function SidesBrief({db,root=db.root,before}) {
  const sides=sidesSure(db,root)
  return sides.some(sureOf)?<button type="button" className="sides-brief" aria-haspopup="dialog" aria-label={t('Sure generations back from {name}',{name:callName(find(db.people,root))})+'. '+sides.map(said).join('. ')} onClick={e=>{ask('',null,e.currentTarget);before?.()}}><span className="sides-brief-head">{t('Sure generations##brief')}</span><span className="sides-brief-note">{t('This many steps back, every one is sure.')}</span>{sides.map(s=><span key={s.at} data-side={s.at} className={SIDE[s.at]}><strong>{sureOf(s)?.gen||0}</strong><small>{callName(s.head)}</small></span>)}</button>:null
}
// What the tree shows after 'Visa i trädet', and the way back to the drawing. shut = put out the light and stay (not in the focus view, where nothing is lit).
export const WayBar=({db,id,path,back,shut,oldest})=><div className={'place-bar way-bar'+(shut?'':' in-focus')} role="group" aria-label={named(find(db.people,id))}>
  <div className="place-who"><p>{shut&&<b>{named(find(db.people,id))}</b>}<small>{t('{n} generations back on {side} side',{n:path.length,side:whose(kin(path.slice(0,2)).toLowerCase())})}</small></p>{shut&&<button type="button" className="round" aria-label={t('Clear the marked spots')} onClick={shut}><X/></button>}</div>
  <button type="button" className="link" onClick={back}><ArrowBendUpLeft aria-hidden="true"/>{t(oldest?'Back to the whole way':'Back to the sure generations')}</button>
</div>
