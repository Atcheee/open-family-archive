// Längst bak i tiden: the oldest ancestors on each side, and every step from one of them down to the reader.
import React,{useLayoutEffect,useRef,useState} from 'react'
import {CaretLeft} from '@phosphor-icons/react'
import {find,lineage,looseUp,per,standing,year} from './model'
import {placeStatus} from './repeats'
import {Portrait,sideClass} from './cards'
import {Mark} from './parts'
import {Name,statusWord} from './Status'
import {callName,named,showDate,t} from './i18n'
import {goOldest,linesOf,relationAt} from './storyline'

const ORDER=['sure','named','probable','lead'],SURE=ORDER.slice(0,2),FEW=3,MOST=12
const born=p=>+year(p?.birth)||null
// 'omkring 1572' where the book gives an age and not a birthday.
const bornText=p=>born(p)?(/^(c|ca|circa|about|abt)\b/i.test(p.birth)?t('about {year}##born',{year:born(p)}):String(born(p))):''
// Where a side of the family ends, seen from the reader: couples and single people whose parents are not known, the earliest first. Somebody without a year is placed 30 years before the child.
// kept = the statuses that may stand anywhere on the way there.
function endsOf(db,at,kept) {
  const st=placeStatus(db),on=new Map(lineage(db).nodes.filter(n=>n.path.startsWith(at)&&kept.includes(st.get(n.path))).map(n=>[n.path,n.p])),out=new Map(),seen=new Set()
  const when=path=>born(on.get(path))??(on.has(path.slice(0,-1))?when(path.slice(0,-1))-30:1900)
  for(const [path] of on) {
    if(on.has(path+'0')||on.has(path+'1')) continue
    const key=path.slice(0,-1),mate=key+(path.endsWith('0')?'1':'0'),twin=on.has(mate)&&!on.has(mate+'0')&&!on.has(mate+'1'),both=twin&&st.get(mate)===st.get(path)
    // A couple is one row when both are equally well proved, otherwise the surer of them stands alone.
    if(out.has(key)||twin&&!both&&ORDER.indexOf(st.get(mate))<ORDER.indexOf(st.get(path))) continue
    const paths=both?[key+'0',key+'1']:[path]
    out.set(key,{path:paths[0],people:paths.map(x=>on.get(x)),gen:path.length,when:Math.min(...paths.map(when)),known:Math.min(...paths.map(x=>born(on.get(x))||Infinity)),status:st.get(paths[0])})
  }
  // Somebody who stands in several places is here once, by the longest way.
  return [...out.values()].sort((a,b)=>a.when-b.when||b.gen-a.gen).filter(x=>{const id=x.people[0].id;return !seen.has(id)&&seen.add(id)})
}
// For each grandparent: the ends without unchecked leads, the farthest where every step is proved, and the farthest unchecked one when it is older still.
export const oldestOf=db=>per(db,'oldestEnds',()=>(linesOf(db)||[]).map(l=>{
  const ends=endsOf(db,l.at,[...SURE,'probable']),sure=endsOf(db,l.at,SURE).sort((a,b)=>b.gen-a.gen)[0],lead=endsOf(db,l.at,[...SURE,'probable','lead']).find(x=>x.status==='lead')
  return {at:l.at,head:l.head,title:l.title,ends,sure,lead:lead&&lead.when<(ends[0]?.when??Infinity)?lead:null}
}))
const names=x=>x.people.map(p=>named(p)).reduce((a,b)=>t('{a} and {b}',{a,b}))
const back=n=>t('{n} generations back',{n})

const End=({db,x,note})=><button type="button" className="go-row end" data-end={x.path} onClick={()=>goOldest(x.path)}>
  <span className={'bead '+sideClass(db,x.people[0].id)}><Portrait p={x.people[0]} size={42}/><Mark s={x.status}/></span>
  <span className="go-name"><b>{names(x)}</b><small>{[x.people.some(born)&&t('born {year}##life',{year:bornText(x.people.find(p=>born(p)===x.known))}),back(x.gen),x.status==='probable'&&statusWord('probable').toLowerCase()].filter(Boolean).join(', ').replace(/^./,c=>c.toUpperCase())}</small>{note&&<small className="end-note">{note}</small>}</span></button>
