// The half circle (Solfjäder) as it is first seen: the starting person in the middle, one ring for each generation, with portraits and flags.
// A sign on the outer edge opens the parents of one person only, so the branches may be of different length. With more generations than can be read, Whole.jsx draws it instead.
import React,{useEffect,useState} from 'react'
import {arc} from 'd3-shape'
import {find,standing,years} from './model.js'
import {Shape,frame} from './parts'
import {placeText,twinClass} from './Several'
import {sideClass} from './cards'
import {statusWord} from './Status'
import {Flag,FlagCut,flagWords,shownFlag} from './flags'
import {surnameColor} from './surname'
import {callName,initialsOf,kin,named,shortName,t} from './i18n'

const SPAN=Math.PI,HOLE=112,BAND=132,LETTER=.53
// Below this zoom there is only the name a person is called by.
const OVER=.66
// Further out than this a branch is not opened one step at a time: the segments would be thinner than a name.
const FURTHEST=9
const ring=arc()
export const describe=(p,path)=>[named(p),years(p),kin(path),statusWord(standing(p))].filter(Boolean).join(' · ')
// A parent the archive does not have.
export const noParent=side=>t(side==='father'?'Father':'Mother')+': '+t('Not known').toLowerCase()

// The places that are drawn: the generations asked for, and the branches that were opened one by one.
export function fanPlaces(tree,depth,opened) {
  const seen=new Set()
  for(const {path} of tree.nodes) if(!path||seen.has(path.slice(0,-1))&&(path.length<depth||opened.has(path.slice(0,-1)))) seen.add(path)
  return seen
}
export const fanRadius=rings=>HOLE+rings*BAND
export const fanBox=rings=>({x0:-fanRadius(rings)-24,x1:fanRadius(rings)+24,y0:-fanRadius(rings)-24,y1:10})
export function fanSpot(path) {
  if(!path) return {x:0,y:-HOLE/2}
  const mid=((parseInt(path,2)+.5)/2**path.length-.5)*SPAN,r=HOLE+(path.length-.5)*BAND
  return {x:Math.sin(mid)*r,y:-Math.cos(mid)*r}
}

export const Dot=({s,x,y,turn=0,big=1})=>s?<g className={'dot dot-'+s} transform={`translate(${x} ${y}) rotate(${turn}) scale(${big})`}><Shape s={s}/></g>:null
// A real photograph in a round frame. When the file cannot be fetched there is no portrait, and it is asked for once more.
export function Face({id,src,x,y,r,turn=0,fallback=null}) {
  const [bad,setBad]=useState(0)
  useEffect(()=>{if(bad!==1) return;const wait=setTimeout(()=>setBad(2),1500);return ()=>clearTimeout(wait)},[bad])
  if(!src||bad===1||bad>2) return fallback
  return <g className="fan-face" transform={`translate(${x} ${y}) rotate(${turn})`} pointerEvents="none">
    <clipPath id={id}><circle r={r}/></clipPath>
    <image href={src+(bad&&!src.startsWith('data:')?'?again':'')} onError={()=>setBad(bad+1)} x={-r} y={-r} width={r*2} height={r*2} preserveAspectRatio="xMidYMin slice" clipPath={`url(#${id})`}/>
    <circle className="fan-face-edge" r={r}/></g>
}

