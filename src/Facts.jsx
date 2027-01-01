// 'Kul fakta': one fact at random, and all of them below it. factcount.js decides what is true; this file only shows it.
import React,{memo,useMemo,useRef,useState} from 'react'
import {ArrowsClockwise,CaretDown,FileText,X} from '@phosphor-icons/react'
import {find,lineage,per,years} from './model'
import {Blocks,Mark,Modal,usePhone} from './parts'
import {word} from './Tally'
import {Ask,Name,statusWord} from './Status'
import {callName,loc,named,showDate,t,whose} from './i18n'
import {keep,kept,useScroll} from './route'
import {isPhoto,openPicture,pictureLabel,relationLine} from './pictures'
import {readerOf} from './reader'
import {facts,number} from './factcount'
import {heldBack} from './bookroute'
import './facts.css'

export const GROUPS={people:'People##facts',lives:'Lives##facts',records:'From the books##facts',proof:'How we know',names:'Names##facts',places:'Places##facts',lost:'What was lost##facts',things:'Things and business##facts'}
const WEAK=['probable','lead'],weakName=s=>statusWord(s)
// Beside the sure ones: the probable and the unchecked, with the marks and words of the cards, and all of them together.
const Beside=({n})=>n.all>n.sure&&<ul className="fact-tally">{WEAK.map(s=>n[s]>0&&<li key={s}><Mark s={s}/>{word(s,n[s])}</li>)}<li>{t('{n} in all',{n:number(n.all)})}</li></ul>
const Bars=({rows})=><ul className={'fact-bars'+(rows.some(x=>x.probable||x.lead)?' split':'')}>{rows.map(r=><li key={r.label}><span>{r.label}</span><i aria-hidden="true">{(r.n>0||r.probable==null)&&<b style={{width:Math.max(1.5,r.n/r.of*100)+'%'}}/>}{WEAK.map(s=>r[s]>0&&<b key={s} className={'is-'+s} style={{width:Math.max(1.5,r[s]/r.of*100)+'%'}}/>)}</i><em>{r.text}</em>{(r.probable>0||r.lead>0)&&<em className="fact-weak">{WEAK.map(s=>r[s]>0&&<span key={s} title={word(s,r[s])}><Mark s={s} label={weakName(s)}/>{number(r[s])}</span>)}</em>}{r.forms&&<small>{r.forms}</small>}</li>)}</ul>
const Statuses=({list})=>{const all=list.reduce((n,x)=>n+x.n,0);return <><div className="fact-status" aria-hidden="true">{list.map(x=><i key={x.s} className={'is-'+x.s} style={{flexGrow:x.n}}/>)}</div>
  <ul className="fact-key">{list.map(x=><li key={x.s}><Ask s={x.s}/><em>{number(x.n)}</em><em>{x.n/all<.01?'<1':Math.round(x.n/all*100)} %</em></li>)}</ul></>}
