// The first page. It is an empty family tree with seven places. The visitor fills in their own place first, then parents and grandparents, one at a time, and the tree fills while they write.
// Beside it are the two other ways in: the invented example, and a file from another program. What is written here is kept in this browser only.
import React,{useEffect,useId,useLayoutEffect,useRef,useState} from 'react'
import {CaretRight} from '@phosphor-icons/react'
import {Segments} from './parts'
import {kin,setLang,t,useLang,val} from './i18n'
import {ORDER,draft,emptyAnswers,hint,isOpen,keepDraft,nextPlace,treeFrom} from './newtree'
import './start.css'
import './startwords'

// The places as they stand in the drawing, from the oldest row to the youngest.
const ROWS=[['00','01','10','11'],['0','1'],['']]

function Place({path,answers,at,choose}) {
  const a=answers[path],name=a.name.trim(),here=path===at,open=isOpen(answers,path)
  return <button type="button" className={'start-place'+(name?' filled':'')+(here?' here':'')} data-place={path||'me'} disabled={!open} aria-current={here?'step':undefined} onClick={()=>choose(path)}>
    {name?<><b>{name}</b><small>{path?kin(path):a.birth.trim()||t('You')}</small></>:<span>{kin(path)}</span>}
  </button>
}
const Lines=({d,height})=><svg className="start-lines" viewBox={`0 0 400 ${height}`} preserveAspectRatio="none" aria-hidden="true"><path d={d} vectorEffect="non-scaling-stroke"/></svg>
function Drawing(props) {
  const row=list=><div className="start-row" data-n={list.length}>{list.map(path=><Place key={path} path={path} {...props}/>)}</div>
  return <div className="start-tree" role="group" aria-label={t('Your tree so far')}>
    {row(ROWS[0])}<Lines height={20} d="M50 0V10H150V0M100 10V20M250 0V10H350V0M300 10V20"/>
    {row(ROWS[1])}<Lines height={20} d="M100 0V10H300V0M200 10V20"/>{row(ROWS[2])}
  </div>
}
const Way=({title,text,go})=><button type="button" className="row" onClick={go}><span>{title}<small>{text}</small></span><CaretRight aria-hidden="true"/></button>