// What stands in one segment, from the top: portrait or kinship, name, years, flag. The inner three rings stand upright, those further out lie along the spoke.
// a and b = half the depth of the ring and half the width of the segment; tilt = the angle of the spoke against the text.
// The name comes first: a portrait that leaves no room for it is made smaller, and then the flag and the portrait step aside until the reader comes closer.
export function layout(x) {
  let first
  for(const [size,flag,bare] of x.photo?[[1,x.flag],[.78,x.flag],[.78,''],[.6,''],[.78,'',true],[.6,'',true],[0,x.flag],[0,x.flag,true]]:[[1,x.flag],[1,x.flag,true],[1,'',true]]) {
    const made=arrange({...x,photo:size&&x.photo,flag,small:size||1,bare})
    if(made.items.some(i=>i.kind==='name')) return made
    first??=made
  }
  return first
}
// spoke, radius and tiny (the smallest letters) are given by the whole tree (Whole.jsx), where the rings have other sizes than here.
function arrange({p,path,scale,photo,flag,many,a,b,tilt,out,missing,edge,small:shrink,bare,spoke=path.length>3,radius=(path.length-.5)*BAND+HOLE,tiny=0}) {
  const c=Math.abs(Math.cos(tilt)),n=Math.abs(Math.sin(tilt)),over=scale<OVER,px=n=>n/scale
  // How far a line may reach to each side at this height, so that its corners stay inside the segment.
  const reach=y=>Math.min(n>.02?(a-Math.abs(y)*c)/n:Infinity,c>.02?(b-Math.abs(y)*n)/c:Infinity)
  // Along the spoke the portrait and the flag stand at the outer end when there is no room above the name.
  const beside=spoke&&(b<52||over),pic=photo?Math.min(over?px(13):spoke?beside?Math.min(23,b*.82):20:26,a*.42,b*.8)*shrink:0
  const mark=flag?over?Math.min(px(14),b*1.1,26):spoke?Math.min(15,b*1.2):19:0,flagEnd=spoke&&!!mark&&b*2*scale>9,rim=edge?(edge>1?px(4):Math.min(px(6),9))+5:6
  const end=(beside&&pic?pic*2+7:0)+(flagEnd?mark+rim:beside&&pic&&edge?rim:0),foot=spoke?over?bare?15:23:Math.min(17,b):0,shift=spoke?(foot-end)/2*out:0,width=y=>spoke?a-(end+foot)/2-5:reach(y)-(over?2:5)
  const full=p?shortName(p):missing,short=p?callName(p):missing,words=full.split(' '),halves=words.length>1?[words.slice(0,-1).join(' '),words.at(-1)]:null
  // Long names further out may take three lines, when that makes them larger.
  const forms=over&&p?[[short]]:[...halves&&(full.length>11||!spoke)?[halves]:[],...spoke&&words.length>2?[words.length>3?[words.slice(0,-2).join(' '),...words.slice(-2)]:words]:[],[full],[short]],s=p?standing(p):'',when=p&&!over&&!bare?[years(p),many>0&&'×'+many].filter(Boolean).join('  '):'',role=p&&!photo&&!spoke&&!over?kin(path):''
  // Towards the middle of the fan a segment is narrower.
  const tight=spoke?1-40/radius:1,least=px(10.4),most=over?Math.min(30,px(12.5)):spoke?16:path.length===1?20:17
  const attempt=(lines,size,extra)=>{
    const items=[],small=Math.max(size*.68,px(tiny||8.6)),word=Math.max(small*.86,tiny)
    if(pic&&!beside) items.push({kind:'face',h:pic*2+5,r:pic})
    if(extra&&role) items.push({kind:'role',h:word*1.7,size:word,text:role.toUpperCase(),w:role.length*word*.76})
    for(const text of lines) items.push({kind:'name',h:size*1.16,size,text,w:text.length*size*(over?.5:LETTER)})
    // In the upright rings the sign for how sure it is stands before the years, or before the flag when there are no years.
    const sign=!spoke&&s?over?px(9):small*.92:0,gap=sign*.45
    if(when||sign&&!over) items.push({kind:'years',h:small*1.45,size:small,text:when,w:when.length*small*.56+(sign?sign+gap:0),sign,gap})
    if(!spoke&&(mark||over&&sign)) items.push({kind:'flag',h:Math.max(mark*.63,over?sign:0)+(over?3:6),width:mark,w:mark+(over&&sign?sign+gap:0),sign:over?sign:0,gap})
    const tall=items.reduce((n,i)=>n+i.h,0);let y=-tall/2
    for(const i of items) {
      i.y=y+i.h/2;y+=i.h
      // Both edges of the line, but a portrait and a flag are only held inside by their middle and their size.
      const h=i.kind==='face'?i.r*.72:i.kind==='flag'?Math.max(i.width*.32,(i.sign||0)/2)+3:i.size*.42,w=i.kind==='face'?i.r*.72:i.w/2
      if(spoke?Math.abs(i.y)+h>b*tight-1.5||w>width(0):w>Math.min(width(i.y-h),width(i.y+h))) return null
    }
    return {items,x:shift,end:flagEnd?out*(a-mark/2-rim):null,mark,pic,face:beside&&pic?out*(a-(flagEnd?mark+rim:edge?rim:0)-pic-3):null}
  }
  const largest=(lines,extra)=>{for(let size=most;size>=least*.999;size-=.75) {const made=attempt(lines,size,extra);if(made) return {...made,size}}}
  for(const extra of role?[true,false]:[false]) {
    let best=null
    for(const lines of forms) {
      // The whole name before the called name, and fewer lines unless more make the letters clearly larger.
      if(best&&(lines.length===1||best.size>=12.5)) break
      const made=largest(lines,extra)
      if(made&&(!best||made.size>best.size+1)) best=made
    }
    if(best) return best
  }
  // A name that is only a little too long is set at the smallest size.
  return attempt([short],least*.9,false)||{items:[],x:shift,end:flagEnd?out*(a-mark/2-rim):null,mark,pic,face:beside&&pic?out*(a-(flagEnd?mark+rim:edge?rim:0)-pic-3):null}
}
const click=run=>({role:'button',tabIndex:0,onClick:e=>{e.stopPropagation();run()},onKeyDown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();run()}}})
export function Fan({db,tree,shown,depth,opened,win,selected,dimmed,act,unfold,focus,several,states,twin}) {
  const wedges=[],signs=[],person=find(db.people,focus),k=win.k,over=k<OVER
  const add=(path,p,side,child)=>{
    const d=path.length,step=SPAN/2**d,from=-SPAN/2+parseInt(path,2)*step,mid=from+step/2
    const inner=HOLE+(d-1)*BAND,r=inner+BAND/2,x=Math.sin(mid)*r,y=-Math.cos(mid)*r,wide=step*r
    if(wide*k<1.4) return
    const far=Math.max(BAND,wide)/2+30
    if(d>2&&(x+far<win.x0||x-far>win.x1||y+far<win.y0||y-far>win.y1)) return
    const spoke=d>3,out=mid>0?1:-1,turn=spoke?mid*180/Math.PI-out*90:0,many=p&&several?.get(p.id)?.length||0,s=p?standing(p):''
    const flag=p?shownFlag(db,p):'',label=p?[describe(p,path),flagWords(flag)].filter(Boolean).join(' · '):t('Add '+side+' of {name}',{name:named(find(db.people,child))})
    const folds=opened.has(path)&&d>=depth-1,above=shown.has(path+'0')||shown.has(path+'1'),more=!!p&&!!(p.father||p.mother)&&d+1<FURTHEST&&wide*k>=17&&(!above||folds)
    const color=surnameColor(p),photo=p?.photo
    const face=layout({p,path,scale:k,photo,flag,many,a:BAND/2,b:wide/2,tilt:spoke?Math.PI/2:mid,out,edge:more?folds?2:1:0,missing:p?'':t('Add '+side)})
    const shape=(low,high)=>ring({innerRadius:low,outerRadius:high,startAngle:from,endAngle:from+step,padAngle:Math.min(.006,step*.06),padRadius:r})
    wedges.push(<g key={path} data-at={path} className={'segment '+(p?s:'missing')+(selected&&p?.id===selected?' on':'')+(p&&dimmed(p.id,path)?' dim':'')+(p&&twinClass(twin,p.id,path)&&' '+twinClass(twin,p.id,path)||'')} aria-label={p?[over?callName(p):shortName(p),years(p)].filter(Boolean).join(' '):label} aria-description={[label,many>0&&placeText(many,states?.get(path))].filter(Boolean).join(' · ')} {...click(()=>act({p,side,child,path}))}>
      <title>{label}</title>
      <path className={color?'surname-wedge':undefined} style={color?{'--surname-color':color}:undefined} d={shape(inner+1.5,inner+BAND-1.5)}/>
      {p&&d>1&&<path className={'edge '+(dimmed(p.id,path)?'side-n':sideClass(db,p.id))} d={shape(inner+BAND-5.5,inner+BAND-1.5)}/>}
      {p&&spoke&&wide*k>16&&<Dot s={s} x={Math.sin(mid)*(inner+13)} y={-Math.cos(mid)*(inner+13)} big={over?1.6:1}/>}
      <g transform={`translate(${x} ${y}) rotate(${turn})`} pointerEvents="none">
        {face.items.map((i,n)=>i.kind==='face'?<Face key="face" id={'fan-face-'+path} src={photo} x={face.x} y={i.y-2.5} r={i.r} turn={-turn}/>:
          i.kind==='flag'?<React.Fragment key="flag"><Flag land={flag} x={i.sign?(i.sign+i.gap)/2:0} y={i.y+2} width={i.width}/>{i.sign>0&&<Dot s={s} x={i.width?-(i.width+i.gap)/2:0} y={i.y+2} big={i.sign/10}/>}</React.Fragment>:
          i.kind==='years'&&i.sign?<g key={n}><Dot s={s} x={i.text?face.x-(i.w-i.sign)/2:face.x} y={i.y} big={i.sign/10}/><text className="sub" x={face.x+(i.sign+i.gap)/2} y={i.y+i.size*.34} textAnchor="middle" style={{fontSize:i.size}}>{i.text}</text></g>:
          <text key={n} className={i.kind==='name'?undefined:i.kind==='role'?'fan-role':'sub'} x={face.x} y={i.y+i.size*.34} textAnchor="middle" style={{fontSize:i.size}}>{i.text}</text>)}
        {face.face!=null&&<Face id={'fan-face-'+path} src={photo} x={face.face} y={0} r={face.pic} turn={-turn}/>}
        {face.end!=null&&<Flag land={flag} x={face.end} y={0} width={face.mark} turn={-turn}/>}
      </g>
    </g>)
    // The sign that opens or folds the parents of this person, on the outer edge. It keeps its size on the screen, within reason.
    if(!more) return
    const is=folds
    const size=Math.min(Math.max(is?7.5:10.5,(is?7:9.5)/k),wide*.42),R=inner+BAND+(is?0:size*(over?.8:.55)),name=named(p)
    signs.push(<g key={path} data-open={path} className={'fan-more'+(is?' less':'')+(dimmed(p.id,path)?' dim':'')} transform={`translate(${Math.sin(mid)*R} ${-Math.cos(mid)*R})`} aria-expanded={is} aria-label={t(is?'Hide the ancestors of {name}':'Show the parents of {name}',{name})} {...click(()=>unfold(path,!is))}>
      <title>{t(is?'Hide the ancestors of {name}':'Show the parents of {name}',{name})}</title>
      <circle className="fan-more-room" r={Math.min(22/k,wide*.5)}/><circle className="fan-more-face" r={size}/>
      <path d={`M${-size*.42} 0H${size*.42}`+(is?'':`M0 ${-size*.42}V${size*.42}`)} strokeWidth={size*.15}/></g>)
  }
  for(const n of tree.nodes) if(n.path&&shown.has(n.path)) add(n.path,n.p)
  for(const n of tree.nodes) if(n.path.length<2) for(const [bit,side] of [['0','father'],['1','mother']]) if(!n.p[side]&&!n.p.cut?.includes(side)) add(n.path+bit,null,side,n.p.id)
  const me=over?callName(person):shortName(person),dome=HOLE-1.5,land=shownFlag(db,person)
  return <svg className="fan" {...frame(win)} aria-label={t('Interactive family tree')}>
    <FlagCut/>{wedges}
    <g className="segment centre" data-at="" aria-label={me} aria-description={describe(person,'')} {...click(()=>act({p:person,path:''}))}>
      <path d={`M${-dome} -1.5A${dome} ${dome} 0 0 1 ${dome} -1.5z`}/>
      <Face id="fan-face-me" src={person.photo} x={0} y={-68} r={28} fallback={<text aria-hidden="true" className="initials" y={over&&land?-68:-58} fontSize="30" textAnchor="middle">{initialsOf(person)}</text>}/>
      <text y={over?land?-33:-20:-25} textAnchor="middle" fontSize={over?Math.min(32,170/(me.length*LETTER)):Math.min(18,165/(me.length*LETTER))}>{me}</text>
      {!over&&<Dot s={standing(person)} x={land?-13:0} y={-12}/>}
      {land&&<Flag land={land} x={over?0:6} y={over?-13:-12} width={over?26:18}/>}
    </g>
    {signs}
  </svg>
}
