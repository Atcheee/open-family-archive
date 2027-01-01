// The Stamtavla of a whole family: the lines of two or four grandparents side by side, one column for each. The two lines of a couple meet at the couple, and the couples meet above the starting person.
// joined() places everybody at reading size, joinedWhole() places the same people in a picture that fits the screen. Joined and JoinedWhole draw the part that is on the screen.
import React,{memo} from 'react'
import {outsideWord} from './marriedin'
import {ArrowUp,CaretUp,Minus} from '@phosphor-icons/react'
import {find,looseUp,per,standing,standingDown,year,years} from './model'
import {beside,Folk,folk,folkHeight} from './Beside'
import {byBirth,families,fitted,kinWord,lineOf,pathsOf,rows,sharing,siblingCount,siblingLabel,upwards} from './Descendants'
import {Shape,frame,Mark,Photo} from './parts'
import {branches} from './branches'
import {pairOf,repeats} from './repeats'
import {readerOf} from './reader'
import {Times,besideWay,placeText,whatAndWhy,severalText,twinClass,unionsWord} from './Several'
import {nearest} from './focusmodel'
import {BookButton} from './BookButton'
import {statusWord} from './Status'
import {birthplace,Portrait,RingButton,sideClass,weddingIn} from './cards'
import {callName,initialsOf,named,shortName,t,whose} from './i18n'

