// The focus view: one person with their nearest family at reading size. A tap on somebody puts them in the middle.
import React,{memo,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {outside,outsideWord} from './marriedin'
import {arc} from 'd3-shape'
import {CaretRight,SlidersHorizontal} from '@phosphor-icons/react'
import {find,lineage,standing,who,year} from './model'
import {Fold,Mark,Modal,Segments,Side} from './parts'
import {SetGroup,SetName} from './TreeSettings'
import {BookButton} from './BookButton'
import {kinWord,sharing,siblingCount,siblingKind,siblingLabel} from './Descendants'
import {Legend,LEVELS,Name} from './Status'
import {SidesBrief,WayBar} from './SureSides'
import {birthplace,Rings as Sign,sideClass,weddingOf} from './cards'
import {sideLine,sideOf} from './sides'
import {callName,kin,loc,named,place,shortName,showDate,t,whose} from './i18n'
import {FocusCard} from './FocusCard'
import {openPicture} from './pictures'
import {placeStatus,repeats,wayOf} from './repeats'
import {Several,Steps,TimesKey,hereText,placeText,severalText,weakPlace,whatAndWhy} from './Several'
import {Tally,TallySheet} from './Tally'
import {above,beyond,isAncestor,kindOf,nearest,pathOf,stepKind,stepOf} from './focusmodel'
import {VIEWS,focusAddress} from './route'
import {readerOf} from './reader'
import {GoRows,hasOldest} from './WhoAmI'
import './focuswords'
import './focus.css'

const low=s=>s&&s[0].toLowerCase()+s.slice(1)
const kinOf=path=>low(kin(path).replace(/^Your /,''))
// What the person in focus is to the starting person. Only what the links prove; far out it says the last step of the way.
const relationOf=(db,way)=>[relationTo(db,way),outside(db,way.at(-1))&&t('Not a blood relative')].filter(Boolean).join(' · ')
function relationTo(db,way) {
  const id=way.at(-1),root=callName(find(db.people,readerOf(db))),path=pathOf(db,way)
  if(id===readerOf(db)) return ''
  if(path?.length>6) return t('{n} generations before {name}',{n:path.length,name:root})
  const word=path?kin(path):kinWord(db,id)
  if(word) return t('{name}’s {kin}',{name:whose(root).replace(/’s$/,''),kin:low(word.replace(/^Your /,''))})
  const before=find(db.people,way.at(-2)),name=shortName(before),step=stepOf(db,before.id,id)
  if(step==='mate') return t(weddingOf(db,before,find(db.people,id))?'Married to {name}':'Has children with {name}',{name})
  const said=step==='sibling'?siblingLabel(db,before,find(db.people,id),callName(before)):t('{kin} of {name}',{kin:t('child##of'),name})
  return said[0].toUpperCase()+said.slice(1)
}

// Two rings where the archive has the wedding; a plain line where it only knows two people as the parents of the same children, as in the Stamtavla.
function Rings({db,a,b,open}) {
  const known=stepOf(db,a.id,b.id)&&nearest(db,a.id).unions.find(u=>u.p?.id===b.id)?.wedding,wedding=weddingOf(db,a,b)
  return <span className={'kin-rings'+(known?'':' unwed')}>
    <i className={kindOf(a)}/>
    {wedding?<button aria-haspopup="dialog" aria-label={t('The wedding of {a} and {b}',{a:shortName(a),b:shortName(b)})} onClick={()=>open([wedding,a,b])}><Sign/></button>:known&&<span><Sign/></span>}
    <i className={kindOf(b)}/>
  </span>
}
function Wedding({what:[e,a,b],db,close,openRecord}) {
  const records=(e.records||[]).map(id=>find(db.records,id)).filter(Boolean),story=loc('events',e,'story')
  return <Modal className="phone-sheet kin-wedding" label={t('The wedding')} close={close}>
    <div className="line"><h2>{t('The wedding')}</h2><button className="link done" onClick={close}>{t('Close##sheet')}</button></div>
    <p className="wed"><Name p={a} as="span"/><Sign/><Name p={b} as="span"/></p>
    <p>{[showDate(e.date)||t('Undated'),e.place&&place(e.place)].filter(Boolean).join(', ')}</p>
    {story&&<p className="told">{story}</p>}
    {records.length>0&&<><h3 className="subheading">{t('Sources')}</h3>{records.map(r=><button key={r.id} className="row" onClick={()=>{close();openRecord(r.id)}}><span>{loc('records',r,'title')}<small>{showDate(r.date)}</small></span></button>)}</>}
  </Modal>
}

// ---- Where in the whole tree: a half circle with six rings. Whoever stands further out than that is lit in the outermost one.
const HOLE=6,BAND=5,RINGS=6,ring=arc(),turn=Math.PI
export function wedge(path) {
  const d=path.length,step=turn/2**d,mid=-turn/2+(parseInt(path||'0',2)+.5)*step,wide=Math.max(step,.17)
  // Never wider than it can be seen, and never over the border to another side.
  const part=turn/2**Math.min(d,2),from=-turn/2+Math.floor((mid+turn/2)/part)*part,a=Math.min(Math.max(mid-wide/2,from),from+part-wide),r=HOLE+(Math.min(d,RINGS)-1)*BAND
  return {startAngle:a,endAngle:a+wide,innerRadius:r,outerRadius:r+BAND}
}
const QUARTERS=['a','b','c','d'].map((k,i)=>[k,ring({startAngle:-turn/2+i*turn/4,endAngle:-turn/2+(i+1)*turn/4,innerRadius:HOLE+BAND,outerRadius:HOLE+RINGS*BAND})])
const HALVES=[0,1].map(i=>ring({startAngle:-turn/2+i*turn/2,endAngle:(i-1)*turn/2+turn/2,innerRadius:HOLE,outerRadius:HOLE+BAND}))
// path = the person, or the nearest ancestor on the way when the person is not one (beside). more = the other places of somebody who stands in several.
function Locator({path,beside,more,side}) {
  return <svg className={'locator '+side} viewBox="-37 -37 74 44" aria-hidden="true" data-path={path}>
    {HALVES.map(d=><path key={d} d={d} className="side-n"/>)}{QUARTERS.map(([k,d])=><path key={k} d={d} className={'side-'+k}/>)}
    {Array.from({length:RINGS},(_,i)=><path key={i} className="ring" d={`M${-HOLE-i*BAND-BAND} 0A${HOLE+i*BAND+BAND} ${HOLE+i*BAND+BAND} 0 0 1 ${HOLE+i*BAND+BAND} 0`}/>)}
    {more.map(p=><path key={p} className="also" d={ring(wedge(p))}/>)}
    <circle r={HOLE-1.5} cy="0" className={path?'heart':beside?'heart lit beside':'heart lit'}/>
    {path&&<path className={beside?'lit beside':'lit'} d={ring(wedge(path))}/>}
  </svg>
}

// The way from the starting person. The last names are the ones that are seen.
function Trail({db,way,go,root}) {
  const list=useRef(null)
  // It begins with a whole name: the first one from which the rest has room. More to the left is shown by the fade.
  const [more,setMore]=useState(false)
  useLayoutEffect(()=>{
    const end=()=>{
      const l=list.current;if(!l) return
      l.style.paddingRight='';l.scrollLeft=0
      const over=l.scrollWidth-l.clientWidth,from=l.getBoundingClientRect().left,starts=[...l.children].map(x=>x.children[x.children.length>1?1:0].getBoundingClientRect().left-from),to=over>0?starts.find(x=>x>=over)??over:0
      if(to>over) l.style.paddingRight=Math.ceil(to-over)+8+'px'
      l.scrollLeft=to;setMore(to>0)
    }
    // The names can become wider a moment later, when their letters have come.
    const watch=new ResizeObserver(end);for(const x of list.current.children) watch.observe(x)
    end();addEventListener('resize',end);return ()=>{watch.disconnect();removeEventListener('resize',end)}
  },[way])
  const word={sibling:(a,b)=>t(siblingKind(db,a,b)),child:()=>t('child##of'),mate:(a,b)=>t(weddingOf(db,a,b)?'married to##way':'has children with##way')}
  return <nav className={'trail'+(way.length>1?'':' at-root')} aria-label={t('The way from {a} to {b}',{a:callName(root),b:shortName(find(db.people,way.at(-1)))})}>
    {way.length>1&&<button className="link" onClick={()=>go(readerOf(db))}>{t('To {name}',{name:callName(root)})}</button>}
    <ol ref={list} className={more?'fades':undefined} onScroll={e=>setMore(e.currentTarget.scrollLeft>2)}>{who(db,way).map((p,i,all)=>{
      const step=i?stepOf(db,all[i-1].id,p.id):null,last=i===way.length-1
      return <li key={p.id}>{i>0&&<CaretRight aria-hidden="true"/>}{word[step]&&<small>{word[step](all[i-1],p)}</small>}
        <Name p={p} href={focusAddress(p.id)} title={named(p)} aria-current={last?'true':undefined} onClick={e=>{if(e.metaKey||e.ctrlKey) return;e.preventDefault();go(p.id)}}>{callName(p)}</Name></li>
    })}</ol>
  </nav>
}

// Swipe or drag the row sideways. The person in focus, or the child on the way down, begins in the middle.
function Row({children,className,label}) {
  const box=useRef(null),drag=useRef(null),ignoreClick=useRef(false)
  useLayoutEffect(()=>{
    const b=box.current
    const middle=()=>{const x=b.querySelector('[data-middle]');b.scrollLeft=x?x.offsetLeft-(b.clientWidth-x.offsetWidth)/2:0}
    const measure=()=>b.toggleAttribute('data-scrollable',b.scrollWidth>b.clientWidth)
    const sizes=new ResizeObserver(measure)
    sizes.observe(b);sizes.observe(b.firstElementChild);measure()
    middle();addEventListener('resize',middle)
    return ()=>{sizes.disconnect();removeEventListener('resize',middle)}
  },[])
  function start(e){
    ignoreClick.current=false
    const b=e.currentTarget,rect=b.getBoundingClientRect(),scale=rect.width/b.offsetWidth
    if(e.pointerType!=='mouse'||e.button!==0||b.scrollWidth<=b.clientWidth||e.clientY>=rect.top+b.clientHeight*scale) return
    drag.current={id:e.pointerId,x:e.clientX,left:b.scrollLeft,scale,moved:false}
  }
  function move(e){
    const d=drag.current
    if(!d||d.id!==e.pointerId) return
    const offset=e.clientX-d.x,b=e.currentTarget
    if(!d.moved){
      if(Math.abs(offset)<6) return
      d.moved=true
      ignoreClick.current=true
      b.setPointerCapture(e.pointerId)
      b.setAttribute('data-dragging','')
    }
    b.scrollLeft=d.left-offset/d.scale
  }
  function end(e){
    if(drag.current?.id!==e.pointerId) return
    drag.current=null
    e.currentTarget.removeAttribute('data-dragging')
  }
  function click(e){
    if(!ignoreClick.current||e.detail===0) return
    ignoreClick.current=false
    e.preventDefault()
    e.stopPropagation()
  }
  return <div className={'kin-row '+className} data-row ref={box} role="group" aria-label={label}
    onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
    onPointerLeave={e=>{if(!drag.current?.moved) end(e)}} onClickCapture={click}
    onDragStart={e=>{if(drag.current) e.preventDefault()}}><div>{children}</div></div>
}
const Yoke=({pair,child})=><span className="yoke" aria-hidden="true">{pair[0]&&pair[1]&&<><i className={kindOf(pair[0])}/><i className={kindOf(pair[1])}/></>}<b className={stepKind(child,...pair)}/></span>

// The size of the letters the reader has chosen. The rules for narrow cards count in letters, and browsers do not work them out again when only the letters change, so the cards are then made anew.
function useLetters() {
  const ref=useRef(null),[size,setSize]=useState(0)
  useLayoutEffect(()=>{
    const read=()=>setSize(Math.round(ref.current.getBoundingClientRect().width)),watch=new ResizeObserver(read)
    read();watch.observe(ref.current)
    return ()=>watch.disconnect()
  },[])
  return [size,ref]
}
export const Focus=memo(function Focus({db,lang,phone,side,chooseSide,chooseView,id,way,go,openPerson,openRecord,openFan,trip,wayBack,edit}) {
  const page=useRef(null),before=useRef(id),[letters,probe]=useLetters(),[options,setOptions]=useState(false),[wedding,setWedding]=useState(null),[tally,setTally]=useState(null),[why,setWhy]=useState(false)
  const p=find(db.people,id),root=find(db.people,readerOf(db)),me=callName(p),near=nearest(db,id),direct=isAncestor(db,id),path=pathOf(db,way)
  // The movement says where the next person was: above, below or beside.
  const move=before.current===id?'':({parent:'to-up',child:'to-down',sibling:'to-side',mate:'to-side'})[stepOf(db,before.current,id)]||(isAncestor(db,before.current)&&way.includes(before.current)?'to-up':way.length===1?'to-down':'')
  const first=useRef(true)
  useLayoutEffect(()=>{
    page.current.scrollTop=0;before.current=id
    if(first.current){first.current=false;return}
    page.current.querySelector('h2').focus({preventScroll:true})
  },[id])
  // Which of the places a card stands for is known only when the way there is: for the parents and grandparents of an ancestor. Elsewhere the nearest place counts.
  const several=repeats(db,root.id),states=placeStatus(db,root.id),sureOf=q=>{const l=several.get(q.id);return l&&states.get(l.find(x=>path!=null&&x.startsWith(path)&&x!==path)||l[0])},toPlace=x=>go(id,{way:wayOf(db,x,root.id)})
  const card=(q,size,role,more={})=><FocusCard key={q.id} many={several.get(q.id)?.length||0} twice={several.has(q.id)?whatAndWhy(db,q.id,root.id):undefined} sure={sureOf(q)} {...{p:q,size,lang,s:standing(q),side:sideClass(db,q.id)}} role={role} {...more} outside={outsideWord(db,q.id)} go={()=>go(q.id,{via:more.via})}/>
  const of=(word,name=me)=>t('{kin} of {name}',{kin:word,name})
  const [father,mother]=['0','1'].map(b=>above(db,id,b)),up=x=>above(db,id,x)
  // A chip for somebody two or three steps up. via = who stands between.
  const chip=x=>{const q=up(x);return q&&card(q,'chip',of(kinOf(x)),{via:Array.from({length:x.length-1},(_,i)=>up(x.slice(0,i+1)).id)})}
  const deeper=x=>!phone&&(up(x+'0')||up(x+'1'))?<><div className="kin-pair" data-row>{chip(x+'0')}{chip(x+'1')}</div><Yoke pair={[up(x+'0'),up(x+'1')]} child={up(x)}/></>:null
  const half=b=>{const pair=[up(b+'0'),up(b+'1')];return pair[0]||pair[1]?<div className="kin-half"><div className="kin-pair" data-row={phone||undefined}>{['0','1'].map(x=>up(b+x)&&<div key={x} className="kin-stack">{deeper(b+x)}<div data-row={phone?undefined:''}>{chip(b+x)}</div></div>)}</div><Yoke pair={pair} child={up(b)}/></div>:<div className="kin-half"/>}
  // The booklet button lies beside the card's own button, over the corner of the portrait.
  const parent=(q,word)=>q?<div className="kin-seat">{card(q,'parent',of(t(word)))}<Tally p={q} n={beyond(db,q.id)} open={()=>setTally(q)}/><BookButton db={db} id={q.id}/></div>:direct&&(father||mother)?<p className="kin-unknown"><small>{t(word==='father'?'Father':'Mother')}</small>{t('Not known')}</p>:null
  const solo=!(father&&mother)&&!direct,stem=stepKind(p,father,mother),toRoot=q=>isAncestor(db,q.id)&&(direct||q.id===readerOf(db))?t('towards {name}',{name:callName(root)}):''
  const siblings=near.peers.filter(q=>q.id!==id),count=siblings.length
  // Somebody who stands in several places: the way back down goes through one child here, and through another in the next place.
  const here=several.has(id)&&path!=null?way.at(-2):null
  // The locator shows the nearest ancestor on the way when the person is not one.
  const last=way.findLastIndex((_,i)=>pathOf(db,way.slice(0,i+1))!=null),wedgePath=path??pathOf(db,way.slice(0,last+1))
  const routes=direct?lineage(db,root.id).nodes.filter(n=>n.p.id===id).map(n=>n.path):[],sideWord=sideOf(db,id)!==15&&sideLine(db,{people:[id]})

  // The arrow keys go to the nearest card in that direction. Home goes to the starting person.
  useEffect(()=>{
    const key=e=>{
      const at=document.activeElement,inside=page.current.contains(at)
      if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||!inside&&at!==document.body||document.querySelector('dialog[open],.drawer,.viewer,.reader')) return
      if(e.key==='Home'){e.preventDefault();go(readerOf(db));return}
      const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
      if(!step) return
      e.preventDefault()
      const rect=x=>{const r=x.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,top:r.top,bottom:r.bottom}},cards=[...page.current.querySelectorAll('.kin-card')],now=inside&&at.closest('.kin-card')||page.current.querySelector('.kin-card.k-focus')
      let next
      if(step[0]) {
        // Everybody at the same height is one row, also the two pairs of grandparents.
        const row=now.closest('.kin-row'),a=rect(now),same=row?[...row.querySelectorAll('.kin-card')]:cards.filter(c=>{const b=rect(c);return !c.closest('.kin-row')&&b.top<a.bottom&&b.bottom>a.top})
        next=same[same.indexOf(now)+step[0]]
      } else {
        const a=rect(now),there=cards.map(c=>[c,rect(c)]).filter(([,b])=>step[1]<0?b.bottom<=a.top+2:b.top>=a.bottom-2),edge=there.length&&(step[1]<0?Math.max(...there.map(([,b])=>b.bottom)):Math.min(...there.map(([,b])=>b.top)))
        const row=there.filter(([,b])=>Math.abs((step[1]<0?b.bottom:b.top)-edge)<30)
        next=row.sort((x,y)=>Math.abs(x[1].x-a.x)-Math.abs(y[1].x-a.x))[0]?.[0]
      }
      const goal=next&&(next.matches('button')?next:next.querySelector('.link'))
      goal?.focus({preventScroll:true});next?.scrollIntoView({block:'nearest',inline:'nearest'})
    }
    addEventListener('keydown',key)
    return ()=>removeEventListener('keydown',key)
  },[db,go])
  // Another side of the family in the side control goes to that parent or grandparent, as it picks the line in the Stamtavla.
  const sided=useRef(side)
  useEffect(()=>{if(sided.current===side) return;sided.current=side;const x=side==='all'?root:above(db,readerOf(db),side);if(x) go(x.id,{via:side.length===2?[above(db,readerOf(db),side[0]).id]:[]})},[side])

  const views=<Segments label={t('View')} options={VIEWS} active="Focus" choose={x=>{setOptions(false);if(x!=='Focus') chooseView(x)}}/>
  const locator=<button className="to-fan" onClick={()=>openFan(wedgePath)} aria-label={[sideWord,t('Show {name} in the fan chart',{name:me})].filter(Boolean).join('. ')}>
    {sideWord&&<span>{sideWord}</span>}<Locator path={wedgePath} beside={path==null} more={routes.filter(x=>x!==path)} side={sideClass(db,id)}/></button>
  return <div className="canvas focusing">
    <div className="line-head"><div className="head-title"><h1>{t('{name} family',{name:whose(me)})}</h1></div></div>
    <Trail {...{db,way,go,root}} key={lang}/>
    {trip?.id===id&&<WayBar {...{db,id,path:trip.path}} back={()=>wayBack(trip.path)}/>}
    <div className="kin-page" ref={page}>
      <i className="kin-probe" ref={probe} aria-hidden="true"/>
      <div className={'kin-all '+move} key={id+' '+letters}>
        {(father||mother)&&<>
          {(up('00')||up('01')||up('10')||up('11'))&&<div className={'kin-elders'+(solo?' solo':'')} role="group" aria-label={t('Earlier generations of {name}',{name:me})}>{(father||!solo)&&half('0')}{(mother||!solo)&&half('1')}</div>}
          <div className={'kin-parents'+(solo?' solo':'')} data-row role="group" aria-label={t('The parents of {name}',{name:me})}>
            {parent(father,'father')}
            {father&&mother?<span className="between"><Rings {...{db,a:father,b:mother}} open={setWedding}/><b className={stem} aria-hidden="true"/></span>:!solo&&<span className="between"/>}
            {parent(mother,'mother')}
          </div>
        </>}
        {!father&&!mother&&direct&&<p className="kin-unknown both">{t('The parents are not known')}</p>}
        <div className="kin-gap">{count>0&&<small>{siblingCount(db,siblings)}</small>}{(father||mother)&&<b className={stem+(father&&mother||solo?'':father?' from-0':' from-1')} aria-hidden="true"/>}</div>
        <Row className={'peers'+(count?' many':father||mother?'':' alone')} label={t(count?'{name} and brothers and sisters':'{name}',{name:me})}>
          {near.peers.map(q=>{
            const relation=siblingLabel(db,p,q,me)
            return q.id===id?<div className={'cell mid '+stem} data-middle key={q.id}>
            <FocusCard {...{p,lang,size:'focus',s:standing(p),side:sideClass(db,id)}} place={birthplace(db,p)} look={p.photo&&(()=>openPicture({person:id}))} tap={phone} relation={relationOf(db,way)} open={()=>openPerson(id)} many={several.get(id)?.length||0} sure={path!=null?states.get(path):undefined} places={several.has(id)&&<div className="kin-places" role="group" aria-label={placeText(several.get(id).length,states.get(path??several.get(id)[0]))}><button type="button" className="ask twice" aria-haspopup="dialog" onClick={()=>setWhy(true)}><i className="times-sample" aria-hidden="true">×{several.get(id).length}</i><span>{severalText(several.get(id).length)}</span></button>{path!=null&&<p className="kin-here" key={path}>{hereText(db,id,path,root.id)}{weakPlace(states.get(path))&&<small>{weakPlace(states.get(path))}</small>}</p>}<Steps paths={several.get(id)} at={path} go={toPlace}/></div>} slot={<BookButton db={db} id={id}/>}/>
          </div>:<div className={'cell '+stepKind(q,q,father,mother)} key={q.id}>{card(q,'small',relation,{relation,note:sharing(p,q,true),heir:direct?'':toRoot(q)})}</div>})}
        </Row>
        {near.unions.map((u,i)=><section className="kin-union" key={u.p?.id||'rest'} aria-label={u.p?t('{a} and {b}',{a:me,b:shortName(u.p)}):t('Children of {name}',{name:me})}>
          {u.p&&i===0&&<b className={'to-mate '+kindOf(p,u.p)} aria-hidden="true"/>}
          {u.p&&<div className="kin-mate" data-row><Rings {...{db,a:p,b:u.p}} open={setWedding}/>{card(u.p,'wide',t(u.wedding?'Married to {name}':'Has children with {name}',{name:me}).replace(/^./,x=>x.toLowerCase()),{note:weddingOf(db,p,u.p)&&year(u.wedding.date)?t('Married {year}',{year:year(u.wedding.date)}):''})}</div>}
          {u.kids.length>0&&<><div className="kin-gap"><small>{t(u.kids.length===1?'{n} child':'{n} children',{n:u.kids.length})}</small><b className={kindOf(p,u.p)} aria-hidden="true"/></div>
          <Row className={'kids'+(u.kids.length>1?' many':'')} label={t('Children of {name}',{name:u.p?t('{a} and {b}',{a:me,b:shortName(u.p)}):me})}>
            {u.kids.map(q=><div className={'cell '+stepKind(q,q,p,u.p)} data-middle={(here?q.id===here:toRoot(q))?'':undefined} key={q.id}>{card(q,'small',of(t('child##of')),{heir:!here||q.id===here?toRoot(q):''})}</div>)}
          </Row></>}
        </section>)}
      </div>
    </div>
    <div className={'tree-foot'+(phone?' bar':'')}>
      {phone?<div className="bar-row"><button className="quiet more-options" aria-haspopup="dialog" aria-expanded={options} onClick={()=>setOptions(true)}><SlidersHorizontal/>{t('More##tree')}</button><button className="quiet next-steps" aria-haspopup="dialog" onClick={()=>edit('steps')}>{t('Next steps')}</button>{locator}</div>:
      <><div className="desk">{views}<button className="link" aria-haspopup="dialog" onClick={()=>setOptions(true)}>{t('How sure it is')}</button><button className="link next-steps" aria-haspopup="dialog" onClick={()=>edit('steps')}>{t('Next steps')}</button></div>{locator}</>}
    </div>
    {options&&<Modal className="phone-sheet tree-options focus-options" label={phone?t('Tree settings'):t('How sure it is')} close={()=>setOptions(false)}>
      <div className="line"><h2>{phone?t('Tree settings'):t('How sure it is')}</h2><button className="link done" onClick={()=>setOptions(false)}>{t('Close##sheet')}</button></div>
      {(key=>phone?<>
        {hasOldest(db)&&<GoRows db={db} close={()=>setOptions(false)}/>}
        <SetGroup name={t('What the tree shows')}><Side {...{db,side}} choose={x=>{setOptions(false);chooseSide(x)}} all={t('Both sides')} inline name={t('Side of the family')}/></SetGroup>
        <SetGroup name={t('Understand the tree')}><Fold when label={<SetName name={t('How sure it is')} now={LEVELS.map(([s])=><Mark key={s} s={s}/>)}/>}>{key}</Fold></SetGroup></>:key)(<><SidesBrief db={db} root={readerOf(db)} before={()=>setOptions(false)}/><Legend db={db}/><TimesKey/></>)}
    </Modal>}
    {why&&several.has(id)&&<Modal className="phone-sheet kin-why" label={severalText(several.get(id).length)} close={()=>setWhy(false)}>
      <div className="line"><h2>{named(p)}</h2><button className="link done" onClick={()=>setWhy(false)}>{t('Close##sheet')}</button></div>
      <Several {...{db,id}} root={root.id} at={path} go={x=>{setWhy(false);toPlace(x)}} openPerson={x=>{setWhy(false);openPerson(x)}}/>
    </Modal>}
    {tally&&<TallySheet p={tally} n={beyond(db,tally.id)} close={()=>setTally(null)}/>}
    {wedding&&<Wedding {...{db,openRecord}} what={wedding} close={()=>setWedding(null)}/>}
  </div>
})
