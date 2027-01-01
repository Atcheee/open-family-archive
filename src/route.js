// Where the reader is, and how it is found again: after a reload, after a new version of the archive, and with the browser's back and forward buttons. Every view uses this file and nothing else.
//
// The address says what is open. It holds ids and the names of views, never a person's name, a date or a search word:
//   (nothing)                        the tree as a fresh visit begins
//   (the tree always gets an address of its own as soon as it is shown, so that a step back means the same later)
//   #fokus/<person>                  the focus view
//   #trad/antavla, /solfjader, /stamtavla    the chart; /<person> after it when the tree starts at somebody else
//   #trad/attlingar/<person>         the descendants of one person
//   #kallor, #kallor/register        #tidslinje, #tidslinje/alla        #karta        #berattelse/aldst, /nyast        #bocker
//   #berattelse                      the four lines;  #berattelse/<line>/<chapter> a stop on one of them (storyline.js)
//   #fakta                           Kul fakta
//   #amerika                         Till Amerika
//   #bok/<booklet>/<chapter>/<n>     a booklet (bookroute.js)
//   ?ruta=<person>                   the information box in the tree;  ?plats=<code> the open panel of the map
//   &person=<a>,<b>                  the pages that lie on top, the last one is seen;  &kalla=<record> a record over them
// sessionStorage has the rest (fine): zoom, scrolling, generations. It belongs to this tab and is gone with it.
// history.state.trail = the addresses of the steps before this one, so that closing something with its cross is the same as the back button.
import {useEffect,useLayoutEffect,useRef,useSyncExternalStore} from 'react'

const SHAPES={'Pedigree':'antavla','Fan chart':'solfjader','Descendant tree':'stamtavla'}
const key=(map,value)=>Object.keys(map).find(k=>map[k]===value)
const safe=s=>{try{return decodeURIComponent(s)}catch{return ''}}
// The forms of the tree. Every screen begins with the focus view, until the reader has chosen another in the view switch.
export const VIEWS=['Focus','Pedigree','Fan chart','Descendant tree']
const FORM='open-family-archive-tree'
export const storedShape=()=>{try{const s=localStorage.getItem(FORM);if(VIEWS.includes(s)) return s}catch{/* storage is blocked */}return 'Focus'}
export const keepShape=s=>{try{localStorage.setItem(FORM,s)}catch{/* the choice lasts until the page closes */}}
export const focusAddress=id=>'#fokus/'+encodeURIComponent(id)

// ---- The small choices of a view that stand in the address: Galleri or Register, and so on. They live here, so that a view can be left and come back.
const FIRST={Artifacts:'Gallery',Timeline:'Stories',Summary:'Story##view',order:null,Tale:null}
let subs={...FIRST},listeners=new Set()
const tell=()=>listeners.forEach(f=>f())
const subscribe=f=>{listeners.add(f);return ()=>listeners.delete(f)}
export const sub=name=>subs[name]
export function setSub(name,value) {if(subs[name]===value) return;subs={...subs,[name]:value};tell()}
export const useSub=name=>[useSyncExternalStore(subscribe,()=>subs[name]),value=>setSub(name,value)]
export const useSubs=()=>useSyncExternalStore(subscribe,()=>subs)