function Side({db,s}) {
  const [all,setAll]=useState(false),list=s.ends.slice(0,all?MOST:FEW),more=Math.min(s.ends.length,MOST)-FEW,far=t('The farthest with only sure steps'),sure=!list.some(x=>x.path===s.sure?.path)&&s.sure
  return <section aria-label={s.title}><h2>{s.title}</h2><div className="go-rows">{list.map(x=><End key={x.path} {...{db,x}} note={x.path===s.sure?.path&&far}/>)}</div>
    {!all&&more>0&&<button className="link" onClick={()=>setAll(true)}>{t('Show {n} more##ends',{n:more})}</button>}
    {(sure||s.lead)&&<div className="go-rows rest">{sure&&<End {...{db,x:sure}} note={far}/>}{s.lead&&<End {...{db,x:s.lead}} note={t('Unchecked, from a published family tree')}/>}</div>}
  </section>
}
// Every step from one of the oldest down to the reader. A step that is not proved says so.
function Way({db,path,openPerson,showPlace}) {
  const me=find(db.people,db.root),nodes=lineage(db).nodes,at=new Map(nodes.filter(n=>path.startsWith(n.path)).map(n=>[n.path,n.p])),st=placeStatus(db)
  const steps=Array.from({length:path.length+1},(_,i)=>path.slice(0,path.length-i)).map(x=>({path:x,p:at.get(x)})),first=steps[0].p,mate=nodes.find(n=>n.path===path.slice(0,-1)+(path.endsWith('0')?'1':'0'))?.p,span=born(first)&&born(me)?Math.round((born(me)-born(first))/10)*10:0,weak=steps.filter(x=>x.path&&(!['sure','named','family'].includes(standing(x.p))||looseUp(at.get(x.path.slice(0,-1))))).length
  return <><header><button className="link back" onClick={()=>goOldest()}><CaretLeft aria-hidden="true"/>{t('Farthest back')}</button>
      <h1 tabIndex={-1}>{t('From {name} to {other}',{name:named(first),other:callName(me)})}</h1>
      <p className="about">{back(path.length)}{span>0&&', '+t('about {n} years',{n:span})}. {weak?t(weak===1?'One step is not sure and is marked.':'{n} steps are not sure and are marked.',{n:weak}):t('Every step is sure.')}</p>
      <button className="in-tree filled" onClick={()=>showPlace(first.id,path,'oldest')}>{t('Show the way in the tree')}</button></header>
    <ol className="climb">{steps.map(({path:x,p},i)=>{
      const child=x&&at.get(x.slice(0,-1)),s=!x?'':looseUp(child)&&standing(p)!=='lead'?'probable':standing(p)
      return <li key={x||'me'}><button className={'go-row'+(x?'':' last')} data-p={p.id} onClick={()=>openPerson(p.id)}><span className="climb-year">{born(p)||''}</span><span className={'bead '+sideClass(db,p.id)}><Portrait p={p} size={40}/><Mark s={standing(p)}/></span>
        <span className="go-name"><b><Name as="span" bare p={p}>{named(p)}</Name></b><small>{[x?relationAt(x,db):'',!i&&mate&&t('with {name}##spouse',{name:named(mate)}),['probable','lead'].includes(s)&&statusWord(s).toLowerCase()].filter(Boolean).join(', ')}</small></span></button></li>})}</ol></>
}
export function Oldest({db,at,side,modes,...ctx}) {
  const box=useRef(null),good=at&&lineage(db).nodes.some(n=>n.path===at),sides=oldestOf(db).filter(s=>side==='all'||s.at.startsWith(side)),first=useRef(true)
  useLayoutEffect(()=>{box.current.scrollTop=0;if(!first.current) box.current.querySelector('h1').focus({preventScroll:true});first.current=false},[at])
  return <div className="scroll-area story-start oldest" ref={box}><div>{good?<Way key={at} {...{db,...ctx}} path={at}/>:<>
    <header>{modes}<h1 className="sr" tabIndex={-1}>{t('Farthest back')}</h1><p className="about">{t('The oldest ancestors in each family. Choose one to see every step down to {name}.',{name:callName(find(db.people,db.root))})}</p></header>
    {sides.map(s=><Side key={s.at} {...{db,s}}/>)}</>}</div></div>
}
