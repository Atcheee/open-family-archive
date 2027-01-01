// The counted facts of 'Kul fakta', worked out from the data each time it changes.
// The rules: the direct ancestors of the chosen side; unchecked leads are never mixed in with the others; the living count and are named like everybody, only somebody known to be under 18 is not; a record such as 'the longest' only from dates that are known to the day.
import {find,links,lineage,looseUp,per,standing,years} from './model'
import {heldBack} from './bookroute'
import {shownPart,sideOf,MASKS} from './sides'
import {pairOf} from './repeats'
import {surely,tallyOf} from './sidecount'
import {statusCounts} from './Status'
import {countNames} from './spellings'
import {addWords,callName,getLang,loc,named,place,shortName,showDate,t} from './i18n'

const MONTHS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
// '7 Sep 1738' and nothing around it: no 'c.', no 'or'.
export function day(s) {
  const m=/^(\d{1,2}) ([A-Za-z]{3,9})\.? (\d{4})$/.exec((s||'').trim()),k=m?MONTHS.indexOf(m[2].slice(0,3).toLowerCase()):-1
  return k<0||+m[1]<1||+m[1]>31?null:{y:+m[3],m:k,d:+m[1]}
}
// The year, when it is stated as a fact.
export const exactYear=s=>{const m=/^(?:\d{1,2} )?(?:[A-Za-z]{3,9}\.? )?(\d{4})$/.exec((s||'').trim());return m&&!/^(about|abt|before|bef|after|aft|circa|by)\b/i.test(s.trim())?+m[1]:null}
export const fullYears=(a,b)=>{const x=day(a),y=day(b);return x&&y?y.y-x.y-(y.m<x.m||y.m===x.m&&y.d<x.d?1:0):null}
export function km(a,b) {
  const r=Math.PI/180,h=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lon-a.lon)*r/2)**2
  return 12742*Math.asin(Math.sqrt(h))
}
// From the proved to the unchecked; the weakest of several people decides for all of them.
const ORDER=['sure','named','family','probable','lead']
export const weakest=people=>{const i=Math.max(-1,...people.map(p=>ORDER.indexOf(standing(p))));return i<0?'':ORDER[i]}
export const number=n=>n.toLocaleString(getLang()==='sv'?'sv-SE':'en-GB')
const and=list=>list.length<2?list[0]:t('{list} and {last}##names',{list:list.slice(0,-1).join(', '),last:list.at(-1)})
// A country is no birthplace to measure from: its point on the map is only its middle.
const COUNTRY=/^(France|Finland|Slovakia|Norway|Sweden|Germany|Denmark|Poland|England)$/
// Printed books and other people's transcripts are younger than what they tell of.
const COPY=/transcript|book or|note|index|magazine|history|photo|story|recollection/i
const ROLE=/^(syster|bror|broder|mor|moder|far|fader|fru|herr|änka|änkan|piga|pigan|dräng|drängen|hustru)$/i