// The people a fact counts, each with the number and the way into the chart.
function People({f,db,close,openPerson,showPlace}) {
  const phone=usePhone()
  return <Modal className={(phone?'phone-sheet ':'')+'fact-people'} label={f.title} close={close}>
    <div className="line"><h2>{f.title}</h2><button className="round" aria-label={t('Close')} onClick={close}><X/></button></div>
    <Blocks as="ul" className="fact-rows" items={f.list} row={62} render={x=>{const p=find(db.people,x.id);return <li key={x.id}><div>{x.ids.map(id=>{const q=find(db.people,id);return <button key={id} data-p={id} onClick={()=>openPerson(id)}><Name as="span" p={q}/><small>{years(q)}</small></button>})}</div><button className="link" data-place={x.id} aria-label={t('Show {name} in the tree, {n} spots',{name:named(p),n:x.n})} onClick={()=>showPlace(x.id,x.path)}>{t('{n} spots',{n:x.n})}</button></li>}}/>
  </Modal>
}
// Who somebody in a fact is to the reader. Far back the number of generations says little by itself, so the grandparent whose side it is stands beside it.
const who=(db,id)=>{
  const line=relationLine(db,id),at=per(db,'factPaths',()=>{const m=new Map();for(const n of lineage(db,readerOf(db)).nodes) if(!m.has(n.p.id)) m.set(n.p.id,n.path);return m}),path=at.get(id)
  if(!(path?.length>6)) return line
  const side=[...at].find(x=>x[1]===path.slice(0,2))
  return side?t('{line}, on {name} side##fact',{line,name:whose(callName(find(db.people,side[0])))}):line
}
// What the archive already says about the people and the pages of a fact, behind 'Mer ur arkivet'. The fact's own background (f.more) is never hidden: it stands under the text.
// A page that names somebody who may be alive gives its description only; the page itself is one press away, as before.
const LONG=700,cut=x=>{if(x.length<=LONG) return x;const part=x.slice(0,LONG),end=Math.max(part.lastIndexOf('. '),part.lastIndexOf('\n'));return part.slice(0,end>LONG/2?end+1:part.lastIndexOf(' ')).trimEnd()+' …'}
const page=(db,r)=>(r.people||[]).some(id=>heldBack(db,find(db.people,id)))?'':cut(loc('records',r,'translation')||'')
const hasMore=(people,records)=>people.some(p=>p.story||p.facts)||records.some(r=>r.description||r.translation)
const Told=({db,people,records})=>{
  const told=people.filter(p=>p.story||p.facts),pages=records.map(r=>({r,about:loc('records',r,'description'),text:page(db,r)})).filter(x=>x.about||x.text)
  return <div className="fact-told">
    {told.length>0&&<section><h3>{t('About the people##fact')}</h3>{told.map(p=><div key={p.id}><h4>{named(p)}{years(p)&&<small>{years(p)}</small>}</h4>{p.story&&<p>{loc('people',p,'story')}</p>}{p.facts&&<ul>{loc('people',p,'facts').split('\n').filter(Boolean).map((x,i)=><li key={i}>{x}</li>)}</ul>}</div>)}</section>}
    {pages.length>0&&<section><h3>{t('From the pages##fact')}</h3>{pages.map(({r,about,text})=><div key={r.id}><h4>{loc('records',r,'title')}{r.date&&<small>{showDate(r.date)}</small>}</h4>{about&&<p>{about}</p>}{text&&<blockquote>{text}</blockquote>}</div>)}</section>}
  </div>
}
function More(props) {
  const [open,setOpen]=useState(false)
  return <details className="fact-tale" onToggle={e=>{if(e.target===e.currentTarget) setOpen(e.currentTarget.open)}}><summary>{t(open?'Show less##fact':'Read more##fact')}<CaretDown aria-hidden="true"/></summary>{open&&<Told {...props}/>}</details>
}
const Fact=memo(function Fact({f,db,lang,large,row,openPerson,openRecord,showPlace}) {
  const [open,setOpen]=useState(false)
  const people=f.people.map(id=>find(db.people,id)).filter(Boolean),records=f.records.map(id=>find(db.records,id)).filter(Boolean),en=f.english?'en':undefined
  const id=(large?'one-':'fact-')+f.id,big=f.big&&<p className={'fact-big'+(f.big.length>11?' long':'')}>{f.big}</p>
  const text=<><p className="fact-text" lang={en}>{f.text}</p>{f.more&&<p className="fact-why" lang={en}>{f.more}</p>}{f.english&&<small className="untranslated">{t('Not translated yet')}</small>}</>
  const more=hasMore(people,records)&&<More {...{db,people,records}}/>
  const rest=<>
    {f.tally&&<Beside n={f.tally}/>}
    {f.bars&&<Bars rows={f.bars}/>}
    {f.status&&<Statuses list={f.status}/>}
    {f.pairs&&<dl className="fact-pairs">{f.pairs.map((x,i)=><div key={i}><dt>{t('{n} years',{n:x.n})}</dt><dd>{x.text}</dd></div>)}</dl>}
    {f.list&&<button className="link fact-all" aria-haspopup="dialog" onClick={()=>setOpen(true)}>{t('Show all {n} people',{n:f.all})}</button>}
    {open&&<People {...{f,db,openPerson,showPlace}} close={()=>setOpen(false)}/>}
    {(people.length>0||records.length>0)&&<div className="fact-links">
      {people.map(p=><button key={p.id} className="fact-who" data-p={p.id} onClick={()=>openPerson(p.id)}><Name as="span" p={p}/><small>{who(db,p.id)}</small></button>)}
      {records.map(r=><button key={r.id} className="fact-record" data-r={r.id} aria-label={r.image?pictureLabel(r):loc('records',r,'title')} onClick={()=>r.image?openPicture({record:r.id}):openRecord(r.id)}><FileText aria-hidden="true"/><span>{isPhoto(r)?loc('records',r,'title'):t('See the source##fact')+(records.length>1?': '+loc('records',r,'title'):'')}</span></button>)}
    </div>}
    {more}
    {f.s&&people.length>0&&<Ask s={f.s} id={people.length===1?people[0].id:undefined} className="fact-sure">{people.length>1||f.counted&&f.id.endsWith('thers')?t('The weakest link: {word}',{word:statusWord(f.s).toLowerCase()}):statusWord(f.s)}</Ask>}
    
  </>
  // The whole text and its background stand open on every card. On the phone the others are rows, as in a register: the title, and the number at the edge.
  if(large) return <article className="fact large" data-fact={f.id} aria-labelledby={id}>{big}<h2 id={id} lang={en}>{f.title}</h2>{text}{rest}</article>
  if(row) return <article className="fact row-fact" data-fact={f.id} aria-labelledby={id}><details><summary><h2 id={id} aria-level={3} lang={en}>{f.title}</h2>{big}</summary><div>{text}{rest}</div></details></article>
  return <article className="fact" data-fact={f.id} aria-labelledby={id}>{big}<h2 id={id} aria-level={3} lang={en}>{f.title}</h2>{text}{rest}
  </article>
})

