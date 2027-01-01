// The settings of the tree on a phone.
// The same rule as in the main menu: a heading, and under it one filled field with its rows. Everything on the field can be pressed; text on the bare paper is only for reading.
// A row says what it is, and under that what is chosen now. The sign at the right says what a press does: an arrow opens it here, a picture does it at once.
import React,{useEffect,useId,useRef,useState} from 'react'
import {Minus,Plus} from '@phosphor-icons/react'
import {t} from './i18n'
import './settings.css'

export function SetGroup({name,note,children}) {
  const id=useId()
  return <section className="set-group" aria-labelledby={id}><h3 id={id}>{name}</h3><div className="set-rows">{children}</div>{note&&<div className="set-note">{note}</div>}</section>
}
export const SetName=({name,now})=><span className="set-name"><span>{name}</span>{now&&<small>{now}</small>}</span>

// How far back: drag, or one step at a time. The number follows the finger; the tree is drawn again when the finger rests, because a large tree is heavy to draw.
// seen = how many generations the tree has now (fewer than asked for where the family ends).
export function Generations({least,most,value,seen,set}) {
  const [n,setN]=useState(value),wait=useRef(0),id=useId()
  useEffect(()=>{setN(value)},[value])
  useEffect(()=>()=>clearTimeout(wait.current),[])
  const go=(x,soon=0)=>{const to=Math.max(least,Math.min(most,x));setN(to);clearTimeout(wait.current);wait.current=setTimeout(()=>set(to),soon)}
  const said=t('{n} of {all}',{n:n===value?seen:n,all:most})
  return <div className="gens" role="group" aria-labelledby={id}>
    <p><span id={id}>{t('Generations##back')}</span><output className="gens-now">{said}</output></p>
    <div className="gens-pull">
      <button className="round" aria-label={t('Fewer generations')} disabled={n<=least} onClick={()=>go(n-1)}><Minus/></button>
      <input type="range" min={least} max={most} step="1" value={n} aria-labelledby={id} aria-valuetext={said} style={{'--at':(n-least)/Math.max(1,most-least)}} onChange={e=>go(+e.target.value,180)}/>
      <button className="round" aria-label={t('More generations')} disabled={n>=most} onClick={()=>go(n+1)}><Plus/></button>
    </div>
    <button className="every" disabled={n>=most} onClick={()=>go(most)}>{t('Show all {n}##generations',{n:most})}</button>
  </div>
}
