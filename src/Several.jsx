// What is shown of somebody who stands in several places in the tree (repeats.js): the sign ×2, the steps from place to place, how sure each line is, and why the lines meet.
import React,{useState} from 'react'
import {CaretDown,CaretLeft,X} from '@phosphor-icons/react'
import {find,years} from './model'
import {heldBack} from './bookroute'
import {Name,Sure,statusWord} from './Status'
import {Rings} from './cards'
import {callName,named,shortName,showDate,t,val} from './i18n'
import {howSure,linesOf,meeting,pairOf,placeStatus,repeats,shapeOf,wayOf,weddingProof} from './repeats'

export {shortName as nameOf}
export const severalText=n=>t('Appears in {n} spots in the tree',{n})
// For a screen reader, on a card: how many places, and how sure this one is.
export const placeText=(n,s)=>[severalText(n),s&&t('This spot: {word}',{word:statusWord(s)})].filter(Boolean).join('. ')
// Whether a card is one of the places that are lit; here = the place that was tapped or stepped to. A repeated couple is lit together.
export const twinClass=(twin,id,path)=>!twin||path==null||id!==twin.id&&id!==twin.mate||twin.way&&path!==twin.path?'':path.slice(0,-1)===twin.path?.slice(0,-1)?'twin here':'twin'
// Whether a place stands beside the one way that is lit (twin.way), and steps back. couple = a card for two: it stays when one of them is on the way.
export const besideWay=(twin,path,couple)=>{if(!twin?.way||path==null) return false;const q=path.replace(/[^01].*$/,'');return !twin.path.startsWith(couple?q.slice(0,-1):q)||path[0]==='~'}
// Why somebody stands in several places, in one sentence: the two who joined the lines nearest to the starting person.
export function whyShort(db,id,root=db.root) {
  const m=meeting(db,id,root)
  return !m||hidden(db,m)?t('Two relatives further down had children together.'):t('{a} and {b} both descend from {name} and had children together.',{a:shortName(m.a),b:shortName(m.b),name:callName(find(db.people,id))})
}
// Under the mouse: what the number is, and why.
export const whatAndWhy=(db,id,root)=>severalText(repeats(db,root).get(id).length)+'. '+whyShort(db,id,root)
// What is different in this place: whose father or mother the person is here, or who the way goes through.
export function hereText(db,id,at,root=db.root) {
  const line=linesOf(db,id,root).find(l=>l.path===at);if(!line) return ''
  const child=wayOf(db,at.slice(0,-1),root).at(-1),names=line.via.map(x=>named(find(db.people,x)))
  if(line.via.length===1&&line.via[0]===child) return t(at.endsWith('0')?'Here: father of {name}':'Here: mother of {name}',{name:names[0]})
  return t('Here: by way of {names}',{names:names.length<2?names[0]:t('{list} and {last}##names',{list:names.slice(0,-1).join(', '),last:names.at(-1)})})
}
// Only a place that is not proved is said to be so.
export const weakPlace=s=>s==='probable'||s==='lead'?t('This spot: {word}',{word:statusWord(s)}):''
// The same line in every key.
export const TimesKey=()=><p className="times-key"><span className="times-sample">×2</span>{t('The same person in 2 spots in the tree, because two of their descendants had children together.')}</p>
const couple=(db,id,root)=>{const p=find(db.people,id),q=pairOf(db,id,root);return q?t('{a} and {b}',{a:named(p),b:named(q)}):named(p)}