export const Facts=memo(function Facts({db,side,lang,openPerson,openRecord,showPlace}) {
  const today=new Date().toDateString(),all=useMemo(()=>facts(db,side,new Date(today)),[db,side,lang,today])
  // The one at the top: kept over a reload. Each fact is shown once before any comes back.
  const seen=useRef(new Set()),pick=not=>{
    let left=all.filter(f=>f.id!==not&&!seen.current.has(f.id))
    if(!left.length) {seen.current.clear();left=all.filter(f=>f.id!==not)}
    const f=left[Math.floor(Math.random()*left.length)]||all[0];if(f) seen.current.add(f.id);return f?.id
  }
  const [id,setId]=useState(()=>{const was=kept('Facts')?.one;return all.some(f=>f.id===was)?was:pick()})
  const one=all.find(f=>f.id===id)||all[0],order=Object.keys(GROUPS),phone=usePhone(),rest=useMemo(()=>all.filter(f=>f!==one).sort((a,b)=>order.indexOf(a.group)-order.indexOf(b.group)),[all,one]),[area]=useScroll('Facts '+side,rest)
  if(one&&kept('Facts')?.one!==one.id) keep('Facts',{one:one.id})
  return <div className="scroll-area" ref={area}><div className="facts">
    <header className="view-head facts-head"><div><h1>{t('Fun facts')}</h1></div>
      {/* Beside the title, so that it stays in one place however long the fact is. */}
      {all.length>1&&<button className="button fact-next" onClick={()=>setId(pick(one.id))}><ArrowsClockwise aria-hidden="true"/>{t('Show another')}</button>}</header>
    {one&&<section className="fact-one" aria-label={t('One at random')}><div aria-live="polite"><Fact key={one.id} f={one} large {...{db,lang,openPerson,openRecord,showPlace}}/></div></section>}
    {order.map(g=>{const list=rest.filter(f=>f.group===g);return list.length>0&&<section key={g} aria-labelledby={'facts-'+g}><h2 className="fact-group" id={'facts-'+g}>{t(GROUPS[g])}</h2><ul className="fact-list" data-from={rest.indexOf(list[0])}>{list.map(f=><li key={f.id}><Fact row={phone} f={f} {...{db,lang,openPerson,openRecord,showPlace}}/></li>)}</ul></section>})}
    <p className="fact-foot">{t('The counted facts follow the archive and change when it does.')}</p>
  </div></div>
})