// mine = the tree that this browser already has, or null. finish gets the new tree.
export function Start({mine,openMine,openExample,openFile,saveCopy,finish,showMaking}) {
  const lang=useLang(),id=useId(),field=useRef(null),moved=useRef(false)
  const [answers,setAnswers]=useState(()=>draft()||emptyAnswers()),[at,setAt]=useState(''),[wrong,setWrong]=useState('')
  // first = the opening page; form = the questions; over = the question whether the saved tree may be replaced.
  const [stage,setStage]=useState(mine?'back':'first')
  const a=answers[at],asking=stage==='first'||stage==='form',next=nextPlace(a.name.trim()?answers:{...answers,[at]:{...a,name:'?'}},at),any=!!answers[''].name.trim()
  const write=(key,value)=>{setWrong('');setAnswers(old=>{const now={...old,[at]:{...old[at],[key]:value}};keepDraft(now);return now})}
  useLayoutEffect(()=>{if(moved.current&&asking) {const to=stage==='form'&&!at&&a.name?document.getElementById(id+'birth'):field.current;to?.focus({preventScroll:true});to?.closest('.start').scrollTo({top:0})}},[at,stage])
  useEffect(()=>{document.title=t('Open family archive')},[lang])
  const go=path=>{moved.current=true;setWrong('');setAt(path);setStage('form')}
  const done=()=>{const tree=treeFrom(answers);keepDraft(null);finish(tree)}
  function submit(e) {
    e.preventDefault()
    if(!a.name.trim()) {setWrong('name');field.current?.focus();return}
    if(hint(answers,at)==='no year') {setWrong('birth');document.getElementById(id+'birth')?.focus();return}
    // The first page asks for the name only. The year and the place come right after it.
    if(stage==='first') return go('')
    next==null?done():go(next)
  }
  const skip=()=>{const now={...answers,[at]:{name:'',birth:'',place:''}};for(const k of ORDER) if(k.length>at.length&&k.startsWith(at)) now[k]={name:'',birth:'',place:''};setAnswers(now);keepDraft(now);const to=nextPlace(now,at);if(to==null) {keepDraft(null);finish(treeFrom(now))} else go(to)}
  const ways=<div className="tap-list start-ways">
    <Way title={t('Look around an example')} text={t('An invented family with sources, a map and a story.')} go={openExample}/>
    <Way title={t('Open a file')} text={t('GEDCOM from another program, or a copy that you saved here.')} go={openFile}/>
  </div>
  const late=hint(answers,at)==='too late'
  return <div className="start">
    <header className="start-top"><span>{t('Open family archive')}</span>
      <Segments className="lang-switch" label={t('Language')} options={['English##lang','Svenska##lang']} active={lang==='sv'?'Svenska##lang':'English##lang'} choose={x=>setLang(x[0]==='S'?'sv':'en')}/></header>
    <div className="start-page" data-stage={stage}>
      <div className="start-words">
        {stage==='back'&&<><h1>{t('Your tree is here')}</h1>
          <p className="start-lead">{t(mine.people.length===1?'{title}, with one person.':'{title}, with {n} people.',{title:val(mine.title),n:mine.people.length})}</p>
          <button type="button" className="button primary" onClick={openMine}>{t('Open my tree')}</button>
          <div className="start-other">{ways}<button type="button" className="link" onClick={()=>setStage('over')}>{t('Start a new tree')}</button></div></>}
        {stage==='over'&&<><h1>{t('Start a new tree?')}</h1>
          <p className="start-lead">{t('There is room for one tree of your own in this browser. The new one replaces {title} when you open it. Save a copy first if you want to keep it.',{title:val(mine.title)})}</p>
          <button type="button" className="button" onClick={saveCopy}>{t('Save a copy')}</button>
          <div className="start-steps"><button type="button" className="button primary" onClick={()=>go('')}>{t('Start a new tree')}</button><button type="button" className="quiet" onClick={()=>setStage('back')}>{t('Cancel')}</button></div></>}
        {asking&&<form onSubmit={submit} noValidate>
          {stage==='first'?<><h1>{t('Your family tree begins with you')}</h1><p className="start-lead">{t('Write what you know about yourself, your parents and your grandparents. What you do not know can wait.')}</p></>
            :<h1 className="start-who">{at?kin(at):t('You')}</h1>}
          <label htmlFor={id+'name'}>{t(at?'Full name':'Your name')}</label>
          <input id={id+'name'} ref={field} name="name" autoComplete="off" value={a.name} onChange={e=>write('name',e.target.value)} aria-invalid={wrong==='name'||undefined} aria-describedby={wrong==='name'?id+'wrong':undefined}/>
          {wrong==='name'&&<p className="start-wrong" role="alert" id={id+'wrong'}>{t(at?'Write a name, or choose “I don’t know”.':'Write your name to begin.')}</p>}
          {stage==='form'&&<div className="start-two">
            <div><label htmlFor={id+'birth'}>{t('Born##when')}</label><input id={id+'birth'} name="birth" autoComplete="off" placeholder="1950" value={a.birth} onChange={e=>write('birth',e.target.value)} aria-invalid={wrong==='birth'||undefined} aria-describedby={wrong==='birth'||late?id+'wrong':undefined}/></div>
            <div><label htmlFor={id+'place'}>{t('Town or parish')}</label><input id={id+'place'} name="place" autoComplete="off" value={a.place} onChange={e=>write('place',e.target.value)}/></div>
          </div>}
          {wrong==='birth'?<p className="start-wrong" role="alert" id={id+'wrong'}>{t('Write a year with four figures, such as 1950. Leave it empty if you don’t know.')}</p>:late&&<p className="start-wrong" role="status" id={id+'wrong'}>{t('That is too close to the year their child was born. Check both years.')}</p>}
          <div className="start-steps"><button className="button primary">{stage==='first'?t('Begin'):next==null?t('Open my tree'):t('Next: {who}',{who:kin(next).replace(/^./,x=>x.toLowerCase())})}</button>
            {at&&<button type="button" className="quiet" onClick={skip}>{t('I don’t know')}</button>}</div>
          {stage==='form'&&any&&next!=null&&<button type="button" className="link" onClick={()=>{if(hint(answers,at)==='no year') setWrong('birth');else done()}}>{t('That is enough, open my tree')}</button>}
        </form>}
        {stage==='first'&&<div className="start-other">{ways}</div>}
      </div>
      {asking&&<Drawing {...{answers,at}} choose={go}/>}
    </div>
    <p className="start-safe">{t('There is no account. What you write stays in this browser and is not sent anywhere.')} <button type="button" onClick={showMaking}>{t('How this was made')}</button></p>
  </div>
}
