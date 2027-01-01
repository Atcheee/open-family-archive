// Who is not a blood relative of the reader, and how that person comes into the family.
// A blood relative is an ancestor of the reader, or anybody who descends from the reader or from one of those ancestors. Everybody else is marked wherever a name is listed.
import {find,lineage,links,per} from './model'
import {readerOf} from './reader'
import {addWords,callName,named,t,whose} from './i18n'

addWords({
  'Married into the family':'Ingift','Not a blood relative':'Inte blodssläkt','Not a blood relative of {name}':'Inte blodssläkt med {name}',
  'Married into the family: married to {name}.':'Ingift i släkten: gift med {name}.','Came into the family through {name}: they have children together.':'Kom in i släkten genom {name}: de har barn ihop.',
})

export const bloodOf=db=>per(db,'blood',()=>{
  const ids=new Set(lineage(db,readerOf(db)).nodes.map(n=>n.p.id)),kids=links(db).children
  for(const id of ids) for(const k of kids.get(id)||[]) ids.add(k.id)   // a set that grows is walked to its end
  return ids
})
// null for a blood relative. mate = the blood relative this person is tied to; married = whether the archive has the wedding.
export const outside=(db,id)=>{
  if(!db||!find(db.people,id)||bloodOf(db).has(id)) return null
  const all=per(db,'outside',()=>new Map())
  if(!all.has(id)) {
    const blood=bloodOf(db),wed=(links(db).events.get(id)||[]).filter(e=>e.title==='Marriage').flatMap(e=>e.people).find(x=>x!==id&&blood.has(x))
    const other=wed||(links(db).children.get(id)||[]).flatMap(k=>[k.father,k.mother]).find(x=>x&&x!==id&&blood.has(x))
    // The reader's own husband or wife is called that (kinWord), and nothing else.
    all.set(id,wed===readerOf(db)?null:{mate:other?find(db.people,other):null,married:!!wed})
  }
  return all.get(id)
}
// The short word for a list, and the whole sentence for the person's own page. For a reader who is not the archive's own person a whole branch may be unrelated (a wife's parents and theirs): the lists stay quiet there, and the page says it.
export const outsideWord=(db,id)=>outside(db,id)?.mate?t('Married into the family'):''
export const outsideLine=(db,id)=>{
  const o=outside(db,id),name=callName(find(db.people,readerOf(db)))
  if(!o) return ''
  return [o.mate&&t(o.married?'Married into the family: married to {name}.':'Came into the family through {name}: they have children together.',{name:named(o.mate)}),t('Not a blood relative of {name}',{name})+'.'].filter(Boolean).join(' ')
}
// The lists know only the person, not the archive, just as they know the language without being told. App says which archive is shown.
let shown=null
export const showing=db=>{shown=db}
export const listWord=p=>shown&&p?outsideWord(shown,p.id):''
