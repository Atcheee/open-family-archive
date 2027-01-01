// One event to read: when, where, what is told, who was there and on which pages.
import React from 'react'
import {X} from '@phosphor-icons/react'
import {find,who,years} from './model'
import {Untranslated} from './parts'
import {Name} from './Status'
import {loc,place,showDate,t,untranslated} from './i18n'

export function EventCard({db,id,close,openPerson,openRecord}) {
  const e=find(db.events,id);if(!e) return null
  const pages=(e.records||[]).map(r=>find(db.records,r)).filter(Boolean),title=loc('events',e,'title')
  return <div className="event-card"><div className="line"><h1>{title}</h1><button className="round" onClick={close} aria-label={t('Close')}><X/></button></div>
    <p className="apart">{[showDate(e.date),place(e.place)].filter(Boolean).map(x=><span key={x}>{x}</span>)}</p>
    {e.story&&<><p className="reading-text" lang={untranslated('events',e,'story')?'en':undefined}>{loc('events',e,'story')}</p><Untranslated kind="events" item={e} field="story"/></>}
    {who(db,e.people).map(p=><button key={p.id} className="row" data-p={p.id} onClick={()=>openPerson(p.id)}><span><Name as="span" p={p}/><small>{years(p)}</small></span></button>)}
    {pages.map(r=><button key={r.id} className="row" data-r={r.id} onClick={()=>openRecord(r.id)}><span>{loc('records',r,'title')}<small>{showDate(r.date)}</small></span></button>)}
    </div>
}
