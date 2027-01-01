// The booklet itself: cover, contents and pages. Wide windows show two pages and turn a leaf, narrow ones show one page that slides away.
// Only the open pages, their neighbours and the pages of a turn that is going on are in the document. bookbuild.js says what is in the booklet, bookpages.js where the pages end.
import React,{createContext,memo,useContext,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {CaretLeft,CaretRight,X} from '@phosphor-icons/react'
import {ListIcon} from './load'
import {Mark} from './parts'
import {Ask,LEVELS,Name,statusMeaning,statusWord} from './Status'
import {find,standing} from './model'
import {ReadMark,altOf,faceLabel,openPicture,pictureLabel} from './pictures'
import {getLang,showDate,t,useLang} from './i18n'
import {keepPlace} from './bookroute'
import {build} from './bookbuild'
import {learnShapes,paginate,shapeOf} from './bookpages'
import {Cover} from './BookCover'
import {PlayButton} from './BookButton'
import {Rivers} from './StoryLines'
import {linesOf} from './storyline'

const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
const letter=c=>/\p{L}/u.test(c||'')

// ---- One block. live = on a page (otherwise only drawn to be measured). from/to = the part of a paragraph that stands on this page.
const Db=createContext(null)
const HREF={r:'#record/',b:'#bok/'}
const Runs=({runs,from=0,to=Infinity})=>{
  const db=useContext(Db)
  const out=[],all=to<Infinity&&runs.map(x=>typeof x==='string'?x:x[0]).join('')
  let at=0
  runs.forEach((run,i)=>{
    const text=typeof run==='string'?run:run[0],a=Math.max(0,from-at),b=Math.min(text.length,to-at)
    at+=text.length
    if(b<=a) return
    // A word that is divided at the end of the page keeps its hyphen.
    const part=text.slice(a,b)+(all&&at>=to&&at-text.length<to&&to<all.length&&letter(all[to-1])&&letter(all[to])?'-':'')
    if(Array.isArray(run) && run[1]==='why') {
      out.push(<Ask key={i} className="bk-likelihood" s="probable" id={run[2]} evidence={run[3]} onSource={record=>openPicture({record})}>{part}</Ask>)
      return
    }
    out.push(typeof run==='string'?part:run[1]==='p'?<Name key={i} p={find(db.people,run[2])} data-p={run[2]} rest={a>0}>{part}</Name>:<a key={i} href={HREF[run[1]]+run[2]} {...{['data-'+run[1]]:run[2]}}>{part}</a>)
  })
  return out
}
// The name under a portrait, with the mark of the person.
const Under=({id,children})=>{const db=useContext(Db),p=id&&find(db.people,id);return p?<Name as="span" p={p}>{children}</Name>:children}
function Picture({b,w,h,live}) {
  const [bad,setBad]=useState(false),style={width:w,height:h}
  return !live?<span className="bk-image" style={style}/>:bad?<span className="bk-image paper" style={style}>{b.alt}</span>:<img className="bk-image" src={b.src} alt={b.r?b.long||b.alt:b.alt} style={style} decoding="sync" draggable="false" onError={()=>setBad(true)}/>
}
const Block=memo(function Block({b,live,from=0,to,mt=0,scale=1,page}) {
  const db=useContext(Db)
  const style=mt?{marginTop:mt}:undefined,rest=from>0,runs=b.runs&&<Runs runs={b.runs} from={from} to={to}/>
  if(b.k==='h') return <h2 className="bk-h" style={style} data-chapter={b.ch}>{runs}</h2>
  if(b.k==='h3') return <h3 className="bk-h3" style={style}>{runs}</h3>
  if(b.k==='name') return <h2 className="bk-name" style={style}>{runs}</h2>
  if(b.evidence) return <p className="bk-meta" style={style}><Ask s={b.mark} id={b.status} evidence={b.evidence} onSource={record=>openPicture({record})}/></p>
  if(b.k==='meta'||b.k==='under') return <p className={'bk-'+b.k} style={style}>{b.mark&&<Ask bare s={b.mark}/>}{runs}</p>
  if(b.k==='p'||b.k==='quote') return <p className={'bk-text'+(b.k==='quote'?' bk-quote':'')+(b.note?' bk-note':'')+(b.indent&&!rest?' indent':'')} lang={b.lang} style={style}>{runs}</p>
  if(b.k==='rivers') return <div className="bk-rivers" style={{...style,height:b.h}}><Rivers db={db} lines={linesOf(db)} lit={b.lit} high={230}/></div>
  if(b.k==='bridge') return <p className="bk-text bk-bridge" style={style}>{runs}</p>
  if(b.k==='row') return <div className={'bk-row'+(b.runs.filter(Array.isArray).length===1?' one':'')} style={style}>{b.mark&&<Mark s={b.mark}/>}<span><span>{runs}{b.word&&<em>{', '+b.word}</em>}</span>{b.small&&<small>{b.small}</small>}</span></div>
  if(b.k==='toc') return <a className="bk-toc" href="#" data-ch={b.ch} style={style}><span>{b.mark&&<Mark s={b.mark} label={statusWord(b.mark)}/>}{b.title}</span><span className="bk-page-no">{page}</span></a>
  if(b.k==='today') return <div className="bk-today" style={style}><b>{b.name}</b><small>{b.mark&&<Ask bare s={b.mark}/>}{b.small}</small></div>
  if(b.k==='faces') return <div className="bk-faces" style={style}>{b.list.map(f=><div key={f.p}><button data-face={f.p} aria-label={faceLabel(find(db.people,f.p))}>{live?<img src={f.src} alt="" decoding="sync" draggable="false"/>:<span className="bk-image"/>}</button><button data-p={f.p}><Under id={f.p}>{f.cap}</Under></button>{live&&f.play&&<PlayButton id={f.p} name={f.play}/>}</div>)}</div>
  const rec=b.r&&find(db.records,b.r),data=b.r?{'data-pic':b.r,'aria-label':[pictureLabel(rec),showDate(rec.date)].filter(Boolean).join(' · ')}:{'data-face':b.p,'aria-label':b.p&&faceLabel(find(db.people,b.p))+', '+statusWord(standing(find(db.people,b.p)))},picture=<Picture b={rec?{...b,long:altOf(rec)}:b} w={b.w*scale} h={b.h*scale} live={live}/>
  return <figure className={'bk-fig'+(b.face?' face-fig':'')} style={style}>{b.r||b.p?<button {...data}><span className="bk-shot" style={{width:b.w*scale}}>{picture}<ReadMark r={rec}/></span>{b.cap&&<figcaption><Under id={b.p}>{b.cap}</Under></figcaption>}</button>:<>{picture}{b.cap&&<figcaption>{b.cap}</figcaption>}</>}{live&&b.play&&<span className="bk-play-place" style={{left:`calc(50% + ${b.w*scale/2}px)`,top:b.h*scale}}><PlayButton id={b.p} name={b.play}/></span>}</figure>
})

// The parts of the booklet in order: cover, title, contents and chapters. Pictures get their size here.
function compose(book,W,H) {
  const dress=b=>{
    if(b.k!=='fig') return b
    const shape=shapeOf(b),h=Math.min(W/shape,H*b.max),w=Math.min(W,h*shape)
    return {...b,w:Math.round(w),h:Math.round(w/shape)}
  }
  const indent=(b,i,a)=>b.k==='p'&&!b.note&&!b.item&&a[i-1]?.k==='p'&&!a[i-1].note?{...b,indent:true}:b
  // The drawing never takes more than half of a low page.
  const toc=[...(book.covers||[]).map(b=>b.k==='rivers'?{...b,h:Math.round(Math.min(W*.7,H*.5,300))}:b),{k:'name',runs:[t('Contents')],toc:true},...book.intro?[{k:'p',runs:[book.intro],note:true}]:[]]
  const chapters=book.chapters.map((c,ci)=>({key:c.key,title:c.title,mark:c.mark,weak:c.weak,fresh:!book.flow||ci===0,blocks:[...c.head==='after'?[]:[{k:'h',runs:[c.title],ch:c.key}],...c.blocks.map(dress).map(indent)]}))
  return [...book.front?[{key:'titel',title:book.title,fresh:true,center:true,blocks:book.front.map(dress)}]:[],
    {key:'innehall',title:t('Contents'),fresh:true,blocks:[...toc,...chapters.map(c=>({k:'toc',ch:c.key,title:c.title,mark:c.mark}))]},
    // What the marks mean, on the page after the contents.
    {key:'markeringar',title:t('How sure it is'),fresh:true,blocks:[{k:'h',runs:[t('How sure it is')],ch:'markeringar'},...LEVELS.map(([s])=>({k:'row',runs:[statusWord(s)],mark:s,key:s,small:statusMeaning(s)}))]},...chapters]
}
const Measure=({sections,box,done})=>{
  const ref=useRef(null)
  useLayoutEffect(()=>{
    const [probe,...parts]=ref.current.children
    done(paginate(sections,parts.map(x=>[...x.children]),probe.getBoundingClientRect().height,box.H))
  },[])
  return <div className="bk-measure" aria-hidden="true" inert ref={ref} style={{width:box.W,'--bk-text':box.text+'px','--bk-row':box.L+'px'}}><p className="bk-text">x</p>{sections.map(s=><div key={s.key}>{s.blocks.map((b,i)=><Block key={i} b={b} page={99}/>)}</div>)}</div>
}

// How large a page is in this window. H is a whole number of lines, so that the last line of a full page always stands at the same height.
function boxOf(w,h) {
  const rem=parseFloat(getComputedStyle(document.documentElement).fontSize)/16,wide=w>=900&&h>=560,low=h<500
  // The size the reader has chosen on the phone counts, but the text is never smaller than 16 px.
  const text=Math.max(16,(wide?18:17)*rem),L=Math.round(text*1.57)
  if(wide) {
    const height=Math.min(h-136,800),width=Math.floor(Math.min((w-176)/2,height*.72,560)),pad=[Math.round(height*.075),Math.round(width*.12)]
    return {wide,w:width,h:height,W:width-2*pad[1],H:Math.floor((height-2*pad[0]-24)/L)*L,pad,L,text}
  }
  const width=Math.min(w,620),height=h-(low?88:108),pad=[low?20:Math.max(20,Math.round(height*.045)),w<350?18:Math.max(24,Math.round(width*.07))]
  return {wide,w:width,h:height,W:width-2*pad[1],H:Math.floor((height-2*pad[0]-(low?14:26))/L)*L,pad,L,text}
}
// Where a page begins, as it stands in the address: the chapter and the place in it. And back.
const anchorOf=(result,sections,i)=>i<1||!result?null:{key:sections[result.pages[i-1].start.ci].key,n:Math.round(result.pages[i-1].start.pos*100)/100}
function locate(result,sections,at) {
  if(!at) return 0
  const ci=sections.findIndex(s=>s.key===at.key)
  if(ci<0) return 0
  let page=result.starts[ci]
  result.pages.forEach((p,i)=>{if(p.start.ci===ci&&p.start.pos<=at.n+.001&&at.n>0) page=Math.max(page,i)})
  return page+1
}

const Page=memo(function Page({book,sections,page,i,z,box,starts,role,hidden}) {
  const sv=getLang()==='sv'
  const {wide,pad}=box,no=page?.start?numberOf(i):0
  return <div className={'bk-page '+role+(wide?i%2?' left':' right':'')+(page==='cover'?' is-cover':'')+(page?.center?' center':'')} data-page={i} style={{width:box.w,height:box.h,padding:page==='cover'?0:`${pad[0]}px ${pad[1]}px`,...wide?{[i%2?'left':'right']:0}:{zIndex:z}}} inert={hidden} role="group" aria-label={page==='cover'?t('Cover'):t('Page')+' '+no}>
    {page==='cover'?<Cover {...{title:book.title,sub:book.sub,pattern:book.pattern,colour:book.colour}}/>:page&&<>
      {page.continuedFrom && <span className="bk-continuation bk-resume" style={{left:pad[1],top:(pad[0]-16)/2}}>
        {sv?'Fortsättning från sidan ':'Continued from page '}{numberOf(page.continuedFrom)}
      </span>}
      <div className="bk-body" style={{height:box.H}}>{page.items.map(x=>{const b=sections[x.ci].blocks[x.bi];return <Block key={x.ci+'.'+x.bi} b={b} live from={x.from} to={x.to} mt={x.mt} scale={x.scale} page={b.k==='toc'?numberOf(starts[sections.findIndex(s=>s.key===b.ch)]+1):undefined}/>})}</div>
      {page.continuesOn && <span className="bk-continuation bk-continues" style={{right:pad[1]}}>
        {page.continuesOn===i+1 ? (sv?'Fortsätter':'Continues') : (sv?'Fortsätter på s. ':'Continues on p. ')+numberOf(page.continuesOn)} <span aria-hidden="true">→</span>
      </span>}
      {no>0&&<span className="bk-no">{no}</span>}</>}
    {wide&&page!=='cover'&&<i className="bk-fold"/>}
  </div>
})
// The cover and the page after it have no number, so that right-hand pages are odd as in a printed book.
const numberOf=i=>i-1

export function BookReader({db,book:open,openBook,close,openPerson,openRecord,closeOver,children}) {
  const lang=useLang(),book=useMemo(()=>build(db,open.id),[db,open.id,lang]),over=React.Children.toArray(children).length>0
  const dialog=useRef(null),area=useRef(null),forward=useRef(null),anchor=useRef(open.at)
  const [box,setBox]=useState(()=>boxOf(innerWidth,innerHeight))
  const [laid,setLaid]=useState(null),[task,setTask]=useState(null)
  const [at,setAt]=useState(0),[turn,setTurn]=useState(null),[hint,setHint]=useState(null)
  const current=useRef(open.id)

  const inner=d=>{const s=getComputedStyle(d),n=k=>parseFloat(s[k])||0;return boxOf(d.clientWidth-n('paddingLeft')-n('paddingRight'),d.clientHeight-n('paddingTop')-n('paddingBottom'))}
  const fit=()=>setBox(b=>{const n=inner(dialog.current);return JSON.stringify(n)===JSON.stringify(b)?b:n})
  useLayoutEffect(()=>{const d=dialog.current;d.showModal();fit();forward.current?.focus({preventScroll:true});return ()=>d.close()},[])
  useEffect(()=>{
    let wait
    const f=()=>{clearTimeout(wait);wait=setTimeout(fit,120)}
    const o=new ResizeObserver(f);o.observe(dialog.current)
    return ()=>{clearTimeout(wait);o.disconnect()}
  },[])
  // Another booklet from inside this one, or the browser's back and forward buttons.
  useLayoutEffect(()=>{if(current.current!==open.id){current.current=open.id;setLaid(null);setAt(0);setTurn(null)}
    // Another place in the same booklet.
    else if(laid&&open.at!==anchor.current){setTurn(null);setAt(locate(laid,laid.sections,open.at))}
    anchor.current=open.at},[open])
  // First the cover, then the pages: fonts and the shapes of the pictures, one drawing out of sight, and the page ends.
  useEffect(()=>{
    if(!book) return
    let on=true
    const blocks=[...book.front||[],...book.chapters.flatMap(c=>c.blocks)]
    ;(async()=>{
      // A typeface that is stuck on its way does not keep the reader waiting; the pages are laid out again if it comes later.
      const font=x=>document.fonts?.load(x).catch(()=>{}),fonts=Promise.all([font('420 18px Source'),font('italic 420 18px Source')]).then(()=>true)
      const lay=()=>{if(on) setTask({book,box,lang,sections:compose(book,box.W,box.H)})}
      const [,ready]=await Promise.all([learnShapes(blocks),Promise.race([fonts,new Promise(r=>setTimeout(r,2500))])])
      await new Promise(r=>setTimeout(r,0))
      lay();if(!ready) fonts.then(lay)
    })()
    return ()=>{on=false}
  },[book,box])
  const measured=result=>{setLaid({...task,...result});setTurn(null);setAt(locate(result,task.sections,anchor.current));setTask(null)}

  // While a new layout is on its way (the window was turned), the old pages stay.
  const L=laid&&laid.book===book?laid:null,shape=L?L.box:box,wide=shape.wide
  const pages=useMemo(()=>{const p=['cover',...L?L.pages:[null,null]];if(wide&&p.length%2===0) p.push({items:[]});return p},[L,wide])
  const spread=i=>wide?Math.ceil(i/2):i,first=s=>wide?Math.max(0,2*s-1):s,s=spread(at),end=wide?(pages.length-1)/2:pages.length-1
  function go(to,quick) {
    const b=Math.max(0,Math.min(end,spread(to)))
    if(!L||b===s) return
    setTurn(still()?null:{from:s,to:b,quick});setAt(first(b))
    // On an open spread the address names the chapter that was asked for, also when it begins on the right-hand page.
    anchor.current=anchorOf(L,L.sections,to>first(b)&&to<pages.length&&spread(to)===b?to:first(b))
    keepPlace(open.id,anchor.current)
  }
  useEffect(()=>{if(!turn) return;const wait=setTimeout(()=>setTurn(null),turn.quick?430:760);return ()=>clearTimeout(wait)},[turn])
  const step=n=>go(first(s+n),!!turn)
  const jump=key=>{const i=L?.sections.findIndex(x=>x.key===key);if(i>=0) go(L.starts[i]+1)}
  const tell=e=>{
    const el=e.target.closest('[data-p],[data-r],[data-b],[data-ch],[data-pic],[data-face]')
    if(!el) return false
    e.preventDefault()
    const {p,r,b,ch,pic,face}=el.dataset
    if(pic) openPicture({record:pic})
    else if(face) openPicture({person:face,strict:true})
    else if(ch) jump(ch)
    else if(p) openPerson(p)
    else if(r) openRecord(r)
    else {const [id,key]=b.split('/');openBook(id,key&&{key,n:0})}
    return true
  }

  // Fingers: the page follows a sideways drag. A tap on the left or right third of a phone turns the page.
  const drag=useRef(null)
  const sheet=i=>area.current.querySelector(`[data-page="${i}"]`)
  function down(e) {if(e.pointerType==='mouse'&&!wide||e.pointerType!=='mouse') drag.current={x:e.clientX,y:e.clientY,t:e.timeStamp,id:e.pointerId}}
  function move(e) {
    const d=drag.current
    if(!d||d.id!==e.pointerId||e.pointerType==='mouse') return
    const dx=e.clientX-d.x,dy=e.clientY-d.y
    if(!d.on) {if(Math.abs(dx)<9&&Math.abs(dy)<9) return;if(Math.abs(dy)>Math.abs(dx)||visualViewport?.scale>1.05){drag.current=null;return}d.on=true;setTurn(null);area.current.setPointerCapture?.(e.pointerId)}
    d.dx=dx
    if(wide||still()) return
    const el=dx<0?at<end&&sheet(at):at>0&&sheet(at-1),other=dx<0?at>0&&sheet(at-1):sheet(at)
    if(other) other.style.transform=''
    if(el){el.style.transition='none';el.style.transform=dx<0?`translateX(${dx}px)`:`translateX(calc(-50vw - 50% - 24px + ${dx}px))`}
  }
  function up(e) {
    const d=drag.current;drag.current=null
    if(!d?.on) return
    const speed=Math.abs(d.dx)/Math.max(1,e.timeStamp-d.t),far=e.type==='pointerup'&&(Math.abs(d.dx)>box.w*.28||speed>.35&&Math.abs(d.dx)>24)
    dragged.current=performance.now()
    for(const i of [at-1,at]) {const el=sheet(i);if(el&&el.style.transform){el.getBoundingClientRect();el.style.transition='';el.style.transform=''}}
    if(far) step(d.dx<0?1:-1)
  }
  const dragged=useRef(0)
  function click(e) {
    if(performance.now()-dragged.current<350){e.preventDefault();return}
    if(e.target.closest('.book-play')||tell(e)||e.target.closest('button,a')||getSelection()?.toString()) return
    if(e.target.closest('.is-cover')) return step(1)
    if(wide) return
    const x=e.clientX/dialog.current.clientWidth
    if(x<1/3) step(-1)
    else if(x>2/3) step(1)
  }
  function key(e) {
    const inside=e.target.closest('dialog')===dialog.current,panel=e.target.closest('.drawer')
    if(!inside) return
    if(e.key==='Escape') {e.preventDefault();e.stopPropagation();if(over) closeOver();else close();return}
    if(e.key==='Tab') {
      const list=[...dialog.current.querySelectorAll('button:not(:disabled),a[href],summary,input,[tabindex="0"]')].filter(el=>!el.closest('[inert]')&&el.getClientRects().length&&el.closest('dialog')===dialog.current)
      const a=list[0],z=list.at(-1)
      if(e.target===(e.shiftKey?a:z)){e.preventDefault();(e.shiftKey?z:a)?.focus()}
      return
    }
    if(panel||e.altKey||e.ctrlKey||e.metaKey) return
    const n={ArrowRight:1,ArrowLeft:-1,PageDown:1,PageUp:-1}[e.key]
    if(n) {e.preventDefault();step(n)}
    else if(e.key==='Home') {e.preventDefault();go(0)}
    else if(e.key==='End') {e.preventDefault();go(pages.length-1)}
  }
  // A person's page beside the booklet (on a computer) takes the focus, and gives it back.
  const giver=useRef(null)
  useEffect(()=>{
    if(over) {if(!giver.current) giver.current=document.activeElement;const b=dialog.current.querySelector('.drawer button');if(b&&!b.closest('dialog.cover')) b.focus()}
    else if(giver.current) {const el=giver.current;giver.current=null;(el.isConnected?el:forward.current)?.focus({preventScroll:true})}
  },[over])

  // A link that had the focus goes away with its page. The arrow takes over, so that the keyboard still turns pages.
  useEffect(()=>{const el=document.activeElement;if(!over&&(el===document.body||el===dialog.current||el?.closest('.bk-page[inert]')||!el?.closest('dialog'))) forward.current?.focus({preventScroll:true})},[at,L])

  // ---- The pages that are in the document
  const near=new Set()
  if(wide) for(const x of turn?[s,turn.from,turn.to]:[s-1,s,s+1]) for(const i of [2*x-1,2*x]) near.add(i)
  else for(const i of [at-1,at,at+1,...turn?[turn.from,turn.to]:[]]) near.add(i)
  const role=i=>{
    if(!wide) return i<at?'gone':i===at?turn&&turn.from-1>at?'on enter':'on':'next'
    const left=i%2===1
    if(!turn) return i===2*s-1||i===2*s?'on':'away'
    const ahead=turn.to>turn.from,lo=ahead?turn.from:turn.to,hi=ahead?turn.to:turn.from
    if(left) return i===2*hi-1?'flip back '+(ahead?'ahead':'home'):i===2*lo-1?'on under-left':'away'
    return i===2*lo?'flip front '+(ahead?'ahead':'home'):i===2*hi?'on under-right':'away'
  }
  const shownPages=wide?[2*s-1,2*s].filter(i=>i>=0):[at]
  // The chapter that is being read: the last one that has begun on the open pages.
  const chapterAt=i=>L?L.sections[Math.max(0,L.starts.findLastIndex(x=>x+1<=i))]:null
  // total = the last page with something on it; a blank page at the end of the book is not counted.
  const total=L?L.pages.length:1,chapter=at===0?null:chapterAt(Math.max(...shownPages.filter(i=>i<pages.length)))
  const ticks=L?L.sections.map((x,i)=>({key:x.key,title:x.title,weak:x.weak,x:(L.starts[i]+1)/total})).filter(x=>!['titel','markeringar'].includes(x.key)):[]
  const say=!L?'':at===0?t('Cover'):[wide&&s>1&&2*s<=total?t('Pages {a} and {b} of {all}',{a:numberOf(2*s-1),b:numberOf(2*s),all:numberOf(total)}):numberOf(Math.min(at,total))>0&&t('Page {n} of {all}',{n:numberOf(Math.min(at,total)),all:numberOf(total)}),chapter?.title].filter(Boolean).join('. ')
  const nearest=e=>{const r=e.currentTarget.getBoundingClientRect(),x=(e.clientX-r.left-10)/(r.width-20);return ticks.reduce((a,b)=>Math.abs(b.x-x)<Math.abs(a.x-x)?b:a,{x:0,key:null,title:t('Cover')})}
  const marker=at===0?0:(wide?Math.min(2*s,total):at)/total

  return <Db.Provider value={db}><dialog ref={dialog} className={'bk-reader'+(wide?' bk-wide':' bk-single')} aria-label={book?t('Booklet')+': '+book.title:t('Booklet')} onKeyDown={key} style={{'--bk-text':(L?.box||box).text+'px','--bk-row':(L?.box||box).L+'px'}} onCancel={e=>{e.preventDefault();if(e.target===dialog.current)close()}} lang={getLang()}>
    <div className="bk-top">
      <button className="round" aria-label={t('Go to the contents')} title={t('Contents')} onClick={()=>jump('innehall')} disabled={!L}><ListIcon/></button>
      <span className="bk-running">{at>0&&book?.title}</span>
      <button className="round" aria-label={t('Close the booklet')} title={t('Close##sheet')} onClick={close}><X/></button>
    </div>
    {!book?<div className="bk-missing"><p>{t('This booklet is not in the archive.')}</p><button className="button" onClick={close}>{t('Back to the archive')}</button></div>:<>
    <div ref={area} className={'bk-stage'+(turn?.quick?' quick':'')+(at===0&&!(turn&&!wide)?' closed':'')+(L?'':' waiting')} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={click}>
      <div className="bk-book" style={{width:wide?shape.w*2:shape.w,height:shape.h}}>
        {[...near].filter(i=>i>=0&&i<pages.length&&(L||i===0&&!anchor.current)).sort((a,b)=>a-b).map(i=><Page key={i} {...{book,i,z:pages.length-i,sections:L?.sections,page:pages[i],box:shape,starts:L?.starts}} role={role(i)} hidden={!shownPages.includes(i)}/>)}
        {!L&&anchor.current&&<div className="bk-page on" style={{width:shape.w,height:shape.h,right:0}}/>}
      </div>
    </div>
    <div className="bk-foot">
      <button className="round bk-back" aria-label={t('Previous page')} aria-disabled={!L||s===0} onClick={()=>step(-1)}><CaretLeft/></button>
      <div className="bk-line" role="slider" tabIndex={0} aria-label={t('Place in the booklet')} aria-valuemin={0} aria-valuemax={Math.max(1,total)} aria-valuenow={Math.min(at,total)} aria-valuetext={say}
        onClick={e=>{if(!L)return;const x=nearest(e);x.key?jump(x.key):go(0)}} onPointerMove={e=>e.pointerType==='mouse'&&L&&setHint(nearest(e))} onPointerLeave={()=>setHint(null)}>
        <span className="bk-track">{ticks.map(x=><i key={x.key} className={(chapter?.key===x.key?'now':'')+(x.weak?' weak':'')} style={{left:x.x*100+'%'}}/>)}<b style={{left:marker*100+'%'}}/>{hint&&<em style={{left:hint.x*100+'%'}} className={hint.x<.2?'start':hint.x>.8?'end':''}>{hint.title}</em>}</span>
      </div>
      <button ref={forward} className="round bk-next" aria-label={t('Next page')} aria-disabled={!!L&&s>=end} onClick={()=>step(1)}><CaretRight/></button>
    </div>
    <span className="sr" role="status">{say}</span>
    {task&&<Measure key={task.book.id+task.lang+task.box.W+'x'+task.box.H} sections={task.sections} box={task.box} done={measured}/>}
    </>}
    {children}
  </dialog></Db.Provider>
}
