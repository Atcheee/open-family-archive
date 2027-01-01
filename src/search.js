// Search over a prepared lower-case index in the shown language. Names, titles, dates and places are ready at once;
// the long texts are added in small slices, so that typing stays smooth on a phone.
import {per} from './model'
import {cite,getLang,loc,named,place,showDate,val} from './i18n'

const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const join=(...words)=>plain(words.filter(Boolean).join(' '))
const SHORT={
  people:p=>join(p.name,p.called,named(p),p.birth,showDate(p.birth),p.death,showDate(p.death)),
  records:r=>join(loc('records',r,'title'),r.date,showDate(r.date),val(r.kind)),
  events:e=>join(loc('events',e,'title'),e.date,showDate(e.date),place(e.place)),
}
const LONG={
  people:p=>join(loc('people',p,'story'),loc('people',p,'notes')),
  records:r=>join(loc('records',r,'description'),cite(r),r.text,loc('records',r,'translation')),
  events:e=>join(loc('events',e,'story')),
}
const KINDS=Object.keys(SHORT)
export function index(db) {
  const lang=getLang()
  return per(db,'search:'+lang,()=>{
    const it={ready:false}
    for(const k of KINDS) it[k]=db[k].map(row=>({row,short:SHORT[k](row),long:''}))
    const queue=KINDS.flatMap(k=>it[k].map(x=>[k,x]))
    let at=0
    it.done=new Promise(resolve=>{
      const slice=()=>{
        if(getLang()!==lang){setTimeout(slice,300);return}
        const end=performance.now()+7
        while(at<queue.length&&performance.now()<end) for(let i=0;i<10&&at<queue.length;i++,at++){const [k,x]=queue[at];x.long=LONG[k](x.row)}
        if(at<queue.length) setTimeout(slice)
        else {it.ready=true;resolve()}
      }
      setTimeout(slice)
    })
    return it
  })
}
// Every word must be found. Hits in a name or title come before hits in the long texts, and a word at the start of a name comes first.
export function search(db,query) {
  const words=plain(query).split(/\s+/).filter(Boolean),it=index(db),out={}
  for(const k of KINDS) {
    if(!words.length){out[k]=db[k];continue}
    const start=[],near=[],far=[]
    for(const x of it[k]) {
      if(words.every(w=>x.short.includes(w))) (words.every(w=>(' '+x.short).includes(' '+w))?start:near).push(x.row)
      else if(x.long&&words.every(w=>x.short.includes(w)||x.long.includes(w))) far.push(x.row)
    }
    out[k]=[...start,...near,...far]
  }
  return out
}
// The short part alone, for the choosers in the editor and the document view.
export function match(db,kind,query) {
  const words=plain(query).split(/\s+/).filter(Boolean),rows=[]
  for(const x of index(db)[kind]) if(words.every(w=>x.short.includes(w))) rows.push(x.row)
  return rows
}
