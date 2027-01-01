// The sheet that tells what a picture shows. A page from a book: the wording of today, the old wording, why it matters, the people. A photograph: who and what, and whose picture it is.
// A portrait: the whole photograph it was cut from. Everything comes from the archive; where the archive has nothing the sheet says so.
import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {listWord} from './marriedin'
import {ArrowUpRight,CaretLeft,CaretRight,CornersIn,CornersOut,X} from '@phosphor-icons/react'
import {find,httpURL,who,year,years,standing,distinct} from './model'
import {Modal,Untranslated,Zoom,usePhone} from './parts'
import {Asks,Name,byStatus,statusWord} from './Status'
import {Document} from './ArchiveViews'
import {cite,loc,named,showDate,t,untranslated,useLang,val} from './i18n'
import {aliveIn,isPhoto,isPlacePhoto,photographsOf,relationLine,wording} from './pictures'
import './pictures.css'

export function PictureSheet({db,what,close,openPerson,openRecord}) {
  useLang()
  const phone=usePhone(),p=what.person&&find(db.people,what.person),alive=p&&aliveIn(db,p),[at,setAt]=useState(0)
  const named_=r=>who(db,r.people)
  const list=useMemo(()=>p?alive?[]:photographsOf(db,p.id).filter(r=>!what.strict||!named_(r).some(q=>aliveIn(db,q))):[find(db.records,what.record)].filter(Boolean),[db,what])
  const [full,setFull]=useState(false)
  const r=list[at],body=useRef(null),api=useRef(null),scroll=useRef(0),fullButton=useRef(null)
  useLayoutEffect(()=>{
    api.current?.fit(false)
    if(!full) body.current.closest('dialog').scrollTop=scroll.current
  },[full])
  function toggleFull(){
    if(!full) scroll.current=body.current.closest('dialog').scrollTop
    fullButton.current?.focus({preventScroll:true})
    setFull(!full)
  }
  // A pull downwards from the top closes the sheet on a phone. The mouse wheel scrolls the sheet; with Ctrl, or by the buttons, it zooms the picture.
  useEffect(()=>{
    const d=body.current.closest('dialog'),pic=body.current.querySelector('.pic-frame')
    const wheel=e=>{if(!e.ctrlKey) e.stopPropagation()}
    pic?.addEventListener('wheel',wheel,true)
    if(!phone||full) return ()=>pic?.removeEventListener('wheel',wheel,true)
    let from=null,dy=0
    const start=e=>{const k=+e.target.closest?.('.pannable')?.dataset.k||1;from=e.touches.length===1&&d.scrollTop<=0&&k<=1.01?[e.touches[0].clientX,e.touches[0].clientY,e.timeStamp]:null;dy=0}
    const move=e=>{
      if(!from) return
      if(e.touches.length>1){from=null;d.style.transform='';return}
      const x=e.touches[0].clientX-from[0],y=e.touches[0].clientY-from[1]
      if(!dy&&(y<6||Math.abs(x)>y)){if(y<-6||Math.abs(x)>10)from=null;return}
      dy=Math.max(0,y);if(e.cancelable)e.preventDefault();d.style.transition='none';d.style.transform=`translateY(${dy}px)`
    }
    const end=e=>{if(!from||!dy){from=null;return}const quick=dy/Math.max(1,e.timeStamp-from[2])>.5;from=null;d.style.transition='';if(dy>110||quick&&dy>40)close();else d.style.transform=''}
    d.addEventListener('touchstart',start,{passive:true});d.addEventListener('touchmove',move,{passive:false});d.addEventListener('touchend',end);d.addEventListener('touchcancel',end)
    return ()=>{pic?.removeEventListener('wheel',wheel,true);d.removeEventListener('touchstart',start);d.removeEventListener('touchmove',move);d.removeEventListener('touchend',end);d.removeEventListener('touchcancel',end)}
  },[phone,full,close])
  useEffect(()=>{const d=body.current.closest('dialog');if(d) d.scrollTop=0},[at,what])

  const title=p?named(p):r?loc('records',r,'title'):'',photo=r&&isPhoto(r),said=r&&!photo?wording(r):{},about=r?.description&&loc('records',r,'description')
  const shown=useMemo(()=>r||(p?{id:'portrait-'+p.id,kind:'Photograph',title:named(p),image:p.photo,people:[]}:null),[r,p])
  const people=r?byStatus(named_(r)):[]
  const section=(name,text,lang,more='')=><section className={more}><h3>{name}</h3>{text.split('\n').filter(x=>x.trim()).map((x,i)=><p key={i} lang={lang}>{x}</p>)}</section>
  return <Modal className={(phone?'phone-sheet ':'')+'pic-sheet'+(full?' pic-full':'')} label={title} close={full?toggleFull:close}><div ref={body}>
    <div className="line pic-head"><div><h2>{title}</h2><small>{p?alive?year(p.birth):years(p):distinct([showDate(r?.date),val(r?.kind)]).join(' · ')}</small></div><button className="round" aria-label={t('Close')} onClick={close}><X/></button></div>
    {shown&&<div className="pic-frame"><Document key={shown.id} r={shown} api={api} alone/>{shown.image&&<Zoom onChange={f=>api.current?.zoomBy(f)}>
      <button ref={fullButton} className="round" aria-label={t(full?'Leave full screen':'Full screen')} aria-pressed={full} onClick={toggleFull}>{full?<CornersIn/>:<CornersOut/>}</button>
    </Zoom>}</div>}
    {list.length>1&&<div className="pic-steps"><button className="round" aria-label={t('Previous picture')} disabled={!at} onClick={()=>setAt(at-1)}><CaretLeft/></button><span role="status">{t('{n} of {all}',{n:at+1,all:list.length})}</span><button className="round" aria-label={t('Next picture')} disabled={at===list.length-1} onClick={()=>setAt(at+1)}><CaretRight/></button></div>}
    {p&&r&&<p className="pic-from">{t(r.image===p.photo?'Picture: {title}':at?'Also in: {title}':'Cut from: {title}',{title:loc('records',r,'title')})}{r.date?' · '+showDate(r.date):''}</p>}
    {p&&!r&&<p className="pic-from">{t(standing(p)==='family'?'Picture from the family':'The archive has no text for this picture yet.')}</p>}
    {r&&<>
      {said.today&&section(t(said.today.english?'What it says, in English':'What it says'),said.today.text,said.today.lang,'today')}
      {said.old&&section(t(said.today?'The wording of the original':'What it says'),said.old.text,said.old.lang,said.today?'old':'today')}
      {about&&<>{section(t(photo?'What the picture shows':'About this page'),about,untranslated('records',r,'description')?'en':undefined)}<Untranslated kind="records" item={r} field="description"/></>}
      {!said.today&&!said.old&&!about&&<p className="pic-from">{t(photo?'The archive has no text for this picture yet.':'This page has not been transcribed yet.')}</p>}
      {!!people.length&&<section><h3>{t(isPlacePhoto(r)?'The family here':photo?'People in connection with the picture':'People on the page')}</h3><div className="souls">{people.map(q=>{const living=aliveIn(db,q),face=<><span><Name as="span" p={q}/>{!living&&<small>{distinct([relationLine(db,q.id),years(q)]).join(' · ')}</small>}</span>{living?listWord(q)&&<small>{listWord(q)}</small>:<small>{statusWord(standing(q))}</small>}</>
        return <button key={q.id} data-p={q.id} onClick={()=>openPerson(q.id)}>{face}</button>})}</div><Asks people={people.filter(q=>!aliveIn(db,q))}/></section>}
      <section className="pic-source"><h3>{t('Source')}</h3><p>{cite(r)}</p><button className="link" onClick={()=>openRecord(r.id)}>{t('Open the source')}</button>{httpURL(r.url)&&<a className="link" href={r.url} target="_blank" rel="noreferrer">{t('View original')}<ArrowUpRight/></a>}</section>
    </>}
  </div></Modal>
}