// The three facts about everybody at once count the sure ancestors only.
addWords({
  'Counted by the first name: {n} people, each with the spelling this archive uses. Spellings of the same name are counted together and stand under each name. Related names, such as Per and Petter, are counted apart.':'Räknat på det första förnamnet: {n} personer, var och en med den stavning som arkivet använder. Olika stavningar av samma namn räknas ihop och står under varje namn. Besläktade namn, som Per och Petter, räknas var för sig.',
  'Counted by the first name: {n} people, each with the spelling this archive uses. Spellings of the same name are counted together and stand under each name. Related names, such as Karin and Catharina, are counted apart.':'Räknat på det första förnamnet: {n} personer, var och en med den stavning som arkivet använder. Olika stavningar av samma namn räknas ihop och står under varje namn. Besläktade namn, som Karin och Catharina, räknas var för sig.',
  'The year when most were alive':'Året då flest levde samtidigt','At least {n} of the sure ancestors were alive in {year}. Counted for the {all} whose years of birth and death are both known.':'Minst {n} av de säkra förfäderna levde år {year}. Räknat på de {all} vars födelseår och dödsår båda är kända.',
  'The month when most died':'Månaden då flest dog','Most died in {months}: {n}.':'Flest dog i {months}: {n}.','Fewest died in {months}: {n}.':'Färst dog i {months}: {n}.','Counted for the {all} sure ancestors whose day of death is known.':'Räknat på de {all} säkra förfäder vars dödsdag är känd.',
  'Born in the same place as a parent':'Född på samma plats som föräldern','Among the sure ancestors there are {all} pairs of parent and child whose birthplaces are both known. In {same} of them the two were born in the same place, usually a parish.':'Bland de säkra förfäderna finns {all} par av förälder och barn där båda födelseorterna är kända. I {same} av dem föddes de på samma plats, oftast en socken.',
  'More than 100 km apart, in a straight line: {n}.':'Mer än 100 km från varandra, fågelvägen: {n}.','Half of the couples were born at most {n} km from each other.':'I hälften av paren föddes de två högst {n} km från varandra.'
})
const month=k=>new Intl.DateTimeFormat(getLang()==='sv'?'sv-SE':'en-GB',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2001,k,1)))
// The direct ancestors of one side: every place in the tree (nodes) and every person once (people, with the place nearest to the starting person).
export function direct(db,side) {
  const start=side==='all'?'':side,nodes=lineage(db).nodes.filter(n=>n.path&&n.path.startsWith(start)),first=new Map()
  for(const n of nodes) {const old=first.get(n.p.id);if(!old||n.path.length<old.path.length) first.set(n.p.id,n)}
  return {start,nodes,people:[...first.values()]}
}
export function counted(db,side,now=new Date()) {
  const {start,nodes,people}=direct(db,side),out=[],add=f=>out.push({...f,counted:true}),lead=p=>standing(p)==='lead'
  const known=people.filter(n=>!lead(n.p)),shown=known.filter(n=>!heldBack(db,n.p)),name=p=>shortName(p),at=new Map(lineage(db).nodes.map(n=>[n.path,n.p]))
  if(!known.length) return out
  // How many are known, by the same rule as the numbers on the cards (sidecount.js): sure = all the way from the starting person. The others stand beside, and the three together are everybody.
  const tally=tallyOf(db,start)
  add({id:'c-known',group:'people',big:number(tally.people.sure),title:t('Sure ancestors'),text:tally.deepest?t('Confirmed or named all the way up, as far as {n} generations back.',{n:tally.deepest}):t('Nobody is sure all the way up.'),tally:tally.people})

  const rows=tally.gens.slice(0,12).map(g=>({label:t('Generation {n}',{n:g.gen}),n:g.sure,of:g.of,text:t('{n} of {all}',{n:number(g.sure),all:number(g.of)}),probable:g.probable,lead:g.lead}))
  if(rows.length>1) add({id:'c-generations',group:'people',title:t('How much of the tree is known'),text:t('Generation 1 is the parents. For each generation back the number of places doubles. The sure ones come first, then the probable and the unchecked. Somebody who stands in two spots is counted twice.'),bars:rows})

  // Who stands in more than one place on this side: the same person, reached along several lines.
  const twice=new Map();for(const n of nodes) {const l=twice.get(n.p.id);if(l) l.push(n.path);else twice.set(n.p.id,[n.path])}
  const several=[...twice].filter(x=>x[1].length>1).map(([id,l])=>({id,n:l.length,path:l.sort((a,b)=>a.length-b.length||(a<b?-1:1))[0]})).sort((a,b)=>b.n-a.n||a.path.length-b.path.length),list=several.filter(x=>!lead(find(db.people,x.id))),unsure=several.length-list.length
  // A couple that is repeated together is one row in the list.
  const row=[],done=new Set();for(const x of list) {if(done.has(x.id)) continue;const q=pairOf(db,x.id),y=q&&list.find(o=>o.id===q.id&&o.n===x.n);done.add(x.id);if(y) done.add(y.id);row.push({...x,ids:y?[x.id,y.id]:[x.id]})}
  if(list.length>1) add({id:'c-twice',group:'people',big:number(list.length),title:t('The same person in several spots'),text:[t('So many ancestors appear in more than one spot in the tree, because relatives further down had children together.'),unsure>0?t('Another {n} are unchecked leads and are not counted here.',{n:unsure}):t('No unchecked leads are among them.')].join(' '),list:row,all:list.length})

  const status=statusCounts(people.map(n=>n.p))
  if(status.length>1) add({id:'c-status',group:'proof',title:t('How well the line is proved'),text:t('Every direct ancestor, by what has been read about them.'),status})

  const first=(list,of)=>list.map(n=>[exactYear(n.p.birth),n.p]).filter(x=>x[0]).sort((a,b)=>a[0]-b[0])[0]&&of(...list.map(n=>[exactYear(n.p.birth),n.p]).filter(x=>x[0]).sort((a,b)=>a[0]-b[0])[0])
  first(shown.filter(n=>['sure','named'].includes(standing(n.p))),(y,p)=>add({id:'c-first',group:'proof',big:String(y),title:t('The earliest birth among those a page names'),text:t('{name} is the earliest ancestor who is found in a page that has been read and whose year of birth is stated. Years marked “about” are left out.',{name:named(p)}),people:[p.id]}))
  first(people.filter(n=>lead(n.p)),(y,p)=>add({id:'c-lead',group:'proof',big:String(y),title:t('The earliest unchecked lead'),text:t('A published family tree says that {name} was born this year. No page has been read that confirms it.',{name:named(p)}),people:[p.id]}))

  const ages=shown.map(n=>[fullYears(n.p.birth,n.p.death),n.p]).filter(x=>x[0]!=null&&x[0]<116).sort((a,b)=>b[0]-a[0])
  if(ages.length>4) {
    const [age]=ages[0],same=ages.filter(x=>x[0]===age).map(x=>x[1])
    add({id:'c-oldest',group:'lives',big:t('{n} years',{n:age}),title:t('The longest life'),text:same.length>1?t('{names} reached the same age, the highest among the {n} ancestors whose days of birth and death are both known.',{names:and(same.map(named)),n:ages.length}):t('{name} lived from {from} to {to}, longer than anybody else among the {n} ancestors whose days of birth and death are both known.',{name:named(same[0]),from:showDate(same[0].birth),to:showDate(same[0].death),n:ages.length}),people:same.map(p=>p.id)})
    const n80=ages.filter(x=>x[0]>=80).length,n90=ages.filter(x=>x[0]>=90).length
    if(n80>1) add({id:'c-eighty',group:'lives',big:number(n80),title:t('Turned eighty'),text:t(n90?'So many of the {n} ancestors with known days of birth and death lived to be at least 80. Of these, {b} lived to be at least 90.':'So many of the {n} ancestors with known days of birth and death lived to be at least 80.',{n:ages.length,a:n80,b:n90})})
  }

  const firm=surely(db,start),certain=shown.map(n=>n.p).filter(p=>firm.has(p.id))
  const spans=certain.map(p=>[exactYear(p.birth),exactYear(p.death)]).filter(([a,b])=>a&&b&&b>=a)
  if(spans.length) {
    let year=0,n=0;for(const y of [...new Set(spans.map(x=>x[0]))].sort((a,b)=>a-b)) {const c=spans.filter(([a,b])=>a<=y&&y<=b).length;if(c>n) [year,n]=[y,c]}
    if(n>4) add({id:'c-alive',group:'lives',big:String(year),title:t('The year when most were alive'),text:t('At least {n} of the sure ancestors were alive in {year}. Counted for the {all} whose years of birth and death are both known.',{n:number(n),year,all:number(spans.length)})})
  }
  const died=Array(12).fill(0);for(const p of certain) {const d=day(p.death);if(d) died[d.m]++}
  const deaths=died.reduce((a,b)=>a+b,0),peak=Math.max(...died),least=Math.min(...died),months=n=>died.flatMap((x,k)=>x===n?[month(k)]:[])
  if(deaths>=60&&months(peak).length<3) add({id:'c-months',group:'lives',big:and(months(peak)).replace(/^./,x=>x.toUpperCase()),title:t('The month when most died'),text:[t('Most died in {months}: {n}.',{months:and(months(peak)),n:number(peak)}),months(least).length<3&&t('Fewest died in {months}: {n}.',{months:and(months(least)),n:number(least)}),t('Counted for the {all} sure ancestors whose day of death is known.',{all:number(deaths)})].filter(Boolean).join(' '),bars:died.map((n,k)=>({label:month(k),n,of:peak,text:number(n)}))})

  for(const [bit,key,title] of [['1','women','The most common names among the women'],['0','men','The most common names among the men']]) {
    const list=shown.filter(n=>n.path.endsWith(bit)),names=countNames(list.map(({p})=>callName({...p,called:''})).filter(w=>/^\p{Lu}\p{L}+$/u.test(w)&&!ROLE.test(w)))
    const top=names.slice(0,6),most=top.filter(x=>x.n===top[0].n).map(x=>x.label)
    if(top[0]?.n>2&&most.length<4) add({id:'c-'+key,group:'names',big:and(most),title:t(title),text:t(key==='men'?'Counted by the first name: {n} people, each with the spelling this archive uses. Spellings of the same name are counted together and stand under each name. Related names, such as Per and Petter, are counted apart.':'Counted by the first name: {n} people, each with the spelling this archive uses. Spellings of the same name are counted together and stand under each name. Related names, such as Karin and Catharina, are counted apart.',{n:number(list.length)}),bars:top.map(({label,n,forms})=>({label,n,of:top[0].n,text:number(n),forms:forms.length>1?forms.map(([w,c])=>w+' '+number(c)).join(', '):''}))})
  }

  // Where they were born or lived: the place of the birth, and seed.homes for those without a date.
  const ids=new Set(shown.map(n=>n.p.id)),spots=new Map(db.places.map(x=>[x.name,x])),births=new Map(),here=new Map(),put=(where,id)=>{if(!here.has(where)) here.set(where,new Set());here.get(where).add(id)}
  for(const e of db.events) if(e.title==='Birth'&&e.place&&ids.has(e.people[0])) {births.set(e.people[0],e.place);put(e.place,e.people[0])}
  for(const h of db.homes||[]) if(ids.has(h.id)) put(h.place,h.id)
  const busy=[...here].filter(x=>!COUNTRY.test(x[0])).sort((a,b)=>b[1].size-a[1].size),home=busy[0]
  if(here.size>2&&home[1].size>1) {
    const clear=!busy[1]||busy[1][1].size<home[1].size
    add({id:'c-places',group:'places',big:number(here.size),title:t('Places they came from'),text:[t('So many places are named as birthplace or home for {n} of the ancestors.',{n:number(new Set([...here.values()].flatMap(x=>[...x])).size)}),clear&&t('Most of them, {n}, belong to {place}.',{n:home[1].size,place:place(home[0])})].filter(Boolean).join(' ')})
    const from=spots.get(home[0]),far=clear&&from&&[...births].filter(([,x])=>!COUNTRY.test(x)&&spots.has(x)).map(([id,x])=>[km(from,spots.get(x)),id,x]).sort((a,b)=>b[0]-a[0])[0]
    if(far&&far[0]>=100) {const p=find(db.people,far[1]);add({id:'c-far',group:'places',big:t('{n} km',{n:number(Math.round(far[0]/10)*10)}),title:t('The birthplace farthest away'),text:t('{name} was born in {place}. The distance is measured in a straight line from {home}, where most of the ancestors were born or lived.',{name:named(p),place:place(far[2]),home:place(home[0])}),people:[p.id]})}
  }

  // How far apart: a parent and a child in the line, and the couples. A country is no birthplace to measure from.
  {
    const spot=id=>{const x=births.get(id);return x&&!COUNTRY.test(x)&&spots.get(x)},pairs=[],couples=new Map()
    for(const p of certain) {
      const both=[p.father,p.mother].filter(id=>firm.has(id)&&spot(id))
      if(spot(p.id)) for(const id of both) pairs.push(km(spot(p.id),spot(id)))
      if(both.length===2) couples.set(both.join('+'),km(spot(both[0]),spot(both[1])))
    }
    const apart=[...couples.values()].sort((a,b)=>a-b),half=Math.ceil(apart[Math.ceil(apart.length/2)-1])
    if(pairs.length>=20) {const same=pairs.filter(x=>x===0).length;add({id:'c-stayed',group:'places',big:Math.round(same/pairs.length*100)+' %',title:t('Born in the same place as a parent'),text:[t('Among the sure ancestors there are {all} pairs of parent and child whose birthplaces are both known. In {same} of them the two were born in the same place, usually a parish.',{all:number(pairs.length),same:number(same)}),t('More than 100 km apart, in a straight line: {n}.',{n:number(pairs.filter(x=>x>100).length)}),apart.length>9&&half>0&&t('Half of the couples were born at most {n} km from each other.',{n:number(half)})].filter(Boolean).join(' ')})}
  }

  for(const [bit,id,title,text] of [['0','c-fathers','The longest line of fathers','From {start} the line goes from father to father without a gap, up to {name}.'],['1','c-mothers','The longest line of mothers','From {start} the line goes from mother to mother without a gap, up to {name}.']]) {
    let path=start;const chain=[]
    while(at.has(path+bit)&&!lead(at.get(path+bit))) chain.push(at.get(path+=bit))
    const top=chain.at(-1)
    if(chain.length>3&&!heldBack(db,top)) add({id,group:'people',big:t('{n} generations',{n:chain.length}),title:t(title),text:t(text,{start:callName(at.get(start)),name:named(top)+(years(top)?' ('+years(top)+')':'')})+(at.has(path+bit)?' '+t('The next step is an unchecked lead.'):''),people:[top.id],s:chain.slice(0,-1).some(looseUp)?'probable':weakest(chain.filter(p=>standing(p)!=='family'))})
  }

  // The largest family counts everybody, the living too, because a record that skips a family is not true. Only the parents are named. The whole tree looks at every couple in the archive, a side only at its own ancestors.
  const couples=new Map()
  for(const p of side==='all'?db.people:known.map(n=>n.p)) {
    const f=find(db.people,p.father),m=find(db.people,p.mother),key=f&&m&&f.id+'+'+m.id
    if(!key||couples.has(key)||[f,m].some(lead)) continue
    couples.set(key,{f,m,kids:(links(db).children.get(f.id)||[]).filter(k=>k.mother===m.id&&!lead(k))})
  }
  const most=Math.max(0,...[...couples.values()].map(c=>c.kids.length)),top=[...couples.values()].filter(c=>c.kids.length===most),whole=side==='all'
  if(most>4) {
    const {f,m,kids}=top[0],y=kids.map(k=>exactYear(k.birth)).filter(Boolean),text=top.length>1
      ?[t(whole?'{n} couples have this many children, the most in the archive.':'{n} couples have this many children, the most on this side of the family.',{n:top.length}),top.length>3&&t('Three of the couples are named here.')].filter(Boolean).join(' ')
      :[t(whole?'{a} and {b} have the most children in the archive.':'{a} and {b} have the most children on this side of the family.',{a:named(f),b:named(m)}),y.length===most&&t('The children were born between {from} and {to}.',{from:Math.min(...y),to:Math.max(...y)})].filter(Boolean).join(' ')
    add({id:'c-family',group:'lives',big:t('{n} children',{n:most}),title:t(top.length>1?'The largest families':'The largest family'),text,people:top.slice(0,3).flatMap(c=>[c.f.id,c.m.id])})
  }

  // The living count here too: a record that skips them is not true. Direct ancestors only, so all of them are adults.
  const everyone=new Set(known.map(n=>n.p.id))
  for(const [key,id,title,least,most] of [['mother','c-mother-age','The youngest and the oldest mother',13,55],['father','c-father-age','The youngest and the oldest father',13,85]]) {
    const list=[];for(const {p} of known) {const q=find(db.people,p[key]),n=q&&everyone.has(q.id)?fullYears(q.birth,p.birth):null;if(n>=least&&n<=most) list.push({n,q,p})}
    list.sort((a,b)=>a.n-b.n)
    const a=list[0],b=list.at(-1)
    if(list.length>4&&a.n<b.n) add({id,group:'lives',title:t(title),text:t('Counted for {n} births in the direct line where both days are known.',{n:list.length}),pairs:[a,b].map(x=>({n:x.n,text:t('{name}, when {child} was born in {year}',{name:named(x.q),child:named(x.p),year:day(x.p.birth).y})})),people:[...new Set([a.q.id,b.q.id])]})
  }

  const records=shownPart(db,side).records
  if(records.length>9) {
    add({id:'c-records',group:'records',big:number(records.length),title:t('Records in the archive'),text:t('So many pages, books and pictures belong to the ancestors and their relatives.')})
    const old=records.map(r=>[/^(?:\d{1,2} )?(?:[A-Za-z]{3,9} )?(\d{4})(?!\d)/.exec(r.date||''),r]).filter(([m,r])=>m&&!/\bor\b|^(about|circa|before|after)/i.test(r.date)&&!COPY.test(r.kind||'')&&r.image).map(([m,r])=>[+m[1],r]).sort((a,b)=>a[0]-b[0])[0]
    if(old) add({id:'c-old-record',group:'records',big:String(old[0]),title:t('The oldest page'),text:t('“{title}” is the page with the earliest date. Later copies and printed books are not counted.',{title:loc('records',old[1],'title')}),records:[old[1].id]})
  }

  const today=shown.map(n=>[day(n.p.birth),n.p]).filter(([d])=>d&&d.m===now.getMonth()&&d.d===now.getDate()).sort((a,b)=>a[0].y-b[0].y)
  if(today.length) add({id:'c-today',group:'lives',big:showDate(now.getDate()+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][now.getMonth()]),title:t('Born on this day'),text:t(today.length===1?'{names} was born on today’s date.':'{names} were born on today’s date.',{names:and(today.slice(0,8).map(([d,p])=>named(p)+' ('+d.y+')'))}),people:today.slice(0,8).map(x=>x[1].id)})
  return out
}

