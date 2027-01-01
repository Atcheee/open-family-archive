// The same person in several places of the tree. When two relatives had children together, everybody they both descend from is reached along more than one line, and stands once for each of them.
// A place is a path from the starting person (0 = father, 1 = mother). Nothing is drawn here.
import {find,lineage,links,per,standingUp} from './model'
import {named,t} from './i18n'

const order=(a,b)=>a.length-b.length||(a<b?-1:a>b?1:0)
// person -> the places, the nearest first. Only those who have more than one.
export const repeats=(db,root=db.root)=>per(db,'repeats:'+root,()=>{
  const all=new Map()
  for(const {p,path} of lineage(db,root).nodes) {const l=all.get(p.id);if(l) l.push(path);else all.set(p.id,[path])}
  return new Map([...all].filter(x=>x[1].length>1).map(([id,l])=>[id,l.sort(order)]))
})
export const manyOf=(db,id,root)=>repeats(db,root).get(id)?.length||0
// The people from the starting person up to a place, as the focus view keeps a way.
export function wayOf(db,path,root=db.root) {
  const ids=[root];for(const bit of path) {const id=find(db.people,ids.at(-1))?.[bit==='0'?'father':'mother'];if(!id) return null;ids.push(id)}
  return ids
}
// How the lines differ, told from the ancestor downwards: 'genom Brita'. Only the people where lines part are named, so that a line of fourteen generations stays short.
export const linesOf=(db,id,root=db.root)=>per(db,'lines:'+root+':'+id,()=>{
  const paths=repeats(db,root).get(id)||[],down=new Map(paths.map(p=>[p,wayOf(db,p,root).reverse().slice(1)])),via=new Map(paths.map(p=>[p,[]]))
  ;(function split(list,i){
    if(list.length<2) return
    const by=new Map();for(const p of list) {const k=down.get(p)[i];if(!by.has(k)) by.set(k,[]);by.get(k).push(p)}
    for(const [k,l] of by) {if(by.size>1&&k) for(const p of l) via.get(p).push(k);split(l,i+1)}
  })(paths,0)
  return paths.map(path=>({path,via:via.get(path)}))
})
export const lineText=(db,line)=>{const names=line.via.map(id=>named(find(db.people,id)));return t('through {names}',{names:names.length<2?names[0]:t('{list} and {last}##names',{list:names.slice(0,-1).join(', '),last:names.at(-1)})})}
// How sure a place is: the weakest step on the way there from the starting person, that person included. What the family has told of the nearest generations does not count as a weak step.
const ORDER=['sure','named','probable','lead']
export const placeStatus=(db,root=db.root)=>per(db,'placeStatus:'+root,()=>{
  const out=new Map([['',0]]),at=new Map(lineage(db,root).nodes.map(n=>[n.path,n.p])),level=(p,child)=>Math.max(0,ORDER.indexOf(standingUp(p,child)))
  for(const {p,path} of [...lineage(db,root).nodes].sort((a,b)=>a.path.length-b.path.length)) if(path) out.set(path,Math.max(out.get(path.slice(0,-1))||0,level(p,at.get(path.slice(0,-1)))))
  return new Map([...out].map(([path,n])=>[path,ORDER[n]]))
})
// 'Båda linjerna är nämnda i kyrkböckerna.' or how many lines there are of each kind, the surest first.
const SAID={sure:['{n} line is confirmed','{n} lines are confirmed','Both lines are confirmed.','All {n} lines are confirmed.'],named:['{n} line is named in the parish records','{n} lines are named in the parish records','Both lines are named in the parish records.','All {n} lines are named in the parish records.'],
  probable:['{n} line goes through a probable step','{n} lines go through a probable step','Both lines go through a probable step.','All {n} lines go through a probable step.'],lead:['{n} line goes through an unchecked lead','{n} lines go through an unchecked lead','Both lines go through an unchecked lead.','All {n} lines go through an unchecked lead.']}
