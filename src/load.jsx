// The parts of the app that are fetched when they are needed. A part is here only when all of it is: the code and its styles. Nothing is drawn from a part before that.
// Why: when a style file could not be fetched once, Vite never asked for it again, and the booklet was drawn without its look.
import React,{lazy} from 'react'
import {ListBullets} from '@phosphor-icons/react'
import {t} from './i18n'
import {code,twice} from './again'

// The one thing that the booklet and the map share and the first screen does not use. Here it is part of the first file; otherwise it would be a file of its own that could go missing.
export const ListIcon=ListBullets

// Style files that did not come. The dead link is taken away, because Vite takes a link that stands in the page for a style that is there.
const missing=new Set()
if(typeof document!=='undefined') {
  document.addEventListener('error',e=>{const l=e.target;if(l.tagName==='LINK'&&l.rel==='stylesheet'){missing.add(l.href.replace(/[?].*$/,''));l.remove()}},true)
  // For a style file the code may come all the same: whole() gets the styles before the part is used. For a code file the error goes on to whoever asked.
  addEventListener('vite:preloadError',e=>{if(/CSS/.test(e.payload?.message)) e.preventDefault()})
}
const link=href=>new Promise((yes,no)=>{const l=Object.assign(document.createElement('link'),{rel:'stylesheet',href:href+'?again='+Date.now(),onload:yes,onerror:()=>no(Error('No styles: '+href))});document.head.append(l)})
// Every style file of a part sets a property of its own on the page (--has-books: 1). That is the sign that it is in force.
export const styled=signs=>signs.every(s=>getComputedStyle(document.documentElement).getPropertyValue('--has-'+s).trim()==='1')
async function styles(signs) {
  if(styled(signs)) return
  for(const href of [...missing]) {try{await link(href);missing.delete(href)}catch{/* it may belong to another part; the sign below decides */}}
  // A link that came to nothing without an error, for example with an empty answer.
  if(!styled(signs)) for(const l of document.querySelectorAll('link[rel=stylesheet][href*="/assets/"]')) if(signs.some(s=>new RegExp('/'+FILE[s]+'-','i').test(l.href))) {const href=l.href.replace(/[?].*$/,'');await link(href);l.remove()}
  if(!styled(signs)) throw Error('No styles: '+signs)
}
const FILE={books:'Books',editor:'Editor',pictures:'PictureSheet',places:'Places',land:'Places',facts:'Facts'}

// name = what the module exports; signs = its style files. use() is what the app draws with: the part itself when it is here, otherwise one that waits for it.
const here={},asked={}
async function whole(get,signs) {
  // Once more a little later: a network that was away for a moment, or a new version on its way in.
  const m=await code(get)
  await twice(()=>styles(signs));return m
}
// The page is being loaded again because a part could not be had: what cannot stand in the address (an open form) is kept for that.
export const again=()=>store()==='1'
export function parts(get,names,signs=[]) {
  const key=names[0],load=()=>asked[key]??=whole(get,signs).then(m=>{for(const n of names) here[n]=m[n];return m}).catch(e=>{delete asked[key];throw e})
  const use=name=>{
    if(here[name]&&styled(signs)) return here[name]
    delete asked[key]
    return lazy(()=>load().then(m=>{store(null);return {default:m[name]}},()=>{
      // Still not here: the page was opened before a new version, or there is no network. The page is loaded again, once, and what was opened opens again (route.js).
      if(store()) return {default:Gone}
      store('1');reload();return new Promise(()=>{})
    }))
  }
  return {ahead:()=>load().catch(()=>{}),use}
}
function reload() {dispatchEvent(new Event('app-reloads'));location.reload()}
function store(v) {try{return v===undefined?sessionStorage.getItem('reloaded'):v?sessionStorage.setItem('reloaded',v):sessionStorage.removeItem('reloaded')}catch{return '1'}}
const Gone=()=><div className="part-gone" role="alert"><p>{t('This part could not be fetched.')}</p><button className="button" onClick={()=>{store(null);reload()}}>{t('Try again')}</button></div>
