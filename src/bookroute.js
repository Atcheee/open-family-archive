// The booklets' small part of the first screen: which booklet is open, its address, and who has a booklet at all.
// The address is #bok/<booklet>/<chapter>/<place in the chapter>, for example #bok/skraddarna/c-tailor/2 or #bok/person:larsn. It is made of the
// chapter and the piece of text at the top of the page, not of a page number, so it means the same on a phone and on a computer.
import {useCallback,useEffect,useRef,useState} from 'react'
import {linked,links,per,standing,year} from './model'
import {layersNow,trail} from './route'

const YEARS=110
// Who may be alive: nobody has written down a death, and the person was born less than 110 years ago, or is only known from the family.
// The answer is on the safe side: some of them have died without the archive knowing.
export const mayLive=(db,p)=>{
  if(!p||p.death) return false
  const born=+year(p.birth),now=new Date().getFullYear()
  if(born) return born>=now-YEARS
  const s=standing(p)
  if(s==='family') return true
  if(s) return false
  // Added by the reader, without dates: old only when the archive has an old event or an old child.
  return !per(db,'olden:'+p.id,()=>[...(links(db).events.get(p.id)||[]).map(e=>+year(e.date)),...(links(db).children.get(p.id)||[]).map(c=>+year(c.birth))].some(y=>y&&y<now-YEARS))
}

// What is kept back is the same for the living and the dead: only somebody known to be under 18 is shown with name and year alone.
// The booklets follow the same rule: they name everybody, the living too, and so do the facts.
const ADULT=18
export const heldBack=(db,p)=>{
  if(!mayLive(db,p)||!year(p.birth)) return false
  const day=new Date(p.birth),grown=isNaN(day)?new Date(+year(p.birth),11,31):day
  grown.setFullYear(grown.getFullYear()+ADULT)
  return grown>new Date()
}

// A person has a booklet when the archive has something to put in it: a story, facts or a record. Living or dead makes no difference, only an age under 18.
export const personHasBook=(db,p)=>!!p&&!heldBack(db,p)&&!!(p.story||p.facts||linked(db,p.id).length)

const part=s=>encodeURIComponent(s).replace(/%3A/g,':')
export const address=(id,at)=>'#bok/'+[id,...at?[at.key,at.n]:[]].map(part).join('/')
export function readAddress(hash=location.hash) {
  if(!hash.startsWith('#bok/')) return null
  try{const [id,key,n]=hash.slice(5).split('?')[0].split('/').map(decodeURIComponent);return id?{id,at:key?{key,n:+n||0}:null}:null}catch{return null}
}
const change=(how,hash)=>{try{history[how](how==='pushState'?{book:true,trail:[...trail(),location.hash].slice(-60)}:history.state,'',hash||location.pathname+location.search)}catch{/* a file opened from disk in some browsers: the booklet works without an address */}}

let opener
// Opens a booklet from anywhere in the app, without passing a function down through the views.
export const openBooklet=(id,at)=>opener?.(id,at)
// stack = the open person pages. Those that were open when the booklet opened stay where they are, under it.
export function useBook(stack,setStack,setRecord) {
  const [book,setBook]=useState(()=>readAddress()),under=useRef(0),now=useRef({book,stack})
  now.current={book,stack}
  const show=useCallback(next=>{
    const {book,stack}=now.current
    if(next&&!book) under.current=stack.length
    else setStack(s=>s.length>under.current?s.slice(0,under.current):s)
    if(!next) under.current=0
    setRecord(null);setBook(next)
  },[])
  useEffect(()=>{
    const f=()=>{const next=readAddress();if(next||now.current.book) show(next)}
    addEventListener('popstate',f)
    return ()=>removeEventListener('popstate',f)
  },[])
  const openBook=useCallback((id,at)=>{change('pushState',address(id,at));show({id,at:at||null})},[])
  opener=openBook
  const closeBook=useCallback(()=>{
    if(history.state?.book) history.back()
    else {change('replaceState','#bocker');show(null)}
  },[])
  // Leaves the booklet for another view: 'Visa i trädet'.
  const leaveBook=useCallback(()=>{if(now.current.book){under.current=0;setBook(null)}},[])
  return {book,under,base:book?under.current:0,openBook,closeBook,leaveBook}
}
let wait
// Browsers allow only so many changes of the address in a short time, so quick page turns are written once.
export function keepPlace(id,at) {clearTimeout(wait);wait=setTimeout(()=>{if(readAddress()?.id===id) change('replaceState',address(id,at)+layersNow())},180)}
