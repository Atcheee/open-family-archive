// A new tree from the seven places of the first page (Start.jsx). Nothing is drawn here.
import {update,uid,year} from './model'
import {stored,t} from './i18n'

// '' = the visitor, 0 = father, 1 = mother, so '01' is the father's mother. The order of the questions.
export const ORDER=['','0','1','00','01','10','11']
const blank=()=>({name:'',birth:'',place:''})
export const emptyAnswers=()=>Object.fromEntries(ORDER.map(k=>[k,blank()]))
const has=(answers,path)=>!!answers[path].name.trim()
// A place can be filled in when the child under it has a name: nobody hangs in the air.
export const isOpen=(answers,path)=>!path||has(answers,path.slice(0,-1))
export const nextPlace=(answers,at)=>ORDER.slice(ORDER.indexOf(at)+1).find(k=>isOpen(answers,k))??null

// What is odd about the year: 'no year', 'too late' (not at least 13 years before the child) or ''.
export function hint(answers,path) {
  const text=answers[path].birth.trim(),born=+year(text)
  if(!text) return ''
  if(!born||born>new Date().getFullYear()) return 'no year'
  const child=path&&+year(answers[path.slice(0,-1)].birth)
  return child&&child-born<13?'too late':''
}

function titleOf(name) {
  const words=name.trim().split(/\s+/)
  return words.length>1?t('The {name} family',{name:words.at(-1)}):t('My family tree')
}
// Everybody is 'Family account': told by the family and not looked up in a source. The level rises when a source is added.
export function treeFrom(answers) {
  const ids=Object.fromEntries(ORDER.filter(k=>has(answers,k)&&(!k||has(answers,k.slice(0,-1)))).map(k=>[k,uid()]))
  let db={title:titleOf(answers[''].name),root:ids[''],people:[],events:[],records:[],places:[],resources:[],fromFile:true}
  // The oldest first, so that the parents are there when the child points at them.
  for(const path of [...ORDER].reverse()) {
    if(!ids[path]) continue
    const {name,birth,place}=answers[path],father=ids[path+'0']||'',mother=ids[path+'1']||'',when=stored.date(birth.trim()),where=stored.place(place.trim())
    const proof=father&&mother?'Father and mother: from the family.':father?'Father: from the family.':mother?'Mother: from the family.':''
    // Every step of the way is a whole tree, so it starts from the one who is added until the visitor is there.
    db=update({...db,root:ids[path]},'people',{id:ids[path],name:name.trim().replace(/\s+/g,' '),father,mother,birth:when,status:'Family account',proof:proof&&t(proof)})
    if(!where) continue
    const birthEvent=db.events.find(e=>e.title==='Birth'&&e.people[0]===ids[path])
    db=update(db,'events',birthEvent?{...birthEvent,place:where}:{id:uid(),date:'',title:'Birth',place:where,people:[ids[path]],records:[],story:''})
  }
  // The visitor first in every list.
  return {...db,people:[...db.people].reverse()}
}

// What has been written so far, in case the page is closed half way.
const KEY='open-family-archive-start'
export function draft() {
  try{
    const x=JSON.parse(localStorage.getItem(KEY));if(!x) return null
    return Object.fromEntries(ORDER.map(k=>[k,Object.fromEntries(Object.keys(blank()).map(f=>[f,typeof x[k]?.[f]==='string'?x[k][f].slice(0,200):'']))]))
  }catch{return null}
}
export function keepDraft(answers) {
  try{answers&&ORDER.some(k=>Object.values(answers[k]).some(Boolean))?localStorage.setItem(KEY,JSON.stringify(answers)):localStorage.removeItem(KEY)}catch{/* storage is blocked: it lasts until the page closes */}
}
