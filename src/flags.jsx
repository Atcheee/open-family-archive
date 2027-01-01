// The flag of the country where somebody was born, for the half circle. Today's borders and today's flags, also for people who lived long before them.
// The archive has a name and a point for each place, but no country. A country in the name counts first ('Turku, Finland'); otherwise the point is compared with the outline of Sweden.
// Where neither gives an answer there is no flag.
import React from 'react'
import {find,links,per} from './model'
import {t} from './i18n'

// Longitude and latitude. The land borders are close to the real ones; at sea the line runs far out, between the coasts.
const SWEDEN=[20.62,69.04,22.04,68.49,22.81,68.39,23.15,68.13,23.66,67.95,23.48,67.86,23.43,67.49,23.77,67.42,23.58,67.15,24,66.81,23.66,66.32,24.16,65.82,24.16,65.5,21.5,63.6,19.3,60.6,19.3,59.9,20,58.6,19.6,57,17,55.4,14.45,55.3,12.8,55.25,12.83,55.55,12.65,56.05,12.4,56.4,11.3,57.5,10.95,58.4,10.95,58.95,11.12,59.01,11.32,59.1,11.45,58.9,11.67,58.92,11.81,59.25,11.68,59.61,11.89,59.71,11.85,59.87,12.14,59.9,12.48,60.08,12.61,60.42,12.25,61,12.7,61.05,12.89,61.35,12.16,61.72,12.31,62.29,12.09,62.59,12.22,63,11.99,63.29,12.17,63.6,12.76,63.99,13.24,64.09,13.96,64.01,14.15,64.17,14.1,64.47,13.64,64.58,14.51,65.32,14.65,65.8,14.54,66.13,15.48,66.28,15.43,66.49,16.41,67.05,16.44,67.2,16.13,67.42,16.59,67.63,16.81,67.91,17.32,68.11,17.92,67.97,18.19,68.2,18.16,68.53,18.44,68.57,19.97,68.35,20.24,68.48,19.96,68.54,20.36,68.81,20.1,69.02]
function inSweden(x,y) {
  let inside=false
  for(let i=0,j=SWEDEN.length-2;i<SWEDEN.length;j=i,i+=2) {
    const [ax,ay,bx,by]=[SWEDEN[i],SWEDEN[i+1],SWEDEN[j],SWEDEN[j+1]]
    if(ay>y!==by>y&&x<(bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside
  }
  return inside
}
const NAMES={Sweden:'SE',Norway:'NO',Finland:'FI',Denmark:'DK',Germany:'DE',France:'FR',Slovakia:'SK'}
export function countryOf(name,point) {
  const said=NAMES[name.split(',').at(-1).trim()]
  if(said||name.includes(',')) return said||''
  if(!point) return ''
  const {lat,lon}=point
  if(inSweden(lon,lat)) return 'SE'
  // West of the border, north of Skagerrak.
  if(lat>58.9&&lat<71.3&&lon>4.5&&lon<(lat>68?20:15)) return 'NO'
  if(lat>59.7&&lat<68.3&&lon>21&&lon<28) return 'FI'
  return ''
}
// Everybody has a flag, the living too. It shows the country only; the place itself stays hidden for them.
// country = what the family has told or the sources show, for somebody whose birthplace is not in the archive.
export const flagOf=(db,p)=>{
  if(!p) return ''
  const place=links(db).events.get(p.id)?.find(e=>e.title==='Birth'&&e.place)?.place
  if(!place) return NAMES[p.country]||''
  const known=per(db,'countries',()=>new Map())
  if(!known.has(place)) known.set(place,countryOf(place,db.places.find(x=>x.name===place)))
  return known.get(place)
}
// Somebody whose parents were born in two different countries has both, the country of their own birth first: 'SE+NO'. Both parents' countries must be known.
export const flagsOf=(db,p)=>per(db,'flags:'+p?.id,()=>{
  const own=flagOf(db,p),two=[p?.father,p?.mother].map(id=>id?flagOf(db,find(db.people,id)):'')
  if(!two[0]||!two[1]||two[0]===two[1]) return own
  return (two[1]===own?[two[1],two[0]]:two).join('+')
})
const WORDS=Object.fromEntries(Object.entries(NAMES).map(([name,code])=>[code,name]))
// Nobody wrote down where some people were born. Then the country of their own other events counts, else of their nearest descendants, else of their parents, but only when all of those agree.
// Unless the person is settled (below), such a flag is fainter, its tip says that it is assumed, and it never makes a split flag. '?' at the end is the sign for it.
const one=list=>{const all=[...new Set(list.filter(Boolean))];return all.length===1?all[0]:''}
const guess=(db,p)=>per(db,'guess:'+p.id,()=>{
  const {events,children}=links(db),at=name=>countryOf(name,db.places.find(x=>x.name===name))
  return one((events.get(p.id)||[]).filter(e=>e.place&&e.people.length<4).map(e=>at(e.place)))||one((children.get(p.id)||[]).map(k=>flagOf(db,k)||guess(db,k)))
})
// Somebody who lived in Sweden, with children or a wedding there and no sign of another country, is taken as born there without a "probably".
// It stays "probably" when a parent, a child or an own event is known from another country.
const settled=(db,p)=>per(db,'settled:'+p.id,()=>{
  const {events,children}=links(db),kids=children.get(p.id)||[],own=(events.get(p.id)||[]).filter(e=>e.place&&e.people.length<4).map(e=>countryOf(e.place,db.places.find(x=>x.name===e.place)))
  const near=[...own,...kids.map(k=>flagOf(db,k))],parents=[p.father,p.mother].map(id=>id?flagOf(db,find(db.people,id)):'')
  return [...near,...parents].every(c=>!c||c==='SE')&&(near.includes('SE')||kids.some(k=>settled(db,k)))
})
export const shownFlag=(db,p)=>{
  if(!p) return ''
  const known=flagsOf(db,p);if(known) return known
  const land=guess(db,p)||one([p.father,p.mother].map(id=>id?flagOf(db,find(db.people,id)):''))
  return land&&(land==='SE'&&settled(db,p)?land:land+'?')
}
// The country somebody was born in, for counting: the first half of what the flag shows. A split flag of somebody whose own country is not known says nothing about them.
export const landOf=(db,p)=>{
  const own=flagOf(db,p);if(own) return {code:own,assumed:false}
  const seen=shownFlag(db,p);return seen.endsWith('?')?{code:seen.slice(0,-1),assumed:true}:{code:seen.includes('+')?'':seen,assumed:false}
}
export const countryWord=code=>t(WORDS[code])
export const flagWords=land=>land.endsWith('?')?t('Probably born in {place}',{place:t(WORDS[land.slice(0,-1)])}):land.includes('+')?t('Parents from {a} and {b}',Object.fromEntries(land.split('+').map((c,i)=>['ab'[i],t(WORDS[c])]))):''
// Sixteen units wide and ten high, with the middle in 0, 0. The colours are a little quieter than the real ones.
const cross='M-8 -1H-3V-5H-1V-1H8V1H-1V5H-3V1H-8z',thin='M-8 -.5H-2.5V-5H-1.5V-.5H8V.5H-1.5V5H-2.5V.5H-8z',all='M-8 -5H8V5H-8z'
const FLAGS={
  SE:[[all,'#2f6c9e'],[cross,'#f2c94c']],
  NO:[[all,'#c2414b'],[cross,'#fbfaf6'],[thin,'#2b4470']],
  FI:[[all,'#fbfaf6'],[cross,'#33588f']],
  DK:[[all,'#c2414b'],[cross,'#fbfaf6']],
  DE:[[all,'#c2414b'],['M-8 -5H8V-1.67H-8z','#33312e'],['M-8 1.67H8V5H-8z','#f2c94c']],
  FR:[[all,'#fbfaf6'],['M-8 -5H-2.67V5H-8z','#33588f'],['M2.67 -5H8V5H2.67z','#c2414b']],
  SK:[[all,'#33588f'],['M-8 -5H8V-1.67H-8z','#fbfaf6'],['M-8 1.67H8V5H-8z','#c2414b'],['M-5.4 -2.6H-.6V.6Q-.6 2.4 -3 3.2Q-5.4 2.4 -5.4 .6z','#fbfaf6'],['M-4.9 -2.1H-1.1V.6Q-1.1 1.9 -3 2.6Q-4.9 1.9 -4.9 .6z','#c2414b'],['M-3.3 -1.6H-2.7V-1H-1.9V-.4H-2.7V1.8H-3.3V-.4H-4.1V-1H-3.3z','#fbfaf6']]
}
const paint=land=>FLAGS[land].map(([d,fill],i)=><path key={i} d={d} style={{fill}}/>)
// Two countries: one flag cut from corner to corner, a little larger than the others. FlagCut stands once in the drawing.
export const FlagCut=()=><clipPath id="flag-cut"><path d="M-8 -5H8V5z"/></clipPath>
export function Flag({land,x,y,width=16,turn=0}) {
  const [a,b]=land.replace('?','').split('+');if(!FLAGS[a]) return null
  return <g className={'flag'+(land.endsWith('?')?' assumed':'')} data-land={land} transform={`translate(${x} ${y}) rotate(${turn}) scale(${width/16*(b?1.18:1)})`} pointerEvents="none">
    {paint(a)}{FLAGS[b]&&<><g clipPath="url(#flag-cut)">{paint(b)}</g><path className="flag-seam" d="M-8 -5L8 5"/></>}<path className="flag-edge" d={all}/></g>
}