// ---- The address
export function parse(hash) {
  const [base,query='']=hash.replace(/^#/,'').split('?'),[view,a='',b='']=base.split('/').map(safe),q=Object.fromEntries(query.split('&').filter(Boolean).map(x=>x.split('=')))
  const out={view:'Tree',shape:null,focus:null,top:null,subs:{},book:view==='bok',box:safe(q.ruta||'')||null,panel:safe(q.plats||'')||null,persons:(q.person||'').split(',').map(safe).filter(Boolean),record:safe(q.kalla||'')||null}
  if(view==='fokus') Object.assign(out,{shape:'Focus',focus:a||null})
  else if(view==='trad') {
    if(a==='attlingar'&&b) Object.assign(out,{shape:'Descendant tree',top:b}); else Object.assign(out,{shape:key(SHAPES,a)||null,focus:key(SHAPES,a)&&b||null})
  } else if(view==='kallor') Object.assign(out,{view:'Artifacts',subs:{Artifacts:a==='register'?'Index':'Gallery'}})
  else if(view==='tidslinje') Object.assign(out,{view:'Timeline',subs:{Timeline:a==='alla'?'All events':'Stories'}})
  else if(view==='karta') out.view='Places'
  else if(view==='fakta') out.view='Fun facts'
  else if(view==='start') out.view='Start'
  else if(view==='case-study') out.view='Case study'
  else if(view==='berattelse') Object.assign(out,{view:'Summary',subs:{Summary:'Story##view',...a==='nyast'?{order:'newest',Tale:'date'}:a==='aldst'?{order:'oldest',Tale:'date'}:{Tale:a&&b?a+'/'+b:a==='langst-bak'?a:null}}})
  else if(view==='bocker'||view==='bok') Object.assign(out,{view:'Summary',subs:{Summary:'Books'}})
  out.shape||=storedShape()
  return out
}
// at = what the app shows. root = the starting person, who is not written out.
function baseOf(at) {
  const enc=encodeURIComponent
  if(at.view==='Tree') {
    if(at.shape==='Focus') return focusAddress(at.focus||at.root)
    if(at.top) return '#trad/attlingar/'+enc(at.top)
    const own=at.focus&&at.focus!==at.root?'/'+enc(at.focus):''
    return '#trad/'+SHAPES[at.shape]+own
  }
  if(at.view==='Artifacts') return '#kallor'+(subs.Artifacts==='Index'?'/register':'')
  if(at.view==='Timeline') return '#tidslinje'+(subs.Timeline==='All events'?'/alla':'')
  if(at.view==='Places') return '#karta'
  if(at.view==='Fun facts') return '#fakta'
  if(at.view==='Start') return '#start'
  if(at.view==='Case study') return '#case-study'
  if(subs.Summary!=='Books'&&subs.Tale!=='date') return '#berattelse'+(subs.Tale?'/'+subs.Tale.split('/').map(enc).join('/'):'')
  return subs.Summary==='Books'?'#bocker':'#berattelse'+({oldest:'/aldst',newest:'/nyast'}[subs.order]||'')
}
const bare=s=>s.split('?')[0].replace(/^#$/,'')
function layers(at) {
  const enc=encodeURIComponent,out=[]
  if(!at.book&&at.view==='Tree'&&at.box) out.push('ruta='+enc(at.box))
  if(!at.book&&at.view==='Places'&&at.panel) out.push('plats='+enc(at.panel))
  if(at.persons.length) out.push('person='+at.persons.map(enc).join(','))
  if(at.record) out.push('kalla='+enc(at.record))
  return out.length?'?'+out.join('&'):''
}

// ---- Writing it. Some browsers refuse this for a file opened from disk; then sessionStorage carries the address.
const AWAY='open-family-archive-address'
let refused=false
const now=()=>refused?read(AWAY)||'':location.hash
const read=k=>{try{return sessionStorage.getItem(k)}catch{return null}},store=(k,v)=>{try{v==null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch{/* storage is blocked: the place is not kept */}}
export const trail=()=>history.state?.trail||[]
function write(how,to,state) {
  try{history[how](state,'',to||location.pathname+location.search);store(AWAY,null)}
  catch{refused=true;store(AWAY,to||null)}
}
// The part of the address before the question mark belongs to the booklet while one is open (bookroute.js); the pages on top of it are kept when it turns a page.
export const layersNow=()=>{const i=location.hash.indexOf('?');return i<0?'':location.hash.slice(i)}

let corrected=false,leaving=0
// Closing = the same view with less on top of it. How many steps back that is, or 0.
function stepsBack(from,to) {
  if(bare(from)!==bare(to)) return 0
  const a=parse(from),b=parse(to),less=(b.box===a.box||!b.box)&&(b.panel===a.panel||!b.panel)&&(b.record===a.record||!b.record)&&b.persons.every((x,i)=>a.persons[i]===x)
  const list=trail(),i=less?list.lastIndexOf(to):-1
  return i<0?0:list.length-i
}
const isStep=(from,to)=>{
  const a=parse(from),b=parse(to)
  if(a.book!==b.book||a.view!==b.view||a.shape!==b.shape||a.focus!==b.focus||a.top!==b.top) return true
  // Another line, or the drawing of the lines, is a step; the next stop on the same line is not.
  if(a.view==='Summary'&&a.subs.Summary===b.subs.Summary&&(a.subs.Tale||'').split('/')[0]!==(b.subs.Tale||'').split('/')[0]) return true
  if(a.view==='Summary'&&b.view==='Summary'&&/^langst-bak/.test(b.subs.Tale||'')&&a.subs.Tale!==b.subs.Tale) return true
  // More on top, or something else. Less is not a step.
  return !!(b.box&&b.box!==a.box||b.panel&&b.panel!==a.panel||b.record&&b.record!==a.record||b.persons.some((x,i)=>a.persons[i]!==x))
}
// Called after every drawing of the app: the address follows what is shown.
export function follow(at) {
  if(leaving&&Date.now()-leaving<600) return
  leaving=0
  const from=now(),to=((at.book?bare(from):baseOf(at))+layers(at)).replace(/^\?/,'#?')
  if(to===from){corrected=false;return}
  if(corrected){corrected=false;write('replaceState',to,{...history.state,...at.way&&{focus:at.way}});return}
  const back=refused?0:stepsBack(from,to)
  if(back){leaving=Date.now();history.go(-back);return}
  // way = how the reader came to the one in focus; it is kept in the step itself.
  if(isStep(from,to)) write('pushState',to,{...at.book&&{book:true},...at.way&&{focus:at.way},trail:[...trail(),from].slice(-60)})
  else write('replaceState',to,{...history.state,...at.way&&{focus:at.way}})
}
// The present step as it was before the information box was opened.
export const withoutBox=()=>{const [base,query='']=now().split('?'),rest=query.split('&').filter(x=>x&&!x.startsWith('ruta='));write('replaceState',rest.length?base+'?'+rest.join('&'):base.replace(/^#$/,''),history.state)}
// The address as the page is opened. same = this step was here before: a reload, or a tab that the phone had put away. Otherwise it is a fresh visit, and what was kept of zoom and scrolling is not used.
export function begin() {
  const same=!!history.state?.trail,away=!location.hash&&read(AWAY),at=parse(away||location.hash)
  if(away) refused=true
  if(!same&&!away) {forgetAll();write('replaceState',location.hash,{...history.state,trail:[]})}
  subs={...FIRST,...at.subs};corrected=true
  return at
}
// back(at) = the browser went to another step. busy() closes a dialog or a menu that is not a step of its own; the step is then taken again.
export function useSteps(back,busy) {
  const latest=useRef({});latest.current={back,busy}
  useEffect(()=>{
    let again=false
    const f=()=>{
      leaving=0
      if(again){again=false;return}
      if(latest.current.busy()){again=true;history.forward();return}
      const at=parse(location.hash)
      subs={...subs,...at.subs};corrected=true;tell();latest.current.back(at)
    }
    addEventListener('popstate',f)
    return ()=>removeEventListener('popstate',f)
  },[])
}

// ---- The rest: zoom, scrolling, generations. One entry for each view or chart, at most forty.
const FINE='open-family-archive-fine'
let fine
const all=()=>{if(!fine) try{fine=new Map(JSON.parse(read(FINE)||'[]'))}catch{fine=new Map()}return fine}
let timer=0
const flush=()=>{clearTimeout(timer);timer=0;store(FINE,JSON.stringify([...all()].slice(-40)))}
export const kept=k=>all().get(k)
export function keep(k,value) {
  const old=all().get(k);all().delete(k);all().set(k,{...old,...value})
  timer||=setTimeout(flush,250)
}
export function forget(k){all().delete(k);flush()}
// Where the zoom and the rest of a tree are kept: one place for each chart and each person it begins with.
// reader = who the tree starts from, when it is not the archive's own starting person (reader.js): one reader's places are never another's.
export const treeKey=({shape,top,focus,reader})=>'Tree '+(reader?reader+' ':'')+(top?'top '+top:shape+' '+focus)
const forgetAll=()=>{fine=new Map();store(FINE,null)}
if(typeof document!=='undefined') {
  addEventListener('pagehide',()=>timer&&flush())
  document.addEventListener('visibilitychange',()=>document.hidden&&timer&&flush())
}

// Like useEffect, but not for the first drawing: what is reset when something changes must not be reset when it is found again.
export function useLater(effect,deps) {
  const first=useRef(true)
  useEffect(()=>{if(first.current){first.current=false;return}return effect()},deps)
}
// The scroll place of a long list: which item stood first on the screen, and how high. Heights are only guesses until a block is drawn, so pixels alone would not do.
// k = where it is kept; list = the items; returns the place to give to the list (ref) and the item that must be drawn at once (start, for Blocks).
export function useScroll(k,list) {
  const ref=useRef(null),was=useRef(undefined),start=useRef(0),items=useRef(list);items.current=list
  if(was.current===undefined) {const s=kept(k)?.scroll,i=s?.id?list.findIndex(x=>x.id===s.id):-1;was.current=s&&(i>=0||!s.id)?{...s,i}:null;start.current=Math.max(0,i)}
  useLayoutEffect(()=>{
    const box=ref.current,goal=was.current,rows=()=>[...box.querySelectorAll('[data-from]>*')],index=el=>+el.parentElement.dataset.from+[...el.parentElement.children].indexOf(el)
    was.current=null
    let on=!!goal,still=0,frame=0,wait=0;const end=performance.now()+1600
    const step=()=>{
      if(!on) return
      const el=goal.i>=0?rows().find(x=>index(x)===goal.i):null,from=box.scrollTop
      if(el) box.scrollTop+=el.getBoundingClientRect().top-box.getBoundingClientRect().top-goal.y
      else if(goal.i<0) box.scrollTop=goal.top
      else {const b=[...box.querySelectorAll('[data-from]')].filter(x=>+x.dataset.from<=goal.i).at(-1);if(b) box.scrollTop+=b.getBoundingClientRect().top-box.getBoundingClientRect().top}
      still=(el||goal.i<0)&&Math.abs(box.scrollTop-from)<1?still+1:0
      if(still<20&&performance.now()<end) frame=requestAnimationFrame(step); else on=false
    }
    step()
    const save=()=>{
      const top=box.getBoundingClientRect().top,el=box.scrollTop>4&&rows().find(x=>x.getBoundingClientRect().bottom>top+1),r=el&&el.getBoundingClientRect()
      keep(k,{scroll:box.scrollTop<=4?null:el?{id:items.current[index(el)]?.id,y:Math.round(r.top-top)}:{top:box.scrollTop}})
    }
    const scroll=()=>{if(on) return;clearTimeout(wait);wait=setTimeout(save,150)},free=()=>{on=false}
    const hands=['wheel','touchstart','pointerdown','keydown'];hands.forEach(n=>box.addEventListener(n,free,{passive:true}));box.addEventListener('scroll',scroll,{passive:true})
    return ()=>{if(!on&&wait) save();on=false;cancelAnimationFrame(frame);clearTimeout(wait);hands.forEach(n=>box.removeEventListener(n,free));box.removeEventListener('scroll',scroll)}
  },[k])
  return [ref,start.current]
}
// A short code for something that has no id but only a name (a place), so that the name does not stand in the address.
export function code(name) {let n=5381;for(const c of name) n=(n*33^c.codePointAt(0))>>>0;return n.toString(36)}
