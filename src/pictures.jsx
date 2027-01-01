// Every picture in the app can be tapped, and then a sheet tells what it shows (PictureSheet.jsx, fetched when it is needed). This is the small part of the first screen:
// what a picture says, which photograph a portrait was cut from, the buttons that open the sheet, and the sheet's own step in the browser's history, so that the back button closes it.
import React,{useCallback,useEffect,useRef,useState} from 'react'
import {FileText,MagnifyingGlassPlus} from '@phosphor-icons/react'
import {find,lineage,linked,per} from './model'
import {edited,getLang,kin,callName,loc,named,overlay,showDate,t,whose} from './i18n'
import {kinWord} from './Descendants'
import {outside,outsideLine} from './marriedin'
import {heldBack,mayLive} from './bookroute'
import {readerOf} from './reader'

export const isPhoto=r=>r.kind==='Photograph'
export const isPlacePhoto=r=>/^Place:/.test(r.title)
export const originalLang=r=>r.language==='Swedish'?'sv':r.language==='Norwegian'?'no':r.language==='Danish'?'da':r.language?.startsWith('English')?'en':undefined
// The wording of a page: as it can be read today, and as it stands. Nothing is made up; what the archive does not have is null.
export function wording(r) {
  const swedish=getLang()==='sv',modern=swedish?overlay('records',r,'translation'):r.translation,own=swedish&&!modern&&edited('records',r,'translation')
  const today=modern?{text:modern,lang:swedish?'sv':'en'}:r.translation?{text:r.translation,lang:own?undefined:'en',english:!own}:null
  return {today,old:r.text&&r.text.trim()!==today?.text.trim()?{text:r.text,lang:originalLang(r)}:null}
}
// The text that stands in for a picture: title, date and the first sentence, at a sensible length.
export function altOf(r) {
  const {today,old}=wording(r),text=(isPhoto(r)?loc('records',r,'description')||today?.text:today?.text||loc('records',r,'description')||old?.text)||'',first=/^[\s\S]{20,}?[.!?…](?=\s|$)/.exec(text)?.[0]||text
  const said=first.length>170?first.slice(0,170).replace(/\s+\S*$/,'')+' …':first
  return [[loc('records',r,'title'),showDate(r.date)].filter(Boolean).join(', '),said].filter(Boolean).join('. ').replace(/\s+/g,' ')
}
// The photographs a person is in, the one the portrait was cut from first: the photograph with the fewest people in it. A record that is itself only a detail of a photograph comes after the whole ones.
// A photograph that only 'possibly' shows somebody is never taken for the source of a portrait.
export const photographsOf=(db,id)=>per(db,'photographs:'+id,()=>{
  const p=find(db.people,id),of=r=>/^(Possibly|Probably)\b/.test(r.title)?1000:/^Detail\b/.test(r.description||'')?900:r.image===p.photo?0:r.people.length||899
  return linked(db,id).filter(r=>r.image&&isPhoto(r)&&!isPlacePhoto(r)&&r.people.includes(id)).map((r,i)=>[r,of(r),i]).filter(x=>x[1]<1000).sort((a,b)=>a[1]-b[1]||a[2]-b[2]).map(x=>x[0])
})

// How somebody is related to the reader (reader.js), as on the person's own page.
export function relationLine(db,id) {
  const p=find(db.people,id),path=per(db,'firstPaths',()=>{const m=new Map();for(const n of lineage(db,readerOf(db)).nodes)if(!m.has(n.p.id))m.set(n.p.id,n.path);return m}).get(id),root=callName(find(db.people,readerOf(db)))
  if(outside(db,id)) return outsideLine(db,id)
  if(mayLive(db,p)||id===readerOf(db)) return path==null&&kinWord(db,id)||kin(path)
  if(path?.length>6) return t('{n} generations before {name}',{n:path.length,name:root})
  const word=kinWord(db,id)
  if(!path&&!word) return t('Related to {name}',{name:root})
  return t('{name}’s {kin}',{name:getLang()==='sv'?whose(root):root,kin:(word||kin(path)).replace(/^Your /,'').toLowerCase()})
}

let opener
// what = {record:id} or {person:id}. strict = in a booklet, where nothing that names a living person is shown.
export const openPicture=what=>opener?.(what)
export function useSheet() {
  const [sheet,setSheet]=useState(null),open=useRef(null),then=useRef(null),from=useRef(null),tapped=useRef(null)
  const gone=useCallback(()=>{const f=then.current,el=from.current;then.current=from.current=open.current=null;setSheet(null)
    // The picture that was tapped gets the focus back, unless something else opens. Safari does not give a tapped button the focus by itself.
    if(f) f(); else requestAnimationFrame(()=>el?.isConnected&&el.focus({preventScroll:true}))},[])
  opener=useCallback(what=>{
    // The step knows which picture it shows, so a reload, also the one after a new version (part in App.jsx), and the forward button open it again.
    try{history[open.current?'replaceState':'pushState']({...history.state,sheet:what},'')}catch{/* a file opened from disk in some browsers: the sheet has no step of its own */}
    from.current??=tapped.current?.isConnected?tapped.current:document.activeElement
    open.current=what;setSheet(what)
  },[])
  // f = what happens when the sheet has gone, for example a person's page that opens.
  const closeSheet=useCallback(f=>{
    if(!open.current) return typeof f==='function'?f():undefined
    then.current=typeof f==='function'?f:null
    if(history.state?.sheet) history.back(); else gone()
  },[])
  useEffect(()=>{
    const again=()=>{const what=history.state?.sheet;if(what===true) history.back(); else if(what){open.current=what;setSheet(what)}}
    // Before the other listeners: a booklet under the sheet stays where it is.
    const f=e=>{if(open.current){e.stopImmediatePropagation();gone()}else if(history.state?.sheet) again()}
    const tap=e=>{tapped.current=e.target.closest?.('button')}
    addEventListener('popstate',f,true);addEventListener('click',tap,true)
    again()
    return ()=>{removeEventListener('popstate',f,true);removeEventListener('click',tap,true)}
  },[])
  return {sheet,closeSheet}
}

const Glass=()=><span className="glass"><MagnifyingGlassPlus aria-hidden="true"/></span>
// What stands on the corner of a picture that can be opened: words where the text is the point, a magnifying glass on a photograph.
export const ReadMark=({r})=>r&&!isPhoto(r)?<span className="read-mark" aria-hidden="true"><FileText/>{t('Read the text')}</span>:<Glass/>
export const pictureLabel=r=>t(isPhoto(r)?'Show the picture: {title}':'Read the text: {title}',{title:loc('records',r,'title')})
export const faceLabel=p=>t('Show the picture of {name}',{name:named(p)})
// A button over the small picture in a row or a tile. The row is a button of its own, and one button may not hold another, so they lie beside each other.
export function Peek({db,p,r,children,className=''}) {
  if(!(p?p.photo:r?.image)) return children
  return <div className={'peeked '+className}>{children}<button type="button" className="peek" aria-label={p?faceLabel(p):pictureLabel(r)} onClick={e=>{e.stopPropagation();openPicture(p?{person:p.id}:{record:r.id})}}><Glass/></button></div>
}
export const aliveIn=heldBack
