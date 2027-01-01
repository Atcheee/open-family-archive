import React,{memo,useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {ArrowBendUpLeft,ArrowsIn,ArrowsOut,CaretDown,CaretLeft,SlidersHorizontal,Funnel,Minus,Plus,Printer,TreeStructure} from '@phosphor-icons/react'
import {flushSync} from 'react-dom'
import {lineage,find,year,years,standing,standingUp} from './model.js'
import {panZoom} from './panzoom.js'
import {Shape,Blocks,Fold,Modal,frame,Face,Mark,Segments,Side,Zoom} from './parts'
import {Peek} from './pictures'
import {choices,MASKS,sideOf,sideName} from './sides'
import {Legend,LEVELS,Name,statusWord,weakWord} from './Status'
import {keep,kept,treeKey,useLater,VIEWS} from './route'
import {BesidePanel,countOf,Folk,folk,folkHeight} from './Beside'
import {chartOf,familyChoices,familyNames,Joined,joined,joinedWhole,JoinedWhole,origin,readable} from './Families'
import {upKey} from './branches'
import {aboveEach,everybody} from './sidecount'
import {Figures,inWords} from './Tally'
import {pairOf,placeStatus,repeats} from './repeats'
import {PlaceBar,Several,Times,TimesKey,placeText,whatAndWhy,severalText,twinClass} from './Several'
import {Descent,LARGE as WIDE,SMALL as NARROW,descent,fitted,lineChoices,lineTitle,rows} from './Descendants'
import {birthplace,Portrait,RingButton,Rings,sideClass,stepAt,WeddingPanel,weddingIn} from './cards'
import {BookButton} from './BookButton'
import {SidesBrief,WayBar} from './SureSides'
import {enough,hit,label,Whole,whole as wholeOf} from './Whole'
import {readerOf} from './reader'
import {describe,Fan,fanBox,fanPlaces,fanSpot,noParent} from './Fan'
import {GoRows,MyPlace,OtherLines,hasOldest} from './WhoAmI'
import {goOldest} from './storyline'
import {fromOne,LandButton,LandChoice,landsOf,landTitle} from './lands'
import {keepTrust,marksLeft,reaches,storedTrust,TrustButton,TrustChoice,trusted,trustWord} from './trust'
import {Generations,SetGroup,SetName} from './TreeSettings'
import {barAt,BarKey,barKind,barsSeen,BarTip,lying} from './Bars'
import {callName,shortName,t,named,kin,val,whose} from './i18n'

// Sizes of the pedigree, in pixels at 100 %.
// up = the computer: the parents stand above, side by side, on upright cards. steps = the phone: every person has a row of their own, father above and mother below, and each generation is
// one small step to the right, so that four generations are as wide as the screen. FLAT = a phone that lies down: one column for each generation.
// With more generations than near (start on the phone), the nearest ones keep their places close together, and those behind stand further out, apart from them.
// start = the rings of the Solfjäder in the first view, first = the generations of the Antavla.
export const LARGE={card:168,r:34,pad:10,gap:36,down:62,start:5,first:4,near:5,apart:44,up:true},
  SMALL={card:224,tall:74,column:38,gap:8,start:4,near:4,kin:24,steps:true,apart:300},
  FLAT={card:238,tall:74,column:288,row:82,start:5,near:5,kin:12,apart:44}
// How much is shown, by the zoom: 0 = plain shapes, 1 = the called name, 2 = a dot of the side's colour with the name, 3 = portrait, name and years, 4 = also the birthplace and the booklet button.
// In the two first steps a tap goes closer, because there is too little to aim at.
export const CUTS={up:[.25,.42,.58,.72],flat:[.3,.5,.72,1.1],down:[.66,.72],phoneDown:[.66,.72,1.12]}
const cutsOf=(m,down,phone)=>down?phone?CUTS.phoneDown:CUTS.down:m.up?CUTS.up:CUTS.flat
const statusText=p=>statusWord(standing(p))

// The tree as a map from path ('' = the starting person, 0 = father, 1 = mother) to person, with the number of ancestors behind each: different people, so somebody who is reached along two lines counts once.
export function indexed(tree) {
  const at=new Map(tree.nodes.map(n=>[n.path,n.p])),each=aboveEach(tree.nodes),behind=new Map(tree.nodes.map(n=>[n.path,each.get(n.p.id).all])),tally=new Map(tree.nodes.map(n=>[n.path,each.get(n.p.id)]))
  return {at,behind,tally}
}
// Whether a name needs two lines on a phone card (14.5 px serif), from the usual widths of the letters.
const wraps=(text,width)=>[...text].reduce((n,c)=>n+(/[mMwW]/.test(c)?.85:/[A-ZÅÄÖ]/.test(c)?.67:/[ijltfI ]/.test(c)?.32:/[rs]/.test(c)?.43:.54),0)*15.3>width

// The rows of a lying card: name, years, birthplace, and the count of brothers and sisters, which stands beside the years when there is room.
const FLAT_ROW={left:50,name:19,small:16}
function lyingRows(db,p,path,m,count) {
  const room=m.card-FLAT_ROW.left-8,names=wraps(shortName(p),room)?2:1,born=birthplace(db,p)
  const beside=!count||([m.steps&&path.length<=2&&kin(path),years(p)].filter(Boolean).join(' · ').length*6.1+14+count.length*6.4+6<=room)
  const h=names*FLAT_ROW.name+FLAT_ROW.small*(1+(born?1:0)+(beside?0:1))+12
  // Lying down every row is equally high, so what has no room is left out: it stands on the person's page.
  return {names,beside,h:m.steps?Math.max(m.tall,h):m.tall,born:m.steps||h<=m.tall?born:''}
}
export function pedigree(db,people,depth,opened,closed,m) {
  const plan=(m.up?upright:sideways)(db,people,depth,opened,closed,m),{items,byPath}=plan
  // The rings of a couple whose wedding is in the archive stand between the two, on the line to their child.
  for(const n of [...items]) {
    const f=n.p&&byPath.get(n.path+'0'),g=f?.p&&byPath.get(n.path+'1'),e=g?.p&&weddingIn(db,f.p,g.p)
    if(!e||!m.up&&n.away) continue
    const x=m.up?(f.x+g.x+m.card)/2:m.steps?n.x+15:n.x+m.card+(m.column-m.card)/2,y=m.up?f.y0c+m.pad+m.r:m.steps?n.y-n.h/2-22:n.y
    items.push({path:n.path+'&',ring:e.id,pair:[f.p.id,g.p.id],x,y,x0:x-13,x1:x+13,y0:y-8,y1:y+8})
  }
  return plan
}
// The computer. Every couple stands side by side over their child, so each family takes the width that its earliest generation needs.
function upright(db,{at,behind,tally},depth,opened,closed,m) {
  const W=m.card,split=depth>m.near,later=[],nodes=[],tall=[],own=at.get('').id===readerOf(db)
  let run=0,people=0
  function visit(path) {
    const p=at.get(path),d=path.length,wanted=opened.has(path)||d<depth-1&&!closed.has(path),away=split&&d===m.near-1&&wanted&&behind.get(path)>0,open=wanted&&!away,xs=[]
    if(open) for(const bit of '01') {
      if(at.has(path+bit)) xs.push(visit(path+bit))
      else if(d<2&&!p.cut?.includes(bit==='0'?'father':'mother')) {xs.push(run+W/2);nodes.push({path:path+bit,side:bit==='0'?'father':'mother',child:p.id,c:run+W/2,d:d+1});run+=W+m.gap;tall[d+1]??=44}
    }
    let c
    if(xs.length) c=(xs[0]+xs.at(-1))/2
    else {c=run+W/2;run+=W+m.gap}
    if(away) later.push(path)
    people=Math.max(people,d+1)
    const names=rows(shortName(p),W-18,15.5),born=birthplace(db,p)
    tall[d]=Math.max(tall[d]||0,m.pad+m.r*2+6+names*19+17+(born?18:0)+11)
    nodes.push({path,p,c,d,names,born,away,back:split&&d===m.near,child:at.get(path.slice(0,-1)),more:open?0:behind.get(path)||0,tally:tally.get(path),less:open&&opened.has(path),count:d<2&&folk(db,p.id,d===1)?'':countOf(db,p.id,path),alone:xs.length===1})
    return c
  }
  visit('')
  const near=nodes.length
  if(later.length) {
    const mid=x=>(Math.min(...x.map(n=>n.c))+Math.max(...x.map(n=>n.c)))/2,here=mid(nodes);run=0
    for(const path of later) {for(const bit of '01') if(at.has(path+bit)) visit(path+bit);run+=24}
    const far=nodes.slice(near),move=here-mid(far)
    for(const n of far) n.c+=move
  }
  // The middle between two parents who both stand there, where their lines meet.
  const by=new Map(nodes.map(n=>[n.path,n]))
  for(const n of nodes) {const mate=n.path&&by.get(n.path.slice(0,-1)+(n.path.endsWith('0')?'1':'0'));if(mate) n.between=(n.c+mate.c)/2}
  // The nearest brothers, sisters and cousins by name under the starting person and the parents. The list of a parent ends before the line that comes down between the two.
  const pair=by.get('0')&&by.get('1')?by.get('1').c-by.get('0').c:Infinity,lists=[],under=[0,0]
  for(const n of nodes) if(n.p&&n.d<2) {
    const f=folk(db,n.p.id,n.d===1);if(!f) continue
    const w=Math.min(300,n.d?pair-26:300),h=folkHeight(db,f,w,own)
    under[n.d]=Math.max(under[n.d],h);lists.push({n,f,w,h})
  }
  const top=[0]
  for(let d=1;d<tall.length;d++) top[d]=top[d-1]-m.down-(d===1?under[1]:0)-(split&&d===m.near?m.apart:0)-tall[d]
  const items=nodes.map(n=>{const h=n.p?tall[n.d]:44,x=n.c-W/2,y0c=n.p?top[n.d]:top[n.d]+tall[n.d]-44;return {...n,x,h,y:y0c+h/2,y0c,x0:x,x1:x+W,y0:y0c-(n.more?30:0),y1:y0c+h+(n.count?20:0)}})
  for(const l of lists) {const y0=top[l.n.d]+tall[l.n.d]+4,x=l.n.c-l.w/2;items.push({path:l.n.path+'~',folk:l.f,own,owner:l.n.p.id,x,y:y0+l.h/2,h:l.h,x0:x,x1:x+l.w,y0,y1:y0+l.h})}
  const span=list=>({x0:Math.min(...list.map(n=>n.x0)),y0:Math.min(...list.map(n=>n.y0)),x1:Math.max(...list.map(n=>n.x1)),y1:Math.max(...list.map(n=>n.y1))})
  return {items,byPath:new Map(items.map(n=>[n.path,n])),m,people,near:later.length?span(items.filter(n=>n.path.replace('~','').length<m.near)):null,box:span(items)}
}
// The phone. Places only the people that are opened. Every row is as high as it needs to be, so there are no empty stretches.
function sideways(db,{at,behind,tally},depth,opened,closed,m) {
  const items=[],split=depth>m.start,later=[]
  let bottom=0,deepest=0,people=0
  const put=n=>{items.push({x0:n.x,x1:n.x+m.card,y0:n.y-n.h/2,y1:n.y+n.h/2,...n});deepest=Math.max(deepest,n.path.length)}
  // A row of its own, below everything placed so far (the phone).
  const next=h=>{const y=bottom+h/2;bottom+=h+m.gap;return y}
  function visit(path) {
    const p=at.get(path),wanted=opened.has(path)||path.length<depth-1&&!closed.has(path),away=split&&path.length===m.start-1&&wanted&&behind.get(path)>0,open=wanted&&!away,x=path.length*m.column+(split&&path.length>=m.start?m.apart:0)
    const f=!m.compact&&path.length<2&&folk(db,p.id,path.length===1),count=f?'':countOf(db,p.id,path),{h,...face}=lyingRows(db,p,path,m,count)
    const width=m.steps?m.card+(3-path.length)*m.column+(path?22:0):m.card-6,high=f?folkHeight(db,f,width,at.get('').id===readerOf(db)):0
    const ys=[];let y
    const side=bit=>{
      if(!open) return
      if(at.has(path+bit)) ys.push(visit(path+bit))
      else if(path.length<2&&!p.cut?.includes(bit==='0'?'father':'mother')) {
        const row=m.steps?next(44):bottom
        if(!m.steps) bottom+=m.row
        put({path:path+bit,side:bit==='0'?'father':'mother',child:p.id,x:x+m.column,y:row,h:44});ys.push(row)
      }
    }
    side('0')
    if(m.steps){y=next(h);if(f) bottom+=high}
    const from=items.length,above=ys[0]
    side('1')
    if(!m.steps) {
      if(ys.length){y=(ys[0]+ys.at(-1))/2;if(path.length<4) bottom+=10}
      else {y=bottom;bottom+=m.row}
      // The mother stands below the list under the father.
      const list=!path&&items.find(n=>n.path==='0~'),mother=items.find(n=>n.path==='1'),low=list&&mother?list.y1+m.tall/2+18-mother.y:0
      if(low>0) {for(const n of items.slice(from)){n.y+=low;n.y0+=low;n.y1+=low}bottom+=low;y=(above+mother.y)/2}
    }
    people=Math.max(people,path.length+1)
    if(away) later.push(path)
    put({path,p,x,y,h,...face,away,back:split&&path.length===m.start,child:at.get(path.slice(0,-1)),more:open?0:behind.get(path)||0,tally:tally.get(path),less:open&&opened.has(path),count})
    if(f) put({path:path+'~',folk:f,own:at.get('').id===readerOf(db),owner:p.id,x:x+m.kin,y:y+h/2+high/2,h:high,x1:x+m.kin+width})
    return y
  }
  visit('')
  // The branches further out, one under the other, with their middle beside the middle of the nearest generations.
  let near=null
  if(later.length) {
    near={x0:0,y0:Math.min(...items.map(n=>n.y0)),x1:Math.max(...items.map(n=>n.x1+(n.more?46:0))),y1:Math.max(...items.map(n=>n.y1))}
    const first=items.length;bottom=0
    for(const path of later) for(const bit of '01') if(at.has(path+bit)) {visit(path+bit);bottom+=m.steps?14:20}
    const far=items.slice(first),y0=Math.min(...far.map(n=>n.y0)),y1=Math.max(...far.map(n=>n.y1)),low=(near.y0+near.y1)/2-(y0+y1)/2
    for(const n of far){n.y+=low;n.y0+=low;n.y1+=low}
  }
  const x1=Math.max(...items.map(n=>n.x1+(n.more?46:n.folk?0:4)))
  return {items,byPath:new Map(items.map(n=>[n.path,n])),m,people,near,box:{x0:0,y0:Math.min(...items.map(n=>n.y0)),x1,y1:Math.max(...items.map(n=>n.y1))}}
}

// The size of a name that takes the place of the portrait: the largest that has room.
const larger=(text,width,sizes,most)=>{const size=sizes.find(s=>rows(text,width,s,9)<=most)||sizes.at(-1);return {fontSize:size,lineHeight:1.14,...fitted(text,width,size)}}
const Card=memo(function Card({from,db,n,on,dim,m,lang,step,many,s2,mate,lit,mark,act,toggle,jump,openPerson,more,wedding}) {
  const {p,path,x,y,h}=n,at={width:m.card,height:h,transform:`translate(${x}px,${y-h/2}px)`}
  if(n.ring) return <RingButton {...{db,x,y,dim,lang}} e={find(db.events,n.ring)} open={wedding}/>
  if(n.folk) return step<3?null:<div className={'folk'+(dim?' dim':'')} style={{...at,width:n.x1-x}}><Folk {...{db,openPerson,more}} f={n.folk} own={n.own} owner={n.owner}/></div>
  if(!p) return <button className="node missing" style={at} onClick={()=>act(n)}>{t('Add '+n.side)}</button>
  const s=standing(p),up=m.up,name=step<2?callName(p):shortName(p),dot=step<3,full=step>3,born=n.born
  const when=[!up&&m.steps&&path.length<=2&&kin(path),years(p)].filter(Boolean).join(' · ')||(s==='lead'&&!n.count?t('unchecked lead'):'')||'\u00a0'
  // Lying down the rows are placed one by one, because the count beside or under the years is a button of its own.
  const lines=n.names*FLAT_ROW.name+FLAT_ROW.small*(1+(full&&born?1:0)+(n.beside===false?1:0)),top=(h-lines)/2
  const big=!dot?undefined:up?larger(name,m.card-14,step<2?[40,34,28]:[24,21,18],step<2?1:3):larger(name,m.card-52,step<2?[36,30,25]:[21,18,15.5],step<2?1:2)
  const size=dot?18:up?m.r*2:full?42:34,mx=up?m.card/2:25,my=up?m.pad+(dot?m.r*.6:m.r):h/2,has=[...up?[]:[named(p)!==shortName(p)&&named(p),path.length>2&&kin(path),statusText(p)],born,many>0&&placeText(many,s2)].filter(Boolean).join(' · ')
  return <>
    <button data-at={path} data-p={p.id} className={'node pcard '+(up?'up ':'lying ')+s+' '+sideClass(db,p.id)+(dot?' dot':'')+(on?' on':'')+(dim?' dim':'')+(path?'':' root')+(lit?' '+lit:'')} style={at} aria-label={up&&!dot?describe(p,path):undefined} aria-description={up&&!dot?[born,many>0&&placeText(many,s2)].filter(Boolean).join(' · ')||undefined:(up?describe(p,path):has)||undefined} title={named(p)} onClick={()=>act(n)}>
      <span className="band" style={up?{height:dot?8:m.pad+m.r}:{width:dot?10:28}}/>
      {step>1&&(up||!dot)&&<Portrait p={dot?{name:' '}:p} size={size} style={{left:mx-size/2,top:my-size/2}}/>}
      <span className="words" style={up?{top:dot?step<2?0:m.pad+34:m.pad+m.r*2+6,...step<2?{bottom:0}:{}}:dot?{left:20,top:0,bottom:0}:{left:FLAT_ROW.left,top}}>
        <b style={big}>{dot&&<Mark s={s}/>}{name}{dot&&many>0&&<sup className="times-far">×{many}</sup>}</b>
        {step>1&&<small>{!dot&&<Mark s={s}/>}{when}</small>}
        {full&&born&&<i className="born">{born}</i>}
      </span>
    </button>
    {many>0&&!dot&&<Times n={many} s={s2} why={whatAndWhy(db,p.id,from)} on={!!lit} name={named(p)} right={!up} x={up?x:x+m.card} y={y-h/2} open={()=>mark(p.id,path)}/>}
    {full&&<span className={'play-at'+(up?'':' small')} style={{width:size,height:size,transform:`translate(${x+mx-size/2+(up?5:2)}px,${y-h/2+my-size/2+(up?0:7)}px)`}}><BookButton db={db} id={p.id}/></span>}
    {n.count&&!dot&&<button className={'count'+(up?' under':'')+(dim?' dim':'')} style={{transform:up?`translate(${x+m.card/2+(n.alone?6:-45)}px,${y+h/2}px)`:`translate(${x+m.card-92}px,${y-h/2+top+n.names*FLAT_ROW.name+(n.beside?0:FLAT_ROW.small*(full&&born?2:1))-14}px)`}} aria-label={n.count+' · '+t('Show the family of {name}',{name:named(p)})} onClick={()=>more(p.id,path)}>{n.count}</button>}
    {n.more>0&&step>1&&<button className={'more'+(up?' above':'')+(dot?' big':'')+(dim?' dim':'')} style={{width:up?m.card:undefined,transform:up?`translate(${x}px,${y-h/2-32}px)`:`translate(${x+m.card}px,${y-22}px)`}} title={inWords(n.tally)} aria-label={inWords(n.tally)+' · '+t(n.away?'Go to the parents of {name}':'Show the parents of {name}',{name:named(p)})} onClick={()=>n.away?jump(n.path,true):toggle(n,true)}><Figures n={n.tally} before={n.away?'':'+'} after={n.away?up?'↑':'›':''}/></button>}
    {n.back&&step>1&&<button className={'more back'+(dim?' dim':'')} style={{transform:up?`translate(${x+m.card/2-17}px,${y+h/2-6}px)`:`translate(${x-34}px,${y-22}px)`}} aria-label={t('Go to the child: {name}',{name:named(n.child)})} onClick={()=>jump(n.path,false)}><span>{up?<CaretDown/>:<CaretLeft/>}</span></button>}
    {n.less&&step>1&&<button className="more less" style={{transform:up?`translate(${x+m.card-28}px,${y-h/2-22}px)`:`translate(${x+m.card-6}px,${y-22}px)`}} aria-label={t('Hide the ancestors of {name}',{name:named(p)})} onClick={()=>toggle(n,false)}><span><Minus/></span></button>}
  </>
})
// The line from a person (a) to one of the parents (b), with square corners. The two halves of a couple meet between them, at the rings.
function line(a,b,m,all) {
  if(m.up) {
    const x=a.x+m.card/2,c=b.x+m.card/2,top=a.y0c,bar=top-18,foot=b.y0c+b.h
    const mid=b.between??c,start=b.between==null?`M${c} ${foot}`:`M${c+Math.sign(mid-c)*m.card/2} ${b.y0c+m.pad+m.r}H${mid}`
    // A line to a branch that is far away would only be a stroke across the screen, so the two ends are drawn, except on paper.
    if(b.back&&!all&&Math.abs(mid-x)>520) return start+`V${foot+16}`
    return start+(mid===x?'':`V${bar}H${x}`)+`V${top}`
  }
  if(b.back) {
    const x=a.x+m.card,half=x+(b.x-x)*.55
    // A line to a branch that is far away would only be a stroke across the screen, so the two ends are drawn, except from far out and on paper.
    if(!all&&Math.abs(a.y-b.y)>520) return `M${b.x-14} ${b.y}H${b.x}`
    return `M${x} ${a.y}H${half}V${b.y}H${b.x}`
  }
  if(m.steps) {const x=a.x+15,s=b.y<a.y?-1:1;return `M${x} ${a.y+s*a.h/2}V${b.y}H${b.x}`}
  const x=a.x+m.card,half=(x+b.x)/2
  return `M${x} ${a.y}H${half}V${b.y}H${b.x}`
}
const lineKind=(n,child)=>!n.p?'lead':({probable:'probable',lead:'lead'})[standingUp(n.p,child)]||'sure'
function Pedigree({from,db,plan,win,marked,dimmed,lang,several,states,twin,mark,act,toggle,jump,openPerson,more,wedding}) {
  const {m}=plan
  const inside=(x0,y0,x1,y1)=>x1>win.x0&&x0<win.x1&&y1>win.y0&&y0<win.y1
  const paths={sure:'',probable:'',lead:'',dim:'',on:''},shapes={field:'',sure:'',probable:'',lead:'',family:'',dim:''},cards=[]
  for(const n of plan.items) {
    if(n.ring&&win.step<2) continue
    const who=n.p?.id||n.owner||n.pair?.[0],dim=!!who&&dimmed(who,n.pair?undefined:n.path.replace('~',''))&&!(n.pair&&!dimmed(n.pair[1]))
    const parent=n.path&&!n.folk&&!n.ring&&plan.byPath.get(n.path.slice(0,-1))
    if(parent&&(m.up?inside(Math.min(parent.x,n.x),n.y,Math.max(parent.x,n.x)+m.card,parent.y):inside(m.steps?parent.x:parent.x+m.card,Math.min(parent.y,n.y),n.x,Math.max(parent.y,n.y)+1))) {
      const d=line(parent,n,m,win.step<2||win.whole)
      paths[dim?'dim':lineKind(n,parent.p)]+=d
      if(marked.has(n.path)) paths.on+=d
    }
    if(win.whole?n.x0<win.x0||n.x1>win.x1||n.y0<win.y0||n.y1>win.y1:!inside(n.x0,n.y0,n.x1+50,n.y1)) continue
    if(!win.step) {const h=m.up?n.h*.6:34;if(n.p) {const kind=barKind(n.p);shapes.field+=`M${n.x} ${n.y-h/2}h${m.card}v${h}h${-m.card}z`;shapes[dim?'dim':kind==='solid'?'sure':kind]+=lying(kind,n.x+m.card*.1,n.y,m.card*.8,Math.min(h*.6,4/win.k),win.k)}}
    else cards.push(<Card key={n.path} {...{from,db,n,dim,m,lang,mark,act,toggle,jump,openPerson,more,wedding}} many={n.p&&several?.get(n.p.id)?.length||0} s2={n.p&&states?.get(n.path)} lit={n.p?twinClass(twin,n.p.id,n.path):''} step={win.step} on={marked.has(n.path)}/>)
  }
  return <>
    <svg className="lines" {...frame(win)} aria-hidden="true">
      {Object.entries(paths).map(([k,d])=>d&&<path key={k} className={'line-'+k} d={d}/>)}
      {!win.step&&Object.entries(shapes).map(([k,d])=>d&&<path key={'s'+k} className={'shape shape-'+k} d={d}/>)}
    </svg>
    {cards}
  </>
}

// A4 with the margins taken off, lying and standing. The one that shows the chart larger is used.
const LYING=[1040,690],STANDING=[690,1030]
function Pages({plan,draw}) {
  const {box:b,items}=plan,w=b.x1-b.x0,h=b.y1-b.y0,scale=p=>Math.min(1,p[0]/w,p[1]/h)
  const standing=scale(STANDING)>scale(LYING)*1.05,page=standing?STANDING:LYING,fit=scale(page),across=plan.ways?page[0]/w:0,k=fit>=.5?fit:across>=.5?Math.min(.68,across):.68
  const [pw,ph]=page.map(x=>x/k),middle=fit>=.5?(pw-w)/2:0,out=[],box=n=>[n.x0,n.y0,n.x1,n.y1]
  const wide=Math.max(...items.map(n=>box(n)[2]-box(n)[0])),tall=Math.max(...items.map(n=>box(n)[3]-box(n)[1]))+20
  for(let y=b.y0;;y+=ph-tall) {
    for(let x=b.x0;;x+=pw-wide-10) {
      const win={x0:x-1,y0:y-1,x1:x+pw+1,y1:y+ph+1,k:1,far:false,step:4,whole:true}
      if(items.some(n=>{const [x0,y0,x1,y1]=box(n);return n.p&&x0>=win.x0&&x1<=win.x1&&y0>=win.y0&&y1<=win.y1}))
        out.push(<div className="paper-page" key={x+' '+y}><div className="world" style={{transform:`scale(${k}) translate(${middle-x}px,${-y}px)`}}>{draw(win)}</div></div>)
      if(x+pw>=b.x1-1) break
    }
    if(y+ph>=b.y1) break
  }
  return <div className={"chart-print"+(standing?" standing-page":"")}>{out}</div>
}

// A full-size list for names and line choices that shrink with the diagram.
// Built only when the reader opens the disclosure. Blocks mounts rows near the screen.
function TreePeople({plan,tree,depth,openPerson,follow}) {
  const people=new Map()
  function add(p,n){if(p&&(!people.has(p.id)||n?.go))people.set(p.id,{p,n})}
  for(const n of plan?.items||tree.nodes.filter(n=>n.path.length<depth)){
    add(n.p,n)
    for(const m of n.wed||[])add(m.p)
    for(const k of n.kids||[])add(k)
  }
  for(const n of plan?.dots||[])add(n.p)
  return <Blocks items={[...people.values()]} row={60} render={({p,n})=><div key={p.id}>
    <Peek p={p}><button className="row" onClick={()=>openPerson(p.id)}><Face p={p}/><span><Name as="span" bare p={p}/><small>{[years(p),weakWord(p)].filter(Boolean).join(' · ')}</small></span></button></Peek>
    {n?.go&&<button className="link" onClick={()=>follow(n)}>{t(n.go.path.endsWith('1')?'Follow her line upwards: {name}':'Follow his line upwards: {name}',{name:named(p)})}</button>}
  </div>}/>
}

// How many parents the chart of a family shows above each card, and how far out it goes then: further out there are only names too small to read, and "Hela trädet" is made for that.
// Signs in a chart that stand for people who are not drawn.
const NOBODY=new Set(['up','more','sibs','ring'])
const WAYS=['One line','Both parents'],EVERY='Everybody',LEAST=.34
const NONE=new Set(),nothing=()=>{}
// A phone starts with the immediate family. The count opens the rest.
export const PHONE_CARD={...SMALL,gap:10,compact:true}
// form.at = the place in the Solfjäder that is in the middle and lit when it opens from the focus view.
const deep=at=>at?.length>=SMALL.start?at.length+1:0
// The height of the controls that lie over the lower edge of the tree on a phone (.tree-foot.bar in styles.css). On a phone that lies down they stand in the corners and leave the middle free.
const FOOT=56
export const Tree=memo(function Tree({db:archive,lang,phone,side,chooseSide,form,setForm,focus,setFocus,openPerson,openRecord,edit,selected,family,setFamily,showTree,showFocus,chooseView,wayBack}) {
  // What was kept of this tree before a reload, or before the reader went to another view (route.js). found = the zoom, until it has been used.
  // trust = the filter of the reader. It rests while the tree is asked for somebody it would hide, and comes back afterwards.
  const [trust,setTrust]=useState(storedTrust),asks={focus,top:form.top,path:form.place?.path??form.at??form.via},level=reaches(archive,trust,asks)?trust:'all',db=trusted(archive,level)
  const several=useMemo(()=>repeats(db,focus),[db,focus]),spotKey=treeKey({shape:form.shape,top:form.top,focus,reader:db.reader}),kit=useState(()=>kept(spotKey)||{})[0],found=useRef(kit.view),where=useRef(spotKey);where.current=spotKey
  const ground=useRef(null),[wed,setWed]=useState(null)
  const box=useRef(null),world=useRef(null),inner=useRef(null),engine=useRef(null),held=useRef(null)
  const [size,setSize]=useState(null),[win,setWin]=useState(null)
  const lifted=useRef(0),finger=useRef(null),hadFamily=useRef(false)
  const shape=form.shape,[printing,setPrinting]=useState(false),[picked,setDepth]=useState(kit.picked||deep(form.at)),[menu,setMenu]=useState(''),[clicked,setClicked]=useState(null)
  const [turned,setTurned]=useState(()=>kit.opened?{opened:new Set(kit.opened),closed:new Set(kit.closed)}:{opened:NONE,closed:NONE})
  // all = the whole tree is on the screen. before = the number of generations to go back to. to = the person to go to in the next picture.
  const [all,setAll]=useState(!!kit.all),before=useRef(kit.before||0),to=useRef(null),aim=useRef(kit.view?null:form.at),[full,setFull]=useState(false),[options,setOptions]=useState(false)
  const closeOptions=()=>{setOptions(false);setMenu('')}
  const tree=lineage(db,focus),people=useMemo(()=>indexed(tree),[tree])
  // Another form was chosen in the title bar: nothing of the last one is drawn or aimed at.
  const [drawn,setDrawn]=useState(shape);if(drawn!==shape){setDrawn(shape);setWin(null);aim.current=null}
  const small=size?.[0]<720,m=small?(phone?PHONE_CARD:SMALL):phone?FLAT:LARGE
  const initialDepth=shape==='Pedigree'?phone&&small?3:m.first||m.start:m.start,depth=picked||(all?Infinity:initialDepth)
  const fan=shape==='Fan chart',down=shape==='Descendant tree'
  const line=useMemo(()=>down?chartOf(db,focus,side,form.top&&!find(db.people,form.top)?{}:form):null,[down,db,focus,side,form])
  // From far out the Antavla and the Solfjäder have a form of their own, made for the size of the screen. The Solfjäder has it as soon as there are more rings than can be read.
  // Everything opened: a single line is then drawn the same way as the families, with the brothers and sisters beside the line.
  const [spread,setSpread]=useState(!!kit.spread),join=line?.join,[ways,setWays]=useState([...WAYS,EVERY].includes(kit.ways)?kit.ways:WAYS[1]),every=ways===EVERY,chart1=useMemo(()=>join?line:down&&(spread||every)&&!line.from&&line.path!=null?{...line,focus,paths:[line.path]}:null,[line,join,down,spread,every,focus])
  // The parents above each card of a family: one line for each grandparent, both parents of those who married into it, or both parents of everybody ('Show all parents'), which a single line can have too.
  // base is the mode restored when folding parents. part is the selected family side.
  const base=useRef(kit.base||WAYS[1]),part=!down||line.path==null||line.from?null:join?join==='all'?'':join:(line.via||'').slice(0,2)
  const both=useMemo(()=>every&&chart1||join&&ways!==WAYS[0]?{all:every?Infinity:0,part:every?part:undefined,opened:turned.opened,closed:turned.closed}:null,[join,ways,every,chart1,part,turned])
  // The descendant tree starts at the earliest known couple; the other two start with a few generations.
  // With both parents shown a branch may go further back than the longest line. All of it is there with every branch open, or when somebody asked for a place that far out.
  const reachAll=both&&(both.all||picked>line.chain.length)?Math.max(line.chain.length,...tree.nodes.filter(n=>join==='all'||n.path.startsWith(part)||both.opened.has(upKey(''))||!join&&both.opened.size>0).map(n=>n.path.length+1)):0
  const longest=down?reachAll||line.chain.length:tree.depth,shownDepth=down?every?longest:Math.min(picked||longest,longest):Math.min(depth,Math.max(3,tree.depth))
  const isOpen=useCallback(k=>spread?!turned.closed.has(k):turned.opened.has(k),[spread,turned]),unfolded=useMemo(()=>spread?{opened:{has:k=>!turned.closed.has(k)},closed:turned.closed}:turned,[spread,turned])
  const overview=!!size&&(down?!!chart1&&all:all||fan&&shownDepth>m.start)
  // On the phone the key of the bars stands over the lower edge of the whole tree.
  // The controls lie over the lower edge as well, so what is fitted to the screen stops above them (foot).
  const foot=!phone?0:size?.[1]<330&&!overview?8:FOOT,low=(phone&&overview&&!chart1?size[0]>700?30:size[0]<380?86:68:0)+foot
  const plan=useMemo(()=>overview&&chart1?joinedWhole(db,chart1,shownDepth,[size[0],size[1]-low],isOpen):overview?wholeOf(db,people,focus,shownDepth,[size[0],size[1]-low],fan):fan?null:chart1?joined(db,chart1,shownDepth,small,isOpen,both):down?descent(db,line,shownDepth,unfolded,small?NARROW:WIDE):pedigree(db,people,shownDepth,turned.opened,turned.closed,m),[fan,down,db,line,people,shownDepth,turned,m,lang,overview,overview&&size,focus,chart1,isOpen,both,unfolded,low])
  // twin = somebody who stands in several places and is lit in all of them, {id, path}: path is the place that was tapped or stepped to.
  // mate = the husband or wife who is repeated with them; the couple is lit together.
  // way = one person who was asked for by 'Visa i trädet' under the sure generations: the way there is lit, and the rest steps back.
  const stays=l=>l&&(l.way?people.at.get(l.path)?.id===l.id:several.has(l.id))
  const [lamp,setTwin]=useState(()=>stays(kit.twin)?kit.twin:null),goal=useRef(null),twin=useMemo(()=>!stays(lamp)?null:lamp.way?lamp:{...lamp,mate:pairOf(db,lamp.id,focus)?.id},[lamp,several,people]),states=useMemo(()=>placeStatus(db,focus),[db,focus])
  const alight=useMemo(()=>twin&&(twin.way?[twin.path]:several.get(twin.id)),[twin,several]),along=useMemo(()=>twin?.way?new Set(Array.from({length:twin.path.length+1},(_,i)=>people.at.get(twin.path.slice(0,i)).id)):null,[twin,people])
  // With one side of the family chosen the tree stays whole, and the other sides step back.
  // path = the place, when it is known: somebody on the lit way may stand in other places too.
  // With countries chosen, everybody who was born somewhere else steps back in the same way.
  const [chosenLands,setLands]=useState(NONE),lands=useMemo(()=>landsOf(db,focus,side,id=>side==='all'||focus!==readerOf(db)||!!(sideOf(db,id)&MASKS[side])),[db,focus,side])
  const lit3=useMemo(()=>new Set([...chosenLands].filter(c=>lands.list.some(x=>x.code===c))),[chosenLands,lands]),apart=useCallback(id=>!!id&&lit3.size>0&&!fromOne(db,lit3,id,focus),[db,lit3,focus])
  const dimmed=useCallback((id,path)=>along?path==null?!along.has(id):!twin.path.startsWith(path):side!=='all'&&!(sideOf(db,id)&MASKS[side])||apart(id),[db,side,along,twin,apart])
  // The places in the half circle: the generations, and the branches opened one by one.
  const fanShown=useMemo(()=>fan&&!overview?fanPlaces(tree,shownDepth,turned.opened):NONE,[fan,overview,tree,shownDepth,turned])
  const rings=useMemo(()=>[...fanShown].reduce((n,p)=>Math.max(n,p.length),2),[fanShown])
  const bounds=fan&&!overview?fanBox(rings):plan.box
  const root=plan?.byPath.get('')
  // The line from the starting person to the person that is open.
  const marked=useMemo(()=>{
    // From each lit place down to the starting person, so that it can be seen where the lines meet.
    if(alight) return new Set(alight.flatMap(x=>Array.from({length:x.length+1},(_,i)=>x.slice(0,i))))
    if(!selected) return NONE
    const path=clicked?.id===selected?clicked.path:tree.nodes.find(n=>n.p.id===selected)?.path
    return path==null?NONE:new Set(Array.from({length:path.length+1},(_,i)=>path.slice(0,i)))
  },[selected,clicked,tree,alight])

  // The bars that can be seen: people whose name has no room. The key explains them as long as they are there.
  const [bars,setBars]=useState('')
  const live=useRef({}),anchor=side!=='all'&&!down&&!overview&&plan?.byPath.get(side)||root;Object.assign(live.current,{plan,size,foot,bounds,win,down,overview,fan,cuts:fan||overview?[]:cutsOf(m,down,small)})
  const fitting=()=>{const {size:[w,h],bounds:b,foot}=live.current;return live.current.overview?1:Math.min((w-(w<720?16:80))/(b.x1-b.x0),(h-foot-(live.current.down?16:28))/(b.y1-b.y0))}
  // Tells React only when the drawn part no longer covers the screen, not on every frame.
  const changed=useCallback((v,rest)=>{
    const {size,win,down,overview,cuts}=live.current,stretch=overview?live.current.fan?1.7:1.22:1.5
    if(!size) return
    if(rest) setBars(barsSeen(live.current,v))
    if(rest&&!found.current) keep(where.current,{view:{k:v.k,x:(size[0]/2-v.x)/v.k,y:(size[1]/2-v.y)/v.k}})
    // The dots of the ground go along, but stay as close to each other as they are: a layer of its own, moved and never drawn again.
    if(ground.current) ground.current.style.transform=`translate3d(${v.x%26}px,${v.y%26}px,0)`
    const [w,h]=size,x0=-v.x/v.k,y0=-v.y/v.k,x1=x0+w/v.k,y1=y0+h/v.k,step=stepAt(v.k,cuts,win?.step),far=!down&&!overview&&!live.current.fan&&step<2,over=down&&!overview&&!step
    if(over) world.current?.style.setProperty('--s',1/v.k)
    if(!(rest&&win&&(v.k>win.k*1.08||overview&&win.k!==v.k))&&win&&win.far===far&&win.over===over&&win.step===step&&x0>=win.x0&&y0>=win.y0&&x1<=win.x1&&y1<=win.y1&&v.k<win.k*stretch&&v.k>win.k/stretch) return
    const mx=(x1-x0)*.4,my=(y1-y0)*.4
    // The size and the choice of names follow the zoom in steps, with slack: a pinch of a few per cent, as when two fingers only move the tree, changes no name.
    const level=win&&Math.abs(Math.log(v.k/win.level))<.07?win.level:v.k
    setWin(live.current.win={level,x0:x0-mx,y0:y0-my,x1:x1+mx,y1:y1+my,k:v.k,far,over,step})
  },[])
  useLayoutEffect(()=>{
    const it=engine.current=panZoom(box.current,world.current,{changed,real:z=>{inner.current.style.zoom=z===1?'':z},
      limits:(x,y,v)=>live.current.overview?[.8,down?(live.current.plan.cell?Math.max(5,62/live.current.plan.across):5):Math.max(v.k,live.current.reach||0,enough(live.current.plan,(x-v.x)/v.k,(y-v.y)/v.k))]:[live.current.down?Math.min(.8,live.current.plan.ways?Math.max(LEAST,fitting()):fitting()):Math.min(.5,fitting()*.8),fan?Math.max(3,4/fitting()):2.2],
      // Some part of the tree always stays on the screen.
      keep:v=>{const {size:[w,h],bounds:b}=live.current,m=90
        v.x=Math.max(m-b.x1*v.k,Math.min(w-m-b.x0*v.k,v.x));const my=live.current.down&&!live.current.overview?Math.min(h*.6,(b.y1-b.y0)*v.k):m;v.y=Math.max(my-b.y1*v.k,Math.min(h-my-b.y0*v.k,v.y))}})
    const observer=new ResizeObserver(([e])=>setSize([e.contentRect.width,e.contentRect.height]))
    observer.observe(box.current)
    return ()=>{observer.disconnect();it.destroy()}
  },[shape])
  // The first view: readable, with the starting person at the left edge. The fan is fitted to the window.
  const across=(w,k)=>(plan.box.x1-plan.box.x0)*k<=w-8?w/2-(plan.box.x0+plan.box.x1)/2*k:w/2-plan.spine*k
  function home(soft) {
    if(!live.current.size) return
    const [w,high]=live.current.size,h=high-foot,b=!overview&&plan?.near||live.current.bounds,small=w<720,f=fitting()
    const go=to.current;to.current=null
    if(go!=null&&!overview&&!fan&&!down&&plan.byPath.get(go)) {centre(plan.byPath.get(go),false);return}
    if(go!=null&&chart1&&!overview&&plan.byPath.get(go)) {const n=plan.byPath.get(go),k=small?.95:1;engine.current.set({k,x:w/2-n.cx*k,y:h*.4-n.cy*k},false);return}
    // Opened from the focus view: that person in the middle, until the reader asks for something else.
    if(fan&&aim.current!=null) {
      const at=aim.current,n=overview?plan.byPath.get(at):fanSpot(at)
      const k=overview?Math.max(1,Math.min(60,Math.max(58/n.size,16/n.room))):Math.min(1,Math.max(.8,f))
      if(n){engine.current.set({k,x:w/2-n.x*k,y:high/2-n.y*k},false);return}
    }
    if(all||overview){fitAll(soft&&!!win);return}
    if(fan){engine.current.set({k:Math.min(1.5,f),x:w/2,y:h/2-(b.y0+b.y1)/2*Math.min(1.5,f)},soft);return}
    if(down) {
      // The nearest generations at the bottom of the screen, as large as the width allows. The line above is reached by dragging down.
      // On a phone the parents of the starting person are whole when that takes no more than a slightly smaller chart.
      const crown=phone&&small&&chart1?Math.min(...['0','1'].map(x=>plan.byPath.get(x)).filter(Boolean).map(n=>Math.min(n.y0??Infinity,n.cy-n.r))):Infinity,floor=small?plan.ways?.8:.74:chart1?.76:.8,room=(h-22)/(b.y1-crown)
      const width=(b.x1-b.x0),low=room<floor&&room>=.66?room:floor,most=Math.max(low,Math.min(1,(w-12)/width,chart1&&plan.seen!=null?(h-10)/(b.y1-plan.seen):1))
      let k=most,y=(b.y1-b.y0)*k>h-12?h-6-b.y1*k:h/2-(b.y0+b.y1)/2*k
      if((b.y1-b.y0)*k>h-12) {
        // The upper edge should fall between the names and not through them: up to 154 pixels higher on tall phones, or a little smaller. The first place where nobody is cut is taken, otherwise the one that cuts the fewest; somebody on the line counts as four.
        const rows=plan.items.flatMap(n=>n.kind==='one'?[[n.cy-n.r,n.cy+n.r,4],[n.ty,n.y1,4]]:[[n.y0,n.y1,1]])
        let least=Infinity
        for(const limit of phone&&h>620?[60,154]:[60]) for(const f of [1,.97,.94,.91,.88]) for(let up=0;up<=limit&&least;up+=2) {
          const z=Math.max(low,most*f),v=h-6-b.y1*z-up,n=rows.reduce((n,[a,b,cost])=>a*z+v<20&&b*z+v>(phone?-3:6)?n+cost:n,0)
          // Room that is left empty under the chart costs something too.
          const cost=n+(phone?Math.max(0,up-60)/50:0)
          if(cost<least&&(b.y1-b.y0)*z>h-12){least=cost;k=z;y=v}
        }
      }
      const x=across(w,k)
      engine.current.set({k,x,y},soft)
      return
    }
    if(m.up) {
      // The starting person at the bottom, the parents above. All of it when it fits, otherwise as much of the nearest generations as can be read.
      const tall=b.y1-b.y0,wide=b.x1-b.x0,k=Math.max(.74,Math.min(1,(h-20)/tall,(w-40)/wide)),mid=anchor.x+m.card/2
      const y=tall*k<h-8?h/2-(b.y0+b.y1)/2*k:anchor===root?h-10-b.y1*k:Math.min(h*.72-anchor.y*k,Math.max(h-10-b.y1*k,h*.62-anchor.y*k))
      engine.current.set({k,x:wide*k<w-8?w/2-(b.x0+b.x1)/2*k:w/2-mid*k,y},soft)
      return
    }
    const father=small&&anchor===root&&plan.byPath.get('0'),mother=father&&plan.byPath.get('1')
    // On a phone both parents should be seen in the first view.
    // All of the nearest generations when they can still be read, otherwise both parents.
    const whole=phone&&small?(h-6)/(b.y1-b.y0):1,k=Math.max(small?.84:.8,Math.min(1,small?(w-12)/(b.x1-b.x0+(plan.near?70:0)):f,whole>=.84?whole:1,mother?h/(mother.y1-father.y0+8):1)),wide=(b.x1-b.x0)*k
    // The whole height when it fits, otherwise the starting person (or the chosen side of the family) in the middle.
    const middle=(b.y1-b.y0)*k<h-(phone?4:16)?(b.y0+b.y1)/2:mother&&(mother.y1-father.y0)*k<h+90?(father.y0+mother.y1)/2:anchor.y
    engine.current.set({k,x:wide<w-8?(w-wide)/2-b.x0*k:small?6:40,y:h/2-middle*k},soft)
  }
  function fitAll(soft) {
    const {size:[w,h],bounds:b}=live.current,k=overview?1:Math.min(fan?1.5:1,fitting())
    engine.current.set({k,x:w/2-(b.x0+b.x1)/2*k,y:(h-low)/2-(b.y0+b.y1)/2*k},soft)
  }
  function centre(n,soft) {
    const [w,high]=live.current.size,h=high-foot,k=w<720?.95:1
    engine.current.set({k,x:m.up?w/2-(n.x+m.card/2)*k:Math.min(w*.3,w/2-(n.x+m.card/2)*k),y:h/2-n.y*k},soft)
  }
  // The four ways to move: the whole tree, back to the starting person, one generation more or fewer.
  function showAll() {
    setMenu('');setFamily(null);aim.current=null
    if(all) return leave()
    before.current=picked;if(!chart1) setTurned({opened:NONE,closed:NONE});setDepth(0);setAll(true)
  }
  function leave(path) {
    setAll(false);to.current=path??null
    // Someone further back than the usual generations needs them all open.
    setDepth(path!=null&&path.length>=(before.current||initialDepth)?longest:before.current)
  }
  function toRoot() {
    setMenu('');setFamily(null);aim.current=null
    if(focus!==readerOf(db)){setAll(false);setFocus(readerOf(db));if(down) setForm({shape,top:null});return}
    if(down&&line.path==null){setAll(false);setForm({shape,top:null});return}
    if(all){leave();return}
    if(overview&&plan.near) {
      const {size:[w,high]}=live.current,h=high-foot,b=plan.near,k=Math.min((w-14)/(b.x1-b.x0),(h-24)/(b.y1-b.y0))
      engine.current.set({k,x:w/2,y:h/2-(b.y0+b.y1)/2*k},true)
    } else home(true)
  }
  function setGenerations(d){aim.current=null;if(!chart1) setTurned({opened:NONE,closed:NONE});before.current=d;setDepth(d)}
  useEffect(()=>{if(engine.current) setBars(barsSeen(live.current,engine.current.view))},[plan,win,size])
  const wide=size?.[0],high=size?.[1],placed=useRef('')
  const spot=()=>{const {x,y,k}=engine.current.view;return [x,y,k].join()}
  // Its zoom, with the same place in the middle of the screen. The screen may be a little higher or lower than it was.
  const again=()=>{const v=found.current,[w,h]=size;found.current=null;engine.current.set({k:v.k,x:w/2-v.x*v.k,y:h/2-v.y*v.k},false);placed.current=''}
  useLayoutEffect(()=>{if(found.current&&size) again(); else if(!held.current?.stay) {home(false);placed.current=spot()}},[wide>0,small,shape,shownDepth,focus,line?.path,line?.from,join,all,all&&spread,ways,level])
  // Another side of the family: the view glides to it.
  const sided=useRef(side)
  useLayoutEffect(()=>{if(sided.current===side) return;sided.current=side;if(!fan&&!down&&!overview&&size){home(true);placed.current=spot()}},[side])
  // When the room changes (a row appears above the tree, the phone is turned) and the reader has not moved the tree, it is placed again.
  useLayoutEffect(()=>{if(!size) return;if(placed.current===spot()){home(false);placed.current=spot()} else changed(engine.current.view)},[wide,high])
  useLater(()=>{setFamily(null);setWed(null)},[focus,shape,db,join])
  useLater(()=>setTwin(t=>stays(t)&&shape!=='Focus'?t:null),[several])
  useLater(()=>{setDepth(deep(form.at));before.current=0;setTurned({opened:NONE,closed:NONE})},[focus,shape])
  // form.seek: somebody asked to be shown in the tree, also when that person already is the first one in it.
  useLater(()=>setAll(false),[focus,form.seek])
  useEffect(()=>{
    const {shape:_,top,seek,place:__,...more}=form
    keep(spotKey,{twin:lamp,picked,all,spread,ways,base:base.current,before:before.current,opened:[...turned.opened],closed:[...turned.closed],form:more,focus,box:family})
  },[spotKey,picked,all,spread,ways,turned,form,family,lamp])
  // ---- The places of one person. Where a place is in the open chart, and what must be opened for it to be there.
  function spotOf(path) {
    if(!plan) return fan&&fanShown.has(path)?{path}:null
    if(down&&!chart1) return plan.items.find(n=>n.place===path)||null
    const n=plan.byPath.get(path);return n?.p?n:null
  }
  // way = far enough in that the name is written, with room to spare.
  function moveTo(path,soft,way) {
    const n=spotOf(path),{size:[w,h]}=live.current,v=engine.current.view,high=h*(family?.2:.4)
    if(!n) return
    if(fan&&!overview) {const at=fanSpot(path),k=Math.max(.8,v.k);engine.current.set({k,x:w/2-at.x*k,y:high-at.y*k},soft);return}
    if(overview&&chart1) {let k=Math.max(1,v.k);while(k<5&&!readable(plan,n,k)) k=Math.min(5,k*1.25);engine.current.set({k,x:w/2-n.x*k,y:high-n.y*k},soft);return}
    if(overview) {let k=Math.max(1,Math.min(60,fan?Math.max(58/n.size,16/n.room):Math.max(44/n.size,14/n.room)));if(way) {while(k<400&&!((label(n,k,fan)?.type||0)>=(fan?16.5:11)&&(fan||n.room*k>=26))) k*=1.12;live.current.reach=k}engine.current.set({k,x:w*(fan?.5:.35)-n.x*k,y:high-n.y*k},soft);return}
    const k=Math.max(v.k,small?.8:.76),x=down?n.cx:n.x+m.card/2,y=down?n.cy:n.y
    engine.current.set({k,x:w/2-x*k,y:high-y*k},soft)
  }
  function goPlace(id,path,way,again) {
    setTwin({id,path,way});setWed(null);setMenu('');aim.current=null
    if(spotOf(path)) return moveTo(path,true,way)
    goal.current={id,path,way,again}
    const open=keys=>setTurned(({opened,closed})=>({opened:new Set([...opened,...keys]),closed:new Set([...closed].filter(k=>!keys.includes(k)))}))
    const below=Array.from({length:path.length},(_,i)=>path.slice(0,i)),deep=()=>path.length>=shownDepth&&setDepth(path.length+1)
    if(fan||overview&&!down) {deep();return}
    if(!down) {open(below);return}
    // The picture of the whole family has only its lines: the cards have the rest.
    if(overview) setAll(false)
    if(join||both) {
      if(!both) setWays(WAYS[1])
      open(below.slice(0,-1).map(upKey));deep();return
    }
    // One line at a time: the line through that place.
    setDepth(0)
    if(focus===readerOf(db)) chooseSide(path.length>1?path.slice(0,2):path+'0')
    setForm({shape:'Descendant tree',via:path,top:null})
  }
  // The place is there in a later drawing, after what else follows from the change.
  useEffect(()=>{
    const g=goal.current;if(!g||!size) return
    if(spotOf(g.path)){goal.current=null;moveTo(g.path,false,g.way)}
    // When the side of the family changed at the same time, what was opened has been folded again: it is asked for once more.
    else if(!g.again) goPlace(g.id,g.path,g.way,true)
  })
  const asked=useRef(null)
  useEffect(()=>{if(form.place&&size&&asked.current!==form.place){asked.current=form.place;found.current=null;goPlace(form.place.id,form.place.path,form.place.way)}},[form.place,size])
  const mark=useCallback((id,path)=>setTwin(t=>t?.id===id&&t.path===path?null:{id,path}),[])
  const touched=(id,path)=>!twin?.way&&setTwin(several.has(id)?{id,path:several.get(id).includes(path)?path:several.get(id)[0]}:null)
  // Full screen: the title, the tabs and the line above the tree step aside. Escape brings them back.
  useEffect(()=>{
    if(!full) return
    const c=document.documentElement.classList,key=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')) setFull(false)}
    c.add('tree-full');window.addEventListener('keydown',key)
    return ()=>{c.remove('tree-full');window.removeEventListener('keydown',key)}
  },[full])
  useEffect(()=>{if(!phone)closeOptions()},[phone])
  useLater(()=>{setTurned({opened:NONE,closed:NONE})},[line?.path,line?.from,join])
  useEffect(()=>{
    const before=()=>flushSync(()=>setPrinting(true)),after=()=>setPrinting(false)
    window.addEventListener('beforeprint',before);window.addEventListener('afterprint',after)
    return ()=>{window.removeEventListener('beforeprint',before);window.removeEventListener('afterprint',after)}
  },[])
  // After a branch is opened or closed the card stays where the finger is; then the view glides so that the new column can be seen.
  useLayoutEffect(()=>{
    const old=held.current;held.current=null
    if(!old||!plan||overview) return
    const v=engine.current.view,[w,h]=live.current.size
    if(down) {
      // The person beside the tapped sign stays where they are.
      const now=old.path!=null&&plan.join&&plan.byPath.get(old.path)||plan.mainRow.get(old.id)||plan.items.find(n=>n.cx!=null&&n.p?.id===old.id)
      if(now) engine.current.set({x:v.x+(old.cx-now.cx)*v.k,y:v.y+(old.cy-now.cy)*v.k})
      // Parents that were opened glide into the screen together with the card below them, as far as there is room.
      if(now&&old.shows) {
        // When his and hers stand too far apart for one screen, those straight above the card are shown.
        const both=old.shows.flatMap(q=>['0','1'].map(b=>plan.byPath.get(q+b))).filter(Boolean),wide=Math.max(...both.map(n=>n.cx))-Math.min(...both.map(n=>n.cx))+150,list=wide*v.k>w-20?both.filter(n=>n.path.startsWith(both[0].path.slice(0,-1))):both,from=Math.min(...list.map(n=>n.cx))-75,to=Math.max(...list.map(n=>n.cx))+75,c=Math.min(...list.map(n=>n.y0))
        const near=(Math.max(to,now.cx+75)-Math.min(from,now.cx-75))*v.k<w-20,a=near?Math.min(from,now.cx-75):from,b=near?Math.max(to,now.cx+75):to
        if(list.length) requestAnimationFrame(()=>{
          const v=engine.current?.view;if(!v) return
          const right=Math.max(0,b*v.k+v.x-w+10),x=v.x-right,left=Math.max(0,10-a*v.k-x);engine.current.set({x:(b-a)*v.k>w-20?w/2-(a+b)/2*v.k:x+left,y:Math.max(v.y,Math.min(h-90-now.cy*v.k,36-c*v.k))},true)
        })
      }
      // After a change of line the next couple up should be seen as well.
      if(now&&old.climb) requestAnimationFrame(()=>engine.current?.set({x:across(w,v.k),y:Math.max(v.y,Math.min(h*.62-now.cy*v.k,14-plan.box.y0*v.k))},true))
      return
    }
    const now=plan.byPath.get(old.path)
    if(!now) return
    engine.current.set({x:v.x+(old.x-now.x)*v.k,y:v.y+(old.y-now.y)*v.k})
    if(m.up) {
      const high=plan.byPath.get(old.path+'0')||plan.byPath.get(old.path+'1'),over=high?(high.y0)*v.k+v.y-12:0
      if(old.opening&&over<0) requestAnimationFrame(()=>engine.current?.set({y:Math.min(h-20-now.y1*v.k,v.y-over)},true))
      return
    }
    const over=(now.x+m.column+m.card)*v.k+v.x+24-w
    if(old.opening&&over>0) requestAnimationFrame(()=>engine.current?.set({x:Math.max(12-now.x*v.k,v.x-over)},true))
  },[plan])
  const toggle=useCallback((n,opening)=>{
    held.current={...n,opening}
    setTurned(({opened,closed})=>{
      opened=new Set(opened);closed=new Set(closed)
      if(opening) for(const path of [n.path,n.path+'0',n.path+'1']){opened.add(path);closed.delete(path)}
      else {for(const path of opened) if(path.startsWith(n.path)) opened.delete(path);closed.add(n.path)}
      return {opened,closed}
    })
  },[])
  // The half circle: the parents of one person, opened or folded from the outer edge. The view glides, or goes a little further out, when they would stand outside the screen.
  const unfold=useCallback((path,opening)=>{
    setTurned(({opened,closed})=>{
      opened=new Set(opened)
      if(opening) opened.add(path); else for(const x of opened) if(x.startsWith(path)) opened.delete(x)
      return {opened,closed}
    })
    if(!opening) return
    const v=engine.current.view,[w,h]=live.current.size,spots=[path,path+'0',path+'1'].map(fanSpot),room=80
    const x0=Math.min(...spots.map(s=>s.x))-room,x1=Math.max(...spots.map(s=>s.x))+room,y0=Math.min(...spots.map(s=>s.y))-room,y1=Math.max(...spots.map(s=>s.y))+room
    const k=Math.min(v.k,(w-16)/(x1-x0),(h-16)/(y1-y0)),mx=w/2-(w/2-v.x)*k/v.k,my=h/2-(h/2-v.y)*k/v.k
    const x=Math.min(Math.max(mx,8-x0*k),w-8-x1*k),y=Math.min(Math.max(my,8-y0*k),h-8-y1*k)
    if(k!==v.k||Math.abs(x-v.x)>1||Math.abs(y-v.y)>1) requestAnimationFrame(()=>requestAnimationFrame(()=>engine.current?.set({k,x,y},true)))
  },[])
  const latest=useRef(null);latest.current=plan
  // Between the nearest generations and the branch further out, and back.
  const jump=useCallback((path,out)=>{
    const {byPath}=latest.current,n=out?byPath.get(path+'0')||byPath.get(path+'1'):byPath.get(path.slice(0,-1)),v=engine.current.view,[w,h]=live.current.size
    if(!n) return
    if(latest.current.m.up) {
      const W=latest.current.m.card,mate=out&&byPath.get(path+'1'),x=w/2-(mate?(n.x+mate.x+W)/2:n.x+W/2)*v.k,y=out?h-24-n.y1*v.k:h*.4-n.y*v.k
      engine.current.set({x,y},Math.abs(x-v.x)<w*1.5);return
    }
    const y=h/2-n.y*v.k,x=out?Math.min(w*.16,44*v.k+8)-n.x*v.k:w-10-(n.x+n.x1-n.x0+46)*v.k
    engine.current.set({x,y},Math.abs(y-v.y)<h*1.5)
  },[])
  // The descendant tree: +7 syskon, +2 barn and the sign that folds them again.
  const branch=useCallback((n,opening)=>{
    // With both parents shown the same person may stand in several branches, so there the place in the chart is what counts.
    const plan=latest.current,path=plan.join?n.of.split('|')[1]:null,near=plan.byPath.get(path)||plan.items.find(x=>x.cx!=null&&x.p?.id===n.p.id)
    held.current=near&&{id:n.p.id,path,cx:near.cx,cy:near.cy}
    setTurned(({opened,closed})=>{
      opened=new Set(opened);closed=new Set(closed)
      if(opening){opened.add(n.of);closed.delete(n.of)}else{for(const path of opened) if(path.startsWith(n.of)) opened.delete(path);closed.add(n.of)}
      return {opened,closed}
    })
  },[])
  // The parents above one card, shown or hidden. n.hold = the one in the card who stays under the finger, n.owned = those whose parents they are.
  const lift=useCallback((n,opening)=>{
    if(n.kind!=='up') return branch(n,opening)
    const near=latest.current.byPath.get(n.hold)
    held.current=near&&{id:near.p.id,path:n.hold,cx:near.cx,cy:near.cy,shows:opening?n.owned:null}
    setTurned(({opened,closed})=>{
      opened=new Set(opened);closed=new Set(closed)
      if(opening){opened.add(n.of);closed.delete(n.of)}
      else {opened.delete(n.of);closed.add(n.of);for(const k of opened) if(n.owned.some(q=>k.startsWith(upKey(q)))) opened.delete(k)}
      return {opened,closed}
    })
  },[branch])
  function chooseWays(x) {setTurned(({opened,closed})=>{const rest=s=>new Set([...s].filter(k=>!k.startsWith(upKey(''))));return {opened:rest(opened),closed:rest(closed)}});setWays(x);closeOptions()}
  // Both parents of everybody, and back to what it was. The one on the lines who is nearest to the middle of the screen stays there, below the line above the tree, which grows by a row; with nobody of them on the screen the chart is placed anew.
  function hold(among) {
    const {plan,size:[w,h]}=live.current,v=engine.current.view,far=n=>Math.hypot(n.cx*v.k+v.x-w/2,n.cy*v.k+v.y-h/2),list=overview||!plan?[]:plan.items.filter(n=>n.line&&n.cx!=null&&among(n)),near=list.length&&list.reduce((a,b)=>far(b)<far(a)?b:a),x=near&&near.cx*v.k+v.x,y=near&&near.cy*v.k+v.y
    held.current=near&&x>0&&x<w&&y>0&&y<h?{id:near.p.id,path:plan.join?near.path:null,cx:near.cx,cy:near.cy,stay:true}:null
  }
  const upwards=n=>!plan?.join||line.path?.startsWith(n.path)||line.paths?.some(l=>l.startsWith(n.path))
  function everyParent() {
    // The overview has only the lines, so the option leads back to the cards.
    if(overview) setAll(false)
    if(overview&&every){closeOptions();return}
    hold(upwards);if(!every) base.current=ways
    chooseWays(every?base.current:EVERY)
  }
  // Everything at once, and folded again. What is in the middle of the screen stays there.
  function spreadAll() {
    setMenu('')
    const {plan,size:[w,h]}=live.current,v=engine.current.view,far=n=>Math.hypot(n.cx*v.k+v.x-w/2,n.cy*v.k+v.y-h/2),list=overview?[]:plan.items.filter(n=>n.line&&n.cx!=null),near=list.length&&list.reduce((a,b)=>far(b)<far(a)?b:a)
    held.current=near?{id:near.p.id,path:plan.join?near.path:null,cx:near.cx,cy:near.cy}:null
    const rest=s=>new Set([...s].filter(k=>k.startsWith(upKey(''))));setTurned({opened:rest(turned.opened),closed:rest(turned.closed)});setSpread(!spread)
  }
  const follow=useCallback(n=>{
    held.current={id:n.p.id,cx:n.cx,cy:n.cy,climb:true}
    setDepth(0);setAll(false)
    // The side control follows along, so that it never says something else than the chart.
    const via=n.go.path
    if(focus===readerOf(db)) chooseSide(via.length>1?via.slice(0,2):via+'0')
    setForm({shape:'Descendant tree',via,top:null})
  },[focus,db,chooseSide])
  const act=useCallback(n=>{
    if(!n.p) return edit({type:'people',link:{side:n.side,child:n.child}})
    setClicked({id:n.p.id,path:n.path});touched(n.p.id,n.place??n.path);openPerson(n.p.id)
  },[openPerson,edit,several,twin?.way])
  const more=useCallback((id,path)=>{setMenu('');setWed(null);touched(id,path);setFamily({id,path})},[several,twin?.way])
  const wedding=useCallback(id=>{setMenu('');setFamily(null);setWed(id)},[])
  // In the fan there is no room for counts, so a tap on somebody opens the small panel with the people beside them.
  const tap=useCallback(n=>n.p?more(n.p.id,n.path):act(n),[more,act])
  // In the whole tree a tap on a name opens the small panel too, and the tree stays as it is. Brothers and sisters have no path of their own.
  const pick=n=>more(n.p.id,n.to||n.path.includes('~')?undefined:n.path)
  // Too far out to read: a tap goes closer to that place.
  // A click comes without its decimals, and a bar can be one pixel high: the place where the button went down is the exact one, the same as the name beside the mouse was found by.
  const wentDown=useRef(null)
  function closer(e) {
    if(e.target===box.current){setFamily(null);setWed(null)}
    if(!win||!(win.far&&!fan||overview||down&&win.over)) return
    const r=box.current.getBoundingClientRect(),v=engine.current.view,k=.9
    const at=wentDown.current,[cx,cy]=at&&Math.hypot(at[0]-e.clientX,at[1]-e.clientY)<1.5?at:[e.clientX,e.clientY],x=(cx-r.left-v.x)/v.k,y=(cy-r.top-v.y)/v.k,bar=barAt(live.current,x,y,v.k,phone?7:0)
    // Somebody who is only a bar opens the small panel, as a name does.
    if(bar){pick(bar);return}
    if(overview&&chart1) {
      // A tap on somebody whose name can be read opens the small panel. Anywhere else it goes closer to that place.
      const far=n=>Math.hypot(n.x-x,(n.y+(n.at||0)*7/v.k-y)*(n.to?1:1.6)),near=[...plan.items,...plan.dots].reduce((a,b)=>far(b)<far(a)?b:a)
      if(far(near)*v.k<56&&readable(plan,near,v.k)){pick(near);return}
      const next=Math.min(plan.cell?Math.max(5,62/plan.across):5,v.k*2.2)
      engine.current.set({k:next,x:r.width/2-x*next,y:r.height/2-y*next},true);return
    }
    if(overview) {
      // A tap on a name opens the small panel. Beside everybody it goes closer.
      const n=hit(plan,x,y),named=n&&label(n,v.k,fan)
      if(n&&named){pick(n);return}
      const near=Math.min(60,Math.max(v.k*2.6,n?Math.min(v.k*12,fan?Math.max(58/n.size,16/n.room):Math.max(40/n.size,13/n.room)):0))
      engine.current.set({k:near,x:r.width*(fan?.5:.35)-(n&&!fan?n.x:x)*near,y:r.height/2-(n&&!fan?n.y:y)*near},true)
      return
    }
    if(down) {
      const far=n=>Math.hypot(n.cx-x,n.cy-y),near=plan.items.filter(n=>n.cx!=null&&n.p).reduce((a,b)=>far(b)<far(a)?b:a)
      engine.current.set({k:.95,x:r.width/2-near.cx*.95,y:r.height*.42-near.cy*.95},true)
      return
    }
    // The person nearest to the tap comes to the middle.
    const card=plan.m.card,far=n=>Math.hypot(n.x+card/2-x,n.y-y),near=plan.items.filter(n=>n.p).reduce((a,b)=>far(b)<far(a)?b:a)
    engine.current.set({k,x:r.width/2-(near.x+card/2)*k,y:r.height/2-near.y*k},true)
  }
  function keyboard(e) {
    if(e.target!==box.current) return
    const step={ArrowLeft:[80,0],ArrowRight:[-80,0],ArrowUp:[0,80],ArrowDown:[0,-80]}[e.key]
    if(step){e.preventDefault();const v=engine.current.view;engine.current.set({x:v.x+step[0],y:v.y+step[1]},true)}
    else if(e.key==='+'||e.key==='-') engine.current.zoomBy(e.key==='+'?1.3:1/1.3)
  }
  function focused(e) {
    if(!e.target.matches(':focus-visible')||e.target===box.current) return
    const a=box.current.getBoundingClientRect(),b=e.target.getBoundingClientRect(),v=engine.current.view
    const dx=b.left<a.left+10?a.left+40-b.left:b.right>a.right-10?a.right-40-b.right:0,dy=b.top<a.top+10?a.top+60-b.top:b.bottom>a.bottom-10?a.bottom-90-b.bottom:0
    if(dx||dy) engine.current.set({x:v.x+dx,y:v.y+dy},true)
  }
  const chart=win=>overview&&chart1?<JoinedWhole {...{apart,plan,win,lang,several,states,twin}} act={pick} selected={selected||family?.id}/>:chart1?<Joined from={focus} {...{apart,db,plan,win,selected,lang,several,states,twin,mark,follow,more,openPerson,wedding}} toggle={lift} act={win.over?nothing:act}/>:down?<Descent from={focus} {...{apart,db,plan,win,selected,lang,several,states,twin,mark,follow,wedding}} act={win.over?nothing:act} toggle={branch}/>:<Pedigree from={focus} {...{db,plan,win,marked,dimmed,lang,several,states,twin,mark,toggle,jump,openPerson,more,wedding}} act={win.far?nothing:act}/>
  // On paper nothing is faded, and the descendant tree uses the narrow layout, so that a wide family fits on one page.
  const paper=printing&&!fan&&plan&&(chart1?joined(db,chart1,shownDepth,!!both,isOpen,both):down?descent(db,line,shownDepth,unfolded,{...NARROW,stack:false,room:2400}):fan?null:pedigree(db,people,shownDepth,turned.opened,turned.closed,{...m,start:99,near:99})),nobody=()=>false
  const inked=win=>chart1?<Joined from={focus} {...{db,win,lang,several,states,mark,act,follow,more,openPerson}} toggle={branch} plan={paper}/>:down?<Descent from={focus} {...{db,win,lang,several,states,mark,act,follow}} plan={paper} toggle={branch}/>:<Pedigree from={focus} {...{db,plan,win,lang,several,states,mark,act,toggle,jump,openPerson,more}} marked={NONE} dimmed={nobody}/>
  // How far back it goes, for the line above the tree.
  const oldest=useMemo(()=>tree.nodes.reduce((a,{p})=>{const y=year(p.birth);return y&&(!a||y<year(a.birth))?p:a},null),[tree])
  const me=callName(find(db.people,focus)),start=down?plan.first:oldest,visible=down?plan.shown:fan||overview?Math.min(shownDepth,tree.depth):plan.people
  const since=join?line.paths.length>2?t('{list} and {last}##names',(n=>({list:n.slice(0,-1).join(', '),last:n.at(-1)}))([...new Set(familyNames(db,focus,line.paths))])):origin(plan):down?line.path!=null&&shortName(plan.first):oldest&&t('{year}s',{year:year(oldest.birth).slice(0,3)+'0'})
  const title=down&&(join?line.title:lineTitle(db,focus,line))
  // What the chart with brothers and sisters shows is seldom everybody: how many of the ancestors are in it, and how many lines when it is only lines. The count is of people in the drawing, and of the side that was chosen.
  const above=part==null?null:everybody(db,part,focus)
  const shown=useMemo(()=>above&&plan?new Set(plan.items.filter(n=>n.p&&!NOBODY.has(n.kind)&&above.has(n.p.id)).map(n=>n.p.id)).size:0,[plan,above]),lines=!overview&&both?0:join?line.paths.length:1
  // Everybody is in the form Förfäder, with all generations. back = what was open here, to come back to. The form the reader has chosen for the next visit stays.
  const showEverybody=()=>{const {back:_,...own}=form;aim.current=null;setMenu('');setFamily(null);setWin(null);setDepth(0);before.current=0;setAll(true);setForm({shape:'Pedigree',top:null,back:{form:own,all}})}
  const goBack=()=>{aim.current=null;setMenu('');setFamily(null);setWin(null);setAll(form.back.all);setForm(form.back.form)}
  const num=n=>n.toLocaleString(lang==='sv'?'sv-SE':'en-GB'),whole=everybody(db,'',focus).size
  const says=above?shown>0&&<div className="shown-line"><p role="status">{shown>=above.size?t('All {n} ancestors',{n:num(shown)}):t(lines?lines===1?'{n} line, {shown} of {all} ancestors':'{n} lines, {shown} of {all} ancestors':'{shown} of {all} ancestors',{n:lines,shown:num(shown),all:num(above.size)})}</p>{shown<above.size&&<button className="link to-all" aria-label={t('Show all {n} ancestors',{n:num(above.size)})} onClick={showEverybody}>{t('Show all##ancestors')}</button>}
</div>
    :form.back&&shape==='Pedigree'&&<div className="shown-line"><p role="status">{all?t('All {n} ancestors',{n:num(whole)}):''}</p><button className="link to-lines" onClick={goBack}><ArrowBendUpLeft aria-hidden="true"/>{t('Back to the lines')}</button></div>
  const depths=[3,4,5,6,8,10,12,15].filter(d=>d<longest),least=down?1:fan?3:2
  const changeDepth=n=>{setGenerations(n);closeOptions()}
  // On a phone the panel of a person is a sheet over the lower half. Somebody who was tapped there is lifted into sight above it: the whole picture is moved, not the tree in it, so that everything is where it was when the sheet is closed.
  useLayoutEffect(()=>{
    const e=box.current,sheet=phone&&family&&e.parentElement.querySelector('.pop.beside'),last=lifted.current;hadFamily.current=!!family
    if(!sheet) {lifted.current=0;e.style.translate='';return}
    const p=finger.current;if(!p||Date.now()-p.at>1500) return
    const r=e.parentElement.getBoundingClientRect(),spot=p.y+last,edge=r.bottom-sheet.offsetHeight-56,lift=Math.round(Math.max(0,Math.min(spot-edge,spot-r.top-90)))
    lifted.current=lift;e.style.translate=lift?`0 ${-lift}px`:''
  },[family,phone])
  // An open menu stays between the title of the chart and the edge of the window. What does not fit is reached by scrolling inside it. On the phone the menus are part of the sheet.
  useLayoutEffect(()=>{
    const e=!phone&&menu&&document.querySelector('.canvas .pop-anchor>.pop');if(!e) return
    e.style.maxHeight=e.style.translate='';e.style.overflow='auto'
    const bar=Math.max(0,...[...document.querySelectorAll('.top,.canvas>.line-head')].map(x=>x.getBoundingClientRect().bottom)),r=e.getBoundingClientRect(),up=e.classList.contains('up')
    e.style.maxHeight=Math.max(120,up?r.bottom-bar-8:innerHeight-r.top-8)+'px'
    const x=Math.max(8-r.left,0)||Math.min(innerWidth-8-r.right,0);if(x) e.style.translate=x+'px 0'
  },[menu,phone,size,plan])
  const generations=(!every||overview)&&longest>1&&(phone?<Generations least={least} most={longest} value={Math.max(least,Math.min(longest,down&&!overview?Math.min(shownDepth,visible):shownDepth))} seen={visible} set={setGenerations}/>:<div className="pop-anchor gens">
    <button className="round" aria-label={t('Fewer generations')} disabled={shownDepth<=least} onClick={()=>setGenerations((down&&!overview?Math.min(shownDepth,visible):shownDepth)-1)}><Minus/></button>
    <button className="quiet" aria-expanded={menu==='gens'} aria-label={t('Generations: {n} of {all}',{n:visible,all:longest})} onClick={()=>setMenu(menu==='gens'?'':'gens')}>{t('Generations: {n} of {all}',{n:visible,all:longest})}<CaretDown/></button>
    <button className="round" aria-label={t('More generations')} disabled={shownDepth>=longest} onClick={()=>setGenerations(shownDepth+1)}><Plus/></button>
    {menu==='gens'&&<div className="pop right"><div className="depths">{[...depths,longest].map(d=><button key={d} aria-pressed={shownDepth===d} onClick={()=>{changeDepth(d)}}>{d===longest?t('All {n}',{n:d}):d}</button>)}</div></div>}</div>)
  // The two options stand together: the brothers and sisters of everybody on the lines, and both parents of everybody.
  const pressed=every&&!overview,parents=down&&part!=null&&<button className={'quiet open-all all-parents'+(pressed?' chosen':'')} aria-pressed={pressed} onClick={everyParent}>{t(pressed?'Fold parents':'Show all parents')}</button>
  const openAll=down&&<button className={'quiet open-all'+(spread?' chosen':'')} aria-pressed={spread} onClick={()=>{spreadAll();closeOptions()}}>{t(spread?'Fold siblings':'Show all siblings')}</button>
  const legend=<div className={'pop-anchor'+(bars&&!phone?' with-bars':'')}>
    <button className="legend-line" aria-expanded={menu==='legend'} aria-label={t('How sure it is')} onClick={()=>setMenu(menu==='legend'?'':'legend')}>
      {phone?<><SetName name={t('How sure it is')} now={marksLeft(level).map(s=><Mark key={s} s={s}/>)}/><CaretDown aria-hidden="true"/></>:bars?<BarKey kinds={bars} marks left={marksLeft(level)}/>:LEVELS.filter(([s])=>marksLeft(level).includes(s)).map(([s])=><span key={s}><Mark s={s}/>{statusWord(s)}</span>)}
    </button>
    {menu==='legend'&&<div className={'pop legend-card'+(phone?' right':' up')}>
      <SidesBrief db={archive} root={readerOf(db)} before={closeOptions}/>
      <Legend db={archive}/>
      {bars&&<small>{t('Where a name has no room there is a bar. Whole: confirmed or named. Dashed: probable. Dotted: unchecked.')}</small>}
      <div className="legend-sides"><small>{t(fan?'The colour at the edge: which grandparent’s side':'The colour of a card: which grandparent’s side')}</small>
        {choices(db).filter(x=>x[2]).map(([id,name])=><p key={id}><span className={'swatch side-'+{'00':'a','01':'b','10':'c','11':'d'}[id]}/>{name}</p>)}
        <p><span className="swatch side-n"/>{t('{name}, the parents, and people on both sides',{name:callName(find(db.people,readerOf(db)))})}</p>
        <TimesKey/>
        {!fan&&<p><Rings/>{t('Married: tap the rings to see the wedding')}</p>}</div>
    </div>}
  </div>
  const chooseTrust=x=>{
    closeOptions();setFamily(null);setWed(null);keepTrust(x);setTrust(x)
    // What was asked for steps aside when the reader now chooses to hide it.
    if(!reaches(archive,x,asks)) {setForm({shape,top:null});if(!reaches(archive,x,{focus})) setFocus(readerOf(db))}
  }
  const landWord=landTitle(lands,lit3),countries=<LandChoice {...{lands,num}} chosen={lit3} choose={setLands}/>
  const choice=<TrustChoice db={archive} {...{focus,level}} choose={chooseTrust}/>
  const lit=fan&&form.at!=null?people.at.get(form.at)?.id:null
  const views=<Segments label={t('View')} options={VIEWS} active={shape} choose={x=>{
    if(x!==shape){aim.current=null;setWin(null);chooseView(x)}
    closeOptions()
  }}/>
  const upward=join&&!overview&&<div className="ways"><small id="ways">{t('Parents above each card')}</small><Segments label={t('Parents above each card')} options={WAYS} active={ways} choose={chooseWays}/></div>
  const print=!fan&&<button className={'print-tree'+(phone?' set-row':'')} onClick={()=>{closeOptions();setTimeout(()=>window.print(),60)}}>{phone?<><SetName name={t('Print')}/><Printer/></>:t('Print')}</button>
  const description=down&&<small>{t('Two rings: the wedding is in the archive. A line without rings: two parents whose wedding is not in the archive.')}</small>
  const reach=<small title={start&&standing(start)==='lead'?t('The oldest one is an unchecked lead'):undefined}>{since&&<>{standing(start)==='lead'&&<Mark s="lead"/>}{t(phone?down?'The lines run from {first} to {last}':'The tree goes from the {first} to {last}':'From {first} to {last}',{first:since,last:me})}</>}</small>
  const fullScreen=<button className={phone?'set-row fullscreen':'round'} aria-label={t(full?'Leave full screen':'Full screen')} aria-pressed={full} onClick={()=>{closeOptions();setFull(!full)}}>
    {phone&&<SetName name={t(full?'Leave full screen':'Full screen')}/>}{full?<ArrowsIn/>:<ArrowsOut/>}</button>
  return <div className={'canvas'+(down?' descending':'')+(overview?' overview':'')} onPointerDownCapture={e=>{if(box.current.contains(e.target)) finger.current={y:e.clientY,at:Date.now()}}} onPointerDown={()=>menu&&setMenu('')}>
    <div className={'tree'+(win?.far&&!fan?' far':'')+(fan?' ringed':' dotted')} ref={box} tabIndex={0} role="group" aria-label={t('Interactive family tree')} onPointerDownCapture={e=>{wentDown.current=[e.clientX,e.clientY]}} onClick={closer} onKeyDown={keyboard} onFocus={focused}>
      <div className="ground" ref={ground} aria-hidden="true"/>
      <div className="world" ref={world} key={shape}><div ref={inner}>
        {win&&size&&(overview&&!chart1?<Whole {...{db,plan,win,dimmed,lang,twin}} lit={alight} act={pick} selected={selected||family?.id||lit}/>:fan?<Fan {...{db,tree,win,dimmed,focus,lang,several,states,twin}} selected={selected||family?.id||lit} act={tap} depth={shownDepth} shown={fanShown} opened={turned.opened} unfold={unfold}/>:chart(win))}
      </div></div>
    </div>
    {family&&(!down||chart1)&&<BesidePanel key={family.id} phone={phone} fresh={!hadFamily.current} {...{db:archive,openPerson}} {...family} close={()=>setFamily(null)} several={several.has(family.id)&&<Several key={family.id} {...{db,openPerson}} id={family.id} root={focus} at={twin?.id===family.id?twin.path:null} go={x=>goPlace(family.id,x)}/>} showFocus={fan?()=>showFocus(family.id,focus===readerOf(db)&&family.path!=null?Array.from({length:family.path.length+1},(_,i)=>people.at.get(family.path.slice(0,i)).id):undefined):undefined} showTree={all||focus!==family.id||form.top?showTree:undefined} showLine={(top,beside)=>{setFamily(null);setAll(false);setForm({shape:'Descendant tree',top,beside})}}/>}
    {!down&&tree.nodes.length===1&&!family&&<OtherLines db={db} id={focus} go={setFocus}/>}
    {wed&&!overview&&!fan&&<WeddingPanel key={wed} {...{db:archive,openPerson,openRecord}} id={wed} close={()=>setWed(null)}/>}
    {twin?.way&&!wed&&!(family&&(!down||chart1))&&<WayBar {...{db,id:twin.id,path:twin.path}} oldest={twin.way==='oldest'} back={()=>{setTwin(null);twin.way==='oldest'?goOldest(twin.path):wayBack(twin.path)}} shut={()=>setTwin(null)}/>}
    {twin&&!twin.way&&!wed&&!(family&&(!down||chart1))&&<PlaceBar db={db} root={focus} id={twin.id} at={twin.path} go={x=>goPlace(twin.id,x)} close={()=>setTwin(null)}/>}
    {paper&&<Pages plan={paper} draw={inked}/>}
    <BarTip {...{box,live,engine}}/>
    <div className="line-head" onPointerDown={e=>e.stopPropagation()}
      onBlur={e=>{if(menu==='line'&&e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setMenu('')}}
      onKeyDown={e=>{if(e.key==='Escape'&&menu==='line'){e.stopPropagation();setMenu('');e.currentTarget.querySelector('button').focus()}}}>
      {!down&&<div className={'head-title'+(phone&&side==='all'&&focus===readerOf(db)?' plain':'')}><h2 aria-level={1}>{phone&&side!=='all'&&focus===readerOf(db)?sideName(db,side):t('{name} ancestors',{name:whose(me)})}</h2>{!phone&&focus!==readerOf(db)&&<button className="link back-root" onClick={()=>setFocus(readerOf(db))}><ArrowBendUpLeft/>{t('Back to {name}',{name:callName(find(db.people,readerOf(db)))})}</button>}</div>}
      {down&&<div className="pop-anchor"><h1 className="sr">{title}</h1><button className="quiet" aria-expanded={menu==='line'} aria-label={t('Choose a line')+': '+title} onClick={()=>setMenu(menu==='line'?'':'line')}>{title}<CaretDown/></button>
        {menu==='line'&&<div className="pop line-menu">{familyChoices(db,focus).map(([id,name])=><button key={id} aria-pressed={join===id} onClick={()=>{setMenu('');setDepth(0);setForm({shape,join:id,top:null});if(focus===readerOf(db)) chooseSide(id)}}>{name}</button>)}
          {familyChoices(db,focus).length>0&&<hr/>}
          {lineChoices(db,focus).map(([via,name])=><button key={via} aria-pressed={!join&&!line.from&&title===name} onClick={()=>{setMenu('');setDepth(0);if(focus===readerOf(db)) chooseSide(via);setForm({shape,via,top:null})}}>{name}</button>)}
          {focus!==readerOf(db)&&<button onClick={()=>{setMenu('');setForm({shape,top:null});setFocus(readerOf(db))}}>{t('Back to {name}',{name:callName(find(db.people,readerOf(db)))})}</button>}</div>}</div>}
      {says}
      {!phone&&<div className="reach">{reach}{generations}</div>}
    </div>
    <div className={'tree-foot'+(phone?' bar':'')} onPointerDown={e=>e.stopPropagation()}>
      {!phone&&legend}
      {phone&&bars&&!family&&!twin&&<div className="bar-key"><BarKey kinds={bars}/></div>}
      <div className="tree-controls bar-row">
        {phone?<button className={'quiet more-options'+(level!=='all'||lit3.size?' filtered':'')} aria-haspopup="dialog" aria-expanded={options} aria-label={level!=='all'||lit3.size?[t('More##tree'),level!=='all'&&trustWord(level),lit3.size&&landWord].filter(Boolean).join('. '):undefined} onClick={()=>{setFamily(null);setMenu('');setOptions(true)}}>{level==='all'&&!lit3.size?<SlidersHorizontal/>:<Funnel weight="fill"/>}{t('More##tree')}</button>:
          <div className="pop-anchor"><button className="quiet" aria-label={t('View')+': '+t(shape)} aria-expanded={menu==='view'} onClick={()=>setMenu(menu==='view'?'':'view')}><SlidersHorizontal/>{t(shape)}</button>
            {menu==='view'&&<div className="pop up right view-card"><small>{t('Shape')}</small>{views}{upward}{description}{print}</div>}
          </div>}
        {!phone&&<TrustButton level={level} open={menu==='trust'} toggle={()=>setMenu(menu==='trust'?'':'trust')}>{choice}</TrustButton>}
        {!phone&&lands.list.length>0&&<LandButton title={landWord} on={lit3.size>0} open={menu==='lands'} toggle={()=>setMenu(menu==='lands'?'':'lands')}><small>{landTitle(lands,NONE)}</small>{countries}</LandButton>}
        <MyPlace {...{db,phone}} go={toRoot}/>
        <button className="quiet to-whole" aria-pressed={all} onClick={showAll}>{!phone&&<TreeStructure/>}{t(down?'Overview':'Whole tree')}</button>
        {!phone&&openAll}
        {!phone&&parents}
        {!phone&&<Zoom onChange={f=>engine.current.zoomBy(f)}/>}
        {!phone&&fullScreen}
      </div>
      {phone&&options&&<Modal className="phone-sheet tree-options" label={t('Tree settings')} close={closeOptions}>
        <div className="line"><h2>{t('Tree settings')}</h2><button className="link done" onClick={closeOptions}>{t('Close##sheet')}</button></div>
        <SetGroup name={t('What the tree shows')} note={reach}>
          {full&&views}
          {generations}
          <Side {...{db,side}} choose={id=>{chooseSide(id);closeOptions()}} all={t('Both sides')} inline name={t('Side of the family')}/>
          <Fold when className={level!=='all'?'is-on':''} label={<SetName name={t('Who is shown')} now={trustWord(level)}/>}>{choice}</Fold>
          {openAll}
          {parents}
          {upward}
          {lands.list.length>0&&<Fold when className={lit3.size?'is-on':''} label={<SetName name={t('Light up a country')} now={landWord}/>}>{countries}</Fold>}
        </SetGroup>
        {hasOldest(db)&&<GoRows db={db} close={closeOptions} who/>}
        <SetGroup name={t('Look and print')}>
          {!down&&focus!==readerOf(db)&&<button className="set-row" onClick={()=>{closeOptions();setFocus(readerOf(db))}}><SetName name={t('Back to {name}',{name:callName(find(db.people,readerOf(db)))})}/><ArrowBendUpLeft/></button>}
          <div className="zoom-row"><span>{t('Zoom')}</span><Zoom glass onChange={f=>{engine.current.zoomBy(f);closeOptions()}}/></div>
          {fullScreen}
          {print}
        </SetGroup>
        <SetGroup name={t('Understand the tree')} note={description}>
          {legend}
          <Fold when label={<SetName name={t('Names in this view')} now={t('As a list')}/>}><TreePeople plan={plan} tree={tree} depth={shownDepth} openPerson={id=>{closeOptions();openPerson(id)}} follow={n=>{closeOptions();follow(n)}}/></Fold>
        </SetGroup>
      </Modal>}
    </div>
  </div>
})
