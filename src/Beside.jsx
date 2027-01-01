// The people beside an ancestor: brothers and sisters, husband or wife, children. Used by the pedigree and the fan, which by nature only have room for parents.
import React,{useEffect,useRef,useState} from 'react'
import {Peek} from './pictures'
import {X} from '@phosphor-icons/react'
import {find,lineage,links,looseUp,per,standing,year,years} from './model'
import {outsideWord} from './marriedin'
import {families,kinSex,kinWord,sharing,siblingCount,siblingKind,siblingWord} from './Descendants'
import {Mark} from './parts'
import {Ask,Name,statusWord,weakWord} from './Status'
import {Portrait,sideClass} from './cards'
import {BookButton} from './BookButton'
import {addWords,callName,kin,named,shortName,t} from './i18n'
import {isAncestor,nearest} from './focusmodel'
import {readerOf} from './reader'
import {weddingText} from './Several'
import {heldBack} from './bookroute'
import './beside.css'

addWords({'died {year}##life':'död {year}','born {year}##life':'född {year}','Family with {name}':'Familj med {name}','Show the whole family':'Visa hela familjen','Show less##sheet':'Visa mindre','On the line to {name}':'På linjen till {name}','Son##life':'Son','Daughter##life':'Dotter','Father##life':'Far till barnen','Mother##life':'Mor till barnen','Other parent##life':'Förälder till barnen','Married##life':'Gifta','Children together##life':'Barn tillsammans'})

// Oldest first, unknown dates last. Plain numbers: comparing texts by language takes 10 ms the first time, which would delay the first screen.
const born=p=>Date.parse(p.birth)||+year(p.birth)&&Date.UTC(+year(p.birth))||Infinity
const byBirth=(a,b)=>{const x=born(a),y=born(b);return x===y?0:x-y}
// Worked out once for each person and version of the data.
export function beside(db,id) {
  const kept=per(db,'beside',()=>new Map())
  if(kept.has(id)) return kept.get(id)
  const p=find(db.people,id),children=links(db).children,of=x=>x&&children.get(x)||[]
  const sibs=[...new Set([...of(p.father),...of(p.mother)])].filter(x=>x.id!==id).sort(byBirth)
  const half=new Set(sibs.filter(x=>p.father&&x.father&&p.father!==x.father||p.mother&&x.mother&&p.mother!==x.mother).map(x=>x.id))
  const mates=[...families(db).partners.get(id)?.keys()||[]].map(x=>find(db.people,x)).filter(Boolean),kids=[...of(id)].sort(byBirth)
  // Where the Stamtavla starts so that everybody in the list is in it: at the parents, or at the person when there are no brothers or sisters.
  const top=sibs.length?(of(p.father).length>=of(p.mother).length?p.father:p.mother):kids.length?id:null
  const out={sibs,half,mates,kids,top}
  kept.set(id,out)
  return out
}
// The quiet count on a card. In the nearest generations a person without brothers and sisters shows the children instead.
export function countOf(db,id,path) {
  const {sibs,kids}=beside(db,id)
  return sibs.length?siblingCount(db,sibs,true):path.length<4&&kids.length>1?t('{n} children',{n:kids.length}):''
}

