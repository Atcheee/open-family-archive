// The case study: how the site came about. The text is CASE_STUDY.md, read when the site is built, so there is one text and not two.
import React,{useEffect,useMemo} from 'react'
import {CaretRight} from '@phosphor-icons/react'
import source from '../CASE_STUDY.md?raw'
import {seed} from './archive'
import {Mark,Segments} from './parts'
import {blocks} from './markdown'
import {setLang,t,useLang} from './i18n'
import './casewords'
import './case.css'

const LEVEL={Confirmed:'sure',Named:'named','Family account':'family',Probable:'probable',Unchecked:'lead'}
const plain=runs=>runs.map(r=>r.text??r).join('')
const Runs=({runs})=>runs.map((r,i)=>typeof r==='string'?r:r.k==='b'?<strong key={i}>{r.text}</strong>:r.k==='i'?<em key={i}>{r.text}</em>:r.k==='code'?<code key={i}>{r.text}</code>:r.k==='todo'?<mark key={i}>{r.text}</mark>:<a key={i} href={r.href} target="_blank" rel="noreferrer">{r.text}</a>)
// Settled, probable and unchecked, with the strokes that the tree uses for them: whole, dashed and dotted.
const PARTS=[['sure','Settled'],['probable','Probable'],['lead','Unchecked']]
function Chart({values}) {
  const all=values.reduce((a,b)=>a+b,0),n=x=>x.toLocaleString('en-GB')
  return <figure className="case-chart"><div className="case-bar" aria-hidden="true">{values.map((v,i)=><i key={i} className={PARTS[i][0]} style={{flexGrow:v}}/>)}</div>
    <figcaption>{values.map((v,i)=><span key={i}><Mark s={PARTS[i][0]}/><b>{n(v)}</b> {PARTS[i][1]}</span>)}<small>{n(all)} direct ancestors in the private archive</small></figcaption></figure>
}
// One bar for each row, out of the same number.
const Shares=({of,rows})=><figure className="case-shares"><figcaption>Uncertain links stated as facts, out of {of} answers</figcaption><dl>{rows.map(([name,n])=><div key={name}><dt>{name}</dt><dd><span className="case-track" aria-hidden="true"><i style={{width:n/of*100+'%'}}/></span><b>{n}</b></dd></div>)}</dl></figure>
function Block({b}) {
  if(b.k==='p') return <p><Runs runs={b.runs}/></p>
  if(b.k==='h2') return <h2 id={'case-'+b.id}>{b.text}</h2>
  if(b.k==='h3') return <h3>{b.text}</h3>
  if(b.k==='ul'||b.k==='ol') {const As=b.k;return <As>{b.items.map((x,i)=><li key={i}><Runs runs={x}/></li>)}</As>}
  if(b.k==='table') return <dl className="case-levels">{b.rows.map(([a,...rest],i)=><div key={i}><dt>{LEVEL[plain(a)]&&<Mark s={LEVEL[plain(a)]}/>}<Runs runs={a}/></dt><dd>{rest.map((x,j)=><Runs key={j} runs={x}/>)}</dd></div>)}</dl>
  if(b.k==='chart') return <Chart values={b.values}/>
  if(b.k==='shares') return <Shares of={b.of} rows={b.rows}/>
  // A page of the example: the file in src/pages has the same name as the source.
  if(b.k==='img') {const r=seed.records.find(r=>b.src.endsWith('/'+r.id+'.webp'));return r?<figure className="case-page"><img src={r.image} alt={b.alt} loading="lazy"/><figcaption>{b.alt}</figcaption></figure>:null}
  return null
}
export function CaseStudy({home,openExample,mine}) {
  const lang=useLang(),all=useMemo(()=>blocks(source.replace(/(\p{L})'(\p{L})/gu,'$1’$2')),[]),title=all.find(b=>b.k==='h1'),rest=all.filter(b=>b!==title),heads=rest.filter(b=>b.k==='h2')
  useEffect(()=>{document.title=title.text},[title])
  const go=id=>{const e=document.getElementById('case-'+id);e?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});e?.setAttribute('tabindex','-1');e?.focus({preventScroll:true})}
  return <div className="start case">
    <header className="start-top"><button type="button" onClick={home}>{t('Open family archive')}</button>
      <Segments className="lang-switch" label={t('Language')} options={['English##lang','Svenska##lang']} active={lang==='sv'?'Svenska##lang':'English##lang'} choose={x=>setLang(x[0]==='S'?'sv':'en')}/></header>
    <div className="case-page-all">
      <nav aria-label={t('Contents')}><ol>{heads.map(h=><li key={h.id}><button type="button" onClick={()=>go(h.id)} lang="en">{h.text}</button></li>)}</ol></nav>
      <article lang="en">
        {lang==='sv'&&<p className="case-note" lang="sv">{t('This text is only in English.')}</p>}
        <h1>{title.text.replace(/^Case study: /,'').replace(/^./,x=>x.toUpperCase())}</h1>
        {rest.map((b,i)=><Block key={i} b={b}/>)}
        <div className="tap-list start-ways case-on" lang={lang}>
          <button type="button" className="row" onClick={openExample}><span>{t('Look around the example')}<small>{t('The invented family, with sources, a map and a story.')}</small></span><CaretRight aria-hidden="true"/></button>
          <button type="button" className="row" onClick={home}><span>{t(mine?'Go to your own tree':'Begin your own tree')}<small>{t('You, your parents and your grandparents, one at a time.')}</small></span><CaretRight aria-hidden="true"/></button>
        </div>
      </article>
    </div>
  </div>
}
