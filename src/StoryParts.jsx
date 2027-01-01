// The parts of the story view that know where the reader is: the bar that stays at the top, the list to jump from, and usePlace, which finds and keeps the place.
import React,{memo,useEffect,useRef,useState} from 'react'
import {CaretDown,CaretRight,SlidersHorizontal} from '@phosphor-icons/react'
import {Modal,Segments} from './parts'
import {SetGroup,SetName} from './TreeSettings'
import {year} from './model'
import {showDate,t} from './i18n'

// Chapters are drawn in blocks near the screen (Blocks), so heights above the reader change when a block or a picture arrives. Safari does not make up for that by itself, so this does, in every browser.
export function usePlace(box,tell) {
  const held=useRef(null),goal=useRef(null),kit=useRef(null)
  if(!kit.current) {
    const y=el=>el.getBoundingClientRect().top,edge=()=>y(box.current)+box.current.querySelector('.story-bar').offsetHeight
    const below=(list,line)=>[...list].find(x=>x.getBoundingClientRect().bottom>line)
    const find=at=>box.current.querySelector(`[data-at="${CSS.escape(at)}"]`)
    // The chapter, or the list after the story, that is being read. Null while the first chapter has not reached the bar.
    const here=()=>{
      const line=edge()+24,el=below(box.current.querySelectorAll('[data-chapter],.after'),line)
      return el&&(+el.dataset.chapter!==0||y(el)<edge())?el:null
    }
    const read=()=>{
      // What is held is the first thing that begins on the screen. A long paragraph that covers it, or a fold that may be opened, is held by its own top.
      const el=here(),line=edge()+1,all=el&&[...box.current.querySelectorAll('.chapters h2,.chapters section>*,.after>*')],over=el&&below(all,line)
      const next=over&&y(over)<line&&!over.matches('details')&&all[all.indexOf(over)+1],part=next&&y(next)<innerHeight-80?next:over||el
      held.current=part&&{el:part,y:y(part),top:box.current.scrollTop}
      tell.current?.(el?el.dataset.chapter==null?null:+el.dataset.chapter:0)
    }
    const move=d=>{const b=box.current,from=b.scrollTop;if(Math.abs(d)<1)return false;b.scrollTop+=d;return Math.abs(b.scrollTop-from)>.5}
    const align=()=>{
      const {at,index,gap}=goal.current,el=find(at)
      if(el) return move(y(el)-edge()-gap)
      const block=[...box.current.querySelectorAll('.chapters [data-from]')].filter(x=>+x.dataset.from<=index).at(-1)
      return !!block&&(move(y(block)-edge()),true)
    }
    // at = the data-at of the place, index = its chapter, gap = pixels under the bar. The place is held until everything round it has been drawn.
    const go=(at,index,gap=0,focus)=>{
      const mine=goal.current={at,index,gap},end=performance.now()+1500;let still=0
      const step=()=>{
        if(goal.current!==mine) return
        still=align()?0:still+1
        if(still===1) read()
        const el=focus&&find(at)
        if(el) {focus=false;(el.matches('h2')?el:el.querySelector('h2,h3')).focus({preventScroll:true})}
        if(still<15&&performance.now()<end) requestAnimationFrame(step)
        else {goal.current=null;read()}
      }
      step()
    }
    kit.current={
      here,read,go,
      top:()=>{goal.current=null;held.current=null;box.current.scrollTop=0;read()},
      // For a change of direction: the same chapter at the same height.
      mark:()=>{const el=here();return el&&{at:el.dataset.at,id:el.dataset.id,gap:y(el)-edge()}},
      settle:()=>{
        if(goal.current) return void align()
        // Where it should be is where it was, less what the reader has scrolled since. A picture can arrive in the same frame as a scroll.
        const h=held.current
        if(h?.el.isConnected) move(y(h.el)-h.y+box.current.scrollTop-h.top)
        read()
      },
      let:()=>{if(goal.current){goal.current=null;read()}}
    }
  }
  useEffect(()=>{
    const b=box.current,{read,settle,let:free}=kit.current,scroll=()=>{if(!goal.current)settle()}
    const observer=new ResizeObserver(settle)
    observer.observe(b.firstElementChild);b.addEventListener('scroll',scroll,{passive:true});read()
    const hands=['wheel','touchstart','pointerdown','keydown'];hands.forEach(k=>b.addEventListener(k,free,{passive:true}))
    return ()=>{goal.current=null;observer.disconnect();b.removeEventListener('scroll',scroll);hands.forEach(k=>b.removeEventListener(k,free))}
  },[])
  return kit.current
}

