// The story as lines (seed.storyline): four lines, one for each grandparent, with chapters as stops and a bridge from each stop to the next. Nothing is drawn here.
// When the archive has no storyline, or nothing in it can be used, linesOf gives null and every view is as it was before.
import {find,lineage,per} from './model'
import {callName,getLang,kin,named,t,whose} from './i18n'
import {moment} from './story'
import {placeStatus} from './repeats'
import {setSub} from './route'
import {notMine} from './reader'

const say=x=>(x&&(x[getLang()]||x.sv||x.en))||''
export const yearAt=e=>Math.floor((moment(e?.date)||0)/1e4)||null
const story=(db,id)=>{const e=db.events.find(e=>e.id===id);return e?.story?e:null}
// Every place of somebody in the tree, the nearest first.
const placesOf=(db,id)=>per(db,'storyPlaces',()=>{const m=new Map();for(const n of [...lineage(db).nodes].sort((a,b)=>a.path.length-b.path.length)) {if(!m.has(n.p.id)) m.set(n.p.id,[]);m.get(n.p.id).push(n.path)}return m}).get(id)||[]
export const linesOf=db=>per(db,'storyLines:'+getLang(),()=>{
  const out=[]
  for(const l of db.storyline?.lines||[]) {
    const head=find(db.people,l.grandparent),at=head&&placesOf(db,head.id)[0],steps=[],strands=[]
    if(!at) continue
    for(const s of l.steps||[]) {
      const e=story(db,s.chapter),p=find(db.people,s.person)
      if(!e||!p) continue
      if(s.strand||!strands.length) strands.push(say(s.strand))
      // Somebody who stands in several places is met here on this line.
      const path=placesOf(db,p.id).find(x=>x.startsWith(at))??null,y=yearAt(e)
      steps.push({e,p,path,at:e.id,n:steps.length,strand:strands.length-1,opens:!!s.strand,year:y,place:say(s.place),
        // The year stands beside the headline everywhere, so one that ends with the same year does not say it twice.
        headline:say(s.headline).replace(new RegExp('(?:,? in)?,? '+y+'$'),''),bridge:say(s.bridge_to_next)})
    }
    if(steps.length) out.push({id:l.id,head,at,title:(notMine(db)?say(l.title).replace(/^(?:(?:far|mor)(?:far|mor)|grand(?:father|mother)) /i,''):say(l.title))||t('{name} family',{name:whose(kin(at)+' '+callName(head))}),lead:say(l.lead),steps,strands})
  }
  return out.length?out:null
})
export const sideTracks=db=>(db.storyline?.side_tracks||[]).map(s=>({e:story(db,s.chapter),why:say(s.why)})).filter(x=>x.e)
export const aboutStory=db=>({opening:say(db.storyline?.opening),close:say(db.storyline?.close)})
// Where a chapter stands: {line, step}. Null for a chapter on no line.
export const stopOf=(db,id)=>per(db,'storyStops:'+getLang(),()=>new Map((linesOf(db)||[]).flatMap(l=>l.steps.map(s=>[s.at,{line:l,step:s}])))).get(id)||null
// Whose ancestor it is: 'Farmors farmor', and further up 'Åtta led' as a number with the grandparent's side.
// The lines are those of the archive's own starting person. Another reader is told so: 'Eriks farmors farmor', and the grandparent by name.
export function relationAt(path,db) {
  if(path==null) return ''
  if(db&&notMine(db)) {
    const name=whose(callName(find(db.people,db.root))),grand=path.length>5&&lineage(db).nodes.find(n=>n.path===path.slice(0,2))
    return grand?t('{n} generations back on {side} side',{n:path.length,side:whose(callName(grand.p))}):name+' '+kin(path).replace(/^Your /,'').toLowerCase()
  }
  if(path.length<6) return kin(path)
  return t('{n} generations back on {side} side',{n:path.length,side:whose(kin(path.slice(0,2)).toLowerCase())})
}
export const sureAt=(db,path,p)=>path==null?'':placeStatus(db).get(path)||'sure'
// The head of any chapter. One that stands on a line has the person of its step; another the first of its people who is an ancestor.
export function headOf(db,e) {
  if(!linesOf(db)) return null
  const at=stopOf(db,e.id);if(at) return {p:at.step.p,path:at.step.path,at}
  for(const id of e.people) {const path=placesOf(db,id)[0];if(path) return {p:find(db.people,id),path,at:null}}
  return null
}
// From one stop to another, in the words of the data: used where there is no bridge, and when a line is read from the newest to the oldest.
export function wayTo(db,from,to) {
  const name=named(to.p),a=from?.path,b=to.path
  if(from?.p.id===to.p.id) return t('Still about {name}.',{name})
  if(a!=null&&b!=null&&b.length>a.length&&b.startsWith(a)) {const d=b.slice(a.length);return d.length<6?t('Back to {name}, {kin} of {other}.',{name,other:whose(callName(from.p)),kin:kin(d).toLowerCase()}):t('Back to {name}, {n} generations before {other}.',{name,n:d.length,other:callName(from.p)})}
  if(a!=null&&b!=null&&a.length>b.length&&a.startsWith(b)) {const n=a.length-b.length;return t(n===1?'On to {name}, one generation closer.':'On to {name}, {n} generations closer.',{name,n})}
  return b==null?t('On to {name}.',{name}):t('On to {name}: {relation}.',{name,relation:notMine(db)?relationAt(b,db):relationAt(b,db).replace(/^./,x=>x.toLowerCase())})
}

// ---- The shape of a line for the drawing: its branches, and the trunk where they have met.
// The last branch is the trunk when it begins no earlier than the others end. Otherwise only the chapters about the grandparent are.
export function shapeOfLine(line) {
  const groups=line.strands.map((_,i)=>line.steps.filter(s=>s.strand===i&&s.year)),last=groups.at(-1),others=groups.slice(0,-1).flat(),end=Math.max(...others.map(s=>s.year),-Infinity)
  let trunk=groups.length>1&&last.length&&Math.min(...last.map(s=>s.year))>=end?last:[]
  if(!trunk.length) trunk=line.steps.filter(s=>s.year&&s.p.id===line.head.id)
  const arms=groups.map(g=>g.filter(s=>!trunk.includes(s)).sort((a,b)=>a.year-b.year)).filter(g=>g.length)
  return {arms,trunk:[...trunk].sort((a,b)=>a.year-b.year)}
}

// ---- Which part of the story is open:
export const TRACKS='spar'
let opener=()=>{}
export const listenStops=f=>{opener=f}
// The oldest ancestors (Oldest.jsx): the list, or the way from one of them, given by the place in the tree.
export const OLDEST='langst-bak'
export const goOldest=path=>{setSub('Summary','Story##view');setSub('Tale',path?OLDEST+'/'+path:OLDEST);opener()}
export const goStop=(line,chapter)=>{setSub('Summary','Story##view');setSub('Tale',line+'/'+chapter);opener()}