// The starting person's brothers and sisters, and the parents' with their children. Long families are cut, and the rest is in the list that opens.
const MOST=4,KIDS=6
export function folk(db,id,cousins) {
  const {sibs}=beside(db,id)
  if(!sibs.length) return null
  return {rows:sibs.slice(0,MOST).map(p=>{const kids=cousins?beside(db,p.id).kids:[];return {p,kids:kids.slice(0,KIDS),rest:Math.max(0,kids.length-KIDS)}}),rest:sibs.slice(MOST)}
}
// own = the tree starts at the starting person, so that words such as Faster fit.
const word=(db,p,own)=>own&&kinWord(db,p.id)||t(siblingWord(db,[p]))
// The height of the list under a card, a little on the safe side.
export const LINE=28
export function folkHeight(db,f,width,own) {
  let n=0
  for(const {p,kids,rest} of f.rows) {
    n++
    let x=13+callName(p).length*8.2+word(db,p,own).length*6.8+18
    for(const word of [...kids.map(callName),...rest?['+99 barn']:[]]) {const w=word.length*7.2+28;if(x+w>width-10){n++;x=0}x+=w}
  }
  return (n+(f.rest.length?1:0))*LINE+4
}
export function Folk({db,f,own,owner,openPerson,more}) {
  return <>{f.rows.map(({p,kids,rest})=><div className="kin-line" key={p.id}>
    <button className="kin-name" onClick={()=>openPerson(p.id)}><b><Name as="span" p={p}>{callName(p)}</Name></b> <small>{word(db,p,own)}</small></button>
    {kids.map(k=><button key={k.id} title={kinWord(db,k.id)} onClick={()=>openPerson(k.id)}><Name as="span" p={k}>{callName(k)}</Name></button>)}{rest>0&&<button onClick={()=>more(p.id)}>{t('+{n} children',{n:rest})}</button>}
  </div>)}
  {f.rest.length>0&&<button className="kin-more" onClick={()=>more(owner)}>{siblingCount(db,f.rest,true)}</button>}</>
}
// ---- The small panel: the family in the order it happened. The year of birth stands to the left, the faces lie on a thin line, and the person has a place of their own among the brothers and sisters.
const upper=s=>s&&s[0].toUpperCase()+s.slice(1)
// The face with the mark of how sure the person is on its edge.
const Bead=({db,p,size=34})=><span className={'bead '+sideClass(db,p.id)}><Portrait p={p} size={size}/><Mark s={standing(p)} label={statusWord(standing(p))}/></span>
// words = what this person is to the one the panel is about. After it: the death, and what is not usual (married into the family, probable).
// The word for a step that is only probable, when the person has no such word already.
const stepWord=(p,loose)=>loose&&!['probable','lead'].includes(standing(p))?statusWord('probable').toLowerCase():''
function Life({db,p,words,open,line,self,loose,told,say=shortName}) {
  const small=upper([...self?[]:words,told&&year(p.birth)&&t('born {year}##life',{year:year(p.birth)}),...self?[]:[stepWord(p,loose),...weakWord(p).split(' · ').map(x=>x.toLowerCase()),year(p.death)&&t('died {year}##life',{year:year(p.death)})]].filter(Boolean).join(', '))
  const inside=<><span className="life-year">{year(p.birth)}</span><Bead db={db} p={p}/><span className="life-who" title={named(p)}>{self?<b>{callName(p)}</b>:<Name as="span" bare p={p}>{say(p)}</Name>}{small&&<small>{small}</small>}{line&&<small className="life-line">{line}</small>}</span></>
  return self?<li className="life self" aria-current="true">{inside}</li>:<li className={line?'towards':undefined}><Peek p={p}><button className="row life" onClick={()=>open(p.id)}>{inside}</button></Peek></li>
}
// undated = most of them have no year of birth: then the years stand in the text of those who have one, and there is no empty column.
const undated=list=>list.filter(p=>year(p.birth)).length*2<list.length
const Part=({title,count,className='',bare,children,after,head:H='h3'})=><section className={className}><H>{title}{count>0&&<small>{count}</small>}</H><ol className={'lives'+(bare?' undated':'')}>{children}</ol>{after}</section>
// The family of one person, for the small panel and for the page of the person. full = whole names, and what is known of each wedding.
export function FamilyLines({db,id,openPerson,full,head:H='h3',children}) {
  const p=find(db.people,id),{sibs}=beside(db,id),near=nearest(db,id),me=readerOf(db),say=full?named:shortName
  const parents=[['Father',p.father],['Mother',p.mother]].map(([word,x])=>[word,x&&find(db.people,x)]).filter(x=>x[1])
  const role=(q,m,f,x)=>{const sex=kinSex(db,q);return t(sex==='m'?m:sex==='f'?f:x)}
  // The child through whom this person is the reader's ancestor: the way back down.
  const way=q=>q.id!==me&&isAncestor(db,q.id)&&isAncestor(db,id)?t('On the line to {name}',{name:callName(find(db.people,me))}):''
  const child=told=>k=><Life key={k.id} told={told} loose={looseUp(k)} {...{db,p:k,say,open:openPerson,line:way(k)}} words={[role(k,'Son##life','Daughter##life','Child')]}/>
  const peers=[p,...sibs].sort(byBirth),told=undated(peers)
  const nobody=!sibs.length&&<small className="nobody">{t('No brothers or sisters in the archive.')}</small>
  return <div className="family-lines">
    {(parents.length>0||children)&&<section className="folks"><H>{t('Parents')}</H>{parents.length>0&&<div>{parents.map(([word,q])=><Peek key={q.id} p={q}><button className="row" onClick={()=>openPerson(q.id)}><Bead db={db} p={q}/><span title={named(q)}><Name as="span" bare p={q}>{say(q)}</Name><small>{[t(word),stepWord(q,looseUp(p)),weakWord(q).toLowerCase()].filter(Boolean).join(', ')}</small></span></button></Peek>)}</div>}{children}</section>}
    {sibs.length>0&&<Part head={H} bare={told} title={t('Siblings')} count={sibs.length} className="siblings">{peers.map(q=>q===p?<Life key={id} self told={told} {...{db,p}} words={[]}/>:
      <Life key={q.id} told={told} loose={looseUp(p)||looseUp(q)} {...{db,p:q,say,open:openPerson}} words={[t(siblingKind(db,p,q)),sharing(p,q,true).toLowerCase()]}/>)}</Part>}
    {near.unions.map(u=>{const told=undated([u.p,...u.kids].filter(Boolean));return <Part head={H} bare={told} key={u.p?.id||'rest'} className="union" title={u.p?u.wedding?year(u.wedding.date)?t('Married {year}',{year:year(u.wedding.date)}):t('Married##life'):t('Family with {name}',{name:callName(u.p)}):t('Children, the other parent not known')}
      after={full&&u.p&&!heldBack(db,p)&&!heldBack(db,u.p)&&<small className="union-proof">{weddingText(db,p,u.p)}</small>}>
      {u.p&&<Life told={told} {...{db,p:u.p,say,open:openPerson}} words={[u.wedding?role(u.p,'Husband','Wife','Husband or wife'):role(u.p,'Father##life','Mother##life','Other parent##life')]}/>}{u.kids.map(child(told))}</Part>})}
    {nobody}
  </div>
}
// On a phone the panel is a sheet: half open at first, drawn up by the grip or the head to show everything, and down to close. fresh = no other person's panel was open before it.
function useSheet(box,close) {
  const [tall,setTall]=useState(false),pull=useRef(null)
  const end=e=>{
    const d=pull.current,b=box.current;if(!d?.moved){pull.current=null;return}
    b.classList.remove('pulled');b.style.translate=b.style.maxHeight='';const y=e.type==='pointercancel'?0:e.clientY-d.y
    if(y<-40) setTall(true);else if(y>60) {if(tall&&y<b.offsetHeight*.45) setTall(false);else close()}
    // The press that ended the pull is not a press on what lay under the finger.
    setTimeout(()=>{pull.current=null},0)
  }
  return {tall,toggle:()=>setTall(!tall),hold:{
    onPointerDown:e=>{if(e.pointerType==='mouse'&&e.button) return;pull.current={y:e.clientY,high:box.current.offsetHeight,moved:false}},
    onPointerMove:e=>{
      const d=pull.current;if(!d) return
      const y=e.clientY-d.y,b=box.current;if(!d.moved&&Math.abs(y)<8) return
      if(!d.moved){d.moved=true;e.currentTarget.setPointerCapture(e.pointerId);b.classList.add('pulled')}
      b.style.translate=y>0?`0 ${y}px`:'';b.style.maxHeight=y<0?d.high-y+'px':''
    },
    onPointerUp:end,onPointerCancel:end,
    onClickCapture:e=>{if(pull.current?.moved){e.stopPropagation();e.preventDefault()}}
  }}
}
export function BesidePanel({db,id,path,openPerson,close,showLine,showTree,showFocus,several,phone,fresh}) {
  const p=find(db.people,id),{top}=beside(db,id),box=useRef(null),me=readerOf(db),{tall,toggle,hold}=useSheet(box,close),[rises]=useState(fresh)
  useEffect(()=>{box.current.scrollTop=0;box.current.focus({preventScroll:true})},[id])
  // Opened by an address or from a list there is no way through the tree; then the nearest one counts.
  const at=path??lineage(db,me).nodes.find(n=>n.p.id===id)?.path
  return <div className={'pop beside'+(tall?' tall':'')+(rises?' fresh':'')} ref={box} tabIndex={-1} role="group" aria-label={t('The family of {name}',{name:named(p)})} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();close()}}}>
    <div className="beside-top" {...phone?hold:{}}>
    {phone&&<button className="beside-grip" aria-expanded={tall} aria-label={t(tall?'Show less##sheet':'Show the whole family')} onClick={toggle}/>}
    <div className="beside-head"><span className={'beside-face '+sideClass(db,id)}><Portrait p={p} size={64}/><BookButton db={db} id={id}/></span><div className="beside-who"><button className="beside-name" onClick={()=>openPerson(id)}><b title={named(p)}><Name as="span" bare p={p}>{shortName(p)}</Name></b><small>{[at==null?kinWord(db,id)||outsideWord(db,id):kin(at),years(p)].filter(Boolean).map(x=><span key={x}>{x}</span>)}</small></button><Ask s={standing(p)} id={id}/></div>
      <button className="round" aria-label={t('Close')} onClick={close}><X/></button></div></div>
    <div className="names"><button className="link first" onClick={()=>openPerson(id)}>{t('Open the person')}</button>{showTree&&<button className="link" onClick={()=>showTree(id)}>{t('Show in tree')}</button>}</div>
    {several}
    <FamilyLines {...{db,id,openPerson}}/>
    {(top||showFocus)&&<div className="names beside-more">{showFocus&&<button className="link" onClick={showFocus}>{t('Show in focus')}</button>}{top&&<button className="link" onClick={()=>showLine(top,id)}>{t('Show in the descendant tree')}</button>}</div>}
    
  </div>
}
