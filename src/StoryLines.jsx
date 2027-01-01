// Berättelse as four lines (storyline.js): the drawing of the lines, one page for each stop, and the head that says whose ancestor a chapter is about, wherever a chapter is shown.
import React,{memo,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {CaretDown,CaretLeft,FileText} from '@phosphor-icons/react'
import {find,standing,who} from './model'
import {Modal,Photo,Segments,Fold,Untranslated} from './parts'
import {Asks,Name,Named,Sure,byStatus,sentences,statusWord} from './Status'
import {ReadMark,altOf,openPicture,pictureLabel} from './pictures'
import {callName,cite,kin,loc,showDate,t,untranslated} from './i18n'
import {linkNames} from './names'
import {keep,kept,setSub,useSub} from './route'
import {chaptersOf,keepOrder,storedOrder} from './story'
import {OLDEST,TRACKS,aboutStory,goStop,headOf,linesOf,relationAt,shapeOfLine,sideTracks,stopOf,sureAt,wayTo,yearAt} from './storyline'
import {Portrait} from './cards'
import {Oldest} from './Oldest'
import './storyline.css'

const SIDE={'00':'side-a','01':'side-b','10':'side-c','11':'side-d'},ORDERS={oldest:'Oldest first',newest:'Newest first'}
// ---- The drawing: years downwards on one scale, a stroke for each branch, running together above the grandparent. lit = the chapters of a booklet; the rest is then faint.
const W=360,LEFT=34,TOP=8
export function Rivers({db,lines,lit,high=390}) {
  const years=lines.flatMap(l=>l.steps.map(s=>s.year)).filter(Boolean),from=Math.floor(Math.min(...years)/100)*100,to=Math.max(...years),y=v=>TOP+(v-from)/(to-from||1)*(high-TOP-16)
  const col=(W-LEFT)/lines.length,on=s=>!lit||lit.includes(s.at),strokes=[],stops=[]
  lines.forEach((l,i)=>{
    const {arms,trunk}=shapeOfLine(l),cx=LEFT+col*(i+.5),gap=Math.min(17,(col-12)/Math.max(arms.length,1)),lowest=Math.max(...arms.map(a=>y(a.at(-1).year)+9),0),meet=Math.max(trunk.length?y(trunk[0].year):high-30,lowest)
    const run=(list,x)=>list.forEach((s,k)=>{
      const next=list[k+1],cls='stroke is-'+(sureAt(db,s.path,s.p)||'named')+(on(s)?'':' faint')
      if(next) strokes.push(<path key={s.at} className={cls} d={`M${x} ${y(s.year)}V${y(next.year)}`}/>)
      else if(list===trunk) strokes.push(<path key={s.at} className={cls} d={`M${x} ${y(s.year)}V${high}`}/>)
      else {const a=y(s.year),bend=Math.max(a,meet-24);strokes.push(<path key={s.at} className={cls} d={`M${x} ${a}V${bend}C${x} ${meet-6} ${cx} ${meet-16} ${cx} ${meet}`}/>)}
      stops.push(<circle key={s.at} data-stop={s.at} className={on(s)?undefined:'faint'} cx={x} cy={y(s.year)} r={lit&&on(s)?4:3}/>)
    })
    arms.forEach((a,k)=>run(a,cx+(k-(arms.length-1)/2)*gap))
    // Between the place where the branches meet and the first chapter below it.
    if(!trunk.length||meet<y(trunk[0].year)||meet>y(trunk[0].year)) strokes.push(<path key={l.id+'meet'} className={'stroke is-sure'+(lit?' faint':'')} d={`M${cx} ${meet}V${trunk.length?y(trunk[0].year):high}`}/>)
    run(trunk,cx)
  })
  return <div className="rivers small"><svg viewBox={`0 0 ${W} ${high+22}`} aria-hidden="true">{Array.from({length:Math.floor((to-from)/100)+1},(_,k)=>from+k*100).map(v=><g key={v} className="scale"><path d={`M${LEFT-4} ${y(v)}H${W}`}/><text x="0" y={y(v)+4}>{v}</text></g>)}{strokes}{stops}{lines.map((l,i)=><text key={l.id} className={'river-name'+(l.steps.some(on)?'':' faint')} x={LEFT+col*(i+.5)} y={high+17} textAnchor="middle">{callName(l.head)}</text>)}</svg></div>
}
const chapterCount=n=>t(n===1?'{n} chapter':'{n} chapters',{n})
// One row for each grandparent: the face, whose family it is, what the story is about and how long it is.
function Families({db,lines,open}) {
  return <div className="families" role="group" aria-label={t('The four families')}>{lines.map(l=><button type="button" key={l.id} data-line={l.id} className={'go-row '+SIDE[l.at]} onClick={()=>open(l)}><Portrait p={l.head} size={48}/><span className="go-name"><b>{l.title}</b>{l.lead&&<small>{sentences(l.lead)[0]}</small>}<small className="much">{chapterCount(l.steps.length)}</small></span></button>)}</div>
}

const useOrder=()=>{const [o]=useSub('order');return [o||storedOrder(),keepOrder]}
const Turn=()=>{const [order,turn]=useOrder();return <Segments className="order" label={t('Order of the story')} options={Object.values(ORDERS)} active={ORDERS[order]} choose={x=>turn(Object.keys(ORDERS).find(k=>ORDERS[k]===x))}/>}
const seqOf=(line,order)=>order==='newest'?[...line.steps].reverse():line.steps
const Row=({s,on,close})=><button className="story-row" data-to={s.at} aria-current={on?'true':undefined} onClick={()=>{close?.();goStop(s.line,s.at)}}><span>{s.headline}</span><em>{s.year}</em></button>

// ---- The head of a chapter: whose ancestor, how sure, and where on the line.
export function ChapterHead({db,e}) {
  const h=headOf(db,e);if(!h) return null
  const {p,path}=h,text=relationAt(path,db)
  return <div className="chapter-head"><Sure s={sureAt(db,path,p)} label/><span className="whose">{text}</span></div>
}
// At the end of a chapter that is read by date: the family it belongs to.
export function OnItsLine({db,e}) {
  const at=stopOf(db,e.id)
  return at&&<button type="button" className="go-row go-slim off-paper on-line" onClick={()=>goStop(at.line.id,at.step.at)}><span className="go-name"><b>{t('Read the whole story of this family')}</b><small>{at.line.title}, {t('Chapter {n} of {all}',{n:at.step.n+1,all:at.line.steps.length}).toLowerCase()}</small></span></button>
}
// On a person's page: the chapters the person is in.
// The chapters of the lines that somebody is in.
export const storiesOf=(db,id)=>(linesOf(db)||[]).flatMap(l=>l.steps.filter(s=>s.e.people.includes(id)||s.p.id===id).map(s=>({...s,line:l.id})))
export function InStory({db,id}) {
  const list=storiesOf(db,id)
  return list.length?<section className="in-story"><h2 className="subheading">{t('In the story')}</h2><div className="in-story-list">{list.map(s=><Row key={s.at} s={s}/>)}</div></section>:null
}

// ---- The text of a chapter, in paragraphs that can be read on a phone, then its picture, people and sources.
function paragraphs(text) {
  const out=[];for(const part of text.split('\n')) {let now='';for(const s of sentences(part)) {now+=(now?' ':'')+s;if(now.length>230) {out.push(now);now=''}}if(now) {if(now.length<90&&out.length) out[out.length-1]+=' '+now;else out.push(now)}}
  return out
}
function Chapter({db,e,openPerson,openRecord}) {
  const people=who(db,e.people),records=e.records.map(id=>find(db.records,id)).filter(Boolean),image=records.find(r=>r.image),look=id=>find(db.people,id),en=untranslated('events',e,'story')?'en':undefined
  const runs=useMemo(()=>{const seen=new Set();return paragraphs(loc('events',e,'story')).map(x=>linkNames(db,x,people,seen))},[db,e,loc('events',e,'story')])
  return <>
    <div className="story-text" lang={en}>{runs.map((r,i)=><p key={i}><Named find={look} open={openPerson} runs={r}/></p>)}</div><Untranslated kind="events" item={e} field="story"/>
    {image&&<figure><button aria-label={pictureLabel(image)} onClick={()=>openPicture({record:image.id})}><Photo loading="lazy" decoding="async" alt={altOf(image)} src={image.image} fallback={<span className="paper">{loc('records',image,'title')}</span>}/><ReadMark r={image}/></button><figcaption>{loc('records',image,'title')}</figcaption></figure>}
    {(people.length>0||records.length>0)&&<Fold when label={t('People and sources')}>
      <div className="souls">{byStatus(people).map(p=><button key={p.id} data-p={p.id} onClick={()=>openPerson(p.id)}><Name as="span" p={p}/><small>{statusWord(standing(p))}</small></button>)}</div><Asks people={people}/>
      {records.map(r=><button key={r.id} className="link source" onClick={()=>openRecord(r.id)}><FileText aria-hidden="true"/><span>{loc('records',r,'title')}</span></button>)}
    </Fold>}
  </>
}
const ShowInTree=({p,path,showTree,showPlace})=><button className="in-tree" onClick={()=>path!=null?showPlace(p.id,path):showTree(p.id)}>{t('Show in tree')}</button>

// The stops of the line as dots, with a space between the branches. A tap opens the list.
function Track({seq,i,open}) {
  return <><button type="button" className="track" aria-haspopup="dialog" aria-label={t('Chapter {n} of {all}',{n:i+1,all:seq.length})+'. '+t('Show all chapters')} onClick={open}>{t('{n} of {all}',{n:i+1,all:seq.length})}<CaretDown aria-hidden="true"/></button>
    <span className="steps" aria-hidden="true">{seq.map((s,k)=><i key={s.at} className={(k===i?'here':k<i?'been':'')+(k&&s.strand!==seq[k-1].strand?' gap':'')}/>)}</span></>
}
function StopList({line,seq,now,phone,close}) {
  const list=useRef(null)
  useEffect(()=>{list.current.querySelector('[aria-current]')?.scrollIntoView({block:'center'})},[seq])
  return <Modal className={(phone?'phone-sheet ':'')+'jump-sheet stop-list'} label={line.title} close={close}><div className="line"><h2>{line.title}</h2><button className="link done" onClick={close}>{t('Close##sheet')}</button></div><Turn/>
    <div ref={list}>{seq.map((s,k)=><React.Fragment key={s.at}>{(!k||s.strand!==seq[k-1].strand)&&line.strands[s.strand]&&<h3>{line.strands[s.strand]}</h3>}<Row s={{...s,line:line.id}} on={s.at===now} close={close}/></React.Fragment>)}</div></Modal>
}

// One page of the story: a stop on a line, or a side track.
const Page=memo(function Page({db,lines,at,phone,lang,openPerson,openRecord,showTree,showPlace}) {
  const [order]=useOrder(),[list,setList]=useState(false),box=useRef(null),first=useRef(true),[lineId,chapter]=at.split('/')
  const tracks=useMemo(()=>sideTracks(db),[db,lang]),aside=lineId===TRACKS,line=aside?null:lines.find(l=>l.id===lineId),seq=aside?tracks.map(x=>({at:x.e.id,e:x.e,headline:loc('events',x.e,'title'),why:x.why,year:null})):seqOf(line,order)
  const i=Math.max(0,seq.findIndex(s=>s.at===chapter)),s=seq[i],back=order==='newest',go=(l,x)=>goStop(l,x.at)
  // The next stop: on this line, or else where the next line begins; after the last line the side tracks.
  const k=lines.indexOf(line),after=seq[i+1]?{line:lineId,s:seq[i+1]}:!aside&&lines[k+1]?{line:lines[k+1].id,s:seqOf(lines[k+1],order)[0],turn:lines[k+1].title}:!aside&&tracks.length?{line:TRACKS,s:{at:tracks[0].e.id,headline:loc('events',tracks[0].e,'title')},turn:t('Beside the lines')}:null
  const before=seq[i-1]
  const bridge=aside?'':after&&(!back&&s.bridge||(after.turn?'':wayTo(db,s,after.s)))
  useLayoutEffect(()=>{
    const b=box.current,was=first.current&&kept('Story lines');b.scrollTop=was&&was.last===at?was.y||0:0
    // Chrome moves the page a few pixels when the letters arrive, so the kept place is set once more then.
    if(b.scrollTop) {const y=b.scrollTop;document.fonts?.ready.then(()=>{if(b.isConnected&&Math.abs(b.scrollTop-y)<30) b.scrollTop=y})}
    if(!first.current) b.querySelector('h1').focus({preventScroll:true})
    first.current=false;keep('Story lines',{last:at,y:b.scrollTop})
  },[at])
  useEffect(()=>{let wait=0;const b=box.current,f=()=>{clearTimeout(wait);wait=setTimeout(()=>keep('Story lines',{last:at,y:b.scrollTop}),200)};b.addEventListener('scroll',f,{passive:true});return ()=>{clearTimeout(wait);b.removeEventListener('scroll',f)}},[at])
  useEffect(()=>{const f=e=>{if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open],.drawer,.viewer,.bk-reader')||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;if(e.key==='ArrowRight'&&after) go(after.line,after.s);else if(e.key==='ArrowLeft'&&before) go(lineId,before)};addEventListener('keydown',f);return ()=>removeEventListener('keydown',f)})
  const opens=!aside&&line.strands[s.strand]&&(!i||seq[i-1].strand!==s.strand)
  return <div className="scroll-area stop-area" ref={box}><article className="stop" data-stop-page={s.at}>
    <header className={'stop-bar '+(line?SIDE[line.at]:'')}><button className="link back" aria-label={t('Back to the story')} onClick={()=>setSub('Tale',null)}><CaretLeft aria-hidden="true"/></button><p>{aside?t('Beside the lines'):line.title}</p><Track {...{seq,i}} open={()=>setList(true)}/></header>
    {opens&&<p className="strand">{line.strands[s.strand]}</p>}
    {(s.year||s.place)&&<p className="when">{[s.year,s.place].filter(Boolean).join(', ')}</p>}
    <h1 tabIndex={-1}>{s.headline||loc('events',s.e,'title')}</h1>
    {!aside&&<ChapterHead {...{db,e:s.e}}/>}
    {s.why&&<p className="track-why">{s.why}</p>}
    <Chapter key={s.at} {...{db,e:s.e,openPerson,openRecord}}/>
    {!aside&&<ShowInTree {...{p:s.p,path:s.path,showTree,showPlace}}/>}
    
    <nav className="onward" aria-label={t('The way on')}>
      {bridge&&<p className="bridge">{bridge}</p>}
      {after&&<button className="next-stop" data-next={after.s.at} onClick={()=>go(after.line,after.s)}><small>{after.turn||t('Next chapter')}</small><span>{after.s.headline}</span><em>{after.s.year}</em></button>}
      {!after&&aside&&aboutStory(db).close&&<p className="bridge">{aboutStory(db).close}</p>}
      <div>{before&&<button className="link" data-before={before.at} onClick={()=>go(lineId,before)}>{t('Previous chapter')}</button>}<button className="link" onClick={()=>setSub('Tale',null)}>{t('Back to the story')}</button></div>
    </nav>
  </article>{list&&(aside?<StopList {...{line:{id:TRACKS,title:t('Beside the lines'),strands:[]},seq,now:s.at,phone}} close={()=>setList(false)}/>:<StopList {...{line,seq,now:s.at,phone}} close={()=>setList(false)}/>)}</div>
})
function Overview({db,shown:part,lines,side,modes}) {
  const [order]=useOrder(),shown=lines.filter(l=>side==='all'||l.at.startsWith(side)),last=kept('Story lines')?.last,[id,ch]=(last||'').split('/'),line=lines.find(l=>l.id===id),seq=line?seqOf(line,order):[],at=seq.findIndex(s=>s.at===ch),was=seq[at],tracks=sideTracks(db),{opening}=aboutStory(db),dated=chaptersOf(db,part,'oldest'),years=dated.map(yearAt).filter(Boolean)
  return <div className="scroll-area story-start"><div>
    <header>{modes}<h1 className="sr">{t('The four families')}</h1><p className="about">{t(shown.length===4?'Four families lead to {name}. Choose one and read it chapter by chapter.':'Choose a family and read it chapter by chapter.',{name:callName(find(db.people,db.root))})}</p></header>
    {was&&<button className="next-stop resume" onClick={()=>goStop(id,ch)}><small>{t('Read on where you were')}</small><span>{was.headline}</span><small>{line.title}, {t('Chapter {n} of {all}',{n:at+1,all:seq.length}).toLowerCase()}</small></button>}
    {shown.length>0&&<Families {...{db,lines:shown}} open={l=>goStop(l.id,seqOf(l,order)[0].at)}/>}
    <h2>{t('Other ways to read')}</h2>
    <div className="ways-in"><button className="go-row go-slim by-date" onClick={()=>setSub('Tale','date')}><span className="go-name"><b>{t('Everything by date')}</b><small>{chapterCount(dated.length)}{years.length>1&&t(' from {first} to {last}',{first:years[0],last:years.at(-1)})}</small></span></button>
      {tracks.length>0&&<button className="go-row go-slim beside-lines" onClick={()=>goStop(TRACKS,tracks[0].e.id)}><span className="go-name"><b>{t('Beside the lines')}</b><small>{chapterCount(tracks.length)}{' '+t('about more than one family')}</small></span></button>}
      {opening&&<Fold when label={t('How the story is told')}><p className="opening">{opening}</p></Fold>}</div>
  </div></div>
}
export function StoryLines({lines,tale,modes,...ctx}) {
  const [line,chapter]=(tale||'').split('/'),there=line===TRACKS?sideTracks(ctx.db).some(x=>x.e.id===chapter):lines.find(l=>l.id===line)?.steps.some(s=>s.at===chapter)
  if(line===OLDEST) return <Oldest {...ctx} {...{modes}} at={chapter}/>
  return there?<Page {...ctx} {...{lines}} at={tale}/>:<Overview {...ctx} {...{lines,modes}}/>
}
