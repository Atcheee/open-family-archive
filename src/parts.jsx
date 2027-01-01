// Small parts that several views share.
import React,{memo,useDeferredValue,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {CaretDown,Check,MagnifyingGlassMinus,MagnifyingGlassPlus,Minus,Plus,CornersOut,X} from '@phosphor-icons/react'
import {find,standing,years} from './model'
import {match} from './search'
import {Name,statusWord,weakWord} from './Status'
import {choices,sideName} from './sides'
import {initialsOf,t,named,loc,showDate,untranslated} from './i18n'

const PHONE=()=>matchMedia('(max-width:780px),(max-height:500px)')
export function usePhone() {
  const [on,setOn]=useState(()=>PHONE().matches)
  useEffect(()=>{const q=PHONE(),f=()=>setOn(q.matches);q.addEventListener('change',f);return ()=>q.removeEventListener('change',f)},[])
  return on
}

// A disclosure on small screens. Closed sections do not mount their lists or images.
export function Fold({when,label,children,className=''}) {
  const [open,setOpen]=useState(false)
  if(!when)return children
  return <details className={'fold '+className} onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>{label}<CaretDown aria-hidden="true"/></summary>
    {open&&<div>{children}</div>}
  </details>
}

// Native dialogs make the background inert, including for assistive technology.
// Cycle at the ends too, so Tab never jumps to browser controls in a sheet.
// firm: a press outside does nothing, and the focus stays where it is.
export function Modal({children,close,className,label,firm}) {
  const ref=useRef()
  useLayoutEffect(()=>{
    const d=ref.current
    d.showModal()
    return ()=>d.close()
  },[])
  function key(e){
    if(e.key==='Escape'){e.stopPropagation();e.preventDefault();close();return}
    if(e.key!=='Tab')return
    const list=[...ref.current.querySelectorAll('button:not(:disabled),[href],input:not(:disabled),select,textarea,summary,[tabindex="0"]')].filter(el=>el.getClientRects().length)
    // Safari passes over links with Tab, and would leave the sheet after the last button. So the step is taken here.
    const i=list.indexOf(e.target)
    if(i>=0){e.preventDefault();list[(i+(e.shiftKey?-1:1)+list.length)%list.length].focus()}
  }
  return <dialog className={className} aria-label={label} ref={ref} onKeyDown={key} onCancel={e=>{e.preventDefault();close()}} onMouseDown={firm?e=>{if(e.target===ref.current)e.preventDefault()}:undefined} onClick={e=>{if(!firm&&e.target===ref.current)close()}}><div className="modal-body">{children}</div></dialog>
}

export function Segments({options,active,choose,className='',label}) {
  return <div className={'segments '+className} role={className==='nav'?'navigation':'group'} aria-label={label}>{options.map(x=><button key={x} lang={x.endsWith('##lang')?x.startsWith('S')?'sv':'en':undefined} aria-pressed={x===active} onClick={()=>choose(x)}>{t(x)}</button>)}</div>
}
// Marks a long text that is shown in English because its Swedish version is not written yet.
export function Untranslated({kind,item,field}) {
  return untranslated(kind,item,field)?<small className="untranslated">{t('Not translated yet')}</small>:null
}
// The sign for how well a person is proved: a filled dot with a check mark, half filled, ring, dashed ring, and a small diamond for what the family told. The four differ in shape, not in colour only. The same signs are used in the tree, the lists and the legend; Shape is the drawing alone, ten units wide, for the large pictures.
// label = the word for a screen reader, where the word does not stand beside the mark.
export const Shape=({s})=><>{s==='family'?<path d="M0 -4.8L4.8 0L0 4.8L-4.8 0z"/>:s==='sure'?<path fillRule="evenodd" d="M0-5A5 5 0 1 0 0 5A5 5 0 1 0 0-5zM-3.1.2L-1.9-1L-.7.3L2-2.6L3.2-1.4L-.7 2.8z"/>:<circle className="ring" r="4.2"/>}{s==='named'&&<path d="M0 -4.2A4.2 4.2 0 0 0 0 4.2z"/>}</>
export const Mark=({s,label})=>s?<svg className={'mark mark-'+s} viewBox="-5 -5 10 10" {...label?{role:'img','aria-label':label}:{'aria-hidden':true}}><Shape s={s}/></svg>:null
// A picture that cannot be fetched is replaced at once, and asked for once more a little later (the archive may be on its way to a new version).
export function Photo({src,fallback=null,again=1500,...rest}) {
  const [bad,setBad]=useState({src,n:0}),n=bad.src===src?bad.n:0
  useEffect(()=>{if(n!==1) return;const wait=setTimeout(()=>setBad({src,n:2}),again);return ()=>clearTimeout(wait)},[src,n])
  if(!src||n===1||n>2) return fallback
  return <img alt="" {...rest} key={n} src={n&&!src.startsWith('data:')?src+'?again':src} onError={()=>setBad({src,n:n+1})}/>
}
// The sign, on the edge of the photo when there is one.
export function Face({p}) {
  const s=standing(p),mark=<Mark s={s} label={statusWord(s)}/>
  return p.photo?<span className="faced"><Photo className="face" loading="lazy" decoding="async" src={p.photo} fallback={<span className="face letters">{initialsOf(p)}</span>}/>{mark}</span>:mark
}
// glass = a magnifying glass on the signs, where another minus and plus stand beside them.
export function Zoom({onChange,onFit,glass,children}) {
  return <div className="zoom">
    <button className="round" aria-label={t('Zoom out')} onClick={()=>onChange(1/1.3)}>{glass?<MagnifyingGlassMinus/>:<Minus/>}</button>
    <button className="round" aria-label={t('Zoom in')} onClick={()=>onChange(1.3)}>{glass?<MagnifyingGlassPlus/>:<Plus/>}</button>
    {onFit&&<button className="round" aria-label={t('Fit to window')} onClick={onFit}><CornersOut/></button>}
    {children}
  </div>
}

// Long lists. The rows are drawn in blocks, and only the blocks near the screen exist; the others are empty boxes of the same height.
const Block=memo(function Block({as:As,items,from,render,estimate,className,style,first,all}) {
  const ref=useRef(null),height=useRef(0),[near,setNear]=useState(first)
  const shown=useRef(near);shown.current=near||all
  useEffect(()=>{
    const box=ref.current
    const observer=new IntersectionObserver(list=>{
      const e=list.at(-1)
      if(!e.isIntersecting&&shown.current&&e.boundingClientRect.height) height.current=e.boundingClientRect.height
      setNear(e.isIntersecting)
    },{root:box.closest('.scroll-area,.drawer,dialog'),rootMargin:'900px 0px'})
    observer.observe(box)
    return ()=>observer.disconnect()
  },[])
  return shown.current?<As ref={ref} data-from={from} className={className} style={style}>{items.map((x,i)=>render(x,from+i))}</As>
    :<As ref={ref} data-from={from} aria-hidden="true" style={{margin:0,height:height.current||estimate}}/>
})
// row = the expected height of one row in pixels; columns = how many items share a row; all = draw everything (print, text file); start = an item that is drawn at once, besides the first ones.
export const Blocks=memo(function Blocks({as="div",items,render,row,columns=1,size=30,className,style,all,start=0}) {
  const n=Math.max(1,Math.ceil(size/columns))*columns,out=[]
  for(let i=0;i<items.length;i+=n) {
    const part=items.slice(i,i+n)
    out.push(<Block as={as} key={i} items={part} from={i} render={render} estimate={Math.ceil(part.length/columns)*row} className={className} style={style} first={i===0||start>=i&&start<i+n} all={all}/>)
  }
  return out
})
export function useWidth() {
  const ref=useRef(null),[width,setWidth]=useState(0)
  useEffect(()=>{
    const observer=new ResizeObserver(([e])=>setWidth(Math.round(e.contentRect.width)))
    observer.observe(ref.current)
    return ()=>observer.disconnect()
  },[])
  return [ref,width]
}

// Choose people or records by typing a part of the name. The whole archive is never put in a list box.
const KIND={people:[named,years,'Search for a person'],records:[r=>loc('records',r,'title'),r=>showDate(r.date),'Search for a source']}
export function Picker({db,kind,label,selected=[],many,exclude,only,onChange}) {
  const [text,setText]=useState(''),query=useDeferredValue(text)
  const [title,detail,hint]=KIND[kind]
  const hits=query.trim()?match(db,kind,query).filter(x=>!selected.includes(x.id)&&x.id!==exclude&&(!only||only(x))).slice(0,8):[]
  const pick=id=>{setText('');onChange(many?[...selected,id]:[id])}
  return <div className="picker">
    {selected.map(id=>find(db[kind],id)).filter(Boolean).map(x=><div className="picked" key={x.id}>
      <span>{kind==='people'?<Name as="span" p={x}/>:title(x)}<small>{kind==='people'?[detail(x),weakWord(x)].filter(Boolean).join(' · '):detail(x)}</small></span>
      <button type="button" className="round" aria-label={t('Remove {name}',{name:title(x)})} onClick={()=>onChange(selected.filter(id=>id!==x.id))}><X/></button>
    </div>)}
    {(many||!selected.length)&&<input type="search" aria-label={label} placeholder={t(hint)} value={text} onChange={e=>setText(e.target.value)}
      onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(hits[0])pick(hits[0].id)}}}/>}
    {hits.map(x=><button type="button" className="option" key={x.id} onClick={()=>pick(x.id)}>{kind==='people'?<Name as="span" p={x}/>:title(x)}<small>{kind==='people'?[detail(x),weakWord(x)].filter(Boolean).join(' · '):detail(x)}</small></button>)}
    {!!query.trim()&&!hits.length&&<small>{t('No matches.')}</small>}
  </div>
}

