// "Vem är du?": who the reader is, chosen once (reader.js). App opens the sheet as a dialog.
import React,{useDeferredValue,useEffect,useMemo,useRef,useState} from 'react'
import {ArrowBendUpLeft,CaretRight,Check,UserCircle} from '@phosphor-icons/react'
import {find,links,per,years} from './model'
import {families,byBirth} from './Descendants'
import {addWords,callName,named,shortName,t,whose} from './i18n'
import {mayLive} from './bookroute'
import {match} from './search'
import {notMine,readerOf} from './reader'
import {goOldest,linesOf} from './storyline'
import {SetGroup,SetName} from './TreeSettings'
import './whoami.css'

addWords({
  'Go to':'Gå till','The oldest in each family':'De äldsta i varje släkt','The tree starts from {name}':'Trädet utgår från {name}',
  'Who are you?':'Vem är du?','Change##person':'Byt','Change person. The tree starts from {name}':'Byt person. Trädet utgår från {name}','Write your name':'Skriv ditt namn',
  'No matches. Try only the first name.':'Inga träffar. Prova bara förnamnet.',
  '{name} parents are not in the archive.':'{name} föräldrar finns inte i arkivet.','{name} ancestors##go':'{name} förfäder',
  'Husband':'Make','Wife':'Maka','Husband or wife':'Make eller maka','Grandchild':'Barnbarn',
})

let opener=()=>{}
export const listenWho=f=>{opener=f}
// from = the button that asked. It gets the focus back.
export const askWho=from=>opener(from)
export const ChangeWho=({db,children,className='quiet'})=><button type="button" className={className+' who-change'} aria-haspopup="dialog" aria-label={children?undefined:t('Change person. The tree starts from {name}',{name:callName(find(db.people,readerOf(db)))})} onClick={e=>askWho(e.currentTarget)}>{children||t('Change##person')}</button>
// The parts of one control: back to one's own place, and the other way, to the oldest. On a phone 'another person instead' has its row in the sheet then.
export const hasOldest=db=>!notMine(db)&&!!linesOf(db)
export const MyPlace=({db,phone,go})=><div className="my-place"><button className="quiet to-root" onClick={go}>{!phone&&<UserCircle/>}{t('To {name}',{name:callName(find(db.people,readerOf(db)))})}</button>{!(phone&&hasOldest(db))&&<ChangeWho db={db}/>}{hasOldest(db)&&<button className="quiet to-oldest" title={t('To the oldest')} aria-label={t('To the oldest')} onClick={()=>goOldest()}>{t('Oldest##button')}</button>}</div>

// The same in the sheet with the settings of the tree, with room for whole words. from = the button that opened the sheet; it gets the focus back.
export const GoRows=({db,close,who})=><SetGroup name={t('Go to')}>
  {hasOldest(db)&&<button className="set-row to-oldest" onClick={()=>{close();goOldest()}}><SetName name={t('Farthest back')} now={t('The oldest in each family')}/><CaretRight/></button>}
  {who&&<button className="set-row who-change" aria-haspopup="dialog" onClick={()=>{close();setTimeout(()=>askWho(document.querySelector('.more-options')),0)}}><SetName name={t('Who are you?')} now={t('The tree starts from {name}',{name:callName(find(db.people,readerOf(db)))})}/><CaretRight/></button>}
</SetGroup>

