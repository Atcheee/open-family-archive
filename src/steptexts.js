// What the guide says about a step: which book can answer, why, where to look and what an answer leaves behind. No React here: the page (NextStep.jsx) and the MCP server (mcp/) use the same words.
import {standing} from './model'
import {statusWord} from './levels'
import {FIRST} from './steps'
import {callName,getLang,place as placeName,t,val} from './i18n'
import './nextwords'

export const READING='https://sok.riksarkivet.se/digitala-forskarsalen'
// kind = the kind of source it is stored as. link = where the book is read.
export const BOOKS={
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
export const ODD={
  'dead before born':x=>t('{a} dies in {death}, before the birth in {birth}.',{a:callName(x.a),death:x.a.death,birth:x.a.birth}),
  'very old':x=>t('{a} would have been {n} years old. Two people with the same name may have become one.',{a:callName(x.a),n:x.n}),
  'parent younger':x=>t('{a} is born after {b}, who is said to be their child.',{a:callName(x.a),b:callName(x.b)}),
  'parent too young':x=>t('{a} would have been {n} years old when {b} was born.',{a:callName(x.a),b:callName(x.b),n:x.n}),
  'parent too old':x=>t('{a} would have been {n} years old when {b} was born.',{a:callName(x.a),b:callName(x.b),n:x.n}),
  'parent dead':x=>t('{a} was dead when {b} was born.',{a:callName(x.a),b:callName(x.b)}),
}
// Why this is the next thing to do.
export function why(s) {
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
// Where and when to look.
export function where(s) {
  const at=s.place&&placeName(s.place),y=s.year
  const who=callName(s.key==='link'?s.child:s.p)
  if(s.key==='link'&&s.shut) return t('You need to know where {name} lived at the time of death, {year}.',{name:callName(s.p),year:/\d{4}/.exec(s.p.death)?.[0]||''})
  if(at&&y) return t('Look in {place}, around {year}, for {name}.',{place:at,year:y,name:who})
  if(at) return t('Look in {place} for {name}. The year is not known, so begin where you have a page and go backwards.',{place:at,name:who})
  return y?t('The parish where {name} was born is not known yet. Later pages often give it: a household book, a moving list or an estate inventory. The year is about {year}.',{name:who,year:y}):t('Neither the parish nor the year is known for {name}. Begin with the latest page you have and go backwards.',{name:who})
}
// An inventory from the last hundred years or so is a paper that has to be ordered.
const LATE=1900
export const ORDER='https://riksarkivet.se/utforska-och-bestall/bestall-kopior-och-undersokningsuppdrag/bouppteckningar'
export const lateInventory=(id,s)=>id==='inventory'&&+(/\d{4}/.exec(s.p.death)?.[0]||0)>=LATE
export const LATE_TEXT='One from the 1900s is seldom online. Riksarkivet can copy those made until 30 June 2001, and Skatteverket has the later ones. Ask what it costs first. They need the name, the day of birth, the day of death and the last address.'
// The line of a proof that an answer gives.
export const words={side:s=>getLang()==='sv'?(s==='father'?'Far':'Mor'):s==='father'?'Father':'Mother',
  proof:(says,a)=>says==='family'?t('from the family.##proof'):t(says==='yes'?'named in {page}.##proof':'Probable. The page fits, but does not say it: {page}.##proof',{page:[val(a.kind),a.citation].filter(Boolean).join(', ')})}