const ORDERS={oldest:'Oldest first',newest:'Newest first'}
// The bar draws itself anew when the reader comes to another chapter; the story does not.
const Order=({order,turn})=><Segments className="order" label={t('Order of the story')} options={Object.values(ORDERS)} active={ORDERS[order]} choose={x=>{const o=Object.keys(ORDERS).find(k=>ORDERS[k]===x);if(o!==order)turn(o)}}/>
export const StoryBar=memo(function StoryBar({tell,spans,spanAt,order,turn,jump,phone,open,more}) {
  const [n,setN]=useState(0)
  useEffect(()=>{tell.current=setN;return ()=>{tell.current=null}},[])
  const now=n==null?null:spanAt[Math.min(n,spanAt.length-1)],count=n!=null&&t('{n} of {all}',{n:Math.min(n,spanAt.length-1)+1,all:spanAt.length})
  return <div className="story-bar off-paper">
    <button className="jump" aria-haspopup="dialog" onClick={open}><span className="sr">{t('Jump to a time')+': '}</span><span>{now?now.label:t('After the story')}{count&&<small>{count}</small>}</span><CaretDown aria-hidden="true"/></button>
    <div className="spans" role="group" aria-label={t('Jump to a time')}>{spans.map(s=><button key={s.key} aria-current={s.key===now?.key||undefined} onClick={()=>jump('span-'+s.key,s.from)}>{s.label}</button>)}{count&&<small>{count}</small>}</div>
    {phone?<button className="read-more" aria-haspopup="dialog" onClick={more}><SlidersHorizontal aria-hidden="true"/>{t('More##story')}</button>:<Order {...{order,turn}}/>}
  </div>
})
// What else can be done while reading by date, on a phone: the same kind of sheet as the settings of the tree.
export function ReadSheet({order,turn,saves,contents,legend,close}) {
  const Row=({name,now,icon:Icon=CaretRight,act,className=''})=><button className={'set-row '+className} onClick={act}><SetName name={t(name)} now={now}/><Icon aria-hidden="true"/></button>
  return <Modal className="phone-sheet jump-sheet read-sheet" label={t('How to read')} close={close}>
    <div className="line"><h2>{t('How to read')}</h2><button className="link done" onClick={close}>{t('Close##sheet')}</button></div>
    <SetGroup name={t('Order of the story')}><Order order={order} turn={o=>{close();turn(o)}}/></SetGroup>
    <SetGroup name={t('Find and read')}><Row name="Contents" now={t('All chapters')} act={contents} className="contents"/><Row name="How sure it is" now={t('What the marks mean')} act={legend} className="marks"/></SetGroup>
    <SetGroup name={t('Save##story')}>{saves.map(([name,icon,act])=><Row key={name} {...{name,icon}} act={()=>{close();act()}}/>)}</SetGroup>
  </Modal>
}

// The times, or every chapter, in the direction that is chosen.
export function JumpSheet({mode,phone,spans,chapters,titleOf,ends,at,jump,close}) {
  const [all,setAll]=useState(mode==='contents'),list=useRef(null)
  useEffect(()=>{list.current.querySelector('[aria-current]')?.scrollIntoView({block:'center'})},[all])
  const label=t(all?'Contents':'Jump to a time')
  const last=ends.map(([id,name])=><button key={id} className="row" onClick={()=>jump(id,chapters.length)}><span>{name}</span></button>)
  return <Modal className={(phone?'phone-sheet ':'')+'jump-sheet'} label={label} close={close}>
    <div className="line"><h2>{label}</h2><button className="link done" onClick={close}>{t('Close##sheet')}</button></div>
    <div ref={list} className={all?'dated':undefined}>{all?<>{spans.map(s=><section key={s.key}><h3>{s.label}</h3>{chapters.slice(s.from,s.from+s.n).map((e,i)=>
        <button key={e.id} className="row" aria-current={s.from+i===at||undefined} onClick={()=>jump('chapter-'+e.id,s.from+i)}><small>{/^\d{4}s$/.test(e.date)?showDate(e.date):year(e.date)||t('Undated')}</small><span>{titleOf(e)}</span></button>)}</section>)}
      <section><h3>{t('After the story')}</h3>{last}</section></>
    :<>{spans.map(s=><button key={s.key} className="row" aria-current={at>=s.from&&at<s.from+s.n||undefined} onClick={()=>jump('span-'+s.key,s.from)}><span>{s.label}</span><small>{t(s.n===1?'{n} chapter':'{n} chapters',{n:s.n})}</small></button>)}
      {last}<button className="link" onClick={()=>setAll(true)}>{t('Show all chapters')}</button></>}</div>
  </Modal>
}
