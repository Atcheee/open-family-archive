import React,{Suspense,memo,useCallback,useDeferredValue,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {FamilyLines} from './Beside'
import {BookOpen,List,CaretDown,CaretLeft,CaretRight,MagnifyingGlass,MagnifyingGlassPlus,Plus,X,ArrowUpRight,TreeStructure} from '@phosphor-icons/react'
import {archiveKey,seed} from './archive'
import {find,who,lineage,checked,download,linked,links,byDate,year,years,distinct,standing} from './model'
import {backupOf,fromBackup,keepShown,lastShown,load,loadOwn,save} from './store'
import {Start} from './Start'
import {NextRow,NextStep,NextSteps} from './NextStep'
import './casewords'
import {index,search as lookUp} from './search'
import {Fold,Modal,usePhone,Photo,Side,Blocks,Face,Mark,Picker,Segments,Untranslated} from './parts'
import {Changes} from './Changes'
import {ask,AskSheet,Legend,Meaning,Name,ownLine,reasonOf,statusWord,weakWord} from './Status'
import {Artifacts,Viewer,Timeline,Summary,Thumb} from './ArchiveViews'
import {SidesSure} from './SureSides'
import {VIEWS,begin,follow,forget,keep,keepShape,kept,parse,treeKey,useSteps,useSubs,withoutBox} from './route'
import {parts,again} from './load'
import {code} from './again'
import {bornText,sideClass} from './cards'
import {Peek,aliveIn,faceLabel,openPicture,photographsOf,pictureLabel,relationLine,useSheet} from './pictures'
import {MASKS,keepSide,shownPart,sideOf,sidesOf,storedSide} from './sides'
import {personHasBook,useBook} from './bookroute'
import {Focus} from './Focus'
import {Several} from './Several'
import {goOldest,listenStops} from './storyline'
import {InStory,storiesOf} from './StoryLines'
import {MenuColumns,MenuGroup} from './MainMenu'
import {EventCard} from './EventCard'
import {Guide,GuideEntry,guideBack,firstVisit} from './Guide'
import {wayOf} from './repeats'
import {useFocus} from './focusroute'
import {outside,showing} from './marriedin'
import {asReader,askedReader,keepReader,plain,readerOf,storedReader,taleOf} from './reader'
import {WhoSheet,askWho,hasOldest,listenWho} from './WhoAmI'
import {addWords,callName,initialsOf,shortName,t,named,terr,val,place,showDate,loc,whose,untranslated,setLang,useLang} from './i18n'

// The map, the editor and GEDCOM are fetched when they are needed (they are part of the page in the one-file version). load.jsx sees to it that a part comes with its styles or not at all.
// A phone begins with the focus view and fetches the three large trees a moment later. When one of them is the first screen it is fetched at once.
const places=parts(()=>import('./Places'),['Places'],['places','land']),editor=parts(()=>import('./Editor'),['Editor'],['editor']),books=parts(()=>import('./Books'),['BookReader','Shelf'],['books']),picture=parts(()=>import('./PictureSheet'),['PictureSheet'],['pictures']),trees=parts(()=>import('./Tree'),['Tree']),funfacts=parts(()=>import('./Facts'),['Facts'],['facts']),making=parts(()=>import('./CaseStudy'),['CaseStudy'])
const first=parse(location.hash),firstTree=first.view==='Tree'&&first.shape!=='Focus'?trees.ahead():null
const pages=['Tree','Artifacts','Timeline','Places','Summary','Fun facts']

addWords({'{n} years old':'{n} år gammal'})
// A ring of focus is for somebody who uses keys. A sheet that a finger has opened has the focus on its first button, and Safari would draw the ring there each time (.by-keys in styles.css).
addEventListener('keydown',e=>{if(['Tab','Enter',' ','Escape','Home','End'].includes(e.key)||e.key.startsWith('Arrow')) document.documentElement.classList.add('by-keys')},true)
addEventListener('pointerdown',()=>document.documentElement.classList.remove('by-keys'),true)
// The line at the top of a person's page on a phone: the way back, and whose page it is as soon as the name itself has left the screen.
function PersonBar({name,back,close}) {
  const line=useRef(null),[past,setPast]=useState(false)
  useEffect(()=>{
    const drawer=line.current.parentElement,title=drawer.querySelector('h1'),watch=new IntersectionObserver(([e])=>setPast(!e.isIntersecting&&e.boundingClientRect.top<200),{root:drawer,rootMargin:'-52px 0px 0px'})
    watch.observe(title);return ()=>watch.disconnect()
  },[])
  return <div className={'line person-bar'+(past?' past':'')} ref={line}><button className="link" onClick={back}><CaretLeft/>{t('Back')}</button><span aria-hidden="true">{name}</span><button className="round" aria-label={t('Close person')} onClick={close}><X/></button></div>
}
function PersonRow({p,sub,onClick}) {
  return <Peek p={p}><button className="row" onClick={onClick}><Face p={p}/><span><Name as="span" bare p={p}/><small>{[sub,weakWord(p)].filter(Boolean).join(' · ')}</small></span></button></Peek>
}
// Whole years between two dates, only when both are known to the day.
const ageAt=(from,to)=>{const day=/^\d{1,2} \p{L}+ \d{4}$/u;if(!day.test(from||'')||!day.test(to||'')) return null;const a=new Date(from),b=new Date(to),n=b.getFullYear()-a.getFullYear()-(b.getMonth()<a.getMonth()||b.getMonth()===a.getMonth()&&b.getDate()<a.getDate()?1:0);return n>=0?n:null}
const Lines=({text,lang,as:As='li'})=>text.split('\n').map((x,i)=><As key={i} lang={lang}>{x}</As>)
const Person=memo(function Person({db,lang,phone,id,openPerson,close,openRecord,edit,showTree,showDescendants,showPlace,openBook,history,back}) {
  const [tab,setTab]=useState('Story'),[pathsOpen,setPaths]=useState(false)
  const p=find(db.people,id)
  const tree=lineage(db,readerOf(db)),routes=tree.paths.get(id)||[]
  const path=routes.length?tree.nodes.find(n=>n.p.id===id)?.path:undefined
  const children=links(db).children.get(id)||[],records=linked(db,id),top=useRef(null)
  // A chapter of the story has its own list (InStory) and is not told twice.
  const chapters=new Set(storiesOf(db,id).map(s=>s.e.id)),events=(links(db).events.get(id)||[]).filter(e=>!chapters.has(e.id)).sort(byDate)
  const s=standing(p)
  const born=bornText(db,p)
  const kinship=relationLine(db,id)
  const photos=aliveIn(db,p)?[]:photographsOf(db,id)
  const featured=photos[0]
  const called=p.called&&p.called!==named(p).split(' ')[0]?p.called:''
  // The two ends of a life, each with its place or age under it.
  const old=ageAt(p.birth,p.death),dateRows=[['Born',showDate(p.birth)||(born?t('Undated'):''),born],['Died',showDate(p.death),old!=null?t('{n} years old',{n:old}):'']].filter(x=>x[1])
  // Another tab begins at its beginning; the tabs stay where they are.
  const choose=x=>{setTab(x);const box=top.current?.parentElement,at=top.current?.offsetTop+27;if(box&&at<box.scrollTop) requestAnimationFrame(()=>{box.scrollTop=at})}
  // The mark opens: what it means, what it rests on for this person, and the way to the whole reasoning.
  const how=useRef(null),why=useMemo(()=>s?reasonOf(p,lang):null,[p,s,lang])
  const toProof=()=>{setTab('How we know');requestAnimationFrame(()=>{const e=how.current;if(!e) return;const d=e.closest('details')||e.querySelector('details');if(d) d.open=true;requestAnimationFrame(()=>{e.scrollIntoView({block:'start'});(e.querySelector('summary')||e).focus({preventScroll:true})})})}
  const why1=(title,text)=>text&&<><b>{t(title)}</b><p>{text}</p></>
  // Escape closes the explanation first, and the person after that.
  const shut=e=>{const d=e.target.closest('details.standing');if(e.key==='Escape'&&d?.open){e.preventDefault();e.stopPropagation();d.open=false;d.querySelector('summary').focus()}}
  const own=useMemo(()=>s?ownLine(db,p):'',[db,p,s,lang])
  const mark=s&&<div onKeyDown={shut}><Fold when className={'standing '+s} label={<span><Mark s={s}/>{statusWord(s)}</span>}><div className="why">
    <Meaning s={s} own={own}/>
    {why1('What it rests on',why.first)}
    {s==='probable'&&why1('What is missing',why.doubt||t('The archive does not say what is missing.'))}
    {why1('Where the name comes from',why.from)}{why1('What would confirm it',why.would)}
    {(p.proof||p.notes)&&<button className="link" onClick={toProof}>{t('How we know')}</button>}
    <button className="link all-marks" onClick={e=>ask(null,null,e.currentTarget)}>{t('Compare all the marks')}</button>
  </div></Fold></div>
  const langOf=field=>untranslated('people',p,field)?'en':undefined
  const story=<>
      <p lang={langOf('story')}>{loc('people',p,'story')||t('No story recorded yet.')}</p><Untranslated kind="people" item={p} field="story"/>
  </>
  const paths=<>
      {routes.length>0&&path&&<><button className="link" aria-expanded={pathsOpen} onClick={()=>setPaths(!pathsOpen)}>{t(routes.length>1?'{n} family paths to {name}':'{n} family path to {name}',{n:routes.length,name:callName(find(db.people,readerOf(db)))})} <CaretDown/></button>
      {pathsOpen&&routes.slice(0,12).map((ids,i)=><div className="crumbs" key={i}>{who(db,ids).reverse().map(q=><button key={q.id} onClick={()=>openPerson(q.id)}><Name as="span" p={q}/></button>)}</div>)}</>}
  </>
  const proof=<>
      {p.proof&&<><h2 className="subheading" ref={phone?undefined:how} tabIndex={-1}>{t('Proof of parents')}</h2><Lines lang={langOf('proof')} as="p" text={loc('people',p,'proof')}/><Untranslated kind="people" item={p} field="proof"/></>}
  </>
  const facts=<>
      {p.facts&&<>{!phone&&<h2 className="subheading">{t('Facts')}</h2>}<ul lang={langOf('facts')} className="facts"><Lines text={loc('people',p,'facts')}/></ul></>}
  </>
  const external=<>
      {p.links&&<>{!phone&&<h2 className="subheading">{t('Links')}</h2>}<ul className="facts">{loc('people',p,'links').split('\n').map((x,i)=>{const [label,url,note]=x.split(' | ');return <li key={i}>{/^https?:\/\//.test(url||'')?<a href={url} target="_blank" rel="noreferrer">{label}</a>:label}{note?' · '+note:''}</li>})}</ul></>}
  </>
  const life=<>
      <h2 className="subheading">{t('Life events')}</h2>
      {events.length>0&&<div className="tap-list life-list">{events.map(e=><button key={e.id} className="row" onClick={()=>edit({type:'events',id:e.id})}><span className="life-year">{year(e.date)}</span><span>{loc('events',e,'title')}<small>{[showDate(e.date),place(e.place)].filter(Boolean).join(', ')||t('Undated')}</small></span></button>)}</div>}
      {!events.length&&<small>{t('Dates and places are still open.')}</small>}
      <button className="link" onClick={()=>edit({type:'events',person:id})}><Plus/>{t('Add event')}</button>
  </>
  const relatives=<FamilyLines {...{db,id,openPerson}} full head="h2">{['father','mother'].filter(side=>!p[side]).map(side=><button className="link" key={side} onClick={()=>edit({type:'people',link:{side,child:id}})}><Plus/>{t('Add '+side)}</button>)}</FamilyLines>
  const sources=<><div className="tap-list"><Blocks items={records} row={85} render={r=><Peek key={r.id} r={r} className="thumbed"><button className="row" onClick={()=>openRecord(r.id)}><Thumb r={r}/><span>{loc('records',r,'title')}<small>{[showDate(r.date),val(r.status||r.kind)].filter(Boolean).join(' · ')}</small></span></button></Peek>}/></div><button className="link" onClick={()=>edit({type:'records',person:id})}><Plus/>{t('Add a source')}</button></>
  const notes=<div className="reading-text"><p lang={langOf('notes')}>{loc('people',p,'notes')||t('No notes yet.')}</p><Untranslated kind="people" item={p} field="notes"/><button className="link" onClick={()=>edit({type:'people',id})}>{t('Edit notes')}</button></div>
  const actions=(
    <div className="names">{children.length>0&&<button className="link" onClick={()=>showDescendants(id)}>{t('Show descendants')}</button>}<button className="link" onClick={()=>edit({type:'people',id})}>{t('Edit')}</button></div>
  )
  const places=<Several {...{db,id,openPerson}} root={readerOf(db)} go={x=>showPlace(id,x)}/>
  const portrait=p.photo&&<button type="button" className="portrait-button" aria-label={faceLabel(p)} onClick={()=>openPicture({person:id})}><Photo src={p.photo} fallback={<span className="face letters">{initialsOf(p)}</span>}/><span className="glass"><MagnifyingGlassPlus aria-hidden="true"/></span></button>
  const asBook=personHasBook(db,p)&&<button className="book-link" onClick={()=>openBook('person:'+id)}><BookOpen/>{t('Open as a booklet')}</button>
  const header=<>
    <header className="profile profile-intro">
      {portrait||<span className={'face letters '+sideClass(db,id)} aria-hidden="true">{initialsOf(p)}</span>}
      <div><h1>{named(p)}</h1>
      {kinship&&<p className={outside(db,id)?'profile-outside':'profile-kinship'}>{kinship}</p>}
      {called&&<p className="profile-called">{t('Called {name}',{name:called})}</p>}</div>
    </header>
    {mark}
    {dateRows.length>0&&<dl className="profile-dates">{dateRows.map(([label,value,under])=><div key={label}><dt>{t(label)}</dt><dd>{value}{under&&<small>{under}</small>}</dd></div>)}</dl>}
    <div className="profile-actions">
      <button className="profile-primary" onClick={()=>showTree(id)}><TreeStructure aria-hidden="true"/>{t('Show in tree')}</button>
      {asBook}
    </div>
    <NextRow {...{db,id,edit}}/>
  </>
  const album=featured&&<section className="profile-album" aria-label={t('Photos')}>
    <div className="profile-album-head"><h2>{t('Photos')} · {photos.length}</h2><button className="link" onClick={()=>openPicture({person:id})}>{t('Open album')}</button></div>
    <button className="profile-photo" aria-label={pictureLabel(featured)} onClick={()=>openPicture({person:id})}>
      <Photo src={featured.image} loading="lazy" decoding="async" fallback={<Thumb r={featured}/>}/>
      <span>{loc('records',featured,'title')}{featured.date&&<small>{showDate(featured.date)}</small>}</span>
    </button>
  </section>
  const content=<aside className="drawer person-drawer" aria-label={t('Person details')}>
    {phone?<PersonBar name={shortName(p)} back={history?back:close} close={close}/>
      :<><button className="round shut" aria-label={t('Close person')} onClick={close}><X/></button>{history&&<div className="line"><button className="link" onClick={back}><CaretLeft/>{t('Back')}</button></div>}</>}
    {header}
    {phone?<>
    {album}
    {places}
    <div className="reading-text">{story}</div>
    <Fold when label={t('Facts')}>
      <div className="reading-text">{facts}{life}</div>
    </Fold>
    <Fold when label={t('Family')}>{relatives}{paths}</Fold>
    <InStory {...{db,id}}/>
    <div className="profile-sources"><Fold when label={t('{n} sources',{n:records.length})}>{sources}</Fold></div>
    <div ref={how}><Fold when label={t('How we know')}><div className="reading-text">{proof}<h2 className="subheading">{t('Notes')}</h2>{notes}</div></Fold></div>
    {p.links&&<Fold when label={t('Links')}><div className="reading-text">{external}</div></Fold>}
    {actions}
    </>:<>
    <div ref={top}/>
    <Segments label={t('Person details')} options={['Story','Family','Sources','How we know']} active={tab} choose={choose}/>
        {tab==='Story'&&<div className="reading-text">{story}{album}{places}{life}<InStory {...{db,id}}/>{facts}
      {!!records.length&&<><h2 className="subheading">{t('{n} sources',{n:records.length})}</h2>
      <div className="strip">{records.slice(0,12).map(r=><button key={r.id} title={loc('records',r,'title')} aria-label={r.image?pictureLabel(r):loc('records',r,'title')} onClick={()=>r.image?openPicture({record:r.id}):openRecord(r.id)}><Thumb r={r}/></button>)}</div>
      {records.length>3&&<button className="link" onClick={()=>choose('Sources')}>{t('Show all sources')}</button>}</>}
    </div>}
    {tab==='Family'&&<>{relatives}{paths}</>}
    {tab==='Sources'&&<section aria-label={t('Sources')} className="profile-sources">{sources}</section>}
    {tab==='How we know'&&<div className="reading-text">{proof}<h2 className="subheading">{t('Notes')}</h2>{notes}{external}</div>}
    </>}
    {!phone&&actions}
  </aside>
  return phone?<Modal className="cover" label={named(p)} close={close}>{content}</Modal>:content
})

function Search({db,phone,side,close,openPerson,openRecord,edit}) {
  const [everywhere,setEverywhere]=useState(side==='all')
  const [text,setText]=useState(''),[,again]=useState(false),[limit,setLimit]=useState({})
  const q=useDeferredValue(text)
  // The long texts join the index a moment later; the list is then completed.
  useEffect(()=>{let on=true;index(db).done.then(()=>on&&again(true));return ()=>{on=false}},[db])
  useEffect(()=>setLimit({}),[q])
  const all=q.trim()?lookUp(db,q):null,on=n=>n&MASKS[side]
  const hits=!all||everywhere?all:{people:all.people.filter(p=>on(sideOf(db,p.id))),records:all.records.filter(r=>on(sidesOf(db,r))),events:all.events.filter(x=>on(sidesOf(db,x)))}
  const count=h=>h.people.length+h.records.length+h.events.length,elsewhere=all?count(all)-count(hits):0
  const group=(kind,title,row)=>{
    const rows=hits[kind],n=limit[kind]||(kind==='people'?20:10)
    return rows.length>0&&<Fold key={kind} when={phone&&kind!=='people'&&hits.people.length>0} label={t(title)+' ('+rows.length+')'}><section><h2 className="subheading">{t(title)} <small>{rows.length}</small></h2>{rows.slice(0,n).map(row)}
      {rows.length>n&&<button className="link" onClick={()=>setLimit({...limit,[kind]:n+50})}>{t('Show more')}</button>}</section></Fold>
  }
  return <><h1 className="sr">{t('Search archive')}</h1><div className="search-field"><MagnifyingGlass/><input autoFocus type="search" enterKeyHint="search" autoComplete="off" aria-label={t('Search archive')} placeholder={t('Search people, places and records')} value={text} onChange={e=>setText(e.target.value)}/><button className="round" onClick={close} aria-label={t('Close search')}><X/></button></div>
    <span className="sr" role="status">{hits&&t('Results: {n}',{n:count(hits)})}</span>
    {hits&&<>
      {group('people','People',p=><PersonRow key={p.id} p={p} sub={years(p)} onClick={()=>openPerson(p.id)}/>)}
      {group('records','Artifacts',r=><button key={r.id} className="row" onClick={()=>openRecord(r.id)}><span>{loc('records',r,'title')}<small>{showDate(r.date)}</small></span></button>)}
      {group('events','Events',e=><button key={e.id} className="row" onClick={()=>edit({type:'events',id:e.id})}><span>{loc('events',e,'title')}<small>{[showDate(e.date),place(e.place),who(db,e.people).slice(0,2).map(named).join(', ')].filter(Boolean).join(' · ')}</small></span></button>)}
      {elsewhere>0&&<button className="link elsewhere" onClick={()=>setEverywhere(true)}>{t('{n} more on other sides',{n:elsewhere})}</button>}
      {!count(all)&&<p>{t(index(db).ready?'No results. Try a surname, year or place.':'Searching…')}</p>}
    </>}
  </>
}
function Research({db,close,openPerson}) {
  return <><div className="line"><h1>{t('Research notebook')}</h1><button className="round" onClick={close} aria-label={t('Close notebook')}><X/></button></div>
    <p>{t('These are working notes. A match needs a record that connects a child to a parent.')}</p>
    <h2 className="subheading">{t('Swedish archives')}</h2>
    {[
      ['Birth, marriage and death extracts','Riksarkivet · Search by parish and year','https://sok.riksarkivet.se/scb-fodda-vigda-doda'],
      ['Historic church registers','Släktdata · Search transcribed names','https://slaktdata.org/'],
      ['Newspaper notices','Kungliga biblioteket · Historic newspapers','https://tidningar.kb.se/'],
      ['Burials','SvenskaGravar · Search by name and place','https://www.svenskagravar.se/']
    ].map(([label,detail,url])=><a target="_blank" rel="noreferrer" key={url} className="row" href={url}><span>{t(label)}<small>{t(detail)}</small></span><ArrowUpRight/></a>)}
    <small>{t('Each link opens an external archive. No family names are sent with the link.')}</small>
    <h2 className="subheading">{t('Notes')}</h2>
    <Blocks items={db.people.filter(p=>p.notes)} size={12} row={150} render={p=><div className="note" key={p.id}><PersonRow p={p} sub={years(p)} onClick={()=>openPerson(p.id)}/><p>{loc('people',p,'notes')}</p><Untranslated kind="people" item={p} field="notes"/></div>}/></>
}
function Settings({db,close,commit}) {
  const [root,setRoot]=useState([db.root])
  return <form className="settings" onSubmit={e=>{e.preventDefault();if(!root[0])return;const title=new FormData(e.target).get('title').trim();commit({...db,title:!title||title===val(db.title)?db.title:title,root:root[0]},{reset:true,start:root[0]!==db.root})}}>
    <h1>{t('Family tree')}</h1><label>{t('Title')}<input required name="title" defaultValue={val(db.title)}/></label>
    <div className="field"><span>{t('Starting person')}</span><Picker db={db} kind="people" label={t('Starting person')} selected={root} onChange={setRoot}/></div>
    <div className="pair"><button type="button" className="button" onClick={close}>{t('Cancel')}</button><button className="button primary" disabled={!root[0]}>{t('Save')}</button></div></form>
}
export function App() {
  const lang=useLang(),phone=usePhone()
  // data = the archive with the reader's changes; db = the same, seen from the person the reader has chosen (reader.js).
  const [data,setData]=useState(seed),[me,setMe]=useState(storedReader),db=useMemo(()=>asReader(data,me),[data,me]);showing(db)
  // The two trees of this browser: mine = the visitor's own, sample = the invented example with what the visitor has changed in it. data is the one that is shown.
  const [shelf,setShelf]=useState({mine:null,sample:seed})
  const [ready,setReady]=useState(false),[warning,setWarning]=useState('')
  // guide = {view} while the guide is open: the view it shows. The reader's own view, what lies on it and the address are not touched, so closing the guide is enough to be back.
  const [guide,setGuide]=useState(null),[ownView,setView]=useState('Tree'),view=guide?.view||ownView,[at,setFocus]=useState(null),focus=find(db.people,at)?at:readerOf(db)
  const [menu,setMenu]=useState(false),[dialog,setDialog]=useState(()=>again()?kept('form'):null),modal=useCallback(what=>setDialog(what),[])
  // An open form is remembered while it is open, in case the page must be loaded again to get it.
  useEffect(()=>{if(dialog?.type&&!['import','error','marks','event','step'].includes(dialog.type)) keep('form',dialog);else forget('form')},[dialog])
  const [stack,setStack]=useState([]),[record,setRecord]=useState(null)
  const [previous,setPrevious]=useState(null),[message,setMessage]=useState('')
  const [side,setSide]=useState(storedSide),[taleSide,setTaleSide]=useState('all'),[form,setForm]=useState({shape:first.shape,top:null})
  const upload=useRef(null),timer=useRef(),Places=useRef(null),Editor=useRef(null),Reader=useRef(null),ShelfPart=useRef(null),TreePart=useRef(null),FactsPart=useRef(null),MakingPart=useRef(null)
  // A booklet lies over the page it was opened from; the persons and records opened from its pages lie over the booklet.
  const {book,under,base,openBook,closeBook,leaveBook}=useBook(stack,setStack,setRecord)
  // box = the information box in the tree, {id,path}; panel = what is open beside the map. visit changes when the browser steps to another tree, which then begins with its own zoom.
  const [box,setBox]=useState(null),[panel,setPanel]=useState(null),[visit,setVisit]=useState(0)
  const person=book?stack[base-1]:stack.at(-1),over=book&&stack.length>base?stack.at(-1):undefined
  // The focus view has a person of its own and the way there (focusroute.js); the other three have focus and form.
  const focusing=view==='Tree'&&form.shape==='Focus',near=useFocus(db,focusing)
  // Shows what an address says. What it names and the archive no longer has is left out.
  function goTo(at,db) {
    const has=id=>id&&find(db.people,id)?id:null,persons=at.persons.filter(has),shape=at.shape,top=has(at.top),spot=has(at.focus)||readerOf(db)
    if(!at.book||!ready) {
      setView(at.view)
      if(at.view==='Tree') {
        const more=kept(treeKey({shape,top,focus:spot,reader:db.reader}))||{}
        if(shape==='Focus') near.put(spot,history.state?.focus)
        setFocus(shape==='Focus'?ready?focus:readerOf(db):top?has(more.focus)||readerOf(db):spot);setForm({...more.form,shape,top});setBox(has(at.box)?{id:at.box,path:more.box?.id===at.box?more.box.path:undefined}:null)
        if(ready&&treeKey({shape,top,focus:spot})!==treeKey({...form,focus})) setVisit(n=>n+1)
      } else setBox(null)
      setPanel(at.view==='Places'?at.panel:null)
    }
    setStack(s=>at.book?[...s.slice(0,under.current),...persons]:persons)
    setRecord(at.record&&find(db.records,at.record)?at.record:null)
  }
  useSteps(at=>goTo(at,db),()=>{
    if(guideBack()) return true
    if(!menu&&!dialog) return false
    setMenu(false);modal(null);return true
  })
  useSubs()
  useEffect(()=>{
    let current=true,now=data
    let at=null
    const bare=!location.hash
    Promise.all([load(archiveKey,seed),loadOwn(seed)]).then(([{db:saved,carried},mine])=>{
      if(!current) return
      const sample=saved||seed
      setShelf({mine,sample})
      now=mine&&lastShown()!=='example'?mine:sample;setData(now)
      if(carried&&now===sample) toast('Your own changes came along to the new version',8000)
      // Nobody has been here before, or there is no tree to go on with: the first page.
      if(bare&&now===sample) at={view:'Start',persons:[],shape:first.shape}
    })
      .catch(()=>setWarning('Browser storage is unavailable. Download a backup before closing.'))
      .finally(async()=>{await firstTree;if(current){const address=begin();goTo(at&&!location.hash?at:address,meet(now));setReady(true)}})
    // The other parts are fetched in the quiet after the first screen.
    const later=setTimeout(()=>{for(const p of [places,editor,books,picture,funfacts]) p.ahead()},2500)
    const soon=setTimeout(trees.ahead,1500)
    return ()=>{current=false;clearTimeout(later);clearTimeout(soon)}
  },[])
  useEffect(()=>{document.title=val(db.title)},[db.title,lang])
  function toast(msg,ms=3000){setMessage(msg);clearTimeout(timer.current);timer.current=setTimeout(()=>setMessage(''),ms)}
  useLayoutEffect(()=>{if(ready&&!guide) follow({view,shape:form.shape,top:form.top,focus:focusing?near.id:focus,way:focusing?near.way:undefined,root:readerOf(db),box:focusing?null:box?.id,panel,persons:stack.slice(base),record,book:!!book})})
  const resetOverlays=useCallback(()=>{setMenu(false);setBox(null);setPanel(null);leaveBook();setStack([]);setRecord(null);modal(null)},[])
  // keep: the open dialog stays; say: what to tell the reader when it is saved.
  // start: the archive's own starting person was changed, so the tree goes there.
  function commit(db,{reset,undo,keep,say,start}={}) {
    const next=plain(db)
    // Undo never takes one of the two trees to the place of the other.
    setPrevious(undo?null:next.fromFile===data.fromFile?data:next.fromFile?shelf.mine:null)
    setShelf(s=>next.fromFile?{...s,mine:next}:{...s,sample:next});keepShown(next.fromFile?'mine':'example')
    if(start){keepReader(null);setMe(null)}
    if(reset){const id=readerOf(asReader(next,start?null:me));resetOverlays();setFocus(id);near.put(id);setView('Tree')}
    setData(next);setMenu(false)
    if(!keep) modal(null)
    save(archiveKey,next,seed).then(()=>{setWarning('');toast(undo?'Change undone':say||'Saved in this browser')})
      .catch(()=>setWarning('Could not save in this browser. Download a backup before closing.'))
  }
  // From one of the two trees to the other. Nothing is saved or lost by it.
  function openShelf(which) {
    const next=which==='mine'?shelf.mine:shelf.sample
    keepShown(which);keepReader(null);setMe(null);keepSide('all');setSide('all');setPrevious(null)
    resetOverlays();setData(next);setFocus(next.root);near.put(next.root);setForm(f=>({shape:f.shape,top:null}));setVisit(n=>n+1);setView('Tree')
  }
  const startPage=()=>{resetOverlays();setView('Start')},showMaking=()=>{resetOverlays();setView('Case study')}
  const chooseSide=useCallback(s=>{keepSide(s);setSide(s);setForm(f=>({shape:f.shape,top:null}))},[])
  // way = the way to that person, when it is known.
  const showFocus=useCallback((id,way)=>{resetOverlays();near.go(id,{way});setView('Tree');setForm({shape:'Focus',top:null})},[])
  const chooseView=useCallback(shape=>{keepShape(shape);setForm({shape,top:null})},[])
  // The Solfjäder with one person in the middle of the screen, from the small half circle in the focus view.
  const openFan=useCallback(path=>{forget(treeKey({shape:'Fan chart',focus:readerOf(db),reader:db.reader}));setFocus(readerOf(db));setForm({shape:'Fan chart',at:path,top:null})},[db])
  // 'Visa i trädet' on a person's page: the focus view on a phone, or where it already is open; otherwise the chart that was last used.
  const showTree=useCallback((id,chart)=>{
    if(form.shape==='Focus'||phone&&!chart) return showFocus(id)
    resetOverlays();forget(treeKey({shape:form.shape,focus:id,reader:db.reader}));setView('Tree');setFocus(id);setForm(f=>({shape:f.shape,top:null,seek:{}}))
  },[form.shape,phone,db.reader])
  // From the information box: the same, and the step that is left behind has the box closed.
  const treeFromBox=useCallback(id=>{withoutBox();showTree(id,true)},[showTree]),focusFromBox=useCallback((id,way)=>{withoutBox();showFocus(id,way)},[])
  const showDescendants=useCallback(id=>{resetOverlays();forget(treeKey({top:id,reader:db.reader}));setView('Tree');setForm({shape:'Descendant tree',top:id})},[db.reader])
  // One place of somebody who stands in several (repeats.js): in the chart that is open. In the focus view it is the way there. From another view the chart that was last used opens, or else the Stamtavla, where both parents of everybody can be shown.
  const showPlace=useCallback((id,path,way)=>{
    if(view==='Tree'&&form.shape==='Focus') return showFocus(id,wayOf(db,path,readerOf(db)))
    resetOverlays();setView('Tree');setFocus(readerOf(db))
    if(side!=='all'&&!path.startsWith(side)) chooseSide('all')
    setForm(f=>({shape:f.shape==='Focus'?'Descendant tree':f.shape,top:null,place:{id,path,way}}))
  },[view,form.shape,side,db])
  // 'Visa i trädet' under the sure generations (SureSides.jsx): one person in the tree, with the way there lit. trip = who, what was open in the drawing, and how the tree was before, so that the way back puts everything as it was.
  const [trip,setTrip]=useState(null)
  const showWay=(id,path,seen)=>{
    const key=treeKey({shape:form.shape,top:form.top,focus,reader:db.reader}),kit=kept(key),{place:_,seek:__,...plain}=form
    setTrip(old=>({id,path,seen,reader:db.reader,was:old&&old.reader===db.reader&&(kit?.twin?.way||focusing&&near.id===old.id)?old.was:{view,side,focus,form:plain,key,kit:kit&&{...kit},near:[near.id,near.way]}}))
    if(form.shape==='Focus') return showFocus(id,wayOf(db,path,readerOf(db)))
    showPlace(id,path,true)
  }
  const wayBack=path=>{
    resetOverlays()
    const mine=trip?.reader===db.reader&&trip
    if(mine) {
      const {was}=mine
      forget(was.key);if(was.kit) keep(was.key,was.kit)
      keepSide(was.side);setSide(was.side);setFocus(was.focus);setForm(was.form);near.put(...was.near);setView(was.view);setVisit(n=>n+1);setTrip(null)
    }
    modal({type:'marks',start:mine?.seen||{side:path.slice(0,2),step:''}})
  }
  // From a text that is told from somebody else: the reader's own way to that person, or else the person alone.
  const placeOfMine=useCallback(id=>{const mine=lineage(db,readerOf(db)).nodes.filter(n=>n.p.id===id).map(n=>n.path).sort((a,b)=>a.length-b.length)[0];mine==null?showTree(id):showPlace(id,mine)},[db,showTree,showPlace])
  // Who the reader is, as the page opens: from a personal link, or as it was chosen before. Somebody the archive does not have is passed over.
  function meet(data) {
    const id=askedReader(),mine=id&&find(data.people,id)?id===data.root?null:id:me
    if(mine!==me) {keepReader(mine);keepSide('all');setSide('all');setMe(mine)}
    return asReader(data,mine)
  }
  // The tree is then theirs: it starts from them, with all sides of their family.
  const chooseReader=useCallback(id=>{
    const mine=id===data.root?null:id
    keepReader(mine);keepSide('all');setSide('all');setMe(mine)
    resetOverlays();setView('Tree');setFocus(id);near.put(id);setForm(f=>({shape:f.shape,top:null}))
  },[data])
  const asking=useRef(null)
  listenWho(from=>{asking.current=from;setMenu(false);modal('who')})
  listenStops(()=>{resetOverlays();setView('Summary')})
  const {sheet,closeSheet}=useSheet(),Sheet=useRef(null)
  const openPerson=useCallback(id=>closeSheet(()=>{setMenu(false);setRecord(null);modal(null);setStack(s=>s.at(-1)===id?s:[...s,id])}),[])
  const openRecord=useCallback(id=>closeSheet(()=>{setMenu(false);modal(null);setRecord(id)}),[])
  const edit=useCallback(spec=>{setMenu(false);modal(spec)},[])
  const close=useCallback(()=>modal(null),[]),closePerson=useCallback(()=>setStack(s=>s.slice(0,base)),[base]),closeRecord=useCallback(()=>setRecord(null),[])
  const back=useCallback(()=>setStack(s=>s.slice(0,-1)),[])
  const locate=useCallback(name=>edit({type:'places',name}),[])
  function backup(){download(JSON.stringify(backupOf(data,seed,archiveKey)),val(db.title)+'.json');setMenu(false)}
  const saveOwn=()=>download(JSON.stringify(shelf.mine),val(shelf.mine.title)+'.json')
  async function exportTree(){setMenu(false);const {exportGedcom}=await code(()=>import('./gedcom'));download(exportGedcom(db),val(db.title)+'.ged','text/plain')}
  async function restore(file) {
    if(!file)return
    try {
      const body=await file.text()
      const next=/\.json$/i.test(file.name)?fromBackup(JSON.parse(body),seed):{...checked((await code(()=>import('./gedcom'))).parseGedcom(body)),fromFile:true}
      modal({type:'import',next})
    }catch(e){modal({type:'error',message:e.message})}
  }
  useEffect(()=>{
    function key(e) {
      if(dialog||e.defaultPrevented||document.querySelector('dialog[open]'))return
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();edit('search')}
      if(e.key==='Escape'){
        if(menu)setMenu(false)
        else if(record)setRecord(null)
        else setStack([])
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  })
  // A picture that a later version of the archive no longer has.
  const lost=ready&&sheet&&!(sheet.record?find(db.records,sheet.record):find(db.people,sheet.person))
  useEffect(()=>{if(lost) closeSheet()},[lost])
  // The first visit on this device: the guide comes when the page is ready and nothing lies on it, also when a link has opened something first.
  const clear=ready&&view!=='Start'&&view!=='Case study'&&!data.fromFile&&!guide&&!menu&&!dialog&&!person&&!record&&!book&&!sheet&&!(view==='Tree'&&box)&&!(view==='Places'&&panel)
  useEffect(()=>{
    if(!clear||!firstVisit()) return
    const wait=setInterval(()=>{if(!document.querySelector('dialog[open]')) setGuide({})},700)
    return ()=>clearInterval(wait)
  },[clear])
  if(!ready)return null

  // Chosen when the view or the dialog opens, and kept while it is open.
  if(view!=='Tree'||focusing) TreePart.current=null
  else TreePart.current??=trees.use('Tree')
  if(view!=='Places') Places.current=null
  else Places.current??=places.use('Places')
  if(view!=='Case study') MakingPart.current=null
  else MakingPart.current??=making.use('CaseStudy')
  if(view!=='Fun facts') FactsPart.current=null
  else FactsPart.current??=funfacts.use('Facts')
  if(!dialog) Editor.current=null
  else Editor.current??=editor.use('Editor')
  if(view!=='Summary') ShelfPart.current=null
  else ShelfPart.current??=books.use('Shelf')
  Sheet.current=sheet?Sheet.current||picture.use('PictureSheet'):null
  Reader.current=book?Reader.current||books.use('BookReader'):null
  const ctx={db,lang,side,phone,openPerson,openRecord,edit,showPlace,showTree},shown=shownPart(db,side)
  // The story, the booklets and the facts are told from the archive's own starting person, whoever reads: they have its sides, by name, and a choice of side of their own.
  const tale=taleOf(db),other=tale!==db,telling=other&&(view==='Summary'||view==='Fun facts'),told=other?{...ctx,db:tale,side:taleSide,showPlace:placeOfMine}:ctx
  const adding=[['people','Person'],['records','Artifact'],['events','Life event']].map(([type,title])=><button key={type} onClick={()=>edit({type,person})}>{t(title)}</button>)
  const files=<><button onClick={backup}>{t('Download full backup')}</button><button onClick={exportTree}>{t('Export GEDCOM')}</button><button onClick={()=>{setMenu(false);upload.current.click()}}>{t('Import GEDCOM or backup')}</button></>,safe=t('Changes stay in this browser. The full backup includes photos and private notes.')
  const menuItems=menu&&<>
      <div className="menu-top">
      <Segments className="lang-switch" label={t('Language')} options={['Svenska##lang','English##lang']} active={lang==='sv'?'Svenska##lang':'English##lang'} choose={x=>setLang(x[0]==='S'?'sv':'en')}/>
      <small className="menu-count">{t('{n} profiles',{n:db.people.length})}, {t('{n} sources',{n:db.records.length})}</small>
      </div>
      <MenuColumns><div>
        <MenuGroup name={t('Your own tree')}>
          {data.fromFile?<button onClick={()=>openShelf('example')}>{t('Look around an example')}</button>:<button onClick={()=>shelf.mine?openShelf('mine'):startPage()}>{t(shelf.mine?'Back to my tree':'Make your own tree')}</button>}
          <button onClick={()=>edit('steps')}>{t('Next steps')}</button>
          {(data.fromFile||shelf.mine)&&<button onClick={startPage}>{t('Start page')}</button>}
        </MenuGroup>
        <MenuGroup name={t('You and the tree')}>
          <button onClick={()=>askWho()}>{t('Who are you?')}</button>
          <button onClick={()=>showTree(readerOf(db))}>{t('Return to the root')}</button>
          {hasOldest(db)&&<button onClick={()=>{setMenu(false);goOldest()}}>{t('Farthest back')}</button>}
        </MenuGroup>
        <MenuGroup name={t('About the site')}>
          <GuideEntry open={()=>{setMenu(false);setGuide({})}}/>
          <button onClick={()=>edit('marks')}>{t('How sure it is')}</button>
          <button onClick={showMaking}>{t('How this was made')}</button>
        </MenuGroup>
      </div><div>
        <MenuGroup name={t('Work on the archive')}>
          <button onClick={()=>edit('research')}>{t('Research notebook')}</button>
          <button onClick={()=>edit('changes')}>{t('My changes')}</button>
          <button onClick={()=>edit('settings')}>{t('Title and starting person')}</button>
          {previous&&<button onClick={()=>commit(previous,{reset:true,undo:true})}>{t('Undo last change')}</button>}
          {phone&&<><Fold when label={t('Add')}>{adding}</Fold><Fold when label={t('Files')}>{files}<p>{safe}</p></Fold></>}
        </MenuGroup>
        {!phone&&<><MenuGroup name={t('Add')}>{adding}</MenuGroup><MenuGroup name={t('Files')} note={safe}>{files}</MenuGroup></>}
      </div></MenuColumns>
  </>
  return <main className={view==='Tree'?'on-tree':undefined}>
    <input hidden ref={upload} type="file" accept=".json,.ged,.gedcom" onChange={e=>{restore(e.target.files[0]);e.target.value=''}}/>
    {view==='Case study'?<Suspense fallback={null}><MakingPart.current home={startPage} mine={!!shelf.mine} openExample={()=>openShelf('example')}/></Suspense>:view==='Start'?<Start showMaking={showMaking} key={shelf.mine?'back':'new'} mine={shelf.mine} openMine={()=>openShelf('mine')} openExample={()=>openShelf('example')} openFile={()=>upload.current.click()} saveCopy={saveOwn} finish={tree=>{keepReader(null);setMe(null);keepSide('all');setSide('all');commit(tree,{reset:true,start:true,say:'Your tree is saved in this browser'})}}/>:<>
    <header className="top">
      <div className="brand">
        <button className="wordmark" aria-expanded={menu} aria-label={phone?t('Main menu'):val(db.title)+' · '+t('Main menu')} onClick={()=>setMenu(!menu)}>{phone?<List aria-hidden="true"/>:<span>{val(db.title)}&nbsp;<CaretDown/></span>}</button>
      </div>
      <Segments label={t('Family views')} className="nav"  options={pages} active={view} choose={v=>{resetOverlays();setView(v)}}/>
      {phone&&view==='Tree'&&<Segments label={t('View')} className="forms" options={VIEWS} active={form.shape} choose={x=>{if(x!==form.shape) chooseView(x)}}/>}
      <div className="tools"><Side {...telling?{db:tale,side:taleSide}:{db,side}} choose={telling?setTaleSide:chooseSide}/><button className="quiet search" aria-label={t('Search')} onClick={()=>edit('search')}><MagnifyingGlass/><span>{t('Search')}</span></button></div>
    </header>
    <div className="stage">
      {focusing&&<Focus {...ctx} {...{chooseSide,chooseView,openFan,wayBack}} trip={trip?.reader===db.reader?trip:null} id={near.id} way={near.way} go={near.go}/>}
      {view==='Tree'&&!focusing&&<Suspense fallback={null}><TreePart.current key={visit+' '+(db.reader||'')} {...ctx} {...{family:guide?null:box,setFamily:setBox,showTree:treeFromBox,showFocus:focusFromBox,focus,setFocus,form,setForm,chooseSide,chooseView,wayBack,selected:person}}/></Suspense>}
      {view==='Timeline'&&<Timeline {...ctx} shown={shown}/>}
      {view==='Artifacts'&&<Artifacts {...ctx} shown={shown}/>}
      {view==='Summary'&&<Summary {...told} shown={shownPart(told.db,told.side)} openBook={openBook} Shelf={ShelfPart.current}/>}
      {view==='Fun facts'&&<Suspense fallback={null}><FactsPart.current {...told}/></Suspense>}
      {view==='Places'&&<Suspense fallback={null}><Places.current panel={guide?null:panel} setPanel={setPanel} db={db} shown={shown} onPerson={openPerson} onRecord={openRecord} onLocate={locate} onBook={openBook}/></Suspense>}
    </div>
    </>}
    {menu&&(phone?<Modal className="phone-sheet" label={t('Main menu')} close={()=>setMenu(false)}>
      <div className="family-menu"><div className="line"><h2>{val(db.title)}</h2><button className="round" aria-label={t('Close menu')} onClick={()=>setMenu(false)}><X/></button></div>{menuItems}</div>
    </Modal>:<><div className="dismiss" onClick={()=>setMenu(false)}/><div className="pop family-menu">{menuItems}</div></>)}
    {person&&!guide&&<Person {...ctx} key={person} id={person} history={(book?base:stack.length)>1} back={back} close={closePerson} {...{showTree,showDescendants,openBook}}/>}
    {book&&<Suspense fallback={null}><Reader.current {...{db:tale,book,openBook,openPerson,openRecord}} close={closeBook} closeOver={closePerson}>
      {over&&<Person {...ctx} key={over} id={over} history={stack.length>base+1} back={back} close={closePerson} {...{showTree,showDescendants,openBook}}/>}
    </Reader.current></Suspense>}
    {record&&<Viewer {...ctx} id={record} close={closeRecord}/>}
    <AskSheet db={db} sides={shut=><SidesSure db={db} root={readerOf(db)} go={(...x)=>{shut();showWay(...x)}} openPerson={id=>{shut();openPerson(id)}}/>}/>
    {guide&&<Guide {...{db,phone}} focusing={form.shape==='Focus'} show={view=>setGuide({view})} close={()=>setGuide(null)}/>}
    {sheet&&!lost&&<Suspense fallback={null}><Sheet.current {...{db,openPerson,openRecord}} what={sheet} close={closeSheet}/></Suspense>}
    {dialog&&<Modal close={close} label={t(({search:'Search archive',research:'Research notebook',changes:'My changes',settings:'Family tree',marks:'What the marks mean',who:'Who are you?',steps:'Next steps',step:'Next step',event:'Life event'})[dialog.type||dialog]||'Edit archive')} key={dialog.type||dialog} className={dialog==='search'?'search-dialog':dialog==='who'?(phone?'phone-sheet ':'')+'who-sheet':undefined}>
      {dialog==='search'?<Search {...ctx} close={close}/>:dialog==='research'?<Research {...ctx} close={close}/>:
      (dialog.type||dialog)==='marks'?<><div className="line"><h1>{t('How sure it is')}</h1><button className="round" onClick={close} aria-label={t('Close')}><X/></button></div><SidesSure db={db} root={readerOf(db)} go={showWay} openPerson={openPerson} start={dialog.start}/><Legend db={db}/></>:
      dialog.type==='event'?<EventCard {...ctx} id={dialog.id} close={close}/>:
      dialog==='steps'?<NextSteps {...{db,close,edit}}/>:
      dialog.type==='step'?<NextStep {...{db,close,edit,openPerson}} id={dialog.id} commit={next=>commit(next,{keep:true})}/>:
      dialog==='changes'?<Changes {...{...ctx,seed,close,commit}} showExample={()=>openShelf('example')}/>:
      dialog==='who'?<WhoSheet {...{db,phone,close}} from={asking.current} choose={chooseReader}/>:
      dialog==='settings'?<Settings {...{db,close,commit}}/>:
      dialog.type==='error'?<><h1>{t('Couldn’t open this file')}</h1><p>{terr(dialog.message,'The file could not be read.')}</p><button className="button" onClick={close}>{t('Close')}</button></>:
      dialog.type==='import'?<><h1>{val(dialog.next.title)}</h1><p>{t('This file contains {people} people and {records} sources.',{people:dialog.next.people.length,records:dialog.next.records.length})}{dialog.next.fromFile&&shelf.mine&&' '+t('It replaces {title}, which is saved in this browser.',{title:val(shelf.mine.title)})}</p>{dialog.next.fromFile&&shelf.mine&&<button className="link" onClick={saveOwn}>{t('Download current tree first')}</button>}<div className="pair"><button className="button" onClick={close}>{t('Cancel')}</button><button className="button primary" onClick={()=>{keepSide('all');setSide('all');commit(dialog.next,{reset:true,start:true})}}>{t('Import tree')}</button></div></>:
      <Suspense fallback={null}><Editor.current db={db} spec={dialog} onClose={close} onSave={next=>{commit(next);if(!dialog.id&&dialog.type==='people'&&!dialog.link)openPerson(next.people.at(-1).id)}}/></Suspense>}
    </Modal>}
    {(message||warning)&&<button role="status" className="toast" onClick={warning?backup:()=>setMessage('')}>{t(warning||message)}</button>}
  </main>
}
