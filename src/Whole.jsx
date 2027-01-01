// The whole tree on one screen, for the Antavla (columns) and the Solfjäder (rings).
// The nearest generations get wide columns with the name each person is called by, and the ones behind get narrow columns with marks only.
// Closer in, the marks turn into names as soon as there is room. Lengths are in pixels of a screen that shows everything (zoom 1).
import React,{useRef} from 'react'
import {arc} from 'd3-shape'
import {surnameColor} from './surname'
import {standing,year,years} from './model'
import {Shape,frame} from './parts'
import {headName} from './sides'
import {readerOf} from './reader'
import {sideClass} from './cards'
import {statusWord} from './Status'
import {callName,shortName,t,whose} from './i18n'
import {placeStatus,repeats} from './repeats'
import {placeText,twinClass} from './Several'
import {barKind,lying,LONG,pieces,THICK} from './Bars'
import {Dot,Face,layout} from './Fan'
import {Flag,FlagCut,flagWords,shownFlag} from './flags'

// The smallest name in the Solfjäder, in pixels on the screen.
const SMALLEST=10.6,TYPE=11.5,LETTER=.54,THIN={tree:8.4,fan:2.3},WIDTHS={tree:[42,56],fan:[27,26,26,27,49]}
// The nearest generations get the width a name needs, as many as there is room for, and the rest share what is left.
function bands(total,count,kind) {
  const wide=WIDTHS[kind],thin=THIN[kind],out=[]
  let left=total
  for(let d=0;d<count;d++) {
    const w=wide[Math.min(d,wide.length-1)]
    if(left-w<thin*(count-d-1)) break
    out.push(w);left-=w
  }
  const named=out.length
  while(out.length<count) out.push(left/(count-named))
  // With few generations everybody has a name, and the columns fill the screen.
  if(named===count){const f=total/(total-left);return out.map(w=>w*f)}
  return out
}
const ring=arc()
// The bar of somebody whose name has no room, in the middle of the segment and along its longer way, as a name would lie. It is always thinner than the segment, so that two bars never run together. As soon as there is room, the segment is drawn as it is around a name. See Bars.jsx.
function bar(n,k) {
  const deep=n.high-n.low,across=n.wide>deep,way=across?n.wide:deep,room=(across?deep:n.wide)*k,field=Math.min(n.wide,deep)*k>=(barKind(n.p)==='solid'?FIELD:FIELD*2.2),cut=field?way*.1:0,long=way-2*cut,thick=Math.min(THICK,Math.max(room*.6,Math.min(room,1))),mid=(n.a+n.b)/2,r=(n.low+n.high)/2
  const d=pieces(barKind(n.p),long*k,thick).map(([a,b])=>{
    const from=cut+long*a,to=cut+long*b,half=thick/k/2
    return ring(across?{innerRadius:r-half,outerRadius:r+half,startAngle:mid+(from-way/2)/r,endAngle:mid+(to-way/2)/r}:{innerRadius:n.low+from,outerRadius:n.low+to,startAngle:mid-half/r,endAngle:mid+half/r})
  }).join('')
  return {field,d}
}
// The least room for that, in pixels. The segment of somebody who is not proved has an edge, and needs more.
const FIELD=5
export function whole(db,people,focus,depth,[w,h],fan) {
  const {at}=people,several=repeats(db,focus),states=placeStatus(db,focus),items=[],byPath=new Map(),leaves=new Map()
  const count=path=>{
    const kids=path.length<depth-1?['0','1'].filter(b=>at.has(path+b)):[]
    const n=kids.reduce((n,b)=>n+count(path+b),0)||1
    leaves.set(path,n);return n
  }
  count('')
  // A large branch gets more room than a small one, but not in proportion, so that the small ones can be seen.
  const share=path=>leaves.get(path)**.42
  let span,sizes
  if(fan) {
    span=w<=h*1.15?Math.PI*1.5:Math.PI*1.15
    let R=Math.min(w/2-10,(h-20)/(1-Math.cos(span/2)))
    sizes=bands(R,depth,'fan')
    // With few rings the middle reaches further down than the ends of the fan.
    if(R+sizes[0]>h-20) {R*=(h-20)/(R+sizes[0]);sizes=bands(R,depth,'fan')}
  } else sizes=bands(w-20,depth,'tree')
  const from=sizes.map((_,d)=>sizes.slice(0,d).reduce((a,b)=>a+b,0)),regions=[]
  const visit=(path,a,b)=>{
    const p=at.get(path),d=path.length,n={path,p,d,a,b,s:standing(p),many:several.get(p.id)?.length||0,sure:states.get(path),side:fan&&d>1?sideClass(db,p.id):''}
    if(fan) {
      n.x=n.y=0
      if(d) {const mid=(a+b)/2,r=from[d]+sizes[d]/2;n.x=Math.sin(mid)*r;n.y=-Math.cos(mid)*r;n.room=(b-a)*r;n.wide=n.room-Math.min(.008,(b-a)*.16)*r;n.deep=sizes[d]-2*Math.min(.5,sizes[d]*.1)
        const low=from[d]+Math.min(.5,sizes[d]*.1),high=from[d]+sizes[d]-Math.min(.5,sizes[d]*.1);n.low=low;n.high=high
        n.d0=ring({innerRadius:low,outerRadius:high,startAngle:a,endAngle:b,padAngle:Math.min(.008,(b-a)*.16),padRadius:r})}
      else n.room=2*sizes[0]
    } else {
      if(d===2&&depth>3&&h>300) {regions.push({path,y0:a+2,y1:b-2,name:t('{name} side',{name:whose(focus===readerOf(db)?headName(db,path):callName(p))})});a+=16;b-=4;n.a=a;n.b=b}
      n.x=from[d]+5;n.y=(a+b)/2;n.room=b-a
    }
    n.size=sizes[d];items.push(n);byPath.set(path,n)
    const kids=['0','1'].map(x=>path+x).filter(x=>leaves.has(x)),all=kids.reduce((s,x)=>s+share(x),0)
    let y=a
    for(const k of kids){const e=y+(b-a)*share(k)/all;visit(k,y,e);y=e}
  }
  if(fan) visit('',-span/2,span/2); else visit('',0,h-24)
  const R=from.at(-1)+sizes.at(-1)
  const box=fan?{x0:-R,x1:R,y0:-R,y1:Math.max(sizes[0],-Math.cos(span/2)*R)}:{x0:0,x1:R,y0:0,y1:h-24}
  // The part that is shown when the reader goes back to the starting person: the generations that have names.
  const named=sizes.filter(x=>x>=(fan?20:40)).length,near=fan?from[named-1]+sizes[named-1]:0
  // The thin edge of the Solfjäder: the colour of each grandparent's side.
  const rim=fan?['00','01','10','11'].filter(x=>byPath.has(x)).map(x=>{const {a,b,p}=byPath.get(x);return {id:p.id,side:sideClass(db,p.id),d:ring({innerRadius:R+1.5,outerRadius:R+6,startAngle:a+.004,endAngle:b-.004})}}):[]
  return {whole:true,rim,fan,screen:Math.min(w,h),items,byPath,box,regions,sizes,from,people:depth,near:fan&&{x0:-near,x1:near,y0:-near,y1:Math.max(sizes[0],-Math.cos(span/2)*near)}}
}
// The name that fits at this zoom, or nothing.
export function label(n,k,fan) {
  // The letters grow a little as the reader comes closer.
  const room=n.room*k,size=n.size*k,tag=n.many?' ×'+n.many:'',short=callName(n.p)+tag,most=Math.min(26,14*Math.max(1,k)**.4)
  if(!fan) {
    if(room<12||size<36) return null
    const full=shortName(n.p)+tag,long=full.length*TYPE*LETTER<size-14,text=long?full:short,type=Math.min(TYPE*Math.min(1.5,Math.max(1,k)**.25),(size-11)/(text.length*LETTER))
    return type<7?null:{text,type,sub:room>27?years(n.p).length*5.6+12<size?years(n.p):year(n.p.birth)||years(n.p).slice(0,4):''}
  }
  if(!n.d) return {text:short,type:Math.min(most,size*1.7/(short.length*LETTER)),along:true}
  // Along the arc or along the spoke: whichever is nearest to level, as long as the name fits there at a size that can be read.
  const wide=n.wide*k,deep=n.deep*k,fit=(long,high,text=short)=>Math.min(most,long*.93/(text.length*.56),high*.76),along=fit(wide,deep),out=fit(deep,wide)
  const tilt=Math.abs((n.a+n.b)/2)*180/Math.PI,level=tilt>90?180-tilt:tilt,arcs=along>=SMALLEST,spoke=out>=SMALLEST
  if(!arcs&&!spoke) return null
  const bow=arcs&&(!spoke||level<48),full=shortName(n.p)+tag,whole=bow?fit(wide,deep,full):fit(deep,wide,full)
  return whole>=13?{text:full,type:whole,along:bow}:{text:short,type:bow?along:out,along:bow}
}
// Letters come in half pixels only. For each new size the browser makes a new font, which takes longer than all the rest about a name, and without steps nearly every name had a size of its own.
const even=(size,least=0)=>Math.max(Math.min(size,least),Math.floor(size*2+.001)/2)
// Whether the ends of every line of text lie inside the segment. layout() reckons with straight edges, but a segment is bent and narrower towards the middle.
function holds(n,mid,r,turn,scale,x) {
  const c=Math.cos(turn*Math.PI/180),s=Math.sin(turn*Math.PI/180),X=Math.sin(mid)*r,Y=-Math.cos(mid)*r
  return x.items.every(i=>!i.text||[-1,1].every(side=>[-.32,.3].every(up=>{
    const u=(x.x+side*(i.w/2-1.5))*scale,v=(i.y+up*i.size)*scale,px=X+u*c-v*s,py=Y+u*s+v*c,far=Math.hypot(px,py);let a=Math.atan2(px,-py)
    if(a-mid>Math.PI) a-=2*Math.PI;else if(mid-a>Math.PI) a+=2*Math.PI
    return far>n.low&&far<n.high&&a>n.a&&a<n.b})))
}
// What the half circle shows about a person (portrait, what they are to the reader, years, the mark, the flag), set by the same rules as there, once the segment has room for more than the name at this zoom. Otherwise nothing, and label() has the name alone.
// It is worked out once for each step of the zoom. All lengths are in pixels of the screen, made a little larger (grow) in a large segment.
export function card(db,plan,n,k,lang) {
  if(!plan.fan) return null
  // The starting person has the round field in the middle.
  const wide=(n.d?n.wide:n.size*1.7)*k,deep=(n.d?n.deep:n.size*1.5)*k
  if(Math.min(wide,deep)<26||Math.max(wide,deep)<64) return null
  // A step that was worked out is kept, so zooming back and forth costs nothing.
  const kept=n.cards?.lang===lang?n.cards:n.cards=Object.assign(new Map(),{lang})
  if(kept.has(k)) return kept.get(k)
  if(kept.size>30) kept.clear()
  const mid=n.d?(n.a+n.b)/2:0,out=mid>0?1:-1,grow=Math.min(1.7,Math.max(1,Math.min(wide*1.1,deep)/150)),radius=n.d?(plan.from[n.d]+n.size/2)*k/grow:Infinity
  n.land??=shownFlag(db,n.p)
  // Upright, or along the spoke: the one that has room for more. Upright wins when they are alike.
  let made=null,best=0
  // A portrait that would be a mere dot is left out until the reader comes closer.
  const ways=!n.d||wide>deep*1.5?[false]:wide<deep*.45?[true]:[false,true]
  for(const spoke of ways) for(const photo of n.p.photo?[n.p.photo,'']:['']) {
    const x=layout({p:n.p,path:n.path,scale:1,photo,flag:n.land,many:n.many,a:deep/2/grow,b:Math.min(wide/2/grow,spoke?Infinity:radius*.72),tilt:spoke?Math.PI/2:mid,out,edge:0,missing:'',spoke,radius,tiny:10.5/grow})
    const name=x.items.filter(i=>i.kind==='name'),years=x.items.some(i=>i.kind==='years'&&i.text),face=x.items.some(i=>i.kind==='face')||x.face!=null,flag=x.items.some(i=>i.kind==='flag'&&i.width)||x.end!=null
    if(face&&x.pic*grow<13) continue
    if(!name.length||name[0].size*grow<SMALLEST||!years&&!face&&!flag) continue
    const score=(name.map(i=>i.text).join(' ')===shortName(n.p)?3:0)+(years?2:0)+(face?2:0)+(flag?1:0)+name[0].size/40+(spoke?0:.6)
    if(score>best){
      const turn=spoke?mid*180/Math.PI-out*90:0
      if(n.d&&!holds(n,mid,plan.from[n.d]+n.size/2,turn,grow/k,x)) continue
      best=score;made={...x,items:x.items.map(i=>i.size?{...i,size:even(i.size*grow,SMALLEST)/grow}:i),spoke,grow,out,turn,high:x.items.reduce((s,i)=>s+i.h,0)*grow,long:Math.max(...x.items.map(i=>i.w||0))*grow,inner:-out*(deep/2/grow-11)}}
  }
  kept.set(k,made);return made
}
const sized=x=>x&&{...x,type:even(x.type,SMALLEST)}
// Where in its segment a name stands: the angle, the distance from the middle, and a number. Only the zoom decides, never what part is on the screen, so a name lies still on the chart while the reader moves it.
// A segment that is much larger than the screen has its name in several places, as a map has the name of a long street.
export function places(plan,n,say,k) {
  const middle=plan.from[n.d]+n.size/2
  if(!n.d) return [[0,middle,0]]
  const long=say.long||say.text.length*say.type*.6,step=Math.max(plan.screen*.75,long*1.6),many=x=>Math.max(1,Math.min(40,Math.round(x*k/step)))
  const out=[],rows=many(n.deep)
  for(let i=0;i<rows;i++) {
    const far=middle+n.deep*((i+.5)/rows-.5),wide=n.wide*far/middle,count=many(wide)
    // Nearer the middle of the fan a segment is narrower; a row that has no room for the name is left out.
    if(rows>1&&(say.along?long*.93:say.type*1.3)>wide*k) continue
    for(let j=0;j<count;j++) out.push([(n.a+n.b)/2+(n.b-n.a)*((j+.5)/count-.5),far,out.length])
  }
  return out.length?out:[[(n.a+n.b)/2,middle,0]]
}
// How far in it helps to go at a place: until the name there can be read well. Further in there would only be an empty screen.
export function enough(plan,x,y) {
  const far=n=>Math.hypot(n.x-x,n.y-y),n=hit(plan,x,y)||plan.items.reduce((a,b)=>far(b)<far(a)?b:a),base=plan.fan?5:3
  return Math.max(base,Math.min(60,1.5*(plan.fan?Math.max(58/n.size,16/n.room):Math.max(44/n.size,14/n.room))))
}
// Who is at a place in the picture.
export function hit(plan,x,y) {
  const {from,sizes,items,fan}=plan,r=fan?Math.hypot(x,y):x
  let d=from.findLastIndex(f=>f<=r)
  if(d<0||r>from[d]+sizes[d]) return null
  const v=fan&&d?Math.atan2(x,-y):y
  return items.find(n=>n.d===d&&(fan&&!d||v>=n.a&&v<=n.b))||null
}
const about=(p,many,sure)=>[shortName(p),years(p),statusWord(standing(p)),many>0&&placeText(many,sure)].filter(Boolean).join(' · ')
export function Whole({db,plan,win,dimmed,lang,act,selected,twin,lit}) {
  // level = the zoom that decides which names there are, and how large. It follows the real zoom in steps (see changed in Tree.jsx).
  const {k,level=k}=win,{fan,items,byPath}=plan,marks={},fields={},surnames=new Map(),names=[],px=n=>n/k
  // Everybody who is already drawn and looks the same as before is handed back to React as the very same element, so that a move only costs what has come into view.
  const store=useRef(null),latest=useRef(act);latest.current=act
  if(store.current?.db!==db||store.current.plan!==plan||store.current.lang!==lang) store.current={db,plan,lang,drawn:new Map()}
  const old=store.current.drawn,drawn=store.current.drawn=new Map()
  let lines='',light='',chosen=null;const rings=[],lined=n=>lit?.some(p=>p.startsWith(n.path))
  // Nothing is drawn far outside the screen: a very large layer is made coarser by Safari.
  const clip=(x0,y0,x1,y1)=>{const a=Math.max(x0,win.x0-20),b=Math.max(y0,win.y0-20);return {x:a,y:b,width:Math.max(0,Math.min(x1,win.x1+20)-a),height:Math.max(0,Math.min(y1,win.y1+20)-b)}}
  const seen=n=>{const r=fan?Math.max(n.room,n.size):0;return n.x+Math.max(n.size,r)>win.x0&&n.x-r<win.x1&&n.y+Math.max(n.room,r)>win.y0&&n.y-Math.max(n.room,r)<win.y1}
  const act2=n=>({role:'button',tabIndex:0,'aria-label':about(n.p,n.many,n.sure),onKeyDown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();latest.current(n)}}})
  for(const n of items) {
    if(!seen(n)) continue
    // The places of the one that is lit are ringed at every zoom, also where there is only a mark.
    const more=card(db,plan,n,level,lang),say=more?{text:'',type:more.high,along:false,long:more.long}:sized(label(n,level,fan)),way=twin?.way&&twin.path.startsWith(n.path),end=way&&n.path===twin.path
    // One person at the end of a lit way with the name written: the whole place is filled instead, so that the ring does not lie over the name.
    if(twinClass(twin,n.p.id,n.path)&&!(end&&say)) rings.push(<circle key={n.path} data-ring={n.path} className={'twin-ring '+twinClass(twin,n.p.id,n.path)} strokeDasharray={n.sure==='probable'?`${px(5)} ${px(3)}`:n.sure==='lead'?`${px(1.5)} ${px(3)}`:undefined} cx={fan?n.x:n.x+px(1)} cy={n.y} r={px(n.path===twin.path?10:8)} strokeWidth={px(n.path===twin.path?3:2)}/>)
    const dim=dimmed(n.p.id,n.path),kind=n.s||'sure',key=kind+(dim?' dim':''),from=n.d&&byPath.get(n.path.slice(0,-1)),cls='whole-name '+n.s+(dim?' dim':'')+(selected===n.p.id?' on':'')+(way?' way':'')+(end?' end':'')
    if(fan) {
      const color=n.d&&surnameColor(n.p)
      if(!say) {
        if(color) {
          const bucket=JSON.stringify([color,dim])
          surnames.set(bucket,(surnames.get(bucket)||'')+n.d0)
        }
        if(!color||kind==='probable'||kind==='lead'||kind==='family') {
          const {d,field}=n.bar?.k===level?n.bar:n.bar={k:level,...bar(n,level)}
          marks[key]=(marks[key]||'')+d
          if(!color&&field) fields[key]=(fields[key]||'')+n.d0
        }
        if(selected===n.p.id&&!twinClass(twin,n.p.id,n.path)) rings.push(<React.Fragment key={'on'+n.path}><path className="bar-on" d={n.d0} strokeWidth={px(1.5)}/>{Math.min(n.wide,n.deep)*k<9&&<circle className="bar-on" cx={n.x} cy={n.y} r={px(10)} strokeWidth={px(1.5)}/>}</React.Fragment>)
        continue
      }
      // Letters are set at their real size, in a group that is scaled back, because browsers round very small type.
      const on=selected===n.p.id,big=say.type,reach=px(more?Math.max(more.long,more.high,n.deep*k*.5)+20:say.text.length*big*.6+20)
      const spots=places(plan,n,say,level).map(([mid,far,i])=>[mid,far,i,n.d&&Math.sin(mid)*far,n.d&&-Math.cos(mid)*far]).filter(([,,,X,Y])=>!n.d||!(X+reach<win.x0||X-reach>win.x1||Y+reach<win.y0||Y-reach>win.y1))
      const same=[k,level,cls,on,spots.map(x=>x[2])].join('|'),before=old.get(n.path)
      if(before?.same===same) {drawn.set(n.path,before);if(on) chosen=before.g;else names.push(before.g);continue}
      const words=spots.map(([mid,far,i,X,Y])=>{
      const deg=mid*180/Math.PI,low=Math.abs(deg)>90
      if(more) return <g key={i} data-n={i} className="whole-card" transform={`translate(${X*k} ${Y*k}) rotate(${more.turn}) scale(${more.grow})`}>
        {more.items.map((x,j)=>x.kind==='face'?<Face key="face" id={'whole-face-'+n.path+'-'+i} src={n.p.photo} x={more.x} y={x.y-2.5} r={x.r} turn={-more.turn}/>:
          x.kind==='flag'?x.width>0&&<Flag key="flag" land={n.land} x={0} y={x.y+2} width={x.width}/>:
          x.kind==='years'&&x.sign?<g key={j}><Dot s={n.s} x={x.text?more.x-(x.w-x.sign)/2:more.x} y={x.y} big={x.sign/10}/>{x.text&&<text data-n={i+'-'+j} className="sub" x={more.x+(x.sign+x.gap)/2} y={x.y+x.size*.34} textAnchor="middle" style={{fontSize:x.size}}>{x.text}</text>}</g>:
          <text key={j} data-n={i+'-'+j} className={x.kind==='name'?undefined:x.kind==='role'?'fan-role':'sub'} x={more.x} y={x.y+x.size*.34} textAnchor="middle" style={{fontSize:x.size}}>{x.text}</text>)}
      </g>
      if(!n.d) return <text key={i} data-n={i} textAnchor="middle" dy=".34em" style={{fontSize:big}}>{say.text}</text>
      if(say.along) {
        // A bow through the middle of the ring; in the lower part it runs the other way, so that no name is upside down.
        const r=far*k+(low?.33:-.33)*big,half=Math.min(1.5,say.text.length*big*.6/r+.02),p=v=>`${(Math.sin(v)*r).toFixed(2)} ${(-Math.cos(v)*r).toFixed(2)}`,id='bow'+n.path+'-'+i
        return <React.Fragment key={i}><path id={id} className="bow" d={low?`M${p(mid+half)}A${r} ${r} 0 ${half>Math.PI/2?1:0} 0 ${p(mid-half)}`:`M${p(mid-half)}A${r} ${r} 0 ${half>Math.PI/2?1:0} 1 ${p(mid+half)}`}/>
          <text data-n={i} textAnchor="middle" style={{fontSize:big}}><textPath href={'#'+id} startOffset="50%">{say.text}</textPath></text></React.Fragment>
      }
      return <text key={i} data-n={i} transform={`translate(${X*k} ${Y*k}) rotate(${deg>0?deg-90:deg+90})`} textAnchor="middle" dy=".34em" style={{fontSize:big}}>{say.text}</text>})
      // The mark, the portrait and the flag at the two ends of the segment stand there once, also when a large segment has its name in several places. With one at each name, the flag of one name lay on top of the next.
      const mid=(n.a+n.b)/2,far=plan.from[n.d]+n.size/2,ends=more&&n.d&&(more.spoke||more.end!=null)&&<g className="whole-ends" transform={`translate(${Math.sin(mid)*far*k} ${-Math.cos(mid)*far*k}) rotate(${more.turn}) scale(${more.grow})`}>
        {more.spoke&&<Dot s={n.s} x={more.inner} y={0} turn={-more.turn}/>}
        {more.spoke&&more.face!=null&&!more.items.some(x=>x.kind==='face')&&<Face id={'whole-face-'+n.path} src={n.p.photo} x={more.face} y={0} r={more.pic} turn={-more.turn}/>}
        {more.end!=null&&<Flag land={n.land} x={more.end} y={0} width={more.mark} turn={-more.turn}/>}</g>
      // WebKit can enlarge a non-scaling stroke with CSS zoom. Size the dots and dashes
      // in chart units just like the letters, keeping a two-pixel dotted edge at rest.
      const dash=kind==='lead'?[.1,4]:kind==='probable'?[6,4]:null
      const g=<g key={n.path} data-at={n.path} className={cls} {...act2(n)}>
        {n.d?<path className={color?'surname-wedge':undefined} style={color?{'--surname-color':color}:undefined} d={n.d0} strokeWidth={px(on?2.5:kind==='lead'?2:1)} strokeDasharray={dash?.map(px).join(' ')}/>:<circle r={n.size-1.5} strokeWidth={px(on?2.5:1)}/>}
        {more&&n.side&&<path className={'edge '+(dim?'side-n':n.side)} d={ring({innerRadius:n.high-px(4),outerRadius:n.high,startAngle:n.a,endAngle:n.b,padAngle:Math.min(.008,(n.b-n.a)*.16),padRadius:(n.low+n.high)/2})}/>}
        <g transform={`scale(${1/k})`}>{words}{ends}</g></g>
      drawn.set(n.path,{same,g})
      if(on) chosen=g; else names.push(g)
      continue
    }
    if(from&&from.room*k>7) {const y=v=>Math.max(win.y0-20,Math.min(win.y1+20,v));lines+=`M${from.x} ${y(from.y)}V${y(n.y)}`+(y(n.y)===n.y?`H${n.x}`:'');if(lit&&lined(n)) light+=`M${from.x} ${y(from.y)}V${y(n.y)}`+(y(n.y)===n.y?`H${n.x}`:'')}
    if(say) {
      const r=px(4),up=say.sub?px(5):0
      names.push(<g key={n.path} data-at={n.path} className={cls} {...act2(n)}>
        <rect x={n.x-px(5)} y={n.y-px(Math.min(20,n.room*k/2))} width={n.size-px(2)} height={px(Math.min(40,n.room*k))}/>
        <g className={'point '+n.s} transform={`translate(${n.x} ${n.y-up}) scale(${r/5})`}><Shape s={n.s}/></g>
        <g transform={`translate(${n.x+px(6.5)} ${n.y}) scale(${1/k})`}><text y={-up*k} dy=".34em" strokeWidth={3.5} style={{fontSize:say.type}}>{say.text}</text>
        {say.sub&&<text className="sub" y={8+say.type*.15} dy=".34em" strokeWidth={3} style={{fontSize:10}}>{say.sub}</text>}</g></g>)
    } else {
      const high=Math.min(px(THICK),Math.max(px(1),n.room*.55)),wide=Math.min(px(LONG),n.size*.66)
      marks[key]=(marks[key]||'')+lying(barKind(n.p),n.x-px(1),n.y,wide,high,k)
      if(selected===n.p.id&&!twinClass(twin,n.p.id,n.path)) rings.push(<rect key={'on'+n.path} className="bar-on" x={n.x-px(5)} y={n.y-px(6)} width={wide+px(8)} height={px(12)} rx={px(3)} strokeWidth={px(1.5)}/>)
    }
  }
  // The frame keeps its size and its own origin while the view moves, and the contents are shifted inside it with one transform. With a new viewBox the browser would lay out every text again each time the view has moved on.
  // The frame is no larger than what is drawn: a very large one is made coarser by Safari, and a tiny one is rounded by it. It has no viewBox, because Safari rounds the size and would then scale the whole picture by the difference.
  const box=frame(win);for(const side of ['width','height']) box[side]=+box[side].toFixed(4)
  return <svg className={'whole'+(fan?' in-rings':'')+(twin?.way?' one-way':'')} {...box} viewBox={undefined} role="group" aria-label={t('The whole tree')}><g transform={`translate(${-win.x0} ${-win.y0})`}>
    {fan&&<FlagCut/>}
    {plan.regions.map((r,i)=><g key={r.path}><rect className="region" {...clip(plan.from[2]-3,r.y0,plan.box.x1,r.y1)} rx={8}/>
      <text className="region-name" x={plan.box.x1-6} y={r.y0+px(11)} textAnchor="end" style={{fontSize:px(Math.min(10.5,8+k*2))}}>{r.name}</text></g>)}
    {lines&&<path className="whole-lines" d={lines} strokeWidth={px(1)}/>}
    {Object.entries(fields).map(([key,d])=><path key={'f'+key} className={'bar-field '+key} d={d} strokeWidth={px(1)} strokeDasharray={key.startsWith('lead')?`${px(4)} ${px(4)}`:undefined}/>)}
    {[...surnames].map(([key,d])=>{
      const [color,dim]=JSON.parse(key)
      return <path key={key} className={'surname-wedge'+(dim?' dim':'')} style={{'--surname-color':color}} d={d}/>
    })}
    {Object.entries(marks).map(([key,d])=><path key={key} className={'whole-mark '+key} d={d}/>)}
    {fan&&plan.rim.map(r=><path key={r.id} className={'edge '+(dimmed(r.id)?'side-n':r.side)} d={r.d}/>)}
    {light&&<path className="whole-lines lit" d={light} strokeWidth={px(2.4)}/>}
    {names}{chosen}{rings}
  </g></svg>
}
