// The guide for a first visit: a card in steps, over the page itself. The page is shaded and the thing a step is about stays light. The card has one place and one height, so nothing in it moves from step to step.
// App owns which view is shown (show) and opens the guide; this file knows the steps, what each points at, and whether the guide has been seen.
import React,{useEffect,useId,useLayoutEffect,useRef,useState} from 'react'
import {Modal} from './parts'
import {getLang} from './i18n'
import {LABELS,STEPS} from './guidetexts'
import './guide.css'

// Kept beside the data under a key without a version, so a new version of the archive does not bring the guide back.
const KEY='open-family-archive-guide'
const seen=()=>{try{localStorage.setItem(KEY,'seen')}catch{/* storage is blocked */}}
// Not for a browser that is driven by a program (the tests, a script that takes pictures), and not where nothing can be remembered: there it would come back at every visit.
export function firstVisit() {
  if(navigator.webdriver) return false
  try{if(localStorage.getItem(KEY)) return false;localStorage.setItem(KEY+'-try','1');localStorage.removeItem(KEY+'-try');return true}catch{return false}
}

const say=(x,vars={})=>(x[getLang()]||x.sv).replace(/\{(\w+)\}/g,(all,k)=>vars[k]??all)
const VIEW={'Släktträd':'Tree','Källor':'Artifacts','Tidslinje':'Timeline','Karta':'Places','Berättelse':'Summary','Kul fakta':'Fun facts'}
const nav=(...n)=>n.map(i=>`.nav button:nth-child(${i})`).join()
// What each step points at. The first one that is on the screen counts; several in one are framed together. On a phone the forms of the tree and the key lie under "Mer".
const SPOTS={
  what:()=>['.nav'],
  next:()=>['.next-steps','.wordmark'],
  tree:phone=>phone?['.more-options']:['.tree-controls>.pop-anchor,.tree-controls>.to-whole','.desk .segments'],
  sure:phone=>phone?['.more-options']:['.legend-line','.desk .link:not(.next-steps)'],
  sources:()=>[nav(2)],
  when:()=>[nav(3,4)],
  story:()=>[nav(5,6)],
  search:()=>['.tools .side,.tools .search'],
}
function around(list) {
  for(const s of list) {
    const all=[...document.querySelectorAll(s)].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height)
    if(all.length) {const x=Math.min(...all.map(r=>r.left)),y=Math.min(...all.map(r=>r.top));return [x,y,Math.max(...all.map(r=>r.right))-x,Math.max(...all.map(r=>r.bottom))-y].map(Math.round)}
  }
  return null
}

let stepBack=()=>false
// The browser's back button goes a step back in an open guide and never closes it. Says whether there was a guide.
export const guideBack=()=>stepBack()
export const GuideEntry=({open})=><div className="guide-entry"><button onClick={open}>{say(LABELS.menu)}</button></div>

// focusing: the tree is in the focus view. On a computer its controls are others than under the other forms: words = focus where the editor has written it, and who you are is said as on a phone.
export function Guide({db,phone,focusing,show,close}) {
  const [steps]=useState(()=>db.fromFile?STEPS.filter(s=>s.id!=='what'):STEPS)
  const [at,setAt]=useState(0),[spot,setSpot]=useState(null),step=steps[at],last=at===steps.length-1,id=useId(),card=useRef(null),head=useRef(null),next=useRef(null)
  const words=s=>say(db.reader&&s.chosen?s.chosen:phone&&s.phone||focusing&&s.focus||s.text)
  const end=()=>{seen();close()}
  // A step about the whole site stays on the view the step before it showed; the first one on the reader's own.
  const go=n=>{
    if(n<0) return
    if(n>=steps.length) return end()
    show(VIEW[steps.slice(0,n+1).findLast(s=>s.view)?.view]);setAt(n)
  }
  useEffect(()=>{stepBack=()=>{go(at-1);return true};return ()=>{stepBack=()=>false}})
  // The focus goes in as the guide opens, and to the main menu as it closes: that is where the guide was opened, and where it is found again.
  useLayoutEffect(()=>{
    head.current.focus({preventScroll:true})
    return ()=>{requestAnimationFrame(()=>document.querySelector('.wordmark')?.focus({preventScroll:true}))}
  },[])
  // Safari does not give the focus to a button that is tapped, and the first step has no way back.
  useEffect(()=>{const a=document.activeElement;if(!card.current.contains(a)) head.current.focus({preventScroll:true});else if(at===0&&a.matches('.guide-back')) next.current.focus({preventScroll:true})},[at])
  // A view may be a moment in coming, and a phone can be turned, so the place is read again and again while the guide is open.
  useLayoutEffect(()=>{
    const look=()=>{const now=around(SPOTS[step.id]?.(phone,!!db.reader)||[]);setSpot(old=>String(old)===String(now)?old:now)}
    look();const again=setInterval(look,150);addEventListener('resize',look)
    return ()=>{clearInterval(again);removeEventListener('resize',look)}
  },[step,phone])
  // From the heading, and from the card itself after a click on it, Safari's own Tab would go to the dialog and stay there.
  const keys=e=>{if(e.key==='Tab'&&!e.target.matches('button')){e.preventDefault();e.stopPropagation();(e.shiftKey?card.current.querySelector('.guide-close'):next.current).focus();return}
    const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.preventDefault();if(!(d>0&&last)) go(at+d)}}
  const edge=6,frame=spot&&{left:Math.max(3,spot[0]-edge),top:Math.max(3,spot[1]-edge/2),right:Math.max(3,innerWidth-spot[0]-spot[2]-edge),bottom:Math.max(3,innerHeight-spot[1]-spot[3]-edge/2)}
  return <Modal className="guide" label={say(step.title)} close={end} firm>
    <div className={'guide-spot'+(spot?'':' none')} style={frame||undefined} aria-hidden="true"/>
    <div className="guide-card" ref={card} tabIndex={-1} onKeyDown={keys}>
      <div className="guide-top"><small>{say(LABELS.step,{n:at+1,total:steps.length})}</small><button type="button" className="link guide-close" onClick={end}>{say(LABELS.close)}</button></div>
      <div className="guide-words">
        {steps.map((s,i)=>i!==at&&<div key={s.id} className="guide-room" aria-hidden="true"><b>{say(s.title)}</b><p>{words(s)}</p></div>)}
        <div><h2 id={id} ref={head} tabIndex={-1}>{say(step.title)}</h2><p>{words(step)}</p></div>
      </div>
      <p className="sr" role="status">{say(LABELS.step,{n:at+1,total:steps.length})}. {say(step.title)}. {words(step)}</p>
      <div className="guide-ways"><button type="button" disabled={!at} className={'button guide-back'+(at?'':' none')} onClick={()=>go(at-1)}>{say(LABELS.back)}</button><button type="button" ref={next} className="button primary guide-next" onClick={()=>go(at+1)}>{say(last?LABELS.done:LABELS.next)}</button></div>
    </div>
  </Modal>
}