// The written facts (seed.funfacts). One is shown only while everybody in it is in the archive and nobody of them is under 18. sure = the weakest mark of the people as it is today, not what the file said.
export function written(db,side) {
  const sv=getLang()==='sv'
  return (db.funfacts||[]).filter(f=>f&&f.id&&(f.title||f.sv?.title)&&(f.people||[]).every(id=>find(db.people,id)&&!heldBack(db,find(db.people,id)))&&(side==='all'||(f.people||[]).some(id=>sideOf(db,id)&MASKS[side]))).map(f=>{
    const own=sv&&f.sv?.title&&f.sv?.text,text=own?f.sv:f
    return {id:f.id,group:f.group,title:text.title,text:text.text,more:(own?f.sv.more:f.more)||'',english:sv&&!own,people:f.people||[],records:(f.records||[]).filter(id=>find(db.records,id)),s:weakest((f.people||[]).map(id=>find(db.people,id)))}
  })
}
// Both kinds in one order that stays the same: the written ones take turns by their group, and the counted ones stand evenly among them.
export const facts=(db,side,now)=>{
  const groups=new Map();for(const f of written(db,side)) {if(!groups.has(f.group)) groups.set(f.group,[]);groups.get(f.group).push(f)}
  const told=[],lists=[...groups.values()];for(let i=0;lists.some(l=>i<l.length);i++) for(const l of lists) if(l[i]) told.push(l[i])
  const mine=counted(db,side,now).map(f=>({records:[],people:[],...f,s:f.s??weakest((f.people||[]).map(id=>find(db.people,id)))}))
  const out=[],step=told.length/Math.max(1,mine.length);let k=0
  mine.forEach((f,i)=>{out.push(f);while(k<Math.round((i+1)*step)) out.push(told[k++])})
  return [...out,...told.slice(k)]
}
