import React,{Suspense,memo,useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {listWord} from './marriedin'
import {flushSync} from 'react-dom'
import {CaretLeft,CaretRight,ArrowUpRight,DownloadSimple,Info,X,FileText,Plus,PencilSimple,Printer} from '@phosphor-icons/react'
import {find,standing,year,byDate,who,httpURL,download,per,distinct} from './model'
import {panZoom} from './panzoom'
import {Fold,Modal,Blocks,Face,Photo,Picker,Segments,Untranslated,Zoom,useWidth} from './parts'
import {sideLine,sideName} from './sides'
import {chaptersOf,keepOrder,spanOf,storedOrder} from './story'
import {keep as keepFine,kept,useScroll,useSub,setSub} from './route'
import {OLDEST,goOldest,headOf,linesOf} from './storyline'
import {ChapterHead,OnItsLine,StoryLines} from './StoryLines'
import {linkNames} from './names'
import {Peek,ReadMark,altOf,openPicture,originalLang,pictureLabel,wording} from './pictures'
import {Asks,Legend,Name,Named,basisOf,basisText,byStatus,leadText,statusWord,OnPaper,weakWord} from './Status'
import {JumpSheet,ReadSheet,StoryBar,usePlace} from './StoryParts'
import {t,callName,named,val,place,showDate,loc,cite,overlay,edited,untranslated,getLang} from './i18n'

export function Thumb({r}) {
  if(!r)return null
  return r.image?<Photo className="scan" loading="lazy" decoding="async" src={r.thumb||r.image} fallback={<span className="paper">{val(r.kind)||t('Source')}</span>}/>:<span className="paper">{val(r.kind)||t('Source')}</span>
}
const recordsByDate=db=>per(db,'recordsByDate',()=>[...db.records].sort(byDate))
const eventsByDate=db=>per(db,'eventsByDate',()=>[...db.events].sort(byDate))

export const Artifacts=memo(function Artifacts({shown,lang,openRecord,edit}) {
  const [mode,setMode]=useSub('Artifacts'),[scale,setScale]=useState(()=>kept('Artifacts')?.scale||1),index=mode==='Index'
  const list=useMemo(()=>index?recordsByDate(shown):shown.records,[shown,index]),[area,start]=useScroll('Artifacts '+mode,list)
  useEffect(()=>keepFine('Artifacts',{scale}),[scale])
  const [ref,width]=useWidth()
  const small=width<620,gap=small?18:44,tile=250*scale
  const columns=Math.max(small?2:1,Math.floor((width+gap)/(tile+gap))),wide=(width-gap*(columns-1))/columns
  const tileOf=useCallback(r=><Peek key={r.id} r={r} className="tile"><button className="artifact" onClick={()=>openRecord(r.id)}>
    <span className="frame"><Thumb r={r}/></span><span>{loc('records',r,'title')}<small>{distinct([showDate(r.date),val(r.kind)]).join(' · ')}</small></span>
  </button></Peek>,[openRecord,lang])
  const rowOf=useCallback(r=><Peek key={r.id} r={r} className="thumbed wide-thumb"><button className="row" onClick={()=>openRecord(r.id)}>
    <Thumb r={r}/><span>{loc('records',r,'title')}<small>{distinct([showDate(r.date),val(r.kind),val(r.status)]).join(' · ')}</small></span>
  </button></Peek>,[openRecord,lang])
  return <div className="scroll-area" ref={area}><div className="wide" ref={ref}>
    <header className="view-head"><div><h1>{t('Artifacts')}</h1><small>{t('{n} sources',{n:shown.records.length})}</small></div>
      <Segments className="top-switch" options={['Gallery','Index']} active={mode} choose={setMode}/>
      {mode==='Gallery'&&!small&&<Zoom onChange={f=>setScale(k=>Math.min(2.4,Math.max(.6,k*f)))}/>}</header>
    {!shown.records.length&&<button className="quiet" onClick={()=>edit({type:'records'})}><Plus/> {t('Add the first source')}</button>}
    {!!width&&(mode==='Gallery'?
      <div className="gallery" style={{'--gap':gap+'px'}}><Blocks key={columns} start={start} items={list} render={tileOf} columns={columns} size={24} row={wide*(small?.5:.667)+90+gap} className="tiles" style={GRID[columns]??={gridTemplateColumns:`repeat(${columns},minmax(0,1fr))`}}/></div>:
      <div className="index"><Blocks start={start} items={list} render={rowOf} row={85}/></div>)}
  </div></div>
})
const GRID={}

// A scanned page: drag to move, pinch, wheel or buttons to zoom. The small picture is shown until the large one has arrived.
export function Document({r,point,api}) {
  const box=useRef(null),world=useRef(null),engine=useRef(null)
  const go=soft=>{
    const w=box.current.clientWidth,h=box.current.clientHeight,k=point?3.2:1
    engine.current.set(point?{k,x:w/2-w*point[1]*k,y:h/2-h*point[2]*k}:{k:1,x:0,y:0},soft)
  }
  useLayoutEffect(()=>{
    if(!r.image) return
    const it=engine.current=panZoom(box.current,world.current,{limits:()=>[1,9],real:z=>{const s=world.current.style;s.width=s.height=z*100+'%'},
      keep:v=>{const w=box.current.clientWidth,h=box.current.clientHeight;v.x=Math.max(w-w*v.k,Math.min(0,v.x));v.y=Math.max(h-h*v.k,Math.min(0,v.y))}})
    if(api) api.current={zoomBy:it.zoomBy,fit:(soft=true)=>it.set({k:1,x:0,y:0},soft)}
    return ()=>{it.destroy();if(api) api.current=null}
  },[r.id])
  const first=useRef(true)
  useEffect(()=>{if(r.image&&(point||!first.current))go(true);first.current=false},[point])
  if(!r.image) return <div className="sheet letter"><small>{[val(r.kind),showDate(r.date)].filter(Boolean).join(' · ')}</small><h2>{loc('records',r,'title')}</h2><p lang={r.text?originalLang(r):undefined}>{r.text||loc('records',r,'description')||cite(r)}</p></div>
  function pan(e){
    const shift={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]}[e.key]
    if(!shift)return
    e.preventDefault();e.stopPropagation()
    const {view,set}=engine.current
    set({x:view.x+shift[0],y:view.y+shift[1]},true)
  }
  return <div className="sheet pannable" ref={box} tabIndex={0} role="group" aria-label={t('Use the arrow keys to move the scan.')} onKeyDown={pan}><div className="world" ref={world} style={r.thumb?{backgroundImage:`url("${r.thumb}")`}:undefined}><img src={r.image} onLoad={e=>{const img=e.currentTarget;box.current?.classList.toggle('wide-scan',img.naturalWidth>img.naturalHeight*2)}} draggable="false" decoding="async" alt={altOf(r)}/></div></div>
}
export const Viewer=memo(function Viewer({db,phone,id,openRecord,close,edit,openPerson}) {
  const pos=per(db,'recordPosition',()=>new Map(db.records.map((r,i)=>[r.id,i]))).get(id),r=db.records[pos]
  const [info,setInfo]=useState(true),[picked,setPicked]=useState(''),[point,setPoint]=useState(null)
  const [compare,setCompare]=useState(''),[choosing,setChoosing]=useState(false)
  const main=useRef(null),second=useRef(null),column=useRef(null)
  // The page text: Swedish mode starts on the modern Swedish text, or on the original when there is none.
  // A translation the reader has written is shown under its own name, because its language is not known.
  const swedish=getLang()==='sv',modern=overlay('records',r,'translation')
  const reading=!swedish?'English':modern?'Modern Swedish':edited('records',r,'translation')?'Translation':'English'
  const texts=swedish&&reading==='English'?['Original','English']:[reading,'Original']
  const shown=texts.includes(picked)?picked:r.translation?texts[0]:'Original'
  const next=step=>openRecord(db.records[(pos+step+db.records.length)%db.records.length].id)
  useEffect(()=>{setPoint(null);if(column.current)column.current.scrollTop=0},[id])
  useEffect(()=>{
    function key(e){if(!e.target.closest?.('.viewer')||e.target.matches?.('input,select,textarea'))return;if(e.key==='ArrowRight')next(1);if(e.key==='ArrowLeft')next(-1)}
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  const zoom=f=>{main.current?.zoomBy(f);second.current?.zoomBy(f)}
  const other=compare&&find(db.records,compare)
  const original=shown==='Original'&&r.text,says=wording(r)
  return <Modal className="cover" label={t('Artifact viewer')} close={close}><div className={'viewer'+(info?'':' bare')}>
    <div className="view-top">
      <button className="round prev" aria-label={t('Previous source')} onClick={()=>next(-1)}><CaretLeft/></button>
      <small>{pos+1} / {db.records.length}</small>
      <button className="round next" aria-label={t('Next source')} onClick={()=>next(1)}><CaretRight/></button>
      <span className="space"/>
      {r.image&&<Zoom onChange={zoom} onFit={()=>{setPoint(null);main.current?.fit();second.current?.fit()}}/>}
      <button className="round" aria-label={t('Source information')} aria-pressed={info} onClick={()=>setInfo(!info)}><Info/></button>
      <button className="round" aria-label={t('Close viewer')} onClick={close}><X/></button>
    </div>
    <div className="exhibit">
      <div className="sheets"><Document key={r.id} r={r} point={point} api={main}/>{other&&<Document key={'b'+other.id} r={other} api={second}/>}</div>
      {info&&<aside className="metadata" key={id} ref={column}>
        <h2 role="heading" aria-level={1}>{loc('records',r,'title')}</h2>
        <small>{distinct([showDate(r.date),val(r.kind),val(r.status)]).join(' · ')}</small>
        {phone&&says.today&&<section className="says"><h3>{t(says.today.english?'What it says, in English':'What it says')}</h3><p className="transcript" lang={says.today.lang}>{says.today.text}</p></section>}
        {r.description&&<Fold when={phone&&r.description.length>220} label={t('About the source')}><p lang={untranslated('records',r,'description')?'en':undefined}>{loc('records',r,'description')}</p><Untranslated kind="records" item={r} field="description"/></Fold>}
        {!!r.points?.length&&<div className="points">{r.points.map(pt=><button className="link" key={pt[0]} aria-pressed={point===pt} onClick={()=>setPoint(point===pt?null:pt)}>{val(pt[0])}</button>)}</div>}
        {phone&&says.old&&(says.today?<Fold when label={t('The wording of the original')}><section><p className="transcript old" lang={says.old.lang}>{says.old.text}</p></section></Fold>:<section className="says"><h3>{t('What it says')}</h3><p className="transcript" lang={says.old.lang}>{says.old.text}</p></section>)}
        {!phone&&(r.text||r.translation)&&<Fold when={false} label={t('Page text')}><section>{r.translation&&r.text?<Segments options={texts} active={shown} choose={setPicked} label={t('Selected text')}/>:<small>{val(r.language)}</small>}
          <p className="transcript" lang={original?originalLang(r):reading==='English'?'en':reading==='Modern Swedish'?'sv':undefined}>{shown!=='Original'&&r.translation?loc('records',r,'translation'):r.text||loc('records',r,'translation')}</p></section></Fold>}
        {!!r.people.length&&<Fold when={phone} label={t('People')+' ('+r.people.length+')'}><section>{!phone&&<h3>{t('People')}</h3>}{who(db,r.people).map(p=><Peek p={p} key={p.id}><button className="row" onClick={()=>openPerson(p.id)}><Face p={p}/><span><Name as="span" bare p={p}/>{weakWord(p)&&<small>{weakWord(p)}</small>}</span></button></Peek>)}<Asks people={who(db,r.people)}/></section></Fold>}
        <Fold when={phone} label={t('Source and tools')}><section className="source-lines"><small>{cite(r)}</small>
          {httpURL(r.url)&&<a className="link" href={r.url} target="_blank" rel="noreferrer">{t('View original')} <ArrowUpRight/></a>}
          {r.image&&(choosing||compare?<Picker db={db} kind="records" label={t('Compare documents')} selected={compare?[compare]:[]} exclude={id} only={x=>x.image} onChange={([x])=>{setCompare(x||'');setChoosing(!!x)}}/>
            :<button className="link" onClick={()=>setChoosing(true)}>{t('Compare with another scan')}</button>)}
          <button className="link" onClick={()=>edit({type:'records',id})}>{t('Edit source')}</button></section></Fold>
        
      </aside>}
    </div>
  </div></Modal>
})

export const Timeline=memo(function Timeline({db,phone,shown,lang,openPerson,openRecord,edit}) {
  const [mode,setMode]=useSub('Timeline')
  const stories=mode==='Stories'
  const events=useMemo(()=>stories?eventsByDate(shown).filter(e=>e.story):eventsByDate(shown),[shown,stories])
  const [area,start]=useScroll('Timeline '+mode,events)
  const when=e=>e?.date?.includes('1790s')?showDate('1790s'):year(e?.date)||t('Undated')
  const render=useCallback((e,i)=>{
    const records=(e.records||[]).map(id=>find(db.records,id)).filter(Boolean),r=records.find(x=>x.image)
    const again=i>0&&when(events[i-1])===when(e)
    return <article className={stories?'milestone':'milestone compact'} key={e.id}>
      <div className="year">{!again&&when(e)}</div>
      <div className="event-body">
        {!(phone&&stories)&&<h2><button onClick={()=>edit({type:'events',id:e.id})}>{loc('events',e,'title')}</button></h2>}
        {!(phone&&stories)&&<small className="apart">{[showDate(e.date),place(e.place)].filter(Boolean).map(x=><span key={x}>{x}</span>)}</small>}
        <Fold when={phone&&stories} label={<span><b role="heading" aria-level="2">{loc('events',e,'title')}</b>{e.place&&<small>{place(e.place)}</small>}</span>}>
        {stories&&<ChapterHead {...{db,e}}/>}
        {phone&&stories&&showDate(e.date)!==String(when(e))&&<small className="full-date">{showDate(e.date)}</small>}
        {stories&&r&&<button className="illustration" aria-label={pictureLabel(r)} onClick={()=>openPicture({record:r.id})}><Thumb r={r}/><ReadMark r={r}/></button>}
        {stories&&<><p lang={untranslated('events',e,'story')?'en':undefined}>{loc('events',e,'story')}</p><Untranslated kind="events" item={e} field="story"/></>}
        <div className="names">{who(db,e.people).map(p=><button className="link" key={p.id} onClick={()=>openPerson(p.id)}><Name as="span" p={p}/></button>)}
          {records.map(x=><button className="link source" key={x.id} onClick={()=>openRecord(x.id)}><FileText/>{stories?loc('records',x,'title'):val(x.kind)||t('Source')}</button>)}</div>
        {phone&&stories&&<button className="link" onClick={()=>edit({type:'events',id:e.id})}>{t('Edit')}</button>}
        </Fold>
      </div>
    </article>
  },[db,events,stories,lang,phone,openPerson,openRecord,edit])
  return <div className="scroll-area" ref={area}><div className="timeline">
    <header className="view-head"><div><h1>{t('Timeline')}</h1></div><Segments className="top-switch" options={['Stories','All events']} active={mode} choose={setMode}/></header>
    {!events.length&&<button className="quiet" onClick={()=>edit({type:'events'})}><Plus/> {t('Add an event')}</button>}
    <Blocks key={mode} start={start} items={events} render={render} size={stories&&!phone?8:30} row={stories?phone?70:420:112}/>
  </div></div>
})

// The title of a chapter. One that is only called Marriage says whose it was.
const chapterTitle=(db,e)=>{
  const name=loc('events',e,'title'),two=e.title==='Marriage'?who(db,e.people):[]
  return two.length===2?name+': '+t('{a} and {b}',{a:callName(two[0]),b:callName(two[1])}):name
}
// The shape of a picture that has been shown once. Its place is then kept when the chapter is drawn again, so the text under it does not move.
const shapes=new Map()
const shapeOf=r=>{const s=shapes.get(r.image);return s&&{aspectRatio:s[0]+'/'+s[1],width:`min(100%,${s[0]}px,${Math.round(480*s[0]/s[1])}px)`}}
// The tab Berättelse holds the story and the shelf with the booklets. The switch between them stands first in both, in the place of the heading.
export const Summary=memo(function Summary({openBook,Shelf,...ctx}) {
  const [mode,setMode]=useSub('Summary')
  const [legend,setLegend]=useState(false),showLegend=useCallback(()=>setLegend(true),[])
  const key=legend&&<Modal className={(ctx.phone?'phone-sheet ':'')+'jump-sheet'} label={t('How sure it is')} close={()=>setLegend(false)}><div className="line"><h2>{t('How sure it is')}</h2><button className="link done" onClick={()=>setLegend(false)}>{t('Close##sheet')}</button></div><Legend db={ctx.db}/></Modal>
  const lines=linesOf(ctx.db),[tale]=useSub('Tale'),old=mode!=='Books'&&(tale||'').split('/')[0]===OLDEST
  const modes=useMemo(()=><div className={'story-modes off-paper'+(lines?' three':'')}><Segments label={t('Story and booklets')} options={['Story##view','Books',...lines?['Farthest##view']:[]]} active={old?'Farthest##view':mode} choose={x=>{if(x==='Farthest##view') return goOldest();if(old) setSub('Tale',null);setMode(x)}}/></div>,[mode,old,!lines,ctx.lang])
  if(mode!=='Books'&&lines&&tale!=='date') return <StoryLines {...ctx} {...{lines,tale,modes}}/>
  if(mode!=='Books') return <><Story {...ctx} {...{modes,showLegend}}/>{key}</>
  return <>{key}<ShelfArea><div className="shelf-view">{modes}<h1 className="sr">{t('Books')}</h1><button className="link marks" aria-haspopup="dialog" onClick={showLegend}>{t('How sure it is')}</button><Suspense fallback={null}><Shelf {...{db:ctx.db,side:ctx.side,lang:ctx.lang,openBook}}/></Suspense></div></ShelfArea></>
})
const NOBODY=[]
function ShelfArea({children}) {const [area]=useScroll('Books',NOBODY);return <div className="scroll-area shelf" ref={area}>{children}</div>}
const Story=memo(function Story({db,phone,shown,side,lang,modes,showLegend,openRecord,openPerson,edit}) {
  const [all,setAll]=useState(false),[sheet,setSheet]=useState(null)
  // start = the chapter that is drawn at once when the direction changes, so that the reader's place is there without a blink.
  const content=useRef(null),box=useRef(null),tell=useRef(null),keep=useRef(undefined),spot=usePlace(box,tell)
  // Where the reader was before a reload: the chapter, and how far down on the screen it stood.
  const [{order,start},setOrder]=useState(()=>{
    const order=storedOrder(),was=kept('Story')?.at,list=was&&chaptersOf(db,shown,order),index=was?.id?list.findIndex(e=>e.id===was.id):was?list.length:-1
    keep.current=index<0?null:{...was,index}
    return {order,start:Math.max(0,index)}
  })
  const chapters=useMemo(()=>chaptersOf(db,shown,order),[db,shown,order])
  useEffect(()=>{
    let wait=0;const b=box.current,save=()=>{const m=spot.mark();keepFine('Story',{at:m?{at:m.at,id:m.id,gap:Math.round(m.gap)}:null})},scroll=()=>{clearTimeout(wait);wait=setTimeout(save,200)}
    b.addEventListener('scroll',scroll,{passive:true});return ()=>{clearTimeout(wait);b.removeEventListener('scroll',scroll)}
  },[])
  const spanAt=useMemo(()=>chapters.map(e=>spanOf(db,e)),[db,chapters,lang])
  const spans=useMemo(()=>{const out=[];spanAt.forEach((s,i)=>{if(out.at(-1)?.key===s.key)out.at(-1).n++;else out.push({...s,from:i,n:1})});return out},[spanAt])
  const minutes=useMemo(()=>Math.max(1,Math.round(chapters.reduce((n,e)=>n+loc('events',e,'story').split(/\s+/).length,0)/200)),[chapters,lang])
  const sources=useMemo(()=>[...new Set(chapters.flatMap(e=>e.records))].filter(id=>find(db.records,id)),[db,chapters])
  const number=useMemo(()=>new Map(sources.map((id,i)=>[id,i+1])),[sources])
  useEffect(()=>{setSub('Tale','date');keepOrder(order)},[order])
  const turn=useCallback(next=>{
    const was=spot.mark(),index=was?.id?chaptersOf(db,shown,next).findIndex(e=>e.id===was.id):0
    keep.current=was&&{...was,index};setOrder({order:next,start:index})
  },[db,shown])
  useLayoutEffect(()=>{const k=keep.current;keep.current=null;if(k)spot.go(k.at,k.index,k.gap)},[order])
  // Another side is another story: it begins at its beginning.
  const told=useRef(side)
  useLayoutEffect(()=>{if(told.current!==side){told.current=side;spot.top()}},[side])
  const jump=useCallback((at,index)=>{setSheet(null);requestAnimationFrame(()=>box.current&&spot.go(at,index,0,true))},[])
  const openTimes=useCallback(()=>setSheet({mode:'times',at:here()}),[]),openContents=()=>setSheet({mode:'contents',at:here()}),openMore=useCallback(()=>setSheet({mode:'more'}),[]),lined=!!linesOf(db)
  const here=()=>{const n=spot.here()?.dataset;return n?n.chapter==null?-1:+n.chapter:0}
  // Only the part near the screen is drawn. Paper and the text file need all of it.
  useEffect(()=>{
    const before=()=>flushSync(()=>setAll(true)),after=()=>setAll(false)
    window.addEventListener('beforeprint',before);window.addEventListener('afterprint',after)
    return ()=>{window.removeEventListener('beforeprint',before);window.removeEventListener('afterprint',after)}
  },[])
  function downloadText(){
    flushSync(()=>setAll(true))
    download(content.current.innerText,val(db.title)+'.txt','text/plain')
    setAll(false)
  }
  // What can be done with the whole story. On a phone it lies in the sheet, on a computer in the head of the page.
  const saves=[['Print or save PDF',Printer,()=>window.print()],['Download as text',DownloadSimple,downloadText],...[['Add story',Plus,()=>edit({type:'events'})]]]
  const chapter=useCallback((e,i)=>{
    const image=e.records.map(id=>find(db.records,id)).find(r=>r?.image),people=who(db,e.people),used=e.records.filter(id=>number.has(id)),begins=spanAt[i].key!==spanAt[i-1]?.key,basis=basisOf(people),look=id=>find(db.people,id)
    return <React.Fragment key={e.id}>
      {begins&&<h2 className="span" data-at={'span-'+spanAt[i].key} tabIndex={-1}>{spanAt[i].label}</h2>}
      <section className={begins?'begins':undefined} data-chapter={i} data-id={e.id} data-at={'chapter-'+e.id}>
      <small>{distinct([showDate(e.date)||t('Undated'),place(e.place),!headOf(db,e)&&sideLine(db,e)]).join(', ')}</small>
      <h3 tabIndex={-1}>{chapterTitle(db,e)}</h3>
      <ChapterHead {...{db,e}}/>
      {basis&&<div className="basis">{!!basis.weak.length&&<p>{basisText(basis)}<Named find={look} open={openPerson} runs={basis.weak.flatMap((p,i)=>[...i?[', ']:[],[named(p),'p',p.id]])}/></p>}{basis.leads&&<p>{leadText()}</p>}</div>}
      <p lang={untranslated('events',e,'story')?'en':undefined}><Named find={look} open={openPerson} runs={linkNames(db,loc('events',e,'story'),people)}/></p><Untranslated kind="events" item={e} field="story"/>
      {image&&<figure><button aria-label={pictureLabel(image)} onClick={()=>openPicture({record:image.id})}><Photo loading="lazy" decoding="async" style={shapeOf(image)} onLoad={x=>shapes.set(image.image,[x.target.naturalWidth,x.target.naturalHeight])} alt={altOf(image)} src={image.image} fallback={<span className="paper">{loc('records',image,'title')}</span>}/><ReadMark r={image}/></button><figcaption>{loc('records',image,'title')}{image.date?' · '+showDate(image.date):''}</figcaption></figure>}
      {!!(people.length||used.length)&&<Fold when={phone&&!all} label={t('People and sources')}>
        {!!people.length&&<div className="labelled"><small>{t('People')}</small><div className="souls">{byStatus(people).map(p=><button key={p.id} data-p={p.id} onClick={()=>openPerson(p.id)}><Name as="span" p={p}/><small>{[statusWord(standing(p)),listWord(p)].filter(Boolean).join(' · ')}</small></button>)}</div><Asks people={people}/></div>}
        {!!used.length&&<div className="labelled"><small>{t('Sources')}</small><div>{used.map(id=><button key={id} className={phone?'row':'link'} onClick={()=>openRecord(id)}>{number.get(id)}. {loc('records',find(db.records,id),'title')}</button>)}</div></div>}
      </Fold>}
      <OnItsLine {...{db,e}}/>
    </section></React.Fragment>},[db,number,spanAt,openRecord,openPerson,lang,phone,all])
  const bio=useCallback(p=><p className="bio" key={p.id}><Name p={p} onClick={x=>{x.preventDefault();openPerson(p.id)}}/> {[showDate(p.birth),showDate(p.death)].filter(Boolean).join(' – ')} <span lang={untranslated('people',p,'story')?'en':undefined}>{loc('people',p,'story')}</span></p>,[openPerson,lang])
  const source=useCallback((id,i)=>{const r=find(db.records,id);return <li key={id} value={i+1}><button className="link" onClick={()=>openRecord(id)}>{loc('records',r,'title')}</button> {cite(r)} {httpURL(r.url)&&<a href={r.url} rel="noreferrer" target="_blank">{t('Original')}</a>}</li>},[db,openRecord,lang])
  const dated=chapters.map(e=>year(e.date)).filter(Boolean),links=!!db.resources?.length
  const ends=[['people',t('Family register')],sources.length&&['sources',t('Sources')],links&&['links',t('Links and resources')]].filter(Boolean)
  return <OnPaper.Provider value={all}><div className={'scroll-area book'+(all?' whole-story':'')} ref={box}>
    <article ref={content}>
      <header className="book-head">{lined?<button className="link back off-paper" onClick={()=>setSub('Tale',null)}><CaretLeft aria-hidden="true"/>{t('Story##view')}</button>:modes}{all&&<p>{val(db.title)}</p>}<h1 className={all||lined?undefined:'sr'}>{t(lined&&!all?'Everything by date':'The story')}</h1>
        {!!chapters.length&&<p className="about">{[side!=='all'&&sideName(db,side),t(chapters.length===1?'{n} chapter':'{n} chapters',{n:chapters.length})+(dated.length>1?t(' from {first} to {last}',{first:dated[0],last:dated.at(-1)}):''),t(minutes===1?'about a minute to read':'about {n} minutes to read',{n:minutes})].filter(Boolean).join(', ')}</p>}
        {!phone&&<div className="names story-links off-paper">{!!chapters.length&&<button className="link contents" aria-haspopup="dialog" onClick={openContents}>{t('Contents')}</button>}<button className="link marks" aria-haspopup="dialog" onClick={showLegend}>{t('How sure it is')}</button></div>}
        {all&&<div className="labelled"><small>{t('How sure it is')}</small><Legend db={db}/></div>}
        {!phone&&<div className="names off-paper">{saves.map(([name,Icon,act])=><button key={name} className="link" onClick={act}><Icon/>{t(name)}</button>)}</div>}
      </header>
      {chapters.length?<StoryBar {...{tell,spans,spanAt,order,turn,jump}} {...{phone}} open={openTimes} more={openMore}/>:<><div className="story-bar"/><p>{t('Add a story to a life event to start the first chapter.')}</p></>}
      <div className="chapters"><Blocks key={order+side} items={chapters} render={chapter} size={3} row={phone?800:900} all={all} start={start}/></div>
      <section className="after" data-at="people"><h2 tabIndex={-1}>{t('Family register')}</h2>{per(shown,'someUntranslated:'+lang,()=>shown.people.some(p=>untranslated('people',p,'story')))&&<small className="untranslated">{t('Some texts are not translated yet.')}</small>}
        <Blocks items={shown.people} render={bio} size={30} row={105} all={all}/></section>
      {!!sources.length&&<section className="after" data-at="sources"><h2 tabIndex={-1}>{t('Sources')}</h2><Blocks items={sources} render={source} size={30} row={80} all={all} as="ol"/></section>}
      {links&&<section className="after" data-at="links"><h2 tabIndex={-1}>{t('Links and resources')}</h2>{[...new Set(db.resources.map(x=>x.group))].map(g=><div key={g}><h3>{loc('resources',db.resources.find(x=>x.group===g),'group')}</h3><ul>{db.resources.filter(x=>x.group===g).map(x=><li key={x.title}>{httpURL(x.url)?<a href={x.url} target="_blank" rel="noreferrer">{loc('resources',x,'title')}</a>:loc('resources',x,'title')}{x.note?' · '+loc('resources',x,'note'):''}</li>)}</ul></div>)}</section>}
    </article></div>
    {sheet?.mode==='more'&&<ReadSheet {...{order,turn,saves}} contents={openContents} legend={()=>{setSheet(null);showLegend()}} close={()=>setSheet(null)}/>}
    {sheet&&sheet.mode!=='more'&&<JumpSheet {...sheet} {...{phone,spans,chapters,ends,jump}} titleOf={e=>chapterTitle(db,e)} close={()=>setSheet(null)}/>}
  </OnPaper.Provider>
})
