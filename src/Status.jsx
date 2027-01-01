// How well a person is proved, shown in the same way wherever a name is read: the story, the booklets, and the lists under a chapter.
// The marks are those of the tree (Mark in parts.jsx). The name differs as well, not only the colour: a whole line under it for what is proved, dashed for probable, dotted and slanted for an unchecked lead.
import React,{createContext,useContext,useEffect,useRef,useState} from 'react'
import {Mark,Modal,Shape,usePhone} from './parts'
import {find,lineage,per,standing} from './model'
import {heldBack} from './bookroute'
import {readerOf} from './reader'
import {listWord} from './marriedin'
import {callName,getLang,loc,named,showDate,t} from './i18n'

// From the proved to the unchecked: the short word, its full name, what it says in one look, and the rule of the archive. These are the only texts about what the marks mean; every place that explains a mark takes them from here.
export const LEVELS=[
  ['sure','Confirmed','Confirmed in parish records##level','The sources show the relationship, and the birthday is checked twice','The person’s own birth entry has been read, with day and parish, and a later page repeats the same day, month and year for the same person. The relationship stands in a source, and the person is established twice.'],
  ['named','Named','Named in a parish record##level','The sources show the relationship, but the birthday is not checked twice','A page states the relationship in words for a named person: a birth entry that names the parents, an estate inventory with “the son Petter”, a household page with “son Hans” under the couple. The birthday is not proved twice. A mother also counts here when she is named as the father’s wife, with the same name, both before and after the birth of the child. A father counts in the same way when a source names the mother and the child’s last name comes from his first name.'],
  ['family','Family account##word','Family account##word','Told by the family##level','From the family, not from a source.'],
  ['probable','Probable##mark','Probable##mark','Much agrees, such as farm, name and years, but no source says it','No page states the relationship in words. It rests on things such as the same farm, names and years that agree, or godparents.'],
  ['lead','Unchecked##mark','Lead from a published tree, not checked##level','From somebody else’s family tree or a book, not checked by us','Taken from a published family tree or a book. No original source has been read for this, and it may be wrong.'],
]
export const TIE='Confirmed and Named are both proved in sources. The difference is that the birthday of a confirmed person stands on two pages that agree with each other.'
export const FEW='Before about 1750 the household books seldom give whole birthdays, and some birth books begin late or have been lost.'
const level=s=>LEVELS.find(x=>x[0]===s)
export const statusWord=s=>s?t(level(s)[1]):''
export const statusMeaning=s=>s?t(level(s)[3]):''
export const statusRule=s=>s?t(level(s)[4]):''
export const statusName=s=>s?t(level(s)[2]):''
export const byStatus=people=>{const n=p=>(LEVELS.findIndex(x=>x[0]===standing(p))+1)||9;return [...people].sort((a,b)=>n(a)-n(b))}

// In a list the years are followed by the word, but only for somebody who is not proved: 'f. 1721 · Trolig'.
// Somebody who is not a blood relative gets that word as well (marriedin.js).
export const weakWord=p=>[['probable','lead'].includes(standing(p))&&statusWord(standing(p)),listWord(p)].filter(Boolean).join(' · ')
// Paper and the text file have the word as well, because a text file has no marks.
export const OnPaper=createContext(false)