// The families to choose between: both parents, the father's and the mother's. A side of the family is the same choice: 'all', '0' and '1'.
export function familyChoices(db,focus) {
  const at=pathsOf(db,focus),lines=p=>['00','01','10','11'].filter(x=>x.startsWith(p)&&at.has(x)),out=[]
  const name=p=>callName(at.get(p))
  for(const p of ['0','1']) if(lines(p).length>1) out.push([p,t('{name} side',{name:whose(name(p))}),lines(p)])
  if(at.has('0')&&at.has('1')&&lines('').length>1) out.push(['all',t('Both: {a} and {b}',{a:name('0'),b:name('1')}),lines('').concat(['0','1'].filter(p=>!lines(p).length))])
  return out
}
// What the Stamtavla shows: a line that was asked for, or else the family or the line that the side control says.
export function chartOf(db,focus,side,form) {
  if(form.top||form.via!=null) return lineOf(db,focus,side,form)
  const id=focus===readerOf(db)?side:form.join||'all',hit=familyChoices(db,focus).find(x=>x[0]===id)
  if(!hit) return lineOf(db,focus,side,form)
  const at=pathsOf(db,focus),paths=hit[2].map(p=>upwards(at,p)),longest=paths.reduce((a,b)=>b.length>a.length?b:a)
  return {join:id,title:hit[1],paths,path:longest,focus,chain:Array.from({length:longest.length+1},(_,i)=>at.get(longest.slice(0,longest.length-i)).id)}
}
// Who is shown, and in which column. A couple with a line on both sides gets both; another couple shares the column of its line.
function structure(db,line,count) {
  const at=pathsOf(db,line.focus),on=q=>line.paths.some(l=>l.startsWith(q)),couples=[],place=new Map(),tops=[]
  let columns=0
  const visit=q=>{
    const from=columns,both=['0','1'].map(b=>q+b).filter(x=>at.has(x)),lines=both.filter(on)
    if(!lines.length||q.length>=count-1) {place.set(q,{x:columns++,from,span:1});tops.push(q);return place.get(q).x}
    const xs=lines.map(visit),x=(xs[0]+xs.at(-1))/2
    couples.push({child:q,x,lines,mate:both.find(p=>!on(p)),split:lines.length>1})
    place.set(q,{x,from,span:columns-from});return x
  }
  visit('')
  const me=at.get(''),sibs=beside(db,me.id).sibs,row=sibs.length>3?[]:sibs
  return {at,couples,place,columns,tops,me,row,deep:Math.max(...tops.map(p=>p.length)),sibs}
}
const kindOf=(...ps)=>ps.some(p=>standing(p)==='lead')?'on-lead':ps.some(p=>standing(p)==='probable')?'on-probable':'on'
// The step from a couple down to this child.
const stepKind=(child,...ps)=>{const k=kindOf(...ps);return k==='on'&&looseUp(child)?'on-probable':k}
const married=(db,a,b)=>!!families(db).partners.get(a.id)?.get(b.id)?.married
// col = the width of one column, by the size of the screen and the number of columns.
export const columnOf=(small,n)=>small?n>2?102:n>1?186:356:n>2?344:n>1?368:460
// PAD = the card above the portrait, FOOT = under the last row, ROOM = between two generations. RINGS = between the cards of a couple.
const GAP=8,ROOM=62,PAD=9,FOOT=11,RINGS=34
// ---- Brothers and sisters of the line, opened. They stand in birth order beside the line, between the parents and the one who carries it on,
// each with husband or wife and children. So a family of fifteen makes the chart longer and never wider than the screen.
const RAIL=5,FACE=10,INDENT=RAIL+FACE*2+9,key=q=>'s|'+q+'|'
const chip=(p,wide)=>callName(p).length*7.1+(wide&&year(p.birth)?32:0)+22
function family(db,p,w) {
  const wide=w>=170,tw=w-INDENT,out=[];let y=0
  for(const q of beside(db,p.id).sibs) {
    const {mates,kids}=beside(db,q.id),name=wide?shortName(q):callName(q),note=[siblingLabel(db,p,q,callName(p)),sharing(p,q,true)].filter(Boolean).join(' · '),name1=rows(name,tw,13.6)*17,wed=mates.map(m=>{const text=[t(married(db,q,m)?'married to {name}':'with {name}',{name:wide?shortName(m):callName(m)}),outsideWord(db,m.id)].filter(Boolean).join(' · ');return {p:m,text,h:rows('m. '+text,tw,12.4)*15+4}})
    let flow=0,x=0
    if(kids.length) {flow=1;for(const k of kids){const c=Math.min(chip(k,wide),tw);if(x&&x+c>tw){flow++;x=0}x+=c}}
    const h=Math.max(FACE*2,name1+(years(q)?15:0)+(note?rows(note,tw,12.4)*15:0))+wed.reduce((n,m)=>n+m.h,0)+flow*24+9
    out.push({p:q,name,note,wed,kids,wide,y,h});y+=h
  }
  return {list:out,h:y}
}
// The same when both parents of everybody are shown (branches.js): the width of a card, by the size of the screen and the number of lines. SIDE = half the room between two portraits, where the rings stand.
export const cardOf=(small,n)=>small?n>2?132:156:n>2?186:196
const SIDE=16,SIGN=40
function bothSides(db,line,count,small,ways) {
  // The nearest place of somebody in this chart; in the tree of one parent, among the places on that side.
  const places=repeats(db,line.focus),side=ways.part?.length??(line.join==='all'?0:1),near=q=>places.get(at.get(q).id)?.find(x=>x.startsWith(q.slice(0,side))),again=q=>{const x=near(q);return x!=null&&x!==q}
  const at=pathsOf(db,line.focus),me=at.get(''),sibs=beside(db,me.id).sibs,W=cardOf(small,line.paths.length)
  return {at,me,row:sibs.length>3?[]:sibs,W,...branches(at,line,count,ways,small&&line.paths.length>2?110/(W+GAP):2,again)}
}
// ways = which parents are shown above the cards (see branches.js). Without it the chart follows one line for each grandparent.
export function joined(db,line,count,small,open=()=>false,ways=null) {
  const s=ways?bothSides(db,line,count,small,ways):structure(db,line,count),{at,couples,place,me,row,hers,lean}=s,W=s.W||columnOf(small,s.columns),room=ways?78:ROOM,r=small?21:30,R=r+PAD,type=small?13.6:14.5,lead=type*1.24
  const X=x=>x*(W+GAP),items=[],lines=[],home=line.focus===readerOf(db),cells=[],high=[],blocks=new Map()
  // Whose brothers and sisters are opened, and how much room they need.
  for(const [q,pl] of place) if((q||!row.length)&&open(key(q))&&beside(db,at.get(q).id).sibs.length) {const w=Math.min(pl.span*(W+GAP)-GAP,small?356:420);blocks.set(q,{w,x:X(pl.x)-w/2,...family(db,at.get(q),w)})}
  const words=(p,w,kin,note,on)=>rows(shortName(p),w-9,type*(on?1.1:1.05))*lead+(years(p)?16:0)+(kin&&kinWord(db,p.id)?16:0)+(note?16:0)+(birthplace(db,p)?rows(birthplace(db,p),w-9,13,2)*16:0)+(ways&&unionsWord(nearest(db,p.id).unions)?16:0)
  const goes=q=>{const p=at.get(q);return (at.has(q+'0')||at.has(q+'1'))&&!line.paths.some(l=>l.startsWith(q))?{id:p.id,path:q}:null}
  // One cell for each couple in a shared column, and for each of two who have a column each.
  const cell=(d,x,w,people,more)=>{
    const c={d,x,w,people,more};let y=PAD+2*r+6
    for(const n of people){n.top=y;n.h=words(n.p,n.w||w,n.kin,n.note,n.on);if(!n.w) y+=n.h+7+(n.go?28:0)}
    if(people.some(n=>n.w)) y+=Math.max(...people.map(n=>n.h+(n.go?28:0)))
    c.list=people.filter(n=>n.on&&n.path.length===1&&!blocks.has(n.path)).map(n=>({n,f:folk(db,n.p.id,true)})).filter(x=>x.f)
    // Two who share a narrow column share one card. The rings then stand on its lower edge, where the line begins.
    c.shared=people.length>1&&people.some(n=>!n.w);if(more) y+=SIGN-(c.shared?FOOT+3:0);c.names=y+=c.shared?FOOT:FOOT-(people.some(n=>n.go)?7:0)
    for(const l of c.list){l.top=y+4;l.h=folkHeight(db,l.f,w,home);y=l.top+l.h}
    c.h=y;cells.push(c);high[d]=Math.max(high[d]||0,y)
  }
  for(const c of couples) {
    const d=c.child.length+1
    for(const q of c.split?c.lines:[c.lines[0]]) {
      const pl=place.get(q),w=c.split?Math.min(pl.span*(W+GAP)-GAP,small?210:300):Math.min(pl.span*(W+GAP)-GAP,small?250:340),mate=!c.split&&c.mate
      const own={p:at.get(q),path:q,on:true,kin:d<4},people=[own]
      // Somebody with a column alone has a card of the usual width in the middle of it.
      if(!mate) own.w=Math.min(w,small?150:168)
      if(mate) people.push({p:at.get(mate),path:mate,go:ways?null:goes(mate),kin:d<3})
      if(mate) {const f=q.endsWith('0');own.off=(f?-1:1)*(r+(ways?SIDE:5));
        // With room for it the names of a couple stand side by side, each under its own portrait.
        if(w>=210) {const each=Math.min((w-RINGS)/2,144),half=each+RINGS;own.off=f?-half/2:half/2;own.w=people[1].w=each;c.wide=true}
        people[1].off=-own.off;people.reverse();if(f) people.reverse()}
      cell(d,X(pl.x),w,people,c.more&&{...c.more,hold:c.child})
    }
  }
  // The starting person with brothers and sisters, side by side.
  const own={p:me,path:'',on:true,kin:true},all=[own,...row.map(p=>({p,path:'~'+p.id,kin:true,note:[siblingLabel(db,me,p,callName(me)),sharing(me,p,true)].filter(Boolean).join(' · ')}))].sort((a,b)=>byBirth(a.p,b.p)),each=small?100:148,mid=X(place.get('').x)
  all.forEach((n,i)=>{n.w=each;n.off=(i-(all.length-1)/2)*(each+8)})
  cell(0,mid,all.length*(each+8),all)
  // The cards of a generation are equally high.
  if(!small) for(let d=0;d<high.length;d++) {
    const row=cells.filter(c=>c.d===d),names=Math.max(...row.map(c=>c.names))
    for(const c of row) {const more=names-c.names;c.names+=more;c.h+=more;for(const l of c.list) l.top+=more;high[d]=Math.max(high[d],c.h)}
  }
  // The rows, from the oldest generation down.
  const Y=[],extra=[];let y=0
  // With both parents shown the generations always stand in rows, so an opened family makes its row of lines higher for everybody.
  if(ways) for(const [q,b] of blocks) extra[q.length]=Math.max(extra[q.length]||0,b.h+44)
  for(let d=high.length-1;d>=0;d--){y+=extra[d]||0;Y[d]=y+R;y+=high[d]+room}
  for(const c of cells) c.cy=Y[c.d]
  // With families opened every column is as long as it needs to be, so the generations no longer stand in rows.
  if(blocks.size&&!ways) (function up(q,top) {
    const c=couples.find(c=>c.child===q)
    if(!c) return
    const mine=cells.filter(x=>x.d===q.length+1&&x.people.some(n=>c.lines.includes(n.path))),high=Math.max(...mine.map(x=>x.h)),cy=top-ROOM-(blocks.get(q)?.h||0)-(blocks.has(q)?44:0)-high+R
    for(const x of mine) x.cy=cy
    for(const l of c.lines) up(l,cy-R)
  })('',cells.find(c=>!c.d).cy-R)
  const box={x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity},put=n=>{items.push(n);box.x0=Math.min(box.x0,n.x0);box.x1=Math.max(box.x1,n.x1);box.y0=Math.min(box.y0,n.y0);box.y1=Math.max(box.y1,n.y1)}
  const draw=(kind,d,xs,ys,to)=>lines.push({kind,d,to,x0:Math.min(...xs)-3,x1:Math.max(...xs)+3,y0:Math.min(...ys)-3,y1:Math.max(...ys)+3}),spot=new Map(),foot=new Map()
  for(const c of cells) {
    const cy=c.cy
    if(c.shared) put({kind:'cell',path:c.people[0].path+'=',ids:c.people.map(n=>n.p.id),on:c.people.some(n=>n.on),x0:c.x-c.w/2,x1:c.x+c.w/2,y0:cy-R,y1:cy-R+c.names})
    for(const n of c.people) {
      const cx=c.x+(n.off||0),w=n.w||c.w,mx=n.w?cx:c.x,top=cy-R+n.top
      spot.set(n.path,[cx,cy]);foot.set(n.path,cy-R+c.h+(c.list.length?4:0))
      put({kind:'one',path:n.path,p:n.p,cx,cy,r,line:n.on,second:!n.on&&c.d>0&&!n.w,kin:n.kin,note:n.note,unions:ways&&n.path[0]!=='~'?unionsWord(nearest(db,n.p.id).unions):'',go:n.go,w,h:n.h,tx:mx-w/2,ty:top,x0:Math.min(mx-w/2,cx-r),x1:Math.max(mx+w/2,cx+r),y0:c.shared?cy-r:cy-R,y1:c.shared?top+n.h+(n.go?28:0):cy-R+c.names,...c.shared?{shared:true,inside:ways?[cy-R,cy-R+c.names]:null}:{},gy:c.shared?top+n.h:cy-R+c.names-FOOT-21})
      const sibs=n.on&&(c.d>1||c.d===1&&!c.list.some(l=>l.n===n)||!c.d&&!row.length)&&!blocks.has(n.path)?beside(db,n.p.id).sibs.length:0
      if(sibs) {const tight=!!ways&&c.shared;put({kind:'sibs',path:n.path+'~',p:n.p,of:key(n.path),n:sibs,s:1,tight,x0:cx+3,x1:cx+(tight?2*(r+SIDE)-3:72),y0:cy-R-26,y1:cy-R-4})}
    }
    // The sign that shows or hides the other parents. It is the lower edge of the card, and the place to tap goes on below it.
    if(c.more) {const his=!c.shared&&c.more.who.length<2&&c.people.find(n=>n.path===c.more.who[0]&&n.w),x=c.x+(his?.off||0),w=his?his.w:c.w,y1=cy-R+c.names;put({kind:'up',path:c.people[0].path+'^^',p:at.get(c.more.who[0]),who:c.more.who.map(q=>at.get(q)),wife:c.more.who[0].endsWith('1'),repeat:c.more.repeat,of:c.more.of,owned:c.more.who,hold:c.people.find(n=>n.on)?.path,open:c.more.open,below:!c.list.length,x0:x-w/2,x1:x+w/2,y0:y1-SIGN,y1})}
    for(const l of c.list) put({kind:'folk',path:l.n.path+'^',folk:l.f,owner:l.n.p.id,own:home,x0:c.x-c.w/2,x1:c.x+c.w/2,y0:cy-R+l.top,y1:cy-R+l.top+l.h})
  }
  for(const [q,b] of blocks) {
    const bottom=spot.get(q)[1]-R-ROOM+18,top=bottom-b.h,p=at.get(q);b.top=top;b.bottom=bottom
    put({kind:'fold',path:q+'~',p,of:key(q),n:b.list.length,x0:b.x+RAIL+4,x1:b.x+RAIL+4+Math.min(b.w-RAIL-4,110),y0:top-30,y1:top-6})
    for(const n of b.list) {
      const cx=b.x+INDENT-FACE-5,cy=top+n.y+FACE
      put({...n,kind:'sib',path:q+'~'+n.p.id,cx,cy,x0:b.x+RAIL+1,x1:b.x+b.w,y0:top+n.y,y1:top+n.y+n.h-3})
      draw(({probable:'probable',lead:'lead'})[standingDown(n.p)]||'sure',`M${b.x+RAIL} ${cy}H${cx-FACE-1}`,[b.x,cx],[cy])
    }
    // The line itself goes down beside them, all the way, also when the parents are not in the chart.
    if(!couples.some(c=>c.child===q)) {const [cx,cy]=spot.get(q);draw('on',rail(b,cx,cy,`M${b.x+RAIL} ${top-24}`),[b.x,cx],[top-30,cy])}
  }
  function rail(b,cx,cy,from) {const low=cy-R-24;return `${from}V${low}H${cx}V${cy-R}`}
  for(const c of couples) {
    const [a,b]=c.split?c.lines:[c.lines[0],c.mate],x=X(c.x),pa=at.get(a),pb=b&&at.get(b),[ax,ay]=spot.get(a),[cx,cy]=spot.get(c.child),high=extra[c.child.length]||0,her=hers?.has(c.child),bar=high&&(her||lean.has(c.child))?cy-R-room-high+22-8*(lean.get(c.child)||0):cy-R-(her?42:30)-8*(lean?.get(c.child)||0),kind=stepKind(at.get(c.child),...c.split?[pa,pb]:[pa])
    if(pb) {
      // A line between the two cards, and the rings in the middle of it when the wedding is in the archive.
      const e=weddingIn(db,pa,pb),q=spot.get(b)[0],na=items.find(n=>n.path===a),half=na.shared?r+1:na.w/2,x0=Math.min(ax,q)+half,x1=Math.max(ax,q)-half
      if(x1>x0&&!(ways&&na.shared)) draw('union',`M${x0} ${ay}H${x1}`,[x0,x1],[ay])
      if(e) {const y=na.shared&&!ways?foot.get(a):ay;put({kind:'rings',path:c.child+'&',ring:e.id,inside:na.inside,cx:x,cy:y,on:na.shared,x0:x-13,x1:x+13,y0:y-8,y1:y+8})}
    }
    // The line goes down between two who have a column each, and under the names of a couple that shares one.
    const from=c.split||c.wide&&!cells.some(x=>x.list.length&&x.people.some(n=>n.path===a))?ay:foot.get(a),down=(tx,k,to)=>{
      // Past an opened family the line goes down in the gap between two columns.
      const side=high&&her&&cells.find(n=>n.people.some(p=>p.path===c.child)),own=side&&blocks.get(side.people.find(n=>n.on)?.path),gap=side&&side.x+Math.sign(cx-side.x)*(Math.max(side.w,own?.w||0)/2+GAP/2)
      draw(k,`M${x} ${Math.min(from,bar)}V${bar}`+(side?`H${gap}V${cy-R-34}`:'')+(Math.round(tx-x)?`H${tx}`:'')+`V${cy-R}`,[x,tx,side?gap:x],[from,cy],to)
    }
    const bl=blocks.get(c.child)
    if(bl) {const turn=ways?cy-R-room-high+30-8*(lean.get(c.child)||0):bl.top-38,left=bl.x+RAIL;draw(kind,rail(bl,cx,cy,`M${x} ${Math.min(from,turn-8)}V${turn}H${left}V${turn+8}`),[left,x,cx],[from,cy],c.child);continue}
    if(!c.child) for(const n of all) if(n!==own) down(spot.get(n.path)[0],({probable:'probable',lead:'lead'})[standingDown(n.p)]||'sure')
    down(cx,kind,c.child)
  }
  const mainRow=new Map(items.filter(n=>n.line).map(n=>[n.p.id,n]))
  return {join:true,focus:line.focus,items,lines,byPath:new Map(items.map(n=>[n.path,n])),mainRow,m:{card:W,r},box:{x0:box.x0-4,y0:box.y0-6,x1:box.x1+4,y1:box.y1+10},shown:high.length,first:at.get(s.tops[0]),tops:s.tops.map(q=>at.get(q)),spine:mid,ways:!!ways,seen:blocks.size?null:Y[Math.min(small?2:3,Y.length-1)]-R-27,people:items.reduce((n,x)=>n+(x.kind==='one'?1:x.kind==='sib'?1+x.wed.length+x.kids.length:0),0)}
}
// The oldest one shown on each line, or the names of the families when there are more than two.
export function origin(plan) {
  const list=plan.tops.length>2?[...new Set(plan.tops.map(p=>named(p).split(' ').at(-1)))]:plan.tops.map(shortName)
  return list.length<2?list[0]:t('{list} and {last}##names',{list:list.slice(0,-1).join(', '),last:list.at(-1)})
}
// The names of the four families: the family name that each line has nearest to the starting person.
export function familyNames(db,focus,paths) {
  const at=pathsOf(db,focus);return paths.map(q=>named(at.get(q.slice(0,3))||at.get(q.slice(0,2))||at.get(q)).split(' ').at(-1))
}

