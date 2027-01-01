// The guide for searching on one's own: what to do next about a person, which book can answer it, and what the page that was found changes (steps.js).
// The visitor reads the page and answers questions about it. The level follows from the answers, by the rules that are written under 'How sure it is'.
import React,{useId,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {ArrowUpRight,CaretRight,X} from '@phosphor-icons/react'
import {find,lineage,standing} from './model'
import {readerOf} from './reader'
import {Mark} from './parts'
import {statusWord} from './Status'
import {callName,getLang,kin,named,place as placeName,showDate,stored,t,val} from './i18n'
import {FIRST,answerAsk,answerBirth,answerLink,answerParents,answerSecond,askAgain,nextStep,setAside,todo,wholeDay} from './steps'
import './nextwords'
import './next.css'

const READING='https://sok.riksarkivet.se/digitala-forskarsalen'
// kind = the kind of source it is stored as. link = where the book is read.
const BOOKS={
  birth:{kind:'Birth register',name:'Birth and baptism book',text:'Names the child and the day, and nearly always both parents.',link:READING},
  household:{kind:'Household register',name:'Household book',text:'Lists everybody on a farm together, often with birthdays and the parish they came from. It is called husförhörslängd until 1895 and församlingsbok after that.',link:READING},
  inventory:{kind:'Estate inventory',name:'Estate inventory',text:'Made after a death. It names the husband or wife and all the children, also those who had moved away.',link:'https://sok.riksarkivet.se/bouppteckningar'},
  moving:{kind:'Moving list',name:'Moving list',text:'Written when somebody left a parish or came to a new one. It often repeats the birthday and the parish of birth.',link:READING},
  death:{kind:'Death register',name:'Death and burial book',text:'Gives the age at death, sometimes in years, months and days, so that the birthday can be worked out.',link:READING},
  tax:{kind:'Tax list',name:'Tax list',text:'Names the farmer on each farm, year by year. A son who takes over stands on the same farm after his father. Kept from {a} to {b}.',link:'https://sok.riksarkivet.se/mantalslangder'},
  court:{kind:'Court record',name:'Court book',text:'Inheritance and sales of farms within the family. Slow to read, but it can say in words who was whose son.',link:READING},
}
// One line that says what to do. Used on the person's page, in the list and as the heading.
export function stepTitle(s) {
  const name=callName(s.p),child=s.child&&callName(s.child)
  return {
    odd:()=>t('Check the years of {name}',{name}),
    ask:()=>t('Ask the family about {name}',{name}),
    link:()=>t(s.side==='father'?'Show that {name} is the father of {child}':'Show that {name} is the mother of {child}',{name,child}),
    birth:()=>t('Find the birth entry of {name}',{name}),
    second:()=>t('Find the birthday of {name} on a second page',{name}),
    parents:()=>t(s.missing.length===2?'Find the parents of {name}':s.missing[0]==='father'?'Find the father of {name}':'Find the mother of {name}',{name}),
  }[s.key]?.()||''
}
// The row on a person's page. Nothing when there is nothing left to do.
export function NextRow({db,id,edit}) {
  const s=useMemo(()=>nextStep(db,id),[db,id]);if(s.key==='done') return null
  return <button type="button" className={'next-row'+(s.key==='odd'?' odd':'')} onClick={()=>edit({type:'step',id})}><span><small>{t(s.key==='odd'?'Something cannot be right':'Next step')}</small>{stepTitle(s)}</span><CaretRight aria-hidden="true"/></button>
}

const ODD={
  'dead before born':x=>t('{a} dies in {death}, before the birth in {birth}.',{a:callName(x.a),death:x.a.death,birth:x.a.birth}),
  'very old':x=>t('{a} would have been {n} years old. Two people with the same name may have become one.',{a:callName(x.a),n:x.n}),
  'parent younger':x=>t('{a} is born after {b}, who is said to be their child.',{a:callName(x.a),b:callName(x.b)}),
  'parent too young':x=>t('{a} would have been {n} years old when {b} was born.',{a:callName(x.a),b:callName(x.b),n:x.n}),
  'parent too old':x=>t('{a} would have been {n} years old when {b} was born.',{a:callName(x.a),b:callName(x.b),n:x.n}),
  'parent dead':x=>t('{a} was dead when {b} was born.',{a:callName(x.a),b:callName(x.b)}),
}
function why(s) {
  const name=callName(s.p),word=statusWord(standing(s.p))
  return {
    odd:()=>t('Often two people with the same name have become one, or a year has been typed wrong. Settle this first. Everything further back rests on it.'),
    ask:()=>t('The church books are closed for seventy years, so the family is the best source here. Ask somebody who knew {name}, and look for letters, photographs and funeral cards.',{name}),
    link:()=>s.shut?t('The birth entry of {child} is closed for seventy years. But {name} has died, and an estate inventory names the children.',{name,child:callName(s.child)})
      :t('{name} is marked {word}. One page that names both of them, as parent and child, settles it.',{name,word:word||t('without a level')}),
    birth:()=>t('The entry gives the day and the parish, and it names the parents. That takes you one generation further back.'),
    second:()=>t('One birth entry can belong to somebody else with the same name. When a later page has the same day, month and year, {name} becomes Confirmed.',{name}),
    parents:()=>s.entry?t('The birth entry is here already, but not everybody in it is in the tree. Read it again, or look for {name} as a child in a household book.',{name}):s.books.length?t('Look for a page where {name} is a child at home.',{name}):t('The church books are closed for seventy years. Write the names if you or somebody in the family knows them.'),
  }[s.key]()
}
function where(s) {
  const at=s.place&&placeName(s.place),y=s.year
  const who=callName(s.key==='link'?s.child:s.p)
  if(s.key==='link'&&s.shut) return t('You need to know where {name} lived at the time of death, {year}.',{name:callName(s.p),year:/\d{4}/.exec(s.p.death)?.[0]||''})
  if(at&&y) return t('Look in {place}, around {year}, for {name}.',{place:at,year:y,name:who})
  if(at) return t('Look in {place} for {name}. The year is not known, so begin where you have a page and go backwards.',{place:at,name:who})
  return y?t('The parish where {name} was born is not known yet. Later pages often give it: a household book, a moving list or an estate inventory. The year is about {year}.',{name:who,year:y}):t('Neither the parish nor the year is known for {name}. Begin with the latest page you have and go backwards.',{name:who})
}
// An inventory from the last hundred years or so is a paper that has to be ordered.
const LATE=1900,ORDER='https://riksarkivet.se/utforska-och-bestall/bestall-kopior-och-undersokningsuppdrag/bouppteckningar'
const lateInventory=(id,s)=>id==='inventory'&&+(/\d{4}/.exec(s.p.death)?.[0]||0)>=LATE
const Book=({id,s})=>{const late=lateInventory(id,s),b=late?{...BOOKS[id],link:ORDER}:BOOKS[id];return <div className="next-book"><h3>{t(b.name)}</h3><p>{t(b.text,{a:FIRST.taxFrom,b:FIRST.taxTo})}</p>{late&&<p>{t('One from the 1900s is seldom online. Riksarkivet can copy those made until 30 June 2001, and Skatteverket has the later ones. Ask what it costs first. They need the name, the day of birth, the day of death and the last address.')}</p>}<a className="link" href={b.link} target="_blank" rel="noreferrer">{t('Open at Riksarkivet')}<ArrowUpRight aria-hidden="true"/></a></div>}

const words={side:s=>getLang()==='sv'?(s==='father'?'Far':'Mor'):s==='father'?'Father':'Mother',
  proof:(says,a)=>says==='family'?t('from the family.##proof'):t(says==='yes'?'named in {page}.##proof':'Probable. The page fits, but does not say it: {page}.##proof',{page:[val(a.kind),a.citation].filter(Boolean).join(', ')})}
const Choice=({name,value,now,set,title,text})=><label className="next-choice"><input type="radio" name={name} value={value} checked={now===value} onChange={()=>set(value)}/><span>{title}{text&&<small>{text}</small>}</span></label>

function Form({db,s,save,back}) {
  const id=useId(),birth=s.key==='birth',first=useRef(null),box=useRef(null),books=birth?['birth']:s.books.length?s.books:[]
  const q=side=>find(db.people,s.p[side]),[a,setA]=useState(()=>({book:books[0]||'',says:s.key==='parents'?(books.length?'':'family'):'',same:'',citation:'',url:'',text:'',date:'',
    birth:birth&&wholeDay(s.p.birth)?showDate(s.p.birth):'',place:birth&&s.place?placeName(s.place):'',father:birth&&q('father')?named(q('father')):'',mother:birth&&q('mother')?named(q('mother')):''})),[wrong,setWrong]=useState({})
  const put=(k,v)=>{setA(x=>({...x,[k]:v}));setWrong(w=>({...w,[k]:undefined}))},name=callName(s.p),told=a.says==='family'
  useLayoutEffect(()=>{box.current?.querySelector('input,select')?.focus({preventScroll:true})},[])
  function submit(e) {
    e.preventDefault()
    const day=stored.date(a.birth.trim()),bad={}
    if(s.key==='link'&&!a.says) bad.says=t('Choose what the page says.')
    if(s.key==='parents'&&!a.says) bad.says=t('Choose what it rests on.')
    if(s.key==='parents'&&!s.missing.some(k=>a[k].trim())) bad[s.missing[0]]=t('Write at least one name.')
    if((birth||s.key==='second')&&!wholeDay(day)) bad.birth=t('Write the whole day, such as 4 Aug 1871.')
    if(birth&&!a.same) bad.same=t('Choose how you know it.')
    if(!told&&!a.citation.trim()) bad.citation=t('Write where the page is, so that it can be found again.')
    if(a.url.trim()&&!/^https?:\/\/\S+$/i.test(a.url.trim())) bad.url=t('A link begins with https://')
    setWrong(bad)
    if(Object.keys(bad).length) {requestAnimationFrame(()=>box.current?.querySelector('[aria-invalid=true],.next-bad input')?.focus());return}
    const kind=BOOKS[a.book]?.kind||'Birth register',about=s.key==='link'?named(s.child):named(s.p)
    const answer={...a,kind,birth:day,place:stored.place(a.place.trim()),citation:a.citation.trim(),url:a.url.trim(),text:a.text.trim(),date:s.key==='second'?'':stored.date(a.date.trim()),title:val(kind)+': '+about}
    save({link:answerLink,birth:answerBirth,second:answerSecond,parents:answerParents}[s.key](db,s,answer,words),answer)
  }
  const Field=(k,label,more={})=>{const Tag=more.area?'textarea':'input';return <div className="next-field" key={k}><label htmlFor={id+k}>{label}{more.maybe&&<em> {t('(if you want)')}</em>}</label><Tag id={id+k} name={k} value={a[k]} autoComplete="off" placeholder={more.hint} inputMode={more.mode} rows={more.area?3:undefined} aria-invalid={!!wrong[k]||undefined} aria-describedby={wrong[k]?id+k+'x':undefined} onChange={e=>put(k,e.target.value)}/>{wrong[k]&&<p className="next-wrong" id={id+k+'x'} role="alert">{wrong[k]}</p>}</div>}
  const Group=(k,legend,list)=><fieldset className={wrong[k]?'next-bad':undefined}><legend>{legend}</legend>{list.map(([value,title,text])=><Choice key={value} name={id+k} {...{value,title,text}} now={a[k]} set={v=>put(k,v)}/>)}{wrong[k]&&<p className="next-wrong" role="alert">{wrong[k]}</p>}</fieldset>
  const child=s.child&&callName(s.child)
  return <form ref={box} className="next-form" onSubmit={submit} noValidate>
    {!told&&books.length>1&&<div className="next-field"><label htmlFor={id+'book'}>{t('Which book is it?')}</label><select id={id+'book'} value={a.book} onChange={e=>put('book',e.target.value)}>{books.map(b=><option key={b} value={b}>{t(BOOKS[b].name)}</option>)}</select></div>}
    {s.key==='link'&&Group('says',t('What does the page say?'),[['yes',t(s.side==='father'?'It names {name} as the father of {child}':'It names {name} as the mother of {child}',{name,child})],['fits',t('It fits, but does not say it'),t('The name, the farm and the years agree. No words say who is whose child.')],['other',t('It names somebody else')]])}
    {birth&&<><div className="next-two">{Field('birth',t('Birthday on the page'),{hint:getLang()==='sv'?'4 aug 1871':'4 Aug 1871'})}{Field('place',t('Parish'))}</div>
      <div className="next-two">{Field('father',t('Father on the page'))}{Field('mother',t('Mother on the page'))}</div>
      {Group('same',t('How do you know that this is the right {name}?',{name}),[['birthday',t('A later page gives the same birthday')],['place',t('A later page names the parish or the farm'),t('And no other child there fits the name and the year.')],['name',t('Only the name and the year agree'),t('Then the parents become Probable. There may have been another child with the same name.')]])}</>}
    {s.key==='second'&&Field('birth',t('Birthday on this page'),{hint:getLang()==='sv'?'4 aug 1871':'4 Aug 1871'})}
    {s.key==='parents'&&<><div className={s.missing.length>1?'next-two':undefined}>{s.missing.map(k=>Field(k,t(k==='father'?'Name of the father':'Name of the mother')))}</div>
      {Group('says',t('What does it rest on?'),[...books.length?[['yes',t('A page says it in words')],['fits',t('A page fits, but does not say it')]]:[],['family',t('Somebody in the family has told it')]])}</>}
    {!told&&<>{Field('citation',t('Where is the page?'),{hint:t('Parish, volume and page')})}{Field('url',t('Link to the page'),{maybe:true,mode:'url',hint:'https://'})}{Field('text',t('What it says, word for word'),{maybe:true,area:true})}</>}
    <div className="pair"><button type="button" className="button" onClick={back}>{t('Back')}</button><button className="button primary">{t('Save')}</button></div>
  </form>
}
function Aside({s,save,db,back}) {
  const id=useId(),[text,setText]=useState(''),box=useRef(null)
  useLayoutEffect(()=>{box.current?.focus({preventScroll:true})},[])
  return <form className="next-form" onSubmit={e=>{e.preventDefault();const day=new Date().toLocaleDateString(getLang()==='sv'?'sv-SE':'en-GB',{day:'numeric',month:'long',year:'numeric'});save(setAside(db,s,text.trim()&&t('{day}. Looked for and not found: {what}',{day,what:text.trim()})),null)}}>
    <p>{t('Not finding something is also worth knowing. Write where you looked, so that nobody has to do it again. It is kept in the notes of {name}.',{name:callName(s.p)})}</p>
    <div className="next-field"><label htmlFor={id}>{t('Where did you look?')}</label><textarea id={id} ref={box} rows={4} value={text} placeholder={t('Books, years and pages')} onChange={e=>setText(e.target.value)}/></div>
    <div className="pair"><button type="button" className="button" onClick={back}>{t('Back')}</button><button className="button primary">{t('Save and go on')}</button></div>
  </form>
}
// What the answer led to, in words, and the way on.
function Result({db,from,got,answer,go,close,openPerson}) {
  const s=nextStep(db,from.p.id),name=callName(from.p),up=['father','mother'].map(k=>find(db.people,find(db.people,from.p.id)[k])).filter(Boolean).map(q=>nextStep(db,q.id)).find(x=>x.key!=='done')
  const next=s.key!=='done'&&!(s.key===from.key)?s:up||todo(db).find(x=>x.p.id!==from.p.id)
  const text=answer&&(from.key==='link'&&answer.says==='other'?t('The page is saved with {child}. Nothing else has been changed. The tree may be wrong here: read the page once more, and then change the parent under Edit if it is right.',{child:callName(from.child)})
    :from.key==='second'?got.how==='same'?'':got.how==='one'?t('Only one number differs. That is often a slip of the pen, but {name} stays as before until a third page settles it.',{name}):t('The birthdays differ: {a} and {b}. It may be another person. {name} stays as before.',{a:showDate(from.p.birth),b:showDate(answer.birth),name}):'')
  return <div className="next-result" role="status">
    {got.changed.length>0?<ul>{got.changed.map(([id,,now])=>{const p=find(db.people,id);return <li key={id}><Mark s={now}/><span>{t('{name} is now {word}.',{name:named(p),word:statusWord(now)})}</span></li>})}</ul>:!text&&<p>{t(answer===null?'It is noted. The guide goes on to the next question.':'The page is saved. No level has changed.')}</p>}
    {text&&<p>{text}</p>}
    {next&&<div className="next-on"><small>{t('Next step')}</small><button type="button" className="next-row" onClick={()=>go(next.p.id)}><span>{stepTitle(next)}</span><CaretRight aria-hidden="true"/></button></div>}
    <div className="pair"><button type="button" className="button" onClick={()=>openPerson(from.p.id)}>{t('Open {name}',{name})}</button><button type="button" className="button primary" onClick={close}>{t('Done##step')}</button></div>
  </div>
}
// The dialog for one person. commit(db) saves and keeps the dialog open.
export function NextStep({db,id,close,commit,edit,openPerson}) {
  const [at,setAt]=useState(id),[view,setView]=useState('guide'),[got,setGot]=useState(null),top=useRef(null)
  const s=useMemo(()=>nextStep(db,at),[db,at]),shown=got?got.from:s
  useLayoutEffect(()=>{top.current?.closest('dialog')?.scrollTo?.({top:0});top.current?.closest('.modal-body')?.scrollTo?.({top:0})},[view,at])
  const save=(result,answer)=>{setGot({from:s,...result,answer});setView('result');commit(result.db)}
  const go=who=>{setGot(null);setAt(who);setView('guide')}
  const head=view==='result'?t('Saved##step'):s.key==='done'?callName(s.p):stepTitle(s)
  return <div className="next" ref={top}><div className="line"><h1>{head}</h1><button type="button" className="round" onClick={close} aria-label={t('Close')}><X/></button></div>
    {view==='result'?<Result {...{db,from:shown,got,answer:got.answer,go,close,openPerson}}/>:s.key==='done'?<><p>{t('There is nothing more to do about {name} for now.',{name:callName(s.p)})}</p>{s.p.aside?.length>0&&<button className="link" onClick={()=>commit(askAgain(db,at))}>{t('Ask again about what was not found')}</button>}</>
    :view==='form'?<Form {...{db,s,save}} back={()=>setView('guide')}/>:view==='aside'?<Aside {...{db,s,save}} back={()=>setView('guide')}/>
    :<><p className="next-why">{why(s)}</p>
      {s.key==='odd'?<><ul className="next-odd">{s.odd.map((x,i)=><li key={i}>{ODD[x.key](x)}</li>)}</ul>
        <div className="next-edit">{[...new Map(s.odd.flatMap(x=>[x.a,x.b]).filter(Boolean).map(p=>[p.id,p])).values()].map(p=><button type="button" className="button" key={p.id} onClick={()=>edit({type:'people',id:p.id})}>{t('Edit {name}',{name:callName(p)})}</button>)}</div>
        <button type="button" className="link" onClick={()=>save(setAside(db,s,''),null)}>{t('The years are right')}</button></>
      :s.key==='ask'?<><p>{t('Skatteverket has kept the population register since 1 July 1991. For earlier years Riksarkivet can search for you. Both may ask for a fee.')}</p>
        <div className="next-do"><button type="button" className="button primary" onClick={()=>save(answerAsk(db,s),{})}>{t('The family says it is right')}</button><button type="button" className="quiet" onClick={()=>setView('aside')}>{t('Nobody knows')}</button></div></>
      :<>{s.books.length>0&&<><h2>{t('Where to look')}</h2><p>{where(s)}</p><Book id={s.books[0]} s={s}/>
          {s.books.length>1&&<details className="next-more"><summary>{t('If it is not there')}</summary>{s.books.slice(1).map(b=><Book key={b} id={b} s={s}/>)}</details>}
          <small className="next-note">{!lateInventory(s.books[0],s)&&t('It is free to read.')+' '}{t('Your tree is not sent along. The guide is written for Swedish archives.')}</small></>}
        <div className="next-do"><button type="button" className="button primary" onClick={()=>setView('form')}>{t(s.books.length?'I have found a page':'Write the names')}</button><button type="button" className="quiet" onClick={()=>setView('aside')}>{t(s.books.length?'I did not find it':'Nobody knows')}</button></div></>}
    </>}
  </div>
}
const ROW=['','Parents##row','Grandparents##row','Great-grandparents##row']
// Everything there is to do, the nearest generation first.
export function NextSteps({db,close,edit}) {
  const list=useMemo(()=>todo(db),[db]),[all,setAll]=useState(false),shown=all?list:list.slice(0,12)
  const up=useMemo(()=>[...new Map(lineage(db,readerOf(db)).nodes.filter(n=>n.path).map(n=>[n.p.id,n.p])).values()],[db]),sure=up.filter(p=>['sure','named','family'].includes(standing(p))).length
  const rows=[];for(const s of shown) {const n=s.path.length;if(rows.at(-1)?.n!==n) rows.push({n,list:[]});rows.at(-1).list.push(s)}
  return <div className="next"><div className="line"><h1>{t('Next steps')}</h1><button type="button" className="round" onClick={close} aria-label={t('Close')}><X/></button></div>
    {up.length>0&&<><p className="next-why">{t('{n} of {all} ancestors are settled. Begin at the top: whoever is nearest to you carries everybody further back.',{n:sure,all:up.length})}</p>
      <div className="next-bar" aria-hidden="true"><i style={{width:sure/up.length*100+'%'}}/></div></>}
    {!list.length&&<p>{t('There is nothing left to do. Add more people, or look for earlier generations.')}</p>}
    {rows.map(r=><section key={r.n}><h2>{r.n===0?t('You'):ROW[r.n]?t(ROW[r.n]):t('Generation {n}##row',{n:r.n})}</h2><div className="next-list">{r.list.map(s=><button type="button" key={s.p.id} className={'next-row'+(s.key==='odd'?' odd':'')} onClick={()=>edit({type:'step',id:s.p.id})}><span>{stepTitle(s)}<small><Mark s={standing(s.p)} label={statusWord(standing(s.p))}/>{named(s.p)}{s.path&&', '+kin(s.path).replace(/^./,x=>x.toLowerCase())}</small></span><CaretRight aria-hidden="true"/></button>)}</div></section>)}
    {!all&&list.length>12&&<button type="button" className="link" onClick={()=>setAll(true)}>{t('Show all {n}##steps',{n:list.length})}</button>}
  </div>
}