// How near everybody is to the archive's own starting person: [generations up to the ones they share, steps on the way]. Over parents, brothers and sisters, children and marriages.
const nearness=db=>per(db,'nearness',()=>{
  const near=new Map([[db.root,[0,0]]]),queue=[db.root],kids=id=>id?links(db).children.get(id)||[]:[]
  for(const id of queue) {
    const p=find(db.people,id),[up,n]=near.get(id),own=n===0||near.get(id)[2]
    const add=(q,more,line)=>{if(q&&!near.has(q)&&find(db.people,q)) {near.set(q,[up+more,n+1,line]);queue.push(q)}}
    // Only on the way up does a generation count: a cousin is as near as the aunt.
    add(p.father,own?1:0,own);add(p.mother,own?1:0,own)
    for(const k of [...kids(p.father),...kids(p.mother)]) add(k.id,own?1:0)
    for(const k of kids(id)) add(k.id,0)
    for(const q of families(db).partners.get(id)?.keys()||[]) add(q,0)
  }
  return near
})
// Those who may be living, the nearest first, as far out as cousins.
const closest=db=>{
  const near=nearness(db),at=p=>near.get(p.id)
  return db.people.filter(p=>p.id!==db.root&&at(p)&&at(p)[0]<=2&&mayLive(db,p)).sort((a,b)=>at(a)[0]-at(b)[0]||at(a)[1]-at(b)[1]||byBirth(a,b))
}
const plainText=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
// The living first, and among them the nearest.
function found(db,text) {
  const near=nearness(db),words=plainText(text).split(/\s+/).filter(Boolean),of=p=>{const n=near.get(p.id)||[99,99],name=' '+plainText(named(p)+' '+(p.called||''));return [words.every(w=>name.includes(' '+w))?0:1,mayLive(db,p)?0:1,n[0],n[1]]}
  return match(db,'people',text).map(p=>[p,of(p)]).sort(([,a],[,b])=>{const i=a.findIndex((x,i)=>x!==b[i]);return i<0?0:a[i]-b[i]}).map(x=>x[0])
}
const MOST=30
export function WhoSheet({db,phone,from,choose,close}) {
  const [text,setText]=useState(''),query=useDeferredValue(text).trim(),[most,setMost]=useState(MOST),me=readerOf(db),root=find(db.people,db.root),head=useRef(null),field=useRef(null)
  const list=useMemo(()=>{
    if(query) return found(db,query)
    const near=closest(db),mine=find(db.people,me)
    return [...me===db.root?[root]:near.includes(mine)?[]:[mine],...near]
  },[db,query,me])
  useEffect(()=>setMost(MOST),[query])
  // On a phone the keyboard would cover the family, so it waits until the field is tapped.
  useEffect(()=>{(phone?head:field).current.focus({preventScroll:true})
    return ()=>{requestAnimationFrame(()=>(from?.isConnected?from:document.querySelector('.who-change')||document.querySelector('.wordmark'))?.focus({preventScroll:true}))}},[])
  return <>
    <div className="line"><h2 ref={head} tabIndex={-1}>{t('Who are you?')}</h2><button type="button" className="link done" onClick={close}>{t('Close##sheet')}</button></div>
    <form className="who-field" onSubmit={e=>{e.preventDefault();const p=text.trim()&&found(db,text)[0];if(p) choose(p.id)}}><label htmlFor="who-name">{t('Write your name')}</label><input ref={field} id="who-name" type="search" enterKeyHint="search" autoComplete="off" autoCapitalize="words" spellCheck={false} value={text} onChange={e=>setText(e.target.value)}/></form>
    <span className="sr" role="status">{query&&t('Results: {n}',{n:list.length})}</span>
    {!query&&me!==db.root&&<button type="button" className="who-row who-back" onClick={()=>choose(db.root)}><ArrowBendUpLeft aria-hidden="true"/><span>{t('Back to {name}',{name:callName(root)})}</span></button>}
    <ul className="who-list">{list.slice(0,most).map(p=><li key={p.id}><button type="button" className="who-row" data-who={p.id} title={named(p)} aria-current={p.id===me?'true':undefined} onClick={()=>choose(p.id)}><span>{shortName(p)}</span>{p.id===me&&<Check weight="bold" aria-hidden="true"/>}<em>{years(p)}</em></button></li>)}</ul>
    {list.length>most&&<button type="button" className="link" onClick={()=>setMost(most+100)}>{t('Show more')}</button>}
    {query&&!list.length&&<p>{t('No matches. Try only the first name.')}</p>}
  </>
}
// Somebody whose parents the archive does not know, as those who married into the family: the chart has only the one card, so the lines beside it are one tap away.
export function OtherLines({db,id,go}) {
  const p=find(db.people,id),kids=[...links(db).children.get(id)||[]].sort(byBirth),mates=[...families(db).partners.get(id)?.keys()||[]].map(x=>find(db.people,x)).filter(Boolean),list=[...mates,...kids]
  return <div className="other-lines"><p>{t('{name} parents are not in the archive.',{name:whose(callName(p))})}</p>{list.length>0&&<ul>{list.map(q=><li key={q.id}><button type="button" className="button" data-line={q.id} onClick={()=>go(q.id)}>{t('{name} ancestors##go',{name:whose(callName(q))})}</button></li>)}</ul>}</div>
}
