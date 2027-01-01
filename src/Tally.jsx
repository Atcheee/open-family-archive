// How many ancestors stand above a person, in figures: first and largest those who are sure all the way, then the probable and the unchecked ones, each with its mark. n = what aboveEach (sidecount.js) says. Nothing is shown for none.
import React from 'react'
import {Mark,Modal} from './parts'
import {callName,getLang,named,t,whose} from './i18n'

const number=n=>n.toLocaleString(getLang()==='sv'?'sv-SE':'en-GB')
const LEFT=['probable','lead']
export const Figures=({n,before='+',after=''})=><span className="figures">{n.sure>0&&<b>{before}{n.sure}</b>}{LEFT.map(s=>n[s]>0&&<i key={s}><Mark s={s}/>{n[s]}</i>)}{after&&<em>{after}</em>}</span>
const WORDS={sure:['{n} sure ancestor','{n} sure ancestors'],probable:['{n} probable##above','{n} probable##above'],lead:['{n} unchecked##above','{n} unchecked##above']}
export const word=(s,n)=>t(WORDS[s][n===1?0:1],{n:number(n)})
export const inWords=n=>['sure',...LEFT].filter(s=>s==='sure'||n[s]>0).map(s=>word(s,n[s])).join(', ')
// On a card in the focus view: a button of its own beside the card's, because a tap on the card goes to the person.
export const Tally=({p,n,open})=>n.all>0&&<button type="button" className="kin-count" title={inWords(n)} aria-haspopup="dialog" aria-label={t('Above {name}: {what}',{name:named(p),what:inWords(n)})} onClick={open}><Figures n={n}/></button>
const WHY={sure:'Confirmed or named in the church books all the way up from {name}.',probable:'Somebody on the way up is only probable.',lead:'Somebody on the way up is an unchecked lead from other people’s trees.'}
export const TallySheet=({p,n,close})=><Modal className="phone-sheet kin-tally" label={t('{name} ancestors',{name:whose(callName(p))})} close={close}>
  <div className="line"><h2>{t('{name} ancestors',{name:whose(callName(p))})}</h2><button className="link done" onClick={close}>{t('Close##sheet')}</button></div>
  <dl>{['sure',...LEFT].filter(s=>n[s]>0).map(s=><div key={s}><dt>{s!=='sure'&&<Mark s={s}/>}{word(s,n[s])}</dt><dd>{t(WHY[s],{name:callName(p)})}</dd></div>)}</dl>
  {n.sure<n.all&&<p>{t('{n} in all',{n:number(n.all)})}</p>}
</Modal>