const about=(db,p)=>[named(p),kinWord(db,p.id),outsideWord(db,p.id),years(p),statusWord(standing(p))].filter(Boolean).join(' · ')
const One=memo(function One({from,n,db,on,lang,over,step,quiet,many,s2,mate,lit,mark,act,more,toggle,follow,openPerson,wedding}) {
  const {p}=n
  if(n.kind==='rings') return <RingButton {...{db,lang}} e={find(db.events,n.ring)} x={n.cx} y={n.cy} open={wedding}/>
  if(n.kind==='cell') return <div aria-hidden="true" className={'shared-card'+(n.on?'':' second')} style={{width:n.x1-n.x0,height:n.y1-n.y0,transform:`translate(${n.x0}px,${n.y0}px)`}}>{n.ids.map(id=><span key={id} className={'band '+sideClass(db,id)} style={{height:PAD+21}}/>)}</div>
  if(n.kind==='folk') return <div className="folk" style={{width:n.x1-n.x0,height:n.y1-n.y0,transform:`translate(${n.x0}px,${n.y0}px)`}}><Folk {...{db,openPerson,more}} f={n.folk} own={n.own} owner={n.owner}/></div>
  if(n.kind==='fold') return <button className="sibs right fold-sibs" style={{width:n.x1-n.x0,height:n.y1-n.y0,transform:`translate(${n.x0}px,${n.y0}px)`}} aria-label={siblingCount(db,beside(db,p.id).sibs)+' · '+t('Hide the brothers and sisters of {name}',{name:named(p)})} onClick={()=>toggle(n,false)}><Minus/>{siblingCount(db,beside(db,p.id).sibs)}</button>
  if(n.kind==='sib') {
    const s=standing(p),place={width:n.x1-n.x0,height:n.y1-n.y0,transform:`translate(${n.x0}px,${n.y0}px)`,'--n':(callName(p).length*.6).toFixed(2),'--w':n.x1-n.cx-FACE-6+'px'},text={marginLeft:n.cx-n.x0+FACE+5}
    return <div className={'sib '+s+' '+sideClass(db,p.id)+(n.wide?'':' slim')+(on?' on':'')} style={place}>
      <button className="soul sib-one" aria-label={over&&quiet?about(db,p):undefined} aria-description={about(db,p)} title={about(db,p)} onClick={()=>act(n)}><span aria-hidden="true" className="portrait" style={{width:FACE*2,height:FACE*2,left:n.cx-n.x0-FACE,top:0}}><Photo src={p.photo} fallback={initialsOf(p)}/></span>
        {(!over||!quiet)&&<span className="sib-words" style={text}><b style={over?undefined:fitted(n.name,n.x1-n.cx-FACE-8,13.6)}>{over?callName(p):n.name}</b>{!over&&years(p)&&<small><Mark s={s}/>{n.wide?years(p):years(p).replace(' – ','–')}</small>}{!over&&n.note&&<small>{n.note}</small>}</span>}</button>
      {!over&&n.wed.map(m=><button key={m.p.id} className="sib-mate" style={{...text,height:m.h}} title={about(db,m.p)} onClick={()=>openPerson(m.p.id)}><Mark s={standing(m.p)}/>{m.text}</button>)}
      {!over&&n.kids.length>0&&<div className="sib-kids" style={text}>{n.kids.map(k=><button key={k.id} title={about(db,k)} aria-description={about(db,k)} onClick={()=>openPerson(k.id)}><Mark s={standing(k)}/>{callName(k)}{n.wide&&year(k.birth)&&<small>{year(k.birth)}</small>}</button>)}</div>}
    </div>
  }
  if(n.kind==='up') {
    // Both parents of everybody: the sign says whose parents it is about, and what a tap does.
    const two=n.who.length>1,wide=n.x1-n.x0,slim=wide<150,word=t(n.repeat&&!n.open?'Same ancestors, show':two?n.open?'Hide parents':'Show parents':n.wife?n.open?slim?'Hide hers':'Hide her parents':wide<125?'Show hers':'Her parents':n.open?slim?'Hide his':'Hide his parents':wide<125?'Show his':'His parents'),names=two?t('{list} and {last}##names',{list:named(n.who[0]),last:named(n.who[1])}):named(p)
    return <button className={'follow up-sign'+(n.open?' open':'')+(n.below?' below':'')} aria-expanded={n.open} style={{width:n.x1-n.x0,height:n.y1-n.y0,transform:`translate(${n.x0}px,${n.y0}px)`}} aria-label={word+' · '+t(n.open?'Hide the parents of {name}':n.repeat?'What stands above {name} is already shown in another place. Show it here too':'Show the parents of {name}',{name:names})} onClick={()=>toggle(n,!n.open)}><span>{n.open?<Minus/>:<CaretUp/>}{word}</span></button>
  }
  if(n.kind==='sibs') return <button className={'sibs '+(n.s<0?'left':'right')+(n.tight?' tight':'')} style={{width:n.x1-n.x0,height:n.y1-n.y0,transform:`translate(${n.x0}px,${n.y0}px)`}} aria-label={siblingCount(db,beside(db,p.id).sibs,true)+' · '+t('Show the brothers and sisters of {name}',{name:named(p)})} onClick={()=>toggle(n,true)}>{siblingCount(db,beside(db,p.id).sibs,true)}</button>
  const s=standing(p),word=n.kin&&kinWord(db,p.id),x=n.cx-n.x0,y=n.cy-n.y0,name=over?callName(p):shortName(p),hers=n.go?.path.endsWith('1'),born=!over&&birthplace(db,p)
  return <>
    <button data-at={n.path} data-p={p.id} className={'soul one '+(n.shared?'':'pcard ')+s+' '+sideClass(db,p.id)+(n.line?' main':'')+(n.second?' second':'')+(on?' on':'')+(lit?' '+lit:'')} style={{width:n.x1-n.x0,height:n.y1-n.y0,transform:`translate(${n.x0}px,${n.y0}px)`,'--n':((name.length+(over&&many?3:0))*.6).toFixed(2),'--w':n.w+'px','--r':n.r+'px'}} aria-description={[about(db,p),many>0&&placeText(many,s2)].filter(Boolean).join(' · ')} title={about(db,p)} onClick={()=>act(n)}>
      {!n.shared&&<span className="band" style={{height:over?6:PAD+n.r}}/>}
      <Portrait p={p} size={n.r*2} style={{left:x-n.r,top:y-n.r}}/>
      <span className="words" style={{width:n.w,left:n.tx-n.x0,top:over?y+n.r+2:n.ty-n.y0}}>
        {over&&<Mark s={s}/>}
        <b style={over?undefined:fitted(name,n.w-9,n.r>21?14.5:13.6,.65)}>{name}{over&&many>0&&<sup className="times-far">×{many}</sup>}</b>
        {!over&&years(p)&&<small><Mark s={s}/>{years(p)}</small>}
        {!over&&word&&<small className="kin">{!years(p)&&<Mark s={s}/>}{word}</small>}
        {!over&&n.note&&<small>{n.note}</small>}
        {born&&<i className="born">{born}</i>}
        {!over&&n.unions&&<small className="unions">{n.unions}</small>}
      </span>
    </button>
    {many>0&&!over&&!(mate&&n.shared&&n.cx>n.tx+n.w/2)&&<Times n={many} s={s2} why={whatAndWhy(db,p.id,from)} mate={n.shared?mate:null} on={!!lit} name={named(p)} right={n.shared&&n.cx>n.tx+n.w/2} x={n.shared&&n.cx>n.tx+n.w/2?n.tx+n.w:n.tx} y={n.cy-n.r-PAD} open={()=>mark(p.id,n.path)}/>}
    {step>1&&(n.r>21||step>2)&&<span className={'play-at'+(n.r>21?'':' small')} style={{width:n.r*2,height:n.r*2,transform:`translate(${n.cx-n.r+(n.r>21?4:6)}px,${n.cy-n.r+(n.r>21?0:4)}px)`}}><BookButton db={db} id={p.id}/></span>}
    {n.go&&!over&&<button className="follow" style={{width:n.w+8,transform:`translate(${n.tx-4}px,${n.gy}px)`}} aria-label={t(hers?'Follow her line upwards: {name}':'Follow his line upwards: {name}',{name:named(p)})} onClick={()=>follow(n)}><ArrowUp/>{t(n.w<130?hers?'Her line':'His line':hers?'Follow her line':'Follow his line')}</button>}
  </>
})
// several = who stands in more than one place (repeats.js); twin = the one whose places are lit, {id, path}; mark() lights somebody.
export function Joined({apart,from,db,plan,win,selected,lang,several,states,twin,mark,act,more,toggle,follow,openPerson,wedding}) {
  const paths={},over=!!win.over,out=[],lit=twin&&(twin.way?[twin.path]:several?.get(twin.id));let light=''
  for(const l of plan.lines) if(l.x1>win.x0&&l.x0<win.x1&&l.y1>win.y0&&l.y0<win.y1) {paths[l.kind]=(paths[l.kind]||'')+l.d;if(lit&&l.to!=null&&lit.some(p=>p!==l.to&&p.startsWith(l.to))) light+=l.d}
  for(const n of plan.items) {
    if(over&&!['one','sib','cell'].includes(n.kind)) continue
    if(win.whole?n.x0<win.x0||n.x1>win.x1||n.y0<win.y0||n.y1>win.y1:n.x1<win.x0||n.x0>win.x1||n.y1<win.y0||n.y0>win.y1) continue
    // On paper two people and their rings come with their card.
    if(win.whole&&n.inside&&(n.inside[0]<win.y0||n.inside[1]>win.y1)) continue
    const Aside=besideWay(twin,n.path,n.kind!=='one'&&n.kind!=='sib'&&n.kind!=='sibs')||apart?.(n.p?.id)?'div':React.Fragment
    out.push(<Aside key={n.path} {...Aside==='div'?{className:'aside'}:{}}><One {...{from,n,db,lang,over,mark,act,more,toggle,follow,openPerson,wedding}} many={n.kind==='one'&&!n.path.includes('~')&&several?.get(n.p.id)?.length||0} s2={n.kind==='one'?states?.get(n.path):undefined} mate={n.kind==='one'&&!n.path.includes('~')&&several?.has(n.p.id)?pairOf(db,n.p.id,plan.focus):null} lit={n.kind==='one'?twinClass(twin,n.p.id,n.path):''} step={win.step} on={selected===n.p?.id} quiet={over&&n.kind==='sib'&&((n.x1-n.cx-FACE-6)*win.k/(callName(n.p).length*.6)<6.5||Math.min(n.h,30)*win.k<10)}/></Aside>)
  }
  return <>
    <svg className={'lines'+(twin?.way?' one-way':'')} {...frame(win)} aria-hidden="true">{light&&<path className="line-lit" d={light}/>}{['union','sure','probable','lead','on','on-probable','on-lead'].map(k=>paths[k]&&<path key={k} className={'line-'+k} d={paths[k]}/>)}</svg>
    <div className={over?'over joined':'joined'}>{out}</div>
  </>
}

