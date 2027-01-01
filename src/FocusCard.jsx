// The card of one person in the focus view. This is the only place that decides how a card looks, so that it can be replaced by the shared tree card.
//   p       the person
//   size    'focus' (the large one), 'parent', 'small' (brothers, sisters, children), 'wide' (husband or wife) or 'chip' (grandparents and further back: no portrait)
//   s       how well the person is proved (standing); the edge follows it: whole, dashed (probable) or dotted (unchecked lead)
//   side    'side-a' to 'side-d' or 'side-n': the colour, from sideClass in cards.jsx, as on the cards of the trees
//   role    what the person is to the one in focus, for a screen reader: 'far till Nils'
//   note = a quiet line ('Samma far', 'Gifta 1883'); heir = the way back down goes here, with the words in it
//   relation = relationship shown on a focus or sibling card
//   place, open, look, tap, slot   only for the large one: the italic place, what 'Öppna' does, what a tap on the portrait does, and the booklet button on it
import React,{memo} from 'react'
import {CaretRight} from '@phosphor-icons/react'
import {year,years} from './model'
import {Mark} from './parts'
import {Portrait} from './cards'
import {faceLabel} from './pictures'
import {Ask,statusWord} from './Status'
import {callName,named,shortName,t} from './i18n'
import {placeText} from './Several'

// The width of a word in this serif, in units of the letter size, a little on the safe side.
const wide=word=>[...word].reduce((n,c)=>n+(/[mMwW]/.test(c)?.88:/\p{Lu}/u.test(c)?.7:/[ijltfI]/.test(c)?.34:/[rs-]/.test(c)?.45:.56),0)
// A family name that is too long for the card divides where a Swede would: Christophers-dotter. MOST = what fits on a line in a small phone.
const MOST={focus:12,parent:8.6,wide:10,small:6.2,chip:5.6}
const soft=(s,most)=>s.replace(/(\p{L}{3,})(dotter|son|qvist)(?!\p{L})/gu,(all,a,b)=>wide(all)>most?a+'\u00ad'+b:all)
// The widest piece decides how large the letters can be. A word that is divided has a hyphen at the end of its first piece, and that takes room too.
const widest=s=>Math.max(...s.replace(/[\u00ad-]/g,'- ').split(/\s+/).map(wide)).toFixed(2)
// In a chip there is only room for the name somebody is called by and the family name. What stands after the family name ('den äldre') is left out.
const brief=p=>shortName({...p,called:callName(p),name:named(p).replace(/,.*| (den|the) \p{L}+$/gu,'')})
export const FocusCard=memo(function FocusCard({p,size,s,side,role,note,heir,place,relation,open,look,tap,go,slot,many,sure,twice,places,outside}) {
  const said=size==='focus'?named(p):size==='chip'?brief(p):shortName(p),text=soft(said,MOST[size]),when=size==='chip'&&year(p.birth)||years(p),word=statusWord(s),cls=`kin-card k-${size} ${side} k-${s||'none'}${heir?' k-heir':''}`,style={'--n':widest(text)}
  // Every word is a box of its own, so that it is divided only when it has a whole line and still does not fit.
  const name=text.split(' ').map((w,i)=><React.Fragment key={i}>{i>0&&' '}<span>{w}</span></React.Fragment>)
  const face=size!=='chip'&&<Portrait p={p} className="kin-face"/>
  // tap = a finger anywhere on the large card opens the person. The button says the same to a screen reader and to the keys.
  if(size==='focus') return <div className={cls+(tap?' tap':'')} style={style} data-id={p.id} onClick={tap?e=>{if(!e.target.closest('button,a')) open()}:undefined}>
    <span className="kin-portrait">{look?<button type="button" className="kin-look" aria-label={faceLabel(p)} onClick={look}>{face}</button>:face}{slot}</span>
    <h2 tabIndex={-1}>{name}</h2>
    {when&&<p className="kin-years">{when}</p>}
    {place&&<p className="kin-place">{place}</p>}
    {relation&&<p className="kin-relation">{relation}</p>}
    <div className="kin-foot">{s&&<Ask s={s} id={p.id} className="kin-status"/>}<button className="link" aria-label={t('Open {name}',{name:named(p)})} onClick={open}>{t('Open##person')}{tap&&<CaretRight aria-hidden="true"/>}</button></div>
    {places}
  </div>
  return <button className={cls} style={style} data-id={p.id} title={named(p)} onClick={go}
    aria-label={[said,when,note,role,outside,heir,word,many>0&&placeText(many,sure)].filter(Boolean).join(', ')}>
    {face}
    <span className="kin-text"><b>{name}</b><small><Mark s={s}/>{when}{many>0&&<em className="times-word" title={twice}>×{many}</em>}</small>{relation&&<small>{relation}</small>}{note&&<small>{note}</small>}{outside&&<small>{outside}</small>}</span>
    {heir&&<span className="kin-heir">{heir}</span>}
  </button>
})