// The sign on a card. The card is a button of its own, so this one lies beside it. The sign says one thing, how many places. s = how sure this place is, and that is said in words only: another edge on so small a sign looked crossed out. mate = the two are repeated together and have one sign.
export const Times=({n,x,y,right,on,name,mate,s,why,open})=><button type="button" className={'times'+(right?' right':'')+(on?' on':'')} style={{transform:`translate(${x}px,${y}px)`}} aria-pressed={!!on} title={why} aria-label={`×${n} · ${mate?t('{a} and {b}',{a:name,b:named(mate)}):name}: ${placeText(n,s)}`} onClick={e=>{e.stopPropagation();open()}}><span>×{n}</span></button>
// One step to the next place, or back. at = the place that is shown now.
export function Steps({paths,at,go}) {
  const i=paths.indexOf(at),n=paths.length
  return <div className={'place-steps'+(n===2?' two':'')}>{n>2&&<button type="button" className="round" aria-label={t('Previous spot')} onClick={()=>go(paths[(Math.max(i,0)-1+n)%n])}><CaretLeft/></button>}<span role="status">{i<0?t('{n} spots',{n}):t('Spot {n} of {all}',{n:i+1,all:n})}</span><button type="button" className="link" onClick={()=>go(paths[(i+1)%n])}>{t(i<0?'Show in tree':n===2?'Show the other spot':'Show the next spot')}</button></div>
}
// Under the chart: who is lit, and the way to the next place.
export function PlaceBar({db,root,id,at,go,close}) {
  const paths=repeats(db,root).get(id),s=placeStatus(db,root).get(at)
  if(!paths) return null
  const name=couple(db,id,root),here=hereText(db,id,at,root)
  return <div className="place-bar" role="group" aria-label={name+': '+severalText(paths.length)}><div className="place-who"><p><b>{name}</b><small>{whatAndWhy(db,id,root)}</small>{here&&<small className="place-line" key={at}><Sure s={s} label/>{here}</small>}{weakPlace(s)&&<small>{weakPlace(s)}</small>}</p><button type="button" className="round" aria-label={t('Clear the marked spots')} onClick={close}><X/></button></div><Steps {...{paths,at,go}}/></div>
}
export const weddingText=(db,a,b)=>{
  const {event,date,proof,kind}=weddingProof(db,a,b)
  if(!event) return t('The archive has no wedding for them.')
  return (date?t('Married {date}.',{date:showDate(date)}):t('Married, date not known.'))+' '+(proof==='record'?t('The archive has the page of the wedding.'):proof==='page'?t('Known from another page: {kind}.',{kind:(val(kind)||t('Source')).toLowerCase()}):t('The archive has no page for it.'))
}
// The same in sentences: for a screen reader, and for those who would rather read.
export function whyText(db,id,root=db.root) {
  const m=meeting(db,id,root),mate=pairOf(db,id,root),out=[severalText(repeats(db,root).get(id).length)+'.',howSure(db,id,root)]
  if(mate) out.push(t('{name} stands beside in all of them: it is the same couple.',{name:named(mate)}))
  if(hidden(db,m)) return [...out,t('Two relatives further down had children together.')]
  const child=(p,man)=>t(man?'the son##line':'the daughter##line')+' '+named(p),v={top:named(m.top),mate:m.mate&&named(m.mate),one:child(m.one,m.oneMan),two:child(m.two,m.twoMan)}
  out.push(t(m.mate?'The lines part at {top} and {mate}: one goes through {one}, the other through {two}.':'The lines part at {top}: one goes through {one}, the other through {two}.',v))
  out.push(t('They meet again in {a} and {b}, the parents of {child}.',{a:named(m.a),b:named(m.b),child:named(m.child)})+' '+weddingText(db,m.a,m.b))
  if(m.n>1) out.push(t('Lines meet in {n} couples in all. This is the nearest.',{n:m.n}))
  return out
}
const hidden=(db,m)=>[m.a,m.b,m.one,m.two].some(p=>!p||heldBack(db,p))
// ---- The drawing: where the lines part, and where they meet. Each branch has the stroke of its weakest step, as in the key (Sure in Status.jsx).
const Stretch=({n,s})=><span className={'shape-stretch'+(n>0?'':' short')}><svg viewBox="0 0 2 10" preserveAspectRatio="none" aria-hidden="true"><path className={'stroke is-'+(s||'named')} d="M1 0V10"/></svg>{n>0&&<small>{t(n===1?'{n} generation##between':'{n} generations##between',{n})}</small>}</span>
// Two rings when the archive has the wedding, and a plain line when it has not, as in the charts.
const Joined=({db,a,b})=>weddingProof(db,a,b).event?<i className="shape-join wed" title={t('The wedding is in the archive')}><Rings/></i>:<i className="shape-join" title={t('The archive has no wedding for them.')}/>
export function Shape({db,id,root=db.root,openPerson}) {
  const m=shapeOf(db,id,root);if(!m||hidden(db,m)) return null
  const Who=({p,at})=><button type="button" className="shape-who" data-shape={at} data-p={p.id} onClick={()=>openPerson(p.id)}><Name as="span" p={p}/></button>,[l,r]=m.branches
  return <div className="shape" role="group" aria-label={whyText(db,id,root).join(' ')}>
    {m.top.id!==id&&m.couple?.id!==m.top.id&&<><div className="shape-one"><Who p={m.person} at="person"/></div><Stretch n={m.between} s={m.from}/></>}
    {m.mate?<div className="shape-two part"><Who {...{p:m.top,at:'top'}}/><Joined {...{db,a:m.top,b:m.mate}}/><Who {...{p:m.mate,at:'mate'}}/></div>:<div className="shape-one"><Who p={m.top} at="top"/></div>}
    <svg className="shape-fork" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path className={'stroke is-'+l.s} d="M50 0V10H25V20"/><path className={'stroke is-'+r.s} d="M50 0V10H75V20"/></svg>
    <div className="shape-branches">{m.branches.map(x=><div key={x.bit} data-branch={x.bit} data-s={x.s}>{x.first&&<Who p={x.first} at={'child-'+x.bit}/>}<Stretch n={x.between} s={x.s}/></div>)}</div>
    <div className="shape-two"><Who p={m.a} at="father"/><Joined {...{db,a:m.a,b:m.b}}/><Who p={m.b} at="mother"/></div>
    <Stretch n={m.below} s={m.join?placeStatus(db,root).get(m.join):'sure'}/>
    <div className="shape-one end"><span>{callName(find(db.people,root))}</span></div>
  </div>
}
const Sum=({db,id,root,n})=><><h3><span className="times-sample" aria-hidden="true">×{n}</span>{severalText(n)}</h3><p className="several-why">{whyShort(db,id,root)}</p></>
// On the person's page and in the information box: one line that says it, the drawing, and the way to the places in the chart. All the lines, and the sentences, are behind a tap.
export function Several({db,id,root=db.root,at,go,openPerson}) {
  const paths=repeats(db,root).get(id)
  if(!paths) return null
  const lines=linesOf(db,id,root),st=placeStatus(db,root),name=x=>named(find(db.people,x))
  return <section className="several" aria-label={severalText(paths.length)}>
    <Sum {...{db,id,root}} n={paths.length}/>
    <Shape {...{db,id,root,openPerson}}/>
    <Steps {...{paths,at,go}}/>
    <details className="all-lines"><summary>{t(lines.length===2?'Show both spots':'Show all {n} spots',{n:lines.length})}<CaretDown aria-hidden="true"/></summary>
      <small className="lines-head">{t('generation##column')}</small>
      <ul>{lines.map(l=><li key={l.path}><button type="button" data-path={l.path} aria-current={l.path===at?'true':undefined} onClick={()=>go(l.path)}><Sure s={st.get(l.path)} label/><span>{name(l.via[0])}{l.via.length>1&&<small>{l.via.slice(1).map(name).join(', ')}</small>}</span><em>{l.path.length}</em></button></li>)}</ul></details>
    <details className="as-text"><summary>{t('Read as text')}<CaretDown aria-hidden="true"/></summary>{whyText(db,id,root).map((x,i)=><p key={i}>{x}</p>)}</details>
  </section>
}
// Somebody with more than one husband, wife or partner: each with the children they had together, and what the archive has about the wedding. unions = nearest(db,id).unions; row draws a person.
export const manyUnions=unions=>unions.filter(u=>u.p).length>1
export const unionsWord=unions=>{const with_=unions.filter(u=>u.p);return with_.length<2?'':with_.every(u=>u.wedding)?t('Married {n} times',{n:with_.length}):t('{n} partners',{n:with_.length})}
