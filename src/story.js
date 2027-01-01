// The order of the story (Berättelse): when a chapter happened, the spans of years it is grouped under, and the reader's choice of direction.
import {setSub,sub} from './route'
import {per,who,year} from './model'
import {showDate,t} from './i18n'

const SHORT=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
const DAY=new RegExp('(?:(\\d{1,2})(?:\\s+(?:and|or|to)\\s+\\d{1,2})?\\s+)?('+SHORT.join('|')+')[a-z]*\\.?\\s+(\\d{4})','i')
// '25 Mar 1836' is 18360325, 'Jun 1836' 18360600, '1836' 18360000 and '1930s' 19300000. So a year stands before the days of that year. Null without a year.
export function moment(date) {
  const y=year(date),m=DAY.exec(date||'')
  return y?y*10000+(m?.[3]===y?(SHORT.indexOf(m[2].toLowerCase())+1)*100+ +(m[1]||0):0):null
}
// Events and records by date, the undated last. The booklets use it, so that they and the story never disagree.
export const byMoment=(a,b)=>(moment(a.date)??1e9)-(moment(b.date)??1e9)
// A chapter without a year is placed 25 years after the birth of the youngest person in it, but never after the first of them died or after today. It is only a place in the order: the page says 'Undated'.
function guess(db,e) {
  const people=who(db,e.people),years=k=>people.map(p=>+year(p[k])).filter(Boolean),born=years('birth'),died=years('death')
  const y=Math.min(born.length?Math.max(...born)+25:Infinity,...died,born.length?new Date().getFullYear():Infinity)
  return Number.isFinite(y)?y*10000+9999:null
}
const when=(db,e)=>moment(e.date)??guess(db,e)
// shown = the part of the archive for the chosen side. The newest first is the oldest first read backwards, but a chapter that cannot be placed at all is last both ways.
export function chaptersOf(db,shown,order) {
  const {placed,rest}=per(shown,'chapters',()=>{
    const all=shown.events.filter(e=>e.story).map(e=>[e,when(db,e)])
    return {placed:all.filter(x=>x[1]!=null).sort((a,b)=>a[1]-b[1]).map(x=>x[0]),rest:all.filter(x=>x[1]==null).map(x=>x[0])}
  })
  return [...order==='newest'?placed.toReversed?.()||[...placed].reverse():placed,...rest]
}
// Centuries. One with more than twelve chapters in the whole archive is shown in two halves, whichever side is chosen.
export function spanOf(db,e) {
  const long=per(db,'longCenturies',()=>{
    const n={}
    for(const x of db.events) if(x.story) {const c=Math.floor(when(db,x)/1e6);n[c]=(n[c]||0)+1}
    return n
  })
  const at=when(db,e)
  if(at==null) return {key:'none',label:t('No year')}
  const y=Math.floor(at/1e4),c=Math.floor(y/100),from=c*100+(y%100<50?0:50)
  return long[c]>12?{key:String(from),label:from+'–'+(from+49)}:{key:String(c*100),label:showDate(c*100+'s')}
}

// The direction is remembered on the device, and stands in the address while the story is shown (route.js).
const KEY='open-family-archive-order'
export function storedOrder() {
  if(sub('order')) return sub('order')
  try{return localStorage.getItem(KEY)==='newest'?'newest':'oldest'}catch{return 'oldest'}
}
export function keepOrder(order) {
  try{localStorage.setItem(KEY,order)}catch{/* the choice lasts until the page closes */}
  setSub('order',order)
}