export function howSure(db,id,root=db.root) {
  const paths=repeats(db,root).get(id)||[],st=placeStatus(db,root),n=s=>paths.filter(p=>st.get(p)===s).length,kinds=ORDER.filter(n)
  if(kinds.length===1) return t(SAID[kinds[0]][paths.length===2?2:3],{n:paths.length})
  return t('{list} and {last}##names',{list:kinds.slice(0,-1).map(s=>t(SAID[s][n(s)===1?0:1],{n:n(s)})).join(', '),last:t(SAID[kinds.at(-1)][n(kinds.at(-1))===1?0:1],{n:n(kinds.at(-1))})})+'.'
}
// The husband or wife who stands beside somebody in every one of the places. The two are then one couple that is repeated.
export const pairOf=(db,id,root=db.root)=>per(db,'pair:'+root+':'+id,()=>{
  const all=repeats(db,root),paths=all.get(id);if(!paths) return null
  const beside=x=>{const c=find(db.people,wayOf(db,x.slice(0,-1),root).at(-1));return x.endsWith('0')?c.mother:c.father},mate=beside(paths[0])
  return mate&&paths.every(x=>beside(x)===mate)&&all.get(mate)?.length===paths.length?find(db.people,mate):null
})
// What the archive has about the wedding of two people. record = the page of the wedding itself; page = it is known from another kind of page (kind); date = only the event; '' = nothing.
// Only what the wedding event names counts. A page of a wedding with both of them on it may be that of their child.
export function weddingProof(db,a,b) {
  const e=a&&b&&links(db).events.get(a.id)?.find(e=>e.title==='Marriage'&&e.people.includes(b.id)),pages=(e?.records||[]).map(id=>find(db.records,id)).filter(Boolean),own=pages.find(r=>/marri|banns|wedding/i.test(r.kind||''))
  return {event:e||null,date:e?.date&&!/undated/i.test(e.date)?e.date:'',proof:own?'record':pages.length?'page':e?'date':'',kind:own||!pages.length?'':pages[0].kind}
}
// Why the lines meet. The nearest meeting is the one that is told: the couple where two lines part, their two children, and the couple further down where the lines join again.
export const meeting=(db,id,root=db.root)=>per(db,'meeting:'+root+':'+id,()=>{
  const paths=repeats(db,root).get(id);if(!paths) return null
  const found=new Map()
  for(let i=0;i<paths.length;i++) for(let j=i+1;j<paths.length;j++) {
    let n=0;while(paths[i][n]===paths[j][n]) n++
    const join=paths[i].slice(0,n),child=wayOf(db,join,root).at(-1),old=found.get(child)
    if(!old||order(join,old.join)<0||join===old.join&&order(paths[i]+paths[j],old.a+old.b)<0) found.set(child,{join,a:paths[i],b:paths[j],child})
  }
  const {join,a,b,child}=[...found.values()].sort((x,y)=>order(x.join,y.join))[0],up=x=>find(db.people,x),c=up(child)
  // From the person downwards: the last one who is on both lines, and the first two who are not the same.
  const x=wayOf(db,a,root).reverse(),y=wayOf(db,b,root).reverse();let k=0;while(x[k+1]===y[k+1]) k++
  const top=up(x[k]),one=up(x[k+1]),two=up(y[k+1]),mate=['father','mother'].map(s=>one[s]===top.id?null:one[s]).find(Boolean),same=mate&&(two.father===mate||two.mother===mate)?up(mate):null
  const man=(q,way,path,i)=>path[path.length-1-i]==='0'
  return {n:found.size,join,paths:[a,b],above:k,top,mate:same,one,two,oneMan:man(one,x,a,k+1),twoMan:man(two,y,b,k+1),a:up(c.father),b:up(c.mother),child:c,wedding:weddingProof(db,up(c.father),up(c.mother))}
})
// The shape of that, for the drawing (Several.jsx). above = the generations between the person and the couple where the lines part. Each branch: the child it begins with, how many generations lie between that child and the parent it ends in, and its weakest step, counted over the people on the branch.
// The branch that ends in the father stands to the left. first = null when the child is that parent; then the branch is only a stroke. below = the generations from the joining couple down to the starting person.
export const shapeOf=(db,id,root=db.root)=>per(db,'shape:'+root+':'+id,()=>{
  const m=meeting(db,id,root);if(!m||!m.a||!m.b) return null
  const at=new Map(lineage(db,root).nodes.map(n=>[n.path,n.p])),level=path=>ORDER.indexOf(standingUp(at.get(path),at.get(path.slice(0,-1)))),branches=m.paths.map(path=>{
    const from=path.length-m.above-1,to=m.join.length+1,on=[];for(let i=to;i<=from;i++) on.push(level(path.slice(0,i)))
    return {bit:path[m.join.length],path,first:from===to?null:at.get(path.slice(0,from)),between:Math.max(0,from-to-1),s:ORDER[Math.max(0,...on)]}
  }).sort((x,y)=>x.bit<y.bit?-1:1)
  const p0=m.paths[0],line=[];for(let i=0;i<m.above;i++) line.push(level(p0.slice(0,p0.length-i)))
  return {...m,from:ORDER[Math.max(0,...line)],person:find(db.people,id),couple:pairOf(db,id,root),between:m.above-1,branches,below:m.join.length}
})
