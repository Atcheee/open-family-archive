// "Mina ändringar": what the reader has changed, added or removed, and a way to drop it again.
import React,{useMemo,useState} from 'react'
import {X} from '@phosphor-icons/react'
import {find} from './model'
import {changes,drop} from './store'
import {loc,t,named,val,place,showDate} from './i18n'

const LABEL={name:'Full name',called:'Called name',birth:'Birth date',death:'Death date',status:'Status',father:'Father',mother:'Mother',story:'Story',proof:'Proof of parents',facts:'Facts',links:'Links',notes:'Notes',photo:'Photo',
  title:'Title',root:'Starting person',kind:'Record type',date:'Date',description:'Description',citation:'Citation',url:'Source URL',image:'Image',language:'Original language',text:'Original text',translation:'English translation',
  place:'Place',people:'Linked people',records:'Attached records',lat:'Latitude',lon:'Longitude'}
const short=s=>s.length>150?s.slice(0,150).trimEnd()+' …':s
function shown(db,k,v) {
  if(v==null||v===''||Array.isArray(v)&&!v.length) return t('Empty')
  if(['birth','death','date'].includes(k)) return showDate(v)
  if(['status','kind','language','title'].includes(k)) return val(v)
  if(k==='place') return place(v)
  if(['father','mother','root'].includes(k)) {const p=find(db.people,v);return p?named(p):t('Empty')}
  if(k==='photo'||k==='image') return t('A picture')
  if(Array.isArray(v)) return short(v.map(id=>k==='people'?find(db.people,id):find(db.records,id)).filter(Boolean).map(x=>x.name?named(x):x.title).join(', '))
  return short(String(v))
}
function heading(db,c) {
  if(c.kind==='tree') return t('Title and starting person')
  if(c.kind==='people') return named(c.row)
  if(c.kind==='places') return place(c.row.name)
  const who=c.kind==='events'?c.row.people.slice(0,2).map(id=>find(db.people,id)).filter(Boolean).map(named).join(', '):''
  return [val(c.row.title),who].filter(Boolean).join(' · ')
}
const NOTE={added:'Added by you',deleted:'Removed by you'}
export function Changes({db,seed,lang,close,commit,showExample,openPerson,openRecord}) {
  const list=useMemo(()=>db.fromFile?[]:changes(db,seed),[db,seed])
  const [asking,ask]=useState(false)
  const open=c=>c.type==='deleted'?null:c.kind==='people'?()=>openPerson(c.id):c.kind==='records'?()=>openRecord(c.id):null
  return <><div className="line"><h1>{t('My changes')}</h1><button className="round" onClick={close} aria-label={t('Close')}><X/></button></div>
    {db.fromFile?<><p>{t('This is your own tree. It is saved in this browser only.')}</p><button className="button" onClick={showExample}>{t('Look around an example')}</button></>:
    !list.length?<p>{t('You have not changed anything in the archive.')}</p>:<>
      <p>{t('Saved in this browser only. They come along when the archive gets new research.')}</p>
      {list.map(c=>{const go=open(c),title=heading(db,c);return <section className="change" key={c.kind+c.id}>
        <h3>{go?<button onClick={go}>{title}</button>:title}</h3>
        {NOTE[c.type]&&<small>{t(NOTE[c.type])}</small>}
        {c.fields.map(k=><div className="field-change" key={k}><small>{t(LABEL[k]||k)}</small><p>{shown(db,k,c.row[k])}</p><small>{t('The archive:')} {shown(seed,k,['people','records','events'].includes(c.kind)&&typeof c.old[k]==='string'?loc(c.kind,c.old,k):c.old[k])}</small></div>)}
        <button className="link" aria-label={t('Drop the change to {name}',{name:title})} onClick={()=>commit(drop(db,seed,c),{keep:true,say:'The change is dropped'})}>{t('Drop this change')}</button>
      </section>})}
      <div className="drop-all">{asking?<><p>{t('Drop all your changes ({n})? The archive is then shown without them.',{n:list.length})}</p>
        <div className="pair"><button className="button" onClick={()=>ask(false)}>{t('Cancel')}</button><button className="button primary" onClick={()=>commit({...seed},{reset:true,say:'Your changes are dropped'})}>{t('Drop all')}</button></div></>:
        <button className="link" onClick={()=>ask(true)}>{t('Drop all my changes')}</button>}</div>
    </>}
  </>
}