// Why somebody has the mark they have, in the archive's own words. first = what the mark rests on; doubt = what is missing for somebody who is probable; from and would = where the name of an unchecked lead comes from, and what would confirm it.
const DOUBT={sv:/\btrolig|eftersom|ingen (?:\S+ )?(?:handling|notis|källa|sida)|säger (?:det )?inte|inte säker|osäker|saknas|går inte att|inte (?:hittad|funnen|läst|bevisa)|stämmer/i,en:/\bprobable|because|\bno (?:\S+ )?(?:record|entry|source|page)|does not (?:say|name|prove)|not (?:certain|proved|found|read)|uncertain|missing|cannot|\bfits?\b/i}
export function sentences(text) {
  const out=[]
  for(const x of (text||'').split(/\n+|(?<=(?:[^\d\s]|\d{4})[.!?]["”’)]?)\s+(?=["“”(]?\p{Lu})/u)) {
    const s=x.trim()
    if(s) /\b(?:f|d|s|nr|no|ca|dvs|St|p|vol|kl)\.$/i.test(out.at(-1)||'')?out[out.length-1]+=' '+s:out.push(s)
  }
  return out
}
export function reasonOf(p,lang) {
  const s=standing(p),proof=loc('people',p,'proof')||'',said=[...sentences(proof),...sentences(loc('people',p,'notes')||'')].filter(x=>x.length>28&&!/^(?:Parents|Föräldrar)\b.{0,24}(?:not known|not found|inte kända|inte funna)\S*$/i.test(x))
  if(s==='lead') {
    const rest=sentences(proof.split('\n').slice(1).join('\n')),would=rest.find(x=>/bekräfta|would confirm/i.test(x)),from=rest.find(x=>x!==would&&/släktträd|studie|\bbok\b|\.(?:se|com|nu|org|net)\b|tree|study|book/i.test(x))||rest[0]
    return {first:'',doubt:'',from:from||'',would:would&&would!==from?would:''}
  }
  const doubt=s==='probable'?said.find(x=>DOUBT[lang].test(x))||'':'',first=sentences(proof).find(x=>x.length>28)||''
  return {first:first===doubt?'':first,doubt,from:'',would:''}
}

// The name with its mark. bare = the mark already stands beside it (Face). children = the words to show, when they are not the whole name. rest = the name goes on from an earlier page and has its mark there. as = 'a' in running text, 'span' inside a button.
export function Name({p,as:As='a',rest,bare,children,...more}) {
  const s=standing(p),text=children??named(p),paper=useContext(OnPaper),[,first,after]=/^(\S+)([\s\S]*)$/.exec(text)||[,text,'']
  return <As data-who={p.id} className={'who who-'+(s||'none')} {...As==='a'?{href:'#person/'+p.id}:{}} data-rest={rest||undefined} {...more}>{s&&!rest&&!bare?<span className="who-first"><Mark s={s} label={statusWord(s)}/>{first}</span>:first}{after}{paper&&weakWord(p)&&` (${weakWord(p).toLowerCase()})`}</As>
}
// Pieces of text and [text, 'p', id], from linkNames.
export const Named=({runs,find,open})=>runs.map((r,i)=>typeof r==='string'?r:<Name key={i} p={find(r[2])} onClick={e=>{e.preventDefault();open(r[2])}}>{r[0]}</Name>)

// What a chapter rests on, when that is not proved. Nothing is said about a chapter where everybody is confirmed or named.
export function basisOf(people) {
  const of=s=>people.filter(p=>standing(p)===s),weak=of('probable'),leads=of('lead').length>0
  return weak.length||leads?{weak,leads,partly:people.length>weak.length}:null
}
export const basisText=b=>b.weak.length?t(b.partly?'Rests partly on probable links: ':'Rests on probable links: '):''
export const leadText=()=>t('The names with a dotted line come from other people’s family trees and have not been checked.')

// How many of the direct ancestors of the starting person have each status, each of them once.
export const statusCounts=people=>LEVELS.map(([s])=>({s,n:people.filter(p=>standing(p)===s).length})).filter(x=>x.n)
const ancestors=db=>per(db,'ancestors',()=>[...new Map(lineage(db,readerOf(db)).nodes.filter(n=>n.path).map(n=>[n.p.id,n.p])).values()])
// A piece of line that ends in its mark, as the two look together in a chart: heavy, thin, dashed, dotted. What the family told is no step on that ladder and has no line.
// label = the word for a screen reader, where it does not stand beside.
export const Sure=({s,label})=><svg className={'sure-line mark-'+s} viewBox="0 -6 40 12" {...label?{role:'img','aria-label':statusWord(s)}:{'aria-hidden':true}}>{s!=='family'&&<path className="stroke" d="M1 0H28"/>}<g className={'point '+s} transform="translate(34 0)"><Shape s={s}/></g></svg>
const Rule=({s})=><><p>{statusRule(s)}</p>{(s==='sure'||s==='named')&&<p>{t(TIE)}</p>}{s==='named'&&<p>{t(FEW)}</p>}</>
// The key: one row for each, the strongest first. A tap on a row opens the rule.
// First of all whether it is sure or not; the levels are kinds of the one or the other.
const GROUPS=[['Sure##group','The relationship is proved, or told by the family.',['sure','named','family']],['Not sure##group','The relationship may be wrong.',['probable','lead']]]
const number=n=>n.toLocaleString(getLang()==='sv'?'sv-SE':'en-GB')
export function Legend({db}) {
  const n=new Map(statusCounts(ancestors(db)).map(x=>[x.s,x.n]))
  return <div className="key">{GROUPS.map(([head,why,list])=><React.Fragment key={head}><div className="key-group" title={t('Direct ancestors of {name}, each counted once',{name:callName(find(db.people,readerOf(db)))})}><b>{t(head)}</b><em>{t('{n} ancestors',{n:number(list.reduce((sum,s)=>sum+(n.get(s)||0),0))})}</em><small>{t(why)}</small></div>{list.map(level).map(([s,,name,short])=><details key={s} data-s={s}><summary><Sure s={s}/><span><b className={'who-'+s}>{t(name)}</b><small>{t(short)}</small></span><em>{number(n.get(s)||0)}</em></summary><Rule s={s}/></details>)}</React.Fragment>)}</div>
}

// ---- What a mark means, asked where it stands. ask() opens the sheet over whatever is open; AskSheet stands once, in App.
let asker=()=>{}
// from = the button that asked: it gets the focus back. Safari does not give a tapped button the focus by itself.
export const ask=(s,id,from)=>asker({s,id,from})
// The mark with its word as a button. bare = only the mark, where the word stands beside it already.
export const Ask=({s,id,bare,children,className='',evidence,onSource})=>s?<button type="button" className={'ask '+(bare?'bare ':'')+className} data-ask={s} aria-haspopup="dialog" aria-label={t('{word}: what does it mean?',{word:typeof children==='string'?children:statusWord(s)})} onClick={e=>{e.stopPropagation();asker({s,id,from:e.currentTarget,evidence,onSource})}}><Mark s={s}/>{!bare&&<span>{children||statusWord(s)}</span>}</button>:null
// Under a list of people, whose rows open the person: each status that is there can be asked about.
export function Asks({people}) {
  const list=LEVELS.map(x=>x[0]).filter(s=>people.some(p=>standing(p)===s))
  return list.length?<div className="asks off-paper" role="group" aria-label={t('What do the marks mean?')}>{list.map(s=><Ask key={s} s={s}/>)}</div>:null
}
// What the archive has for this one person, by rule and not by reading its texts: a page of the birth register where the person stands first and whose day is their birthday; no page of that register at all; no page of any kind.
export function ownLine(db,p) {
  const s=standing(p);if(!['named','probable','lead'].includes(s)||heldBack(db,p)) return ''
  const pages=db.records.filter(r=>r.people.includes(p.id)),births=pages.filter(r=>r.kind==='Birth register')
  if(!pages.length) return t('No page in the archive')
  if(/^\d{1,2} [A-Z][a-z]{2} \d{4}$/.test(p.birth||'')&&births.some(r=>r.people[0]===p.id&&r.date===p.birth)) return t('Birth entry {date}',{date:showDate(p.birth)})
  return births.length?'':t('No birth entry in the archive')
}
// The answer first: one short line, and one about this person. The rule is behind Mer.
export const Meaning=({s,own})=><div className="meaning"><p className="in-short">{statusMeaning(s)}</p>{own&&<p className="own-line">{own}</p>}<details><summary>{t('More##rule')}</summary><Rule s={s}/></details></div>
export const LEGEND='How sure it is'
// sides(close) = the drawing of how far back each side is sure, above the key.
export function AskSheet({db,sides}) {
  const [what,setWhat]=useState(null),from=useRef(null),phone=usePhone()
  useEffect(()=>{asker=w=>{from.current=w.from||document.activeElement;setWhat(w)};return ()=>{asker=()=>{}}},[])
  if(!what) return null
  const {s,id}=what,p=id&&find(db.people,id),own=p&&standing(p)===s&&ownLine(db,p),close=()=>{setWhat(null);requestAnimationFrame(()=>from.current?.isConnected&&from.current.focus({preventScroll:true}))}
  const heading=what.evidence?.topic || (s?statusName(s):t(LEGEND))
  return <Modal className={(phone?'phone-sheet ':'')+'ask-sheet'} label={heading} close={close}>
    <div className="line"><h2>{s && !what.evidence?.topic && <Mark s={s}/>}{heading}</h2><button className="link done" onClick={close}>{t('Close##sheet')}</button></div>
    {what.evidence && p && !heldBack(db,p) && <div className="book-evidence">
      {!what.evidence.topic && <h3>{named(p)}</h3>}
      <p>{what.evidence.reason}</p>
      {what.evidence.records.map(id=>{
        const record=find(db.records,id)
        return record && <button className="link" key={id} onClick={()=>{
          close()
          requestAnimationFrame(()=>what.onSource(id))
        }}>{loc('records',record,'title')}</button>
      })}
    </div>}
    {s?<>{!what.evidence?.topic && <Meaning s={s} own={what.evidence?'':own}/>}<button className="link all-marks" onClick={()=>setWhat({})}>{t('Compare all the marks')}</button></>:<>{sides?.(()=>setWhat(null))}<Legend db={db}/></>}
  </Modal>
}
