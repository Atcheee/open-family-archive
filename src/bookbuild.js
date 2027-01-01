// Puts the booklets together from what the archive already holds. Nothing is written here that the archive does not say.
// A booklet is {id,title,sub,pattern,colour,flow,front,chapters:[{key,title,blocks}]}. A block is one paragraph, picture, heading or row; BookReader.jsx lays them out on pages.
// A run of text is a string, or [text, 'p' | 'r' | 'b', id] for a link to a person, a record or another booklet.
import {distinct,find,lineage,linked,links,looseUp,per,standing,standingUp,year} from './model'
import {callName,cite,getLang,kin,loc,named,overlay,place,shortName,showDate,t,untranslated,val,whose} from './i18n'
import {byBirth,families,pathsOf,upwards} from './Descendants'
import {byMoment,chaptersOf} from './story'
import {esc,linkNames as link,words} from './names'
import {LEVELS,basisOf,basisText,leadText,statusMeaning,statusWord} from './Status'
import {MASKS,sideOf,sidesOf} from './sides'
import {heldBack,personHasBook} from './bookroute'
import {BOOKS,LINES,SHORT_NOTES} from './booklist'
import {headOf,linesOf,relationAt,stopOf,sureAt} from './storyline'

const ENDS=/(?<=[.!?][”"’)]?)(?<!\b(?:Kungl|S|St|nr|f|d|ca|c|bl|a)\.)\s+(?=[”"“(]?\p{Lu})/u
const get=(db,ids)=>distinct(ids||[]).map(id=>find(db.people,id)).filter(Boolean)
const kids=(db,id)=>links(db).children.get(id)||[]
const mates=(db,id)=>get(db,[...families(db).partners.get(id)?.keys()||[]])

// ---- Everybody is named, the living too. Only somebody known to be under 18 is kept to name and year, as on the other pages.
const living=heldBack
// A record that names someone under 18 is not shown in a booklet.
const open=(db,r)=>!r.people.some(id=>living(db,find(db.people,id)))
export const yearsOf=(db,p)=>living(db,p)?year(p.birth):[year(p.birth),year(p.death)].filter(Boolean).join(' – ')

const heads=db=>per(db,'bookHeads',()=>lineage(db).nodes.filter(n=>n.path.length<3).map(n=>n.p.id))
// Leaves out the sentences (or the lines of a list) that tell something about somebody under 18 near the people in the text.
// 'Ingers mor' and 'mor till Inger' stay, because they are said about the mother. A name that somebody who has died also has here is not taken for the younger one.
export function discreet(db,text,ids,date,lines) {
  if(!text) return ''
  const near=new Set(ids)
  for(let i=0,level=[...ids];i<3;i++) {level=level.flatMap(id=>kids(db,id).map(c=>c.id));level.forEach(id=>near.add(id))}
  const root=heads(db)
  const close=get(db,[...near]).some(p=>living(db,p))||+year(date)>=1916
  if(!close) return text
  const all=get(db,[...near,...root]),alive=all.filter(p=>living(db,p)),gone=new Set(get(db,ids).filter(p=>!living(db,p)).flatMap(words))
  const names=distinct(alive.map(callName)).filter(w=>w.length>2&&!gone.has(w))
  if(!names.length) return text
  const family=distinct(alive.map(p=>words(p).at(-1)))
  const about=new RegExp(`(?<!\\p{L}|till |of )(?:${names.map(esc).join('|')})(?![\\p{L}’'])(?! (?!(?:${family.map(esc).join('|')})\\b)\\p{Lu})`,'u')
  return text.split('\n').map(x=>(lines?[x]:x.split(ENDS)).filter(s=>!about.test(s)).join(' ')).filter(x=>x.trim()).join('\n')
}

// Somebody under 18 is never a link in a booklet.
const linkNames=(db,text,people,seen)=>link(db,text,people,seen,p=>living(db,p))

// ---- Blocks
const langOf=(kind,item,field)=>untranslated(kind,item,field)?'en':undefined
const originalLang=r=>r.language==='Swedish'?'sv':r.language==='Norwegian'?'no':r.language?.startsWith('English')?'en':undefined
const para=(runs,more)=>({k:'p',runs:typeof runs==='string'?[runs]:runs,...more})
// An interface string with a link in the place of {name}.
const around=(key,run)=>{const [a,b]=t(key,{name:'\n'}).split('\n');return [a,run,b].filter(Boolean)}
const paras=(text,make=x=>[x],more)=>text.split('\n').filter(x=>x.trim()).map(x=>para(make(x),more))
const meta=(...bits)=>{const s=distinct(bits).join(' · ');return s?[{k:'meta',runs:[s]}]:[]}
// The mark and the word for how well somebody is proved, on a line of its own. Never about somebody under 18.
const proved=(p,k='meta')=>standing(p)?[{k,runs:[statusWord(standing(p))],mark:standing(p),status:p.id}]:[]
const recordTitle=r=>loc('records',r,'title')
const figure=r=>({k:'fig',r:r.id,src:r.image,thumb:r.thumb,alt:recordTitle(r),cap:distinct([recordTitle(r),showDate(r.date)]).join(' · '),max:r.kind==='Photograph'?.56:.42})
// The name on the play button, for those who have a booklet.
const play=(db,p)=>personHasBook(db,p)?shortName(p):undefined
const portrait=(db,p,cap)=>({k:'fig',p:living(db,p)?undefined:p.id,src:p.photo,alt:named(p),cap:cap??distinct([named(p),yearsOf(db,p)]).join(' · '),max:.42,face:true,play:play(db,p)})
// Small portraits side by side, at most three in a row.
const faces=(db,people)=>{const out=[];for(let i=0;i<people.length;i+=3) out.push({k:'faces',list:people.slice(i,i+3).map(p=>({p:p.id,src:p.photo,cap:shortName(p),play:play(db,p)}))});return out}
const row=(runs,more)=>({k:'row',runs,...more})
// A person in a list. word = 'troligen' and the like, before the name.
const personRow=(db,p,extra,word)=>{
  const alive=living(db,p),s=standing(p)
  return row([alive?named(p):[named(p),'p',p.id]],{word,small:distinct([yearsOf(db,p),!alive&&extra]).join(' · '),mark:alive&&s==='family'?s:''})
}
const doubt=(p,s=standing(p))=>({probable:t('probably'),lead:t('unchecked')})[s]
const home=(db,p)=>{const e=[...links(db).events.get(p.id)||[]].filter(e=>e.place).sort(byMoment);return (e.find(e=>e.title==='Birth')||e[0])?.place}

const KINDS=['Birth register','Marriage register','Military roll','Estate inventory','Household register','Death register','Court record','Tax list']
const isPlace=r=>/^Place:/.test(r.title)||r.kind==='Historical map'
const rank=(r,id)=>(r.kind==='Photograph'?isPlace(r)?20:-1:(KINDS.indexOf(r.kind)+1||12))+(r.people[0]===id?0:4)
const best=(db,p,used)=>linked(db,p.id).filter(r=>r.image&&open(db,r)&&!used.has(r.id)).sort((a,b)=>rank(a,p.id)-rank(b,p.id)||byMoment(a,b))[0]

// The text of a record as a reader of today can follow it. The original stands in when there is nothing else, with its own language.
function quote(r) {
  const own=r.translation&&(getLang()==='en'||overlay('records',r,'translation')||!r.text),text=own?loc('records',r,'translation'):r.text
  if(!text) return []
  const lang=own?langOf('records',r,'translation')??getLang():originalLang(r)
  return text.split('\n').filter(x=>x.trim()).map((x,i)=>({k:'quote',runs:[x],lang,first:!i}))
}
// Every booklet ends with the records it used.
function sources(db,ids,hidden=0) {
  const list=distinct(ids).map(id=>find(db.records,id)).filter(r=>r&&open(db,r)).sort(byMoment)
  const blocks=[...list.map(r=>row([[recordTitle(r),'r',r.id]],{small:distinct([showDate(r.date),cite(r)]).join(' · ')})),
    ...hidden?[para(t(hidden===1?'One record is not shown here, because it also names someone under 18.':'{n} records are not shown here, because they also name someone under 18.',{n:hidden}),{note:true})]:[]]
  return {key:'kallor',title:t('Sources##book'),blocks:blocks.length?blocks:[para(t('No records are linked yet.'))]}
}
const used=chapters=>chapters.flatMap(c=>c.blocks.flatMap(b=>[b.r,...(b.runs||[]).filter(x=>x[1]==='r'&&Array.isArray(x)).map(x=>x[2]),...b.also||[]])).filter(Boolean)

// ---- A story chapter of the archive
function storyParagraphs(text) {
  return text.split(/\n+/).flatMap(paragraph=>{
    const groups=[]
    let current=''
    for(const sentence of paragraph.trim().split(ENDS)) {
      if(current.length>=200) {groups.push(current);current=''}
      current+=(current?' ':'')+sentence
    }
    if(current) groups.push(current)
    return groups
  })
}
function story(db,e) {
  const people=get(db,e.people),seen=new Set(),language=getLang()
  const text=discreet(db,loc('events',e,'story'),e.people,e.date)
  const recordIds=[...new Set(e.records||[])]
  const safeRecords=get2(db,recordIds).filter(r=>open(db,r))
  const records=safeRecords.filter(r=>r.image)
  const paragraphs=storyParagraphs(text)
  const prose=paragraphs.map(x=>para(linkNames(db,x,people,seen),{lang:langOf('events',e,'story')}))
  if(prose.length) prose[0].also=safeRecords.map(r=>r.id)
  const others=people.filter(p=>!seen.has(p.id)&&!living(db,p)),shown=people.filter(p=>p.photo&&!living(db,p))
  // Two weddings in one booklet are told apart by the names.
  const title=loc('events',e,'title')+(e.title==='Marriage'?': '+people.map(shortName).join(t(' and ##names')):'')
  const basis=basisOf(people.filter(p=>!living(db,p)))
  return {key:e.id,title,mark:headMark(db,people[0]),weak:!!basis?.weak.length,blocks:[...whoseLine(db,e),...meta(showDate(e.date),place(e.place)),
    ...basis?.weak.length?[para([basisText(basis),...basis.weak.flatMap((p,i)=>[...i?[', ']:[],[named(p),'p',p.id]])],{note:true})]:[],...basis?.leads?[para(leadText(),{note:true})]:[],...prose,
    ...records.map(r=>figure(r)),...faces(db,shown),
    ...others.length?[para([t('In this chapter: '),...others.flatMap((p,i)=>[...i?[', ']:[],[named(p),'p',p.id]])],{note:true})]:[]]}
}
// Whose ancestor the chapter is about, with the mark for how sure the way there is (storyline.js).
const whoseLine=(db,e)=>{const h=headOf(db,e);return h?[{k:'meta',whose:true,runs:[relationAt(h.path,db)],mark:sureAt(db,h.path,h.p)}]:[]}
// Keep a written bridge where the timeline has one. Otherwise the next
// chapter's title provides a direct way forward, including between branches.
function between(db,book,e,next,nextChapter) {
  const a=stopOf(db,e.id),b=stopOf(db,next.id)
  const bridge=a&&b&&a.line===b.line&&b.step.n===a.step.n+1&&a.step.bridge
    ? discreet(db,a.step.bridge,[...e.people,...next.people],next.date) : ''
  return [
    ...bridge?[{k:'bridge',runs:[bridge]}]:[],
    row([[nextChapter.title+' →','b',book.id+'/'+next.id]],{small:showDate(next.date)}),
  ]
}
// What the booklet covers: the drawing of the lines with its own chapters lit, the years and the generations.
function covers(db,events) {
  if(!linesOf(db)||!events.some(e=>stopOf(db,e.id))) return []
  const g=events.map(e=>headOf(db,e)?.path?.length).filter(Boolean),a=Math.max(...g),b=Math.min(...g)
  return [{k:'rivers',lit:events.map(e=>e.id)},{k:'meta',runs:[[span(events),a===b?t('Generation {a} back',{a}):t('Generations {a} to {b} back',{a,b})].filter(Boolean).join('. ')]}]
}
// The mark of the one a chapter is about, in the list of contents.
const headMark=(db,p)=>{const s=standing(p);return p&&(!living(db,p)||s==='family')?s:''}
const get2=(db,ids)=>distinct(ids||[]).map(id=>find(db.records,id)).filter(Boolean)
// The same order as in the story, also for a chapter without a year.
const stories=db=>per(db,'bookStories',()=>chaptersOf(db,db,'oldest'))
// Chapters that are only about people under 18, and notes that are no chapters, are in no booklet.
export const leftOut=(db,e)=>SHORT_NOTES.includes(e.id)||!!e.people.length&&get(db,e.people).every(p=>living(db,p))
// The booklets with stories, with the chapters that belong to none of them in a last one.
export const threads=db=>per(db,'bookThreads',()=>{
  const all=stories(db).filter(e=>!leftOut(db,e)),taken=new Set(BOOKS.flatMap(b=>b.chapters)),rest=all.filter(e=>!taken.has(e.id))
  return [...BOOKS.map(b=>({...b,events:all.filter(e=>b.chapters.includes(e.id))})),
    {id:'fler',pattern:'twig',colour:'ochre',events:rest}].filter(b=>b.events.length)
})
const span=events=>{const y=events.map(e=>year(e.date)).filter(Boolean).sort();return y.length?y[0]===y.at(-1)?y[0]:y[0]+' – '+y.at(-1):''}
const threadTitle=b=>b[getLang()]||t('More stories')

// ---- The four lines
const MANY=['','','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve']
const lineOf=(db,start)=>{
  const at=pathsOf(db,db.root),top=upwards(at,start),chain=[]
  // From the grandparent upwards, until the first name that nobody has checked.
  for(let n=2;n<=top.length;n++) {const p=at.get(top.slice(0,n));if(standing(p)==='lead') break;chain.push({p,side:top[n-1]})}
  return chain
}
const lineInfo=(db,[start,colour])=>{
  const p=pathsOf(db,db.root).get(start)
  if(!p) return null
  const [a,b]=lineTitleOf(db,start)
  return {id:'linje-'+p.id,start,colour,pattern:'lineage',title:a,sub:b}
}
function lineTitleOf(db,start) {
  const at=pathsOf(db,db.root)
  return [t('{name} line',{name:whose(db.tale?callName(at.get(start)):kin(start))}),words(at.get(start+'0')||at.get(start)).at(-1)]
}
function lineBook(db,info) {
  const chain=lineOf(db,info.start),root=find(db.people,db.root),taken=new Set(),chapters=[]
  const older=chain.slice(1),last=chain[0].p
  // The proven part: from the grandparent up to the first step that is not certain.
  const step=(x,i)=>standingUp(x.p,chain[i].p),weak=older.findIndex((x,i)=>step(x,i)==='probable'),sure=weak<0?older:older.slice(0,weak),far=sure.at(-1)?.p||last
  const probable=older.filter((x,i)=>step(x,i)==='probable').length
  const leads=lineage(db).nodes.some(n=>n.path.startsWith(info.start)&&standing(n.p)==='lead')
  // How many of the generations in the booklet are confirmed, named and so on.
  const tally=LEVELS.map(([s])=>[s,older.filter((x,i)=>step(x,i)===s).length]).filter(x=>x[1]).map(([s,n])=>t({sure:'{n} confirmed',named:'{n} named',family:'{n} told by the family',probable:'{n} probable'}[s],{n}))
  chapters.push({key:'linjen',title:t('How far the line goes'),blocks:[
    para([t('This is the walk from {first} down to {last}, one chapter for each generation.',{first:named(chain.at(-1).p),last:callName(root)})]),
    para(t(older.length===1?'The one generation here is {list}.':'The {all} generations here: {list}.',{all:older.length,list:tally.length>1?tally.slice(0,-1).join(', ')+t(' and ##names')+tally.at(-1):tally[0]})),
    para([t(year(far.birth)?'Every step back to {name}, {year}, is confirmed or named in records that have been read.':'Every step back to {name} is confirmed or named in records that have been read.',{name:named(far),year:year(far.birth)}),
      probable?' '+(probable===1?t('One older generation is only probable. It says so there.'):t('{many} older generations are only probable. It says so at each step.',{many:MANY[probable]?t(MANY[probable]+'##many'):probable})):'',leads?' '+t('Older names in the tree come from published family trees. They are unchecked leads and are not in this booklet.'):''].join('')),
  ]})
  for(let i=older.length-1;i>=0;i--) {
    const {p,side}=older[i],next=chain[i].p,maybe=standingUp(p,next)==='probable',young=living(db,next)
    const near=[p,...mates(db,p.id),...kids(db,p.id),...get(db,[p.father,p.mother])],seen=new Set([p.id])
    const picture=p.photo?portrait(db,p):(r=>r&&figure(r))(best(db,p,taken))
    if(picture?.r) taken.add(picture.r)
    // The line of the proof that names this parent. Nothing about how somebody under 18 is proved.
    const proof=young?'':(loc('people',next,'proof')||'').split('\n').find(x=>(side==='0'?/^(Far|Father)\b/:/^(Mor|Mother)\b/).test(x))
    const said=(proof||'').replace(/^[^:]*:\s*/,'').replace(/^(Trolig|Probable)\.\s+/,'')
    chapters.push({key:p.id,title:named(p),who:p.id,mark:standing(p),weak:maybe,blocks:[...meta(yearsOf(db,p),place(home(db,p))),...proved(p),
      ...maybe?[para(t('Probably an ancestor. The evidence fits, but no page that has been read says it outright.'),{note:true,mark:'probable'})]:[],
      ...paras(discreet(db,loc('people',p,'story'),[p.id]),x=>linkNames(db,x,near,seen),{lang:langOf('people',p,'story')}),
      ...picture?[picture]:[],
      {k:'h3',runs:[t('Next generation')]},
      para([...around(maybe?side==='0'?'Probably the father of {name}':'Probably the mother of {name}':side==='0'?'Father of {name}':'Mother of {name}',young?named(next):[named(next),'p',next.id]),'. ',said],{lang:said?langOf('people',next,'proof'):undefined})]})
  }
  // The nearest generations close the booklet, with name and year.
  const at=pathsOf(db,db.root)
  chapters.push({key:'idag',title:t('Up to today'),blocks:[info.start,info.start[0],''].map(path=>at.get(path)).filter(Boolean).map(p=>({k:'today',name:named(p),small:yearsOf(db,p),mark:standing(p)==='family'?'family':''}))})
  return {...info,chapters:[...chapters,sources(db,used(chapters))]}
}

// ---- One person
const sideColour=(db,p)=>{const n=sideOf(db,p.id);return LINES[[1,2,4,8].findIndex(b=>n&b)]?.[1]||'ochre'}
function personBook(db,p) {
  const all=[...linked(db,p.id)].sort(byMoment),records=all.filter(r=>open(db,r)),chapters=[],near=[...mates(db,p.id),...kids(db,p.id),...get(db,[p.father,p.mother])]
  const seen=new Set([p.id]),add=(key,title,blocks)=>blocks.length&&chapters.push({key,title:t(title),blocks})
  add('story','The story##book',paras(discreet(db,loc('people',p,'story'),[p.id])||'',x=>linkNames(db,x,near,seen),{lang:langOf('people',p,'story')}))
  add('fakta','Facts##book',paras(discreet(db,loc('people',p,'facts'),[p.id],'',true),x=>linkNames(db,x,near,new Set([p.id])),{lang:langOf('people',p,'facts'),item:true}))
  const group=(title,list)=>list.length?[{k:'h3',runs:[t(title)]},...list]:[]
  add('familj','The family##book',[...group('Parents##book',[p.father,p.mother].map(id=>find(db.people,id)).filter(Boolean).map(q=>personRow(db,q,'',doubt(q,standingUp(q,p))))),
    ...group('Husband or wife##book',mates(db,p.id).map(q=>personRow(db,q))),
    ...group('Children##book',[...kids(db,p.id)].sort(byBirth).map(q=>personRow(db,q,'',doubt(p,standingUp(p,q))||'')))])
  add('handlingar','The records##book',records.flatMap(r=>[{k:'h3',runs:[recordTitle(r)]},...meta(showDate(r.date),val(r.kind)),...r.image?[{...figure(r),cap:'',also:[r.id]}]:[],...quote(r)]))
  add('belagg','How we know##book',paras(discreet(db,loc('people',p,'proof'),[p.id])||'',x=>linkNames(db,x,near,new Set([p.id])),{lang:langOf('people',p,'proof')}))
  const s=standing(p),born=home(db,p)
  return {id:'person:'+p.id,title:named(p),sub:yearsOf(db,p),pattern:'lineage',colour:sideColour(db,p),flow:true,
    front:[...p.photo?[{...portrait(db,p,''),front:true,play:undefined}]:[],{k:'name',runs:[named(p)]},...[yearsOf(db,p),place(born)].filter(Boolean).map(x=>({k:'under',runs:[x]})),...s?[...proved(p,'under'),{k:'under',runs:[statusMeaning(s)]}]:p.status?[{k:'under',runs:[val(p.status)]}]:[]],
    chapters:[...['story','familj','fakta','belagg','handlingar'].flatMap(key=>chapters.filter(c=>c.key===key)),
      sources(db,records.map(r=>r.id),all.length-records.length)]}
}

// ---- One place
const placeEvents=db=>per(db,'bookPlaces',()=>{const out=new Map();for(const e of db.events) if(e.place){if(!out.has(e.place)) out.set(e.place,[]);out.get(e.place).push(e)}return out})
const calm=(db,e)=>!get(db,e.people).some(p=>living(db,p))
// Photographs and maps of the place itself: 'Place: the church'.
const pictured=db=>per(db,'bookPictured',()=>db.records.filter(r=>r.image&&isPlace(r)&&open(db,r)))
const views=(db,name)=>per(db,'bookViews:'+name,()=>{const base=name.replace(/\s*[(,].*/,''),near=pictured(db).filter(r=>r.title.includes(base)),re=near.length&&new RegExp('(?<!\\p{L})'+esc(base)+'(?!\\p{L})','u');return near.filter(r=>re.test(r.title))})
export const placeHasBook=(db,name)=>(placeEvents(db).get(name)||[]).some(e=>calm(db,e))
function placeData(db,name) {
  const events=(placeEvents(db).get(name)||[]).filter(e=>calm(db,e)).sort(byMoment)
  return {events,people:get(db,events.flatMap(e=>e.people)).filter(p=>!living(db,p)).sort((a,b)=>(year(a.birth)||'9999').localeCompare(year(b.birth)||'9999')||named(a).localeCompare(named(b),'sv')),told:stories(db).filter(e=>e.place===name&&!leftOut(db,e)),
    records:get2(db,events.flatMap(e=>e.records||[])).filter(r=>open(db,r)).sort(byMoment),seenAs:views(db,name)}
}
function placeBook(db,name) {
  const {events,people,told,records,seenAs}=placeData(db,name)
  const stories=told.map(e=>story(db,e)),chapters=[],shown=new Set(used(stories))
  const sv=getLang()==='sv'
  chapters.push({key:'lasvag',title:place(name),blocks:[
    ...meta(span(events)),
    para(sv?'Börja med människorna och berättelserna här. Under År för år finns fler händelser och sist kommer bilder och källor.':'Start with the people and stories here. Year by year lists more events, and the pictures and sources come last.'),
  ]})
  const add=(key,title,blocks)=>blocks.length&&chapters.push({key,title:t(title),blocks})
  add('manniskor','The people##book',people.map(p=>personRow(db,p,'',doubt(p))))
  chapters.push(...stories)
  add('ar','Year by year##book',events.filter(e=>!e.story).map(e=>row([loc('events',e,'title')+' · ',...get(db,e.people).flatMap((p,i)=>[...i?[', ']:[],[named(p),'p',p.id]])],{small:showDate(e.date)||t('undated##book')})))
  add('bilder','Pictures and records##book',distinct([...seenAs,...records]).filter(r=>r.image&&!shown.has(r.id)).map(r=>figure(r)))
  const lead=seenAs[0]
  return {id:'plats:'+name,title:place(name),sub:span(events),pattern:'contour',colour:'lichen',flow:true,
    front:[...lead?[{...figure(lead),cap:'',front:true}]:[],{k:'name',runs:[place(name)]},...[span(events),distinct([t('{n} people',{n:people.length}),t('{n} events',{n:events.length})]).join(' · ')].filter(Boolean).map(x=>({k:'under',runs:[x]}))],
    chapters:[...chapters,sources(db,[...used(chapters),...records.map(r=>r.id),...seenAs.map(r=>r.id)])]}
}

// ---- The album and the places on the shelf
const inAlbum=db=>per(db,'bookAlbum',()=>db.people.filter(p=>p.photo&&standing(p)!=='lead').sort((a,b)=>(year(a.birth)||'9999').localeCompare(year(b.birth)||'9999')||byBirth(a,b)))
function albumBook(db,info) {
  return {...info,chapters:[...bookOpening('album'),...inAlbum(db).map(p=>{
    const alive=living(db,p),line=alive?'':discreet(db,loc('people',p,'story'),[p.id]).split(ENDS)[0]
    return {key:p.id,title:named(p),mark:headMark(db,p),head:'after',blocks:[{...portrait(db,p,''),max:.62,front:true},{k:'name',runs:[named(p)]},...yearsOf(db,p)||standing(p)==='family'?[{k:'under',runs:[yearsOf(db,p)],mark:alive&&standing(p)==='family'?'family':''}]:[],...alive?[]:proved(p,'under'),
      ...line?[para(linkNames(db,line,[...mates(db,p.id),...kids(db,p.id)]),{lang:langOf('people',p,'story')})]:[]]}
  }),sources(db,inAlbum(db).filter(p=>!living(db,p)).flatMap(p=>linked(db,p.id).filter(r=>r.kind==='Photograph'&&!isPlace(r)).map(r=>r.id)))]}
}
const big=db=>per(db,'bookBigPlaces',()=>[...placeEvents(db)].map(([name,all])=>({name,n:all.filter(e=>calm(db,e)).length,seen:views(db,name).length>0})).filter(x=>x.n>2&&(x.seen||x.n>=25))
  .sort((a,b)=>b.seen-a.seen||b.n-a.n).slice(0,28).map(x=>({name:x.name,...placeData(db,x.name)})).sort((a,b)=>place(a.name).localeCompare(place(b.name),'sv')))
function placesBook(db,info) {
  const chapters=big(db).map(({name,events,people,told,records,seenAs})=>{
    const picture=seenAs[0]||records.filter(r=>r.image).sort((a,b)=>rank(a)-rank(b))[0],some=people.filter(p=>['sure','named'].includes(standing(p))).slice(0,6)
    return {key:name,title:place(name),blocks:[...meta(span(events),t('{n} people',{n:people.length}),t('{n} events',{n:events.length})),...picture?[{...figure(picture),max:.42}]:[],
      ...some.length?[para([t('Among those named here: '),...some.flatMap((p,i)=>[...i?[', ']:[],[named(p),'p',p.id]]),people.length>some.length?' '+t('and {n} more',{n:people.length-some.length})+'.':'.'])]:[],
      ...told.map(e=>row([[loc('events',e,'title'),'b',bookOf(db,e)+'/'+e.id]],{small:showDate(e.date)})),
      row([[t('Open the booklet about {name}',{name:place(name)}),'b','plats:'+name]])]}
  })
  return {...info,chapters:[...bookOpening('platser'),...chapters,sources(db,used(chapters))]}
}
const bookOf=(db,e)=>threads(db).find(b=>b.events.includes(e))?.id

// ---- The shelf
const threadInfo=b=>({id:b.id,title:threadTitle(b),sub:span(b.events),pattern:b.pattern,colour:b.colour})
const ALBUM=()=>({id:'album',title:t('Album'),pattern:'corners',colour:'clay'}),PLACES=()=>({id:'platser',title:t('The places##book'),pattern:'contour',colour:'lichen'})
// What stands on the shelf. With a side of the family chosen, the booklets with something from that side.
export function shelf(db,side='all') {
  const mask=MASKS[side],lines=LINES.filter((_,i)=>mask&(1<<i)).map(l=>lineInfo(db,l)).filter(x=>x&&lineOf(db,x.start).length>1)
  const told=threads(db).filter(b=>side==='all'||b.events.some(e=>sidesOf(db,e)&mask))
  return [...lines,...told.filter(b=>b.id!=='fler').map(threadInfo),...inAlbum(db).length?[ALBUM()]:[],...placeEvents(db).size?[PLACES()]:[],...told.filter(b=>b.id==='fler').map(threadInfo)]
}
// Any booklet: one from the shelf, an ancestor with a story and a picture, or a place. Unchecked leads are never opened by chance.
export function anyBook(db,side='all',chance=Math.random()) {
  const mask=MASKS[side],own=per(db,'bookChance:'+side,()=>[...shelf(db,side).map(b=>b.id),...distinct(lineage(db).nodes.map(n=>n.p)).filter(p=>personHasBook(db,p)&&p.story&&standing(p)!=='lead'&&sideOf(db,p.id)&mask&&linked(db,p.id).some(r=>r.image)).map(p=>'person:'+p.id),
    ...[...placeEvents(db)].filter(([,e])=>e.length>4&&(side==='all'||e.some(x=>sidesOf(db,x)&mask))).map(([name])=>'plats:'+name)])
  return own[Math.floor(chance*own.length)]
}
export const build=(db,id)=>per(db,'book:'+getLang()+':'+id,()=>{
  if(id.startsWith('person:')) {const p=find(db.people,id.slice(7));return personHasBook(db,p)?personBook(db,p):null}
  if(id.startsWith('plats:')) return placeHasBook(db,id.slice(6))?placeBook(db,id.slice(6)):null
  if(id==='album') return inAlbum(db).length?albumBook(db,ALBUM()):null
  if(id==='platser') return big(db).length?placesBook(db,PLACES()):null
  const line=LINES.map(l=>lineInfo(db,l)).find(x=>x?.id===id)
  if(line) return lineOf(db,line.start).length>1?lineBook(db,line):null
  const b=threads(db).find(b=>b.id===id)
  if(!b) return null
  const stories=b.events.map(e=>story(db,e))
  const chapters=[...bookOpening(b.id),...stories.map((c,i)=>{
    const next=b.events[i+1]
    return next?{...c,blocks:[...c.blocks,...between(db,b,b.events[i],next,stories[i+1])]}:c
  })]
  return {...threadInfo(b),covers:covers(db,b.events),chapters:[...chapters,sources(db,used(chapters))]}
})
