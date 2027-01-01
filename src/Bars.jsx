// The bars of the charts from far out: a person whose name has no room is a piece of line in the place of the name. The line is that of the rest of the site (Sure in Status.jsx): whole for what is proved, dashed for probable, dotted for an unchecked lead, in the colour of the mark.
// Bekräftad and Nämnd have the same bar, because heavy and thin cannot be told apart when a bar is one to three pixels high. The key says so.
import React,{useEffect,useRef,useState} from 'react'
import {standing,years} from './model'
import {Mark} from './parts'
import {statusWord} from './Status'
import {shortName,t} from './i18n'
import {hit,label} from './Whole'

export const barKind=p=>({probable:'probable',lead:'lead',family:'family'})[standing(p)]||'solid'
// The thickest a bar gets, and how long it is in the Antavla, in pixels on the screen.
export const THICK=4,LONG=28
// The pieces of a bar, from 0 to 1 along it. long and thick are pixels on the screen. However short it is, there are two pieces, so that it stays lighter than a whole one.
const known=new Map()
export function pieces(kind,long,thick) {
  if(kind!=='probable'&&kind!=='lead') return [[0,1]]
  const dash=kind==='probable',n=Math.max(2,Math.min(12,Math.round(long/(dash?11:6)))),part=dash?.64:Math.max(.2,Math.min(.45,thick*n/long)),key=n+' '+part.toFixed(2)
  if(!known.has(key)) known.set(key,Array.from({length:n},(_,i)=>{const from=i/(n-1)*(1-part/n);return [from,from+part/n]}))
  return known.get(key)
}
// A lying bar as a path. k = pixels for each unit.
export const lying=(kind,x,y,long,thick,k=1)=>pieces(kind,long*k,thick*k).map(([a,b])=>`M${x+long*a} ${y-thick/2}h${long*(b-a)}v${thick}h${-long*(b-a)}z`).join('')

const near=(n,k)=>n.x-6/k
// Whoever has a bar at a place in the picture, or nobody. slack = how far beside it a finger may land, in pixels.
export function barAt({plan,win,overview,fan,down},x,y,k,slack=0) {
  if(!plan||!win||down) return null
  if(!overview) return fan||win.step?null:plan.items.find(n=>n.p&&x>=n.x&&x<=n.x+plan.m.card&&y>=n.y-n.h/2&&y<=n.y+n.h/2)||null
  for(const [a,b] of slack?[[0,0],[1,0],[-1,0],[0,1],[0,-1]]:[[0,0]]) {
    const at=x+a*slack/k,n=hit(plan,at,y+b*slack/k)
    if(n&&!label(n,win.level??k,fan)&&(fan||at>=near(n,k)&&at<=n.x+(LONG+6)/k)) return n
  }
  return null
}
// The kinds of bars that can be seen now, as one text. '' = everybody on the screen has a name.
export function barsSeen({plan,win,overview,fan,down,size},v) {
  if(!plan||!win||!size||down||!overview&&(fan||win.step)) return ''
  const [w,h]=size,out=new Set(),inside=(x,y)=>{const a=x*v.k+v.x,b=y*v.k+v.y;return a>0&&a<w&&b>0&&b<h}
  for(const n of plan.items) {
    if(!n.p) continue
    const kind=barKind(n.p);if(out.has(kind)||overview&&label(n,win.level??v.k,fan)) continue
    const mid=(n.a+n.b)/2,seen=fan?[n.low,(n.low+n.high)/2,n.high].some(r=>inside(Math.sin(mid)*r,-Math.cos(mid)*r)):inside(n.x+(overview?4/v.k:plan.m.card/2),n.y)
    if(seen) out.add(kind)
  }
  return [...out].sort().join(' ')
}

const Sample=({kind})=><svg className={'bar-sample bar-'+kind} viewBox="0 0 28 6" aria-hidden="true"><path d={lying(kind,0,3,28,kind==='lead'?3:4)}/></svg>
const line=()=>t(matchMedia('(hover:hover)').matches?'A bar = no room for the name. Point or zoom in.':'A bar = no room for the name. Tap or zoom in.')
// The bars beside the words they stand for. marks = with the mark of each word, as in the key under the tree on a computer; without, on the phone, only the bars that are there.
export function BarKey({kinds,marks,left}) {
  const has=k=>kinds.split(' ').includes(k),word=s=><>{marks&&<Mark s={s}/>}{statusWord(s)}</>
  return <><span className="bar-line">{line()}</span>
    {(marks||has('solid'))&&<span><Sample kind="solid"/>{word('sure')} {t('or##bars')} {word('named')}</span>}
    {(marks&&left.includes('probable')||has('probable'))&&<span><Sample kind="probable"/>{word('probable')}</span>}
    {(marks&&left.includes('lead')||has('lead'))&&<span><Sample kind="lead"/>{word('lead')}</span>}
    {(marks||has('family'))&&<span className={has('family')?undefined:'no-bar'}>{has('family')&&<Sample kind="family"/>}{word('family')}</span>}</>
}
// Who a bar is, beside the mouse. It keeps its own state, so the chart is not drawn again when the mouse moves.
export function BarTip({box,live,engine}) {
  const [at,setAt]=useState(null),last=useRef(null)
  useEffect(()=>{
    const e=box.current,show=x=>{if(x?.n!==last.current?.n||x){last.current=x;setAt(x)}},hide=()=>last.current&&show(null)
    const move=e=>{
      if(e.pointerType!=='mouse'||e.buttons) return hide()
      const r=box.current.getBoundingClientRect(),v=engine.current?.view;if(!v) return
      const n=barAt(live.current,(e.clientX-r.left-v.x)/v.k,(e.clientY-r.top-v.y)/v.k,v.k)
      box.current.classList.toggle('on-bar',!!n)
      n?show({n,x:e.clientX,y:e.clientY}):hide()
    }
    const off=()=>{e.classList.remove('on-bar');hide()}
    const events=[['pointermove',move],['pointerleave',off],['pointerdown',off],['wheel',off]]
    for(const [name,f] of events) e.addEventListener(name,f,{passive:true})
    return ()=>{for(const [name,f] of events) e.removeEventListener(name,f)}
  },[])
  if(!at) return null
  const p=at.n.p,s=standing(p),low=at.y<190
  return <div className="bar-tip" role="tooltip" style={{left:Math.max(150,Math.min(innerWidth-150,at.x)),top:at.y+(low?22:-14),translate:low?'-50%':'-50% -100%'}}>
    <b>{shortName(p)}</b><small>{years(p)&&<span>{years(p)}</span>}{s&&<span><Mark s={s}/>{statusWord(s)}</span>}</small></div>
}