// The side of the family: a field and its list in one frame, the same in the sheet of the tree, in the title bar and on a computer. all = what to call the choice of both sides where the word stands alone.
// inline = in a sheet: the list opens inside the frame and the sheet grows with it, because a list laid over a short sheet would be cut at its lower edge. Elsewhere it hangs under the field.
// An open list in a sheet stays open when something else is pressed: if it closed, the sheet would shrink and the button would move away under the finger.
// Keys: arrows, Home and End move, letters find, Enter or space chooses, Escape and Tab close.
// name = the row says what is chosen here, with the choice under it.
export function Side({db,side,choose,all,up,inline,name}) {
  const [open,setOpen]=useState(false),trigger=useRef(),list=useRef(),typed=useRef({text:'',at:0})
  const hide=()=>{setOpen(false);trigger.current.focus({preventScroll:true})},items=choices(db).map(([id,name,inner])=>[id,id==='all'&&all||name,inner])
  useEffect(()=>{if(open) list.current.querySelector('[aria-selected=true]')?.focus({preventScroll:true})},[open])
  function key(e) {
    if(!open) {if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();setOpen(true)}return}
    if(e.key==='Escape'){e.stopPropagation();e.preventDefault();hide();return}
    if(e.key==='Tab'){setOpen(false);trigger.current.focus({preventScroll:true});return}
    const rows=[...list.current.children],at=rows.indexOf(document.activeElement),go=i=>{e.preventDefault();rows[Math.max(0,Math.min(rows.length-1,i))]?.focus()}
    if(e.key==='ArrowDown') go(at+1); else if(e.key==='ArrowUp') go(at-1); else if(e.key==='Home') go(0); else if(e.key==='End') go(rows.length-1)
    else if(e.key.length===1&&e.key!==' '&&!e.metaKey&&!e.ctrlKey&&!e.altKey) {
      const t=typed.current;t.text=(e.timeStamp-t.at<700?t.text:'')+e.key.toLowerCase();t.at=e.timeStamp
      const from=t.text.length>1?at:at+1,hit=[...rows.slice(from),...rows.slice(0,from)].find(r=>r.textContent.toLowerCase().split(/[\s·]+/).some(w=>w.startsWith(t.text)))
      if(hit) go(rows.indexOf(hit))
    }
  }
  const field=side==='all'&&all||sideName(db,side)
  // Somebody whose grandparents are not in the archive has no sides to choose between.
  if(items.length<2) return null
  return <div className={'pop-anchor side-field'+(inline?' inline':'')+(open?' open':'')} onKeyDown={key} onBlur={e=>{if(!inline&&e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
    <button ref={trigger} className={'side'+(side==='all'?'':' chosen')} aria-haspopup="listbox" aria-expanded={open} aria-label={t('Side of the family')+': '+field} onClick={()=>setOpen(!open)}>{name?<span className="set-name"><span>{name}</span><small>{field}</small></span>:<span>{field}</span>}<CaretDown/></button>
    {open&&<>{!inline&&<div className="dismiss page" onClick={hide}/>}<div className={'side-drop'+(inline?'':' pop right')+(up?' up':'')}><div ref={list} className="side-menu" role="listbox" aria-label={t('Side of the family')}>{items.map(([id,name,inner])=>
      <button key={id} role="option" tabIndex={-1} className={inner?'inner':''} aria-selected={side===id} onClick={()=>{hide();choose(id)}}><span>{name}</span>{side===id&&<Check weight="bold" aria-hidden="true"/>}</button>)}</div></div></>}
  </div>
}
// A drawing in the tree that is no larger than what is near the screen. Safari makes very large layers coarse.
export const frame=win=>({width:win.x1-win.x0,height:win.y1-win.y0,viewBox:`${win.x0} ${win.y0} ${win.x1-win.x0} ${win.y1-win.y0}`,style:{left:win.x0,top:win.y0,overflow:'hidden'}})