// ---- The whole family on one screen.
export function joinedWhole(db,line,count,[w,h],open=()=>false) {
  const s=structure(db,line,count),{at,couples,place,columns,me,row}=s,deep=s.deep+1,W=(w-14)/columns,items=[],lines=[],dots=[]
  // Opened brothers and sisters are marks above the one on the line, half of them on each side of it, with their children as smaller marks after them.
  const crowd=new Map()
  for(const [q,pl] of place) if((q||!row.length)&&open(key(q))) {const list=beside(db,at.get(q).id).sibs.flatMap(p=>[{p,to:p.id},...beside(db,p.id).kids.map(k=>({p:k,to:p.id,kid:true}))]);if(list.length) crowd.set(q,{list,w:pl.span*W-6,d:q.length})}
  const fits=(s,H,wide)=>{const up=Array(deep).fill(0);for(const c of crowd.values()) {c.half=Math.max(1,Math.floor((c.w/2-3)/wide));up[c.d]=Math.max(up[c.d],Math.ceil(c.list.length/2/c.half)*s+4)}return {up,all:up.reduce((a,b)=>a+b,0)+H*deep}}
  let H=Math.min((h-20)/deep,70),cell=0,across=0,up=Array(deep).fill(0)
  // The largest size at which it all fits: names first, then smaller and smaller marks.
  if(crowd.size) for(const [s,rowHigh,wide=s] of [[14,38,56],[13,32,50],...[16,14,12,10,9,8,7,6,5,4,3,2.4].flatMap(s=>s>7?[[s,40],[s,34]]:[[s,34],[s,28],[s,22],[s,15],[s,12]])]) {const f=fits(s,rowHigh,wide);cell=s;across=wide;H=rowHigh;up=f.up;if(f.all<=h-20) break}
  const YY=[];{let y=0;for(let d=deep-1;d>=0;d--){y+=up[d];YY[d]=y+H/2;y+=H}}
  const X=x=>(x+.5)*W,Y=d=>YY[d],put=(path,p,x,d,more)=>items.push({path,p,x,y:Y(d),d,...more})
  for(const c of couples) {
    const d=c.child.length+1
    for(const q of c.split?c.lines:[c.lines[0]]) {
      const pl=place.get(q),mate=!c.split&&c.mate
      put(q,at.get(q),X(pl.x),d,{on:true,at:mate?-1:0,room:pl.span*W})
      if(mate) put(mate,at.get(mate),X(pl.x),d,{at:1,room:pl.span*W})
    }
    const x=X(c.x),y=Y(d),kids=!c.child?1+row.length:1
    const two=!!c.child&&couples.some(o=>o!==c&&!o.split&&o.mate&&o.lines[0]===c.child),mid=X(place.get('').x)
    if(!c.child) row.forEach((p,i)=>lines.push({kind:'sure',x,from:y,to:Y(0),pair:!c.split&&!!c.mate,cx:mid+(i+1-(kids-1)/2)*60}))
    lines.push({kind:stepKind(at.get(c.child),...c.lines.map(q=>at.get(q))),x,from:y,to:Y(d-1),way:c.child,pair:!c.split&&!!c.mate,cx:!c.child?mid-(kids-1)*30:x,low:two})
    if(c.split) lines.push({kind:'union',a:c.lines[0],b:c.lines[1],y})
  }
  const mid=X(place.get('').x),all=[me,...row]
  all.forEach((p,i)=>put(i?'~'+p.id:'',p,mid+(i-(all.length-1)/2)*60,0,{on:!i,at:0,room:60}))
  for(const [q,c] of crowd) {
    const x=X(place.get(q).x),base=Y(q.length)-H/2-2,lines=Math.ceil(c.list.length/2/c.half)
    c.list.forEach((n,i)=>{const row=Math.floor(i/(c.half*2)),col=i%(c.half*2),mine=Math.min(c.half*2,c.list.length-row*c.half*2),half=Math.ceil(mine/2),left=col<half;dots.push({...n,path:q+'~'+n.to,x:x+(left?-(half-col)*across+across/2-3:(col-half)*across+across/2+3),y:base-(lines-row)*cell+cell/2})})
  }
  return {whole:true,join:true,items,lines,dots,cell,across,H,byPath:new Map(items.map(n=>[n.path,n])),shown:deep,first:at.get(s.tops[0]),tops:s.tops.map(q=>at.get(q)),box:{x0:0,y0:0,x1:W*columns,y1:Math.max(H*deep,YY[0]+H/2)}}
}
const LETTER=.56
// Whether the name of somebody can be read at this zoom, by the same measures as the drawing below.
export const readable=(plan,n,k)=>n.to?Math.min(plan.cell*k*.8,(plan.across*k-4)/(callName(n.p).length*LETTER))>=8:(plan.H*k>=30||n.at<=0)&&(n.room*k-26)/(callName(n.p).length*LETTER)>=7
export function JoinedWhole({apart,plan,win,act,lang,selected,several,states,twin}) {
  const {k}=win,px=n=>n/k,H=plan.H*k,two=H>=30,type=Math.max(9.5,Math.min(12.5,H*.32)),paths={},step=type*.62
  const add=(kind,d)=>{paths[kind]=(paths[kind]||'')+d}
  // What each person is called at this zoom, and how wide that is.
  const said=new Map(plan.items.map(n=>{
    const tag=several?.has(n.p.id)&&!n.path.includes('~')?' ×'+several.get(n.p.id).length:'',room=n.room*k-26,full=shortName(n.p)+tag,call=callName(n.p)+tag,bare=!two&&n.at>0,mid=callName(n.p)+' '+shortName(n.p).split(' ').at(-1)+tag,fits=(x,s)=>x.length*s*LETTER<=room,text=fits(full,Math.min(type,11))?full:full!==call&&fits(mid,Math.min(type,11))?mid:call,size=Math.min(type,room/(text.length*LETTER)),wide=text.length*size*LETTER
    const sub=H>=66&&year(n.p.birth)&&(text.length+5)*size*LETTER<room?' '+year(n.p.birth):''
    return [n.path,{bare,text,size,sub,all:wide+(sub?size*LETTER*5:0)}]
  }))
  for(const l of plan.lines) {
    if(l.kind==='union') {
      const a=plan.byPath.get(l.a),b=plan.byPath.get(l.b),x0=a.x+px(said.get(l.a).all/2+10),x1=b.x-px(said.get(l.b).all/2+12)
      if(x1-x0>px(6)) add('union',`M${x0} ${l.y}H${x1}`);continue
    }
    // Between the names of one generation and the next, never through them.
    const a=l.from+(l.pair?px(two?step*2+1:step+3):px(l.kind&&plan.lines.some(u=>u.kind==='union'&&u.y===l.from&&Math.abs((plan.byPath.get(u.a).x+plan.byPath.get(u.b).x)/2-l.x)<1)?0:step+3)),b=l.to-px(l.low&&two?step*2+1:step+1)
    if(b-a>px(1)) add(twin?.way&&l.way!=null&&l.way.length<twin.path.length&&twin.path.startsWith(l.way)?'way':l.kind,Math.abs(l.cx-l.x)>1?`M${l.x} ${a}V${(a+b)/2}H${l.cx}V${b}`:`M${l.x} ${a}V${b}`)
  }
  // The opened brothers and sisters: marks from far out, names as soon as they fit.
  const marks={},names=[],c=plan.cell,a=plan.across
  for(const n of plan.dots) {
    if(n.x+a<win.x0||n.x-a>win.x1||n.y+c<win.y0||n.y-c>win.y1) continue
    const s=standing(n.p),name=callName(n.p),size=Math.min(12,c*k*.8,(a*k-4)/(name.length*LETTER)),kind=s||'sure'
    if(size>=8) {names.push(<text key={n.path+n.p.id} className={'crowd-name'+(n.kid?' kid':'')} transform={`translate(${n.x} ${n.y}) scale(${1/k})`} textAnchor="middle" dy=".34em" style={{fontSize:size}}>{name}</text>);continue}
    const r=c*(n.kid?.2:.33)*(s==='lead'?.5:1),ring=s==='probable'?`M${n.x-r*.55} ${n.y}a${r*.55} ${r*.55} 0 1 1 ${1.1*r} 0a${r*.55} ${r*.55} 0 1 1 ${-1.1*r} 0z`:s==='named'?`M${n.x} ${n.y-r*.62}a${r*.62} ${r*.62} 0 0 1 0 ${1.24*r}z`:'';marks[kind]=(marks[kind]||'')+ring+(s==='family'?`M${n.x} ${n.y-r*1.2}l${r*1.2} ${r*1.2}l${-r*1.2} ${r*1.2}l${-r*1.2} ${-r*1.2}z`:`M${n.x-r} ${n.y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`)
  }
  return <svg className="whole joined-whole" {...frame(win)} role="group" aria-label={t('Overview')}>
    {['union','sure','on','on-probable','on-lead','way'].map(kind=>paths[kind]&&<path key={kind} className={'line-'+kind} d={paths[kind]} vectorEffect="non-scaling-stroke"/>)}
    {Object.entries(marks).map(([kind,d])=><path key={'m'+kind} className={'whole-mark '+kind} d={d}/>)}{names}
    {plan.items.map(n=>{
      if(n.x+n.room<win.x0||n.x-n.room>win.x1||n.y+plan.H<win.y0||n.y-plan.H>win.y1) return null
      // With low rows only the one on the line has a name, and the husband or wife is a mark beside it.
      const s=standing(n.p),{bare,text,size,sub,all}=said.get(n.path)
      const y=n.y+(two?n.at*px(step+1):0),mate=bare&&said.get(n.path.slice(0,-1)+(n.path.endsWith('1')?'0':'1')),x=bare?n.x+px((mate?.all||0)/2+13):n.x-px(all/2+3)
      return <g key={n.path} data-at={n.path} className={'whole-name '+s+(besideWay(twin,n.path)||apart?.(n.p.id)?' dim':'')+(n.on?' main':'')+(selected===n.p.id?' on':'')} role="button" tabIndex={0} aria-label={[named(n.p),years(n.p),statusWord(s),several?.has(n.p.id)&&!n.path.includes('~')&&placeText(several.get(n.p.id).length,states?.get(n.path))].filter(Boolean).join(' · ')} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act(n)}}}>
        {twinClass(twin,n.p.id,n.path)&&<circle className={'twin-ring '+twinClass(twin,n.p.id,n.path)} cx={x} cy={y} r={px(7)} strokeWidth={px(n.path===twin.path?2.6:1.6)}/>}
        <g className={'point '+s} transform={`translate(${x} ${y}) scale(${px(4)/5})`}><Shape s={s}/></g>
        {!bare&&<text x={x+px(7)} y={y} dy=".34em" strokeWidth={px(3)} style={{fontSize:px(size)}}>{text}{sub&&<tspan className="sub">{sub}</tspan>}</text>}</g>})}
  </svg>
}
