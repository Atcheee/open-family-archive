// The descendant tree (Stamtavla): one line of the family from its earliest known couple down to the starting person, one couple for each generation.
// The brothers and sisters of the line are folded (+7 syskon) except in the nearest generations, where aunts, uncles and cousins are open.
// descent() works out who is shown and where; Descent draws the part that is on the screen. Pan, zoom and culling are the same as in Tree.jsx.
import React,{memo} from 'react'
import {outsideWord} from './marriedin'
import {ArrowUp,Minus} from '@phosphor-icons/react'
import {byDate,find,lineage,links,looseUp,per,standing,standingDown,year,years} from './model'
import {frame,Mark} from './parts'
import {BookButton} from './BookButton'
import {Times,placeText,whatAndWhy,twinClass} from './Several'
import {statusWord} from './Status'
import {readerOf} from './reader'
import {siblingNameHint} from './sibling-names'
import {birthplace,Portrait,RingButton,sideClass,weddingIn} from './cards'
import {callName,kin,named,shortName,t,whose} from './i18n'

// card = from one person to the next, own = width of the card, ring = the extra room between husband and wife, r = radius of the portrait, pad = the card above the portrait.
// beside = a couple alone on its row lies down, with the names beside the portraits (the phone); out = width of those names. room = the widest family that the line above is centred over.
// stack: on a phone a brother or sister takes one column, with husband or wife as a line of text and the children below each other.
export const LARGE={card:158,own:148,ring:24,r:30,pad:9,out:190,beside:false,room:1500,stack:false},SMALL={card:101,own:97,ring:16,r:24,pad:8,out:118,beside:true,room:440,stack:true}
// FOOT = the card under the last row, ROOM = between two generations: the line down, the bar that the children hang from, and the signs.
const MINI=20,FOOT=10,ROOM=60

// Partners, and what is known of who is a man and who is a woman (someone's father or mother). Worked out once for each version of the data.
export const families=db=>per(db,'families',()=>{
  const partners=new Map(),sex=new Map()
  const add=(a,b,more)=>{
    if(!partners.has(a)) partners.set(a,new Map())
    const m=partners.get(a);m.set(b,{...m.get(b),...more})
  }
  for(const p of db.people) {
    if(p.sex==='m'||p.sex==='f') sex.set(p.id,p.sex)
    if(p.father) sex.set(p.father,'m')
    if(p.mother) sex.set(p.mother,'f')
    if(p.father&&p.mother){add(p.father,p.mother,{});add(p.mother,p.father,{})}
  }
  for(const e of db.events) if(e.title==='Marriage'&&e.people.length===2) {const [a,b]=e.people;add(a,b,{married:true,date:e.date,wed:e.id});add(b,a,{married:true,date:e.date,wed:e.id})}
  return {partners,sex}
})
export const kinSex=(db,person)=>person?.sex==='m'||person?.sex==='f'?person.sex:
  families(db).sex.get(person?.id)||siblingNameHint(person)
export function siblingWord(db,siblings) {
  const first=kinSex(db,siblings[0]),one=siblings.length===1
  if(first&&siblings.every(p=>kinSex(db,p)===first)) {
    if(first==='f') return one?'sister':'sisters'
    return one?'brother':'brothers'
  }
  return one?'sibling':'siblings'
}
// When the other parent is known on both sides, a shared parent can establish a half-sibling.
export function siblingKind(db,from,to) {
  const word=siblingWord(db,[to])
  const half=from.father&&from.mother&&to.father&&to.mother&&
    ((from.father===to.father)!==(from.mother===to.mother))
  return half?'half-'+word:word
}
export const siblingCount=(db,siblings,more=false)=>(more?'+':'')+t('{n} '+siblingWord(db,siblings),{n:siblings.length})
export const siblingLabel=(db,from,to,name)=>t('{name} '+siblingKind(db,from,to),{name:whose(name)})
const time=s=>{const n=Date.parse(s||'');return Number.isNaN(n)?undefined:n}
export const byBirth=(a,b)=>{const x=time(a.birth),y=time(b.birth);return x!=null&&y!=null?x-y:byDate({date:a.birth},{date:b.birth})}
// Every partner with the children they have together; children whose other parent is not known come last, without a partner.
function groups(db,id) {
  const {partners}=families(db),kids=[...links(db).children.get(id)||[]].sort(byBirth),out=[]
  for(const [other,x] of partners.get(id)||[]) {
    const p=find(db.people,other)
    if(p) out.push({p,married:!!x.married,wed:x.wed,when:year(x.date),kids:kids.filter(k=>(k.father===id?k.mother:k.father)===other)})
  }
  const first=g=>g.when||year(g.kids[0]?.birth)||'9999'
  out.sort((a,b)=>first(a).localeCompare(first(b)))
  const rest=kids.filter(k=>!out.some(g=>g.kids.includes(k)))
  if(rest.length) out.push({p:null,kids:rest})
  return out
}

// What a brother or sister who shares only one parent in the archive is called: 'Halvsyskon · Samma mor', or only 'Samma mor' when the other parent is not known.
// short = only the parent they share, for the chart.
export function sharing(p,q,short) {
  if(p.father===q.father&&p.mother===q.mother) return ''
  const same=p.mother&&p.mother===q.mother?'Same mother':p.father&&p.father===q.father?'Same father':'',other=same==='Same mother'?'father':'mother'
  if(!same) return ''
  return (!short&&p[other]&&q[other]?t('Half-sibling')+' · ':'')+t(same)
}
// The kinship word, seen from the starting person. Only where the links prove it; otherwise nothing.
export const kinWord=(db,id)=>kinWords(db).get(id)?.()
const kinWords=db=>per(db,'kinWords',()=>{
  const words=new Map(),kids=links(db).children,root=find(db.people,readerOf(db))
  const say=(id,f)=>{if(!words.has(id)) words.set(id,f)}
  const pick=(id,m,f,x)=>{const sex=kinSex(db,find(db.people,id));return t(sex==='m'?m:sex==='f'?f:x)}
  const siblings=p=>new Set([...kids.get(p.father)||[],...kids.get(p.mother)||[]].map(x=>x.id).filter(x=>x!==p.id))
  const {nodes:ancestors,paths}=lineage(db,root.id)
  for(const n of ancestors) if(n.path.length<4) say(n.p.id,()=>kin(n.path))
  for(const x of kids.get(root.id)||[]) say(x.id,()=>t('Child'))
  for(const x of kids.get(root.id)||[]) for(const y of kids.get(x.id)||[]) say(y.id,()=>t('Grandchild'))
  for(const [id,x] of families(db).partners.get(root.id)||[]) if(x.married) say(id,()=>pick(id,'Husband','Wife','Husband or wife'))
  for(const id of siblings(root)) {
    const s=find(db.people,id),same=['father','mother'].filter(k=>s[k]&&s[k]===root[k]).length
    say(id,()=>{const word=t(siblingKind(db,root,s));return word[0].toUpperCase()+word.slice(1)})
    if(same===2) for(const x of kids.get(id)||[]) say(x.id,()=>t('Sibling’s child'))
  }
  for(const [k,note] of [['father','##father'],['mother','##mother']]) {
    const parent=find(db.people,root[k])
    if(!parent) continue
    for(const id of siblings(parent)) {
      say(id,()=>pick(id,'Uncle'+note,'Aunt'+note,'Uncle or aunt'+note))
      for(const x of kids.get(id)||[]) say(x.id,()=>t('Cousin'))
    }
  }
  for(const {p,path} of ancestors) {
    if(path.length<2||path.length>6) continue
    for(const id of siblings(p)) if(!paths.has(id)) say(id,()=>siblingLabel(db,p,find(db.people,id),kin(path)))
  }
  return words
})

// ---- The line. It is a path from the person in focus (0 = father, 1 = mother). After the chosen person it follows the father, and the mother where no father is known.
export const pathsOf=(db,focus)=>per(db,'at:'+focus,()=>new Map(lineage(db,focus).nodes.map(n=>[n.path,n.p])))
export function upwards(at,path) {
  while(at.has(path+'0')||at.has(path+'1')) path+=at.has(path+'0')?'0':'1'
  return path
}
const known=(at,path)=>{while(path&&!at.has(path)) path=path.slice(0,-1);return path}
// form.via = the person the line goes through; form.top = "Visa ättlingar", where the chart starts at that person.
export function lineOf(db,focus,side,form) {
  const at=pathsOf(db,focus)
  if(form.top) {
    const n=lineage(db,focus).nodes.find(n=>n.p.id===form.top)
    return {...n?{path:n.path,chain:chainOf(at,n.path)}:{path:null,chain:[form.top]},from:form.top,beside:form.beside}
  }
  const via=known(at,form.via??(focus!==readerOf(db)?'':side==='all'?'00':side.length===1?side+'0':side)),path=upwards(at,via)
  return {path,via,chain:chainOf(at,path)}
}
const chainOf=(at,path)=>Array.from({length:path.length+1},(_,i)=>at.get(path.slice(0,path.length-i)).id)
// The children that the other parent of p has with somebody else, or with nobody known.
function halves(db,id,p) {
  const other=p.father===id?p.mother:p.father
  return other?(links(db).children.get(other)||[]).filter(k=>k.father!==id&&k.mother!==id):[]
}
const surname=(at,path)=>named(at.get(path+'0')||at.get(path)).split(' ').at(-1)
// The straight lines to choose between: those of the four grandparents, or of the parents when the tree is set to another person.
export function lineChoices(db,focus) {
  const at=pathsOf(db,focus)
  if(focus!==readerOf(db)) return [['0','Father’s line'],['1','Mother’s line']].filter(([p])=>at.has(p)).map(([p,name])=>[p,t(name)+' · '+surname(at,p)])
  return ['00','01','10','11'].filter(p=>at.has(p)).map(p=>[p,t('{name} line',{name:whose(kin(p))})+' · '+surname(at,p)])
}
export function lineTitle(db,focus,line) {
  if(line.from) {
    // With half-brothers and half-sisters in the chart, not everybody descends from the one at the top.
    const p=line.beside&&find(db.people,line.beside)
    if(p&&halves(db,line.from,p).length) return t('{name} brothers and sisters',{name:whose(shortName(p))})
    return t('Descendants of {name}',{name:shortName(find(db.people,line.from))})
  }
  const own=lineChoices(db,focus).find(([p])=>upwards(pathsOf(db,focus),p)===line.path)
  return own?own[1]:line.via?t('The line of {name}',{name:named(pathsOf(db,focus).get(line.via))}):t('The line to {name}',{name:named(find(db.people,focus))})
}

// How many rows a name takes, a little on the safe side.
export function rows(text,width,size,most=3) {
  let n=1,x=0
  for(const word of text.split(' ')) {const w=word.length*size*.53+size*.26;if(x&&x+w>width){n++;x=0}x+=w}
  return Math.min(most,n)
}
// A word that is wider than its place gets smaller letters, so that no letter is lost. Phones draw this type a little wider than a computer.
// each = the width of a letter; the names on the cards are a little heavier than those in the lists.
export function fitted(text,width,size,each=.6) {
  const long=Math.max(...text.split(' ').map(x=>x.length))*each
  return long*size>width?{fontSize:Math.max(8,width/long)}:undefined
}
export function descent(db,line,count,{opened,closed},m) {
  const chain=line.chain.slice(-count),last=chain.length-1,at=line.path==null?new Map():pathsOf(db,line.chain.at(-1)),{sex}=families(db),{card:W,own:C,r,pad}=m,D=W+m.ring,R=r+pad,cut=line.chain.length-chain.length
  const near=d=>last-d,HALF=r+8+m.ring/2+4
  // 1. Who is shown.
  const notes=new Map(),relative=new Map()
  const wordFor=p=>kinWord(db,p.id)||relative.get(p.id)
  const make=(p,path,depth,main)=>{const gs=groups(db,p.id)
    // Brothers and sisters who share only the other parent hang from that parent, so that the chart has the same people as the list and the count.
    const next=line.path==null||line.from?depth===0&&!cut&&line.beside:main&&chain[depth+1],heir=next&&find(db.people,next)
    if(heir&&(heir.father===p.id||heir.mother===p.id)) {
      const kids=halves(db,p.id,heir).sort(byBirth),by=gs.find(g=>g.p&&(g.p.id===heir.father||g.p.id===heir.mother))
      if(kids.length&&by) gs.push({p:null,by,kids})
      for(const g of gs) for(const k of g.kids) if(k!==heir) {
        const shared=sharing(heir,k,true)
        if(shared) notes.set(k.id,shared)
        relative.set(k.id,siblingLabel(db,heir,k,callName(heir)))
      }
    }
    return {p,path,depth,main,gs,partners:gs.filter(g=>g.p),count:gs.reduce((n,g)=>n+g.kids.length,0)}}
  const wants=(n,usual)=>opened.has(n.path)||usual&&!closed.has(n.path)
  function grow(n) {
    if(!n.count||n.depth>24) return
    const heir=n.main&&chain[n.depth+1]
    if(heir) {
      n.others=n.count-1
      // The brothers and sisters of the next person on the line. Open for the parents and the starting person, and for the children of someone whose descendants were asked for.
      n.wide=n.others>0&&wants(n,near(n.depth+1)<=1||(!!line.from&&n.depth===0&&!cut))
      n.open=true
    } else {
      n.wide=n.open=wants(n,n.main||(line.path==null?n.depth===1&&n.count<9:near(n.depth)===1))
    }
    if(!n.open) return
    for(const g of n.gs) g.nodes=g.kids.filter(k=>n.wide||k.id===heir).map(k=>make(k,n.path+'/'+k.id,n.depth+1,k.id===heir))
    for(const g of n.gs) g.nodes.forEach(grow)
  }
  const start=make(find(db.people,chain[0]),chain[0],0,true);grow(start)
  // 2. How high each generation is. A couple alone on its row has the names beside the portraits; otherwise the names stand below.
  const flat=[],deep=n=>Math.max(n.depth,...n.gs.flatMap(g=>g.nodes||[]).map(deep)),end=deep(start)
  ;(function mark(n,wide){flat[n.depth]=!!m.beside&&near(n.depth)>1&&!wide&&n.partners.length<2;const g=n.gs.flatMap(g=>g.nodes||[]).find(k=>k.main);if(g) mark(g,n.wide)})(start,false)
  if(line.path==null) flat[0]=false
  const text=(p,w,most=2)=>rows(shortName(p),w,14.5)*17.4+(years(p)?17:0)+(notes.has(p.id)?17:0)+(wordFor(p)?17:0)+(years(p)||wordFor(p)?0:17)+(birthplace(db,p)?rows(birthplace(db,p),w,13,most)*16:0),T=C-10
  const follow=n=>{
    // The husband or wife of the line whose own parents are known: the chart can follow that line instead.
    if(!n.main||line.path==null) return null
    const i=n.depth+cut,q=line.path.slice(0,line.path.length-i)
    if(!q) return null
    const other=q.slice(0,-1)+(q.at(-1)==='0'?'1':'0')
    return at.has(other)&&(at.has(other+'0')||at.has(other+'1'))?{id:at.get(other).id,path:other}:null
  }
  // The place in the tree of somebody on the line, or of the husband or wife there: the same paths as in the other charts.
  const placeOf=(n,c)=>{if(!n.main||line.path==null) return null;const q=line.path.slice(0,line.path.length-n.depth-cut);if(!c.g) return q;const o=q&&q.slice(0,-1)+(q.at(-1)==='0'?'1':'0');return o&&at.get(o)?.id===c.p.id?o:null}
  // Every generation is as high as its highest card: up = above the middle of the portraits, low = below it.
  const up=[],low=[],need=(d,a,b)=>{up[d]=Math.max(up[d]||0,a);low[d]=Math.max(low[d]||0,b)}
  ;(function measure(n) {
    const d=n.depth,go=follow(n),column=m.stack&&!n.main,cells=column?[n.p]:[n.p,...n.partners.map(g=>g.p)]
    for(const p of cells) {
      const g=go?.id===p.id?28:0
      if(flat[d]&&n.main) {const a=Math.max(r+pad,(text(p,m.out)+g)/2+7);need(d,a,a)}
      else need(d,R,r+7+text(p,T)+g+FOOT+(p===n.p&&!n.main&&n.count&&!n.open?34:0))
    }
    if(!column&&n.open) for(const g of n.gs) for(const k of g.nodes) measure(k)
  })(start)
  const Y=[0],bar=(d,i=0)=>Y[d]-up[d]-22-(i?12:0)
  for(let d=0;d<end;d++) Y.push(Y[d]+(low[d]??low[d-1]??0)+(flat[d+1]&&flat[d]?46:ROOM)+(up[d+1]??up[d]??R))
  // 3. Where everybody stands. Every family is placed by its outline, generation by generation, so that short branches stand close to deep ones.
  const items=[],lines=[]
  function arrange(n) {
    const heir=n.gs.find(g=>g.nodes?.some(k=>k.main)),side=m.stack&&!n.main
    n.cells=[{p:n.p,at:0}]
    for(const g of n.gs) g.union=0
    if(n.main&&flat[n.depth]) {
      const g=n.partners[0]
      if(g) {const man=sex.get(n.p.id)==='m'||sex.get(g.p.id)==='f'||!sex.has(n.p.id);n.cells=[{p:n.p,at:man?-HALF:HALF},{p:g.p,at:man?HALF:-HALF,g}]}
      n.left=[-HALF-r-12-m.out];n.right=[HALF+r+12+m.out]
      if(!g) n.left=[-r]
      return
    }
    if(!side) {
      // Husband to the left, wife to the right. With several partners the first stands to the left and the others to the right.
      const man=sex.get(n.p.id)==='m'||sex.get(n.partners[0]?.p.id)==='f'
      n.partners.forEach((g,i)=>{
        const left=n.partners.length===1?!man&&(sex.get(n.p.id)==='f'||sex.get(g.p.id)==='m'):i===0
        const x=left?-D:D*(n.partners.length===1?1:i)
        g.union=left?-D/2:x-D/2;g.number=n.partners.length>1?i+1:0
        n.cells.push({p:g.p,at:x,g})
      })
      // The origin of someone on the line is the middle of the couple.
      for(const g of n.gs) if(g.by) g.union=n.cells.find(c=>c.g===g.by).at
      const shift=n.main?(heir||n.partners[0]||{union:0}).union:0
      for(const c of n.cells) c.at-=shift
      for(const g of n.gs) g.union-=shift
    }
    const ats=n.cells.map(c=>c.at)
    n.left=[Math.min(...ats)-W/2];n.right=[Math.max(...ats)+W/2]
  }
  // On a phone: a brother or sister of the line as one column.
  function column(n) {
    const list=[],y0=Y[n.depth]
    let y=y0+r+7+text(n.p,T)+FOOT
    const mates=(q,x)=>{for(const g of q.partners){const h=rows('m. '+mateWords(db,g.p,g.married),W-16,12.5)*16+8;list.push({kind:'mate',p:g.p,married:g.married,path:q.path+'+'+g.p.id,x0:-W/2+x,x1:W/2,y0:y,y1:y+h});y+=h}}
    const kids=(q,x)=>{
      if(!q.count) return
      if(!q.open){list.push({kind:'more',p:q.p,n:q.count,path:q.path+'*',of:q.path,x0:-W/2,x1:W/2,y0:y,y1:y+34});y+=34;return}
      const rail=-W/2+4+x,from=y
      let to=y
      for(const k of q.gs.flatMap(g=>g.nodes)) {
        const cy=y+10+MINI,cx=x/2+3
        list.push({kind:'mini',p:k.p,word:wordFor(k.p),path:k.path,cx,cy,x0:-W/2+x,x1:W/2,y0:cy-MINI,y1:cy+MINI+6+text(k.p,W-20-x)})
        list.push({kind:'tick',d:[rail,cy,cx-MINI-4],s:standingDown(k.p)})
        y=cy+MINI+6+text(k.p,W-20-x);to=cy
        mates(k,x+6);kids(k,x+8)
      }
      list.push({kind:'rail',d:[rail,x?from-2:y0+r+7+text(n.p,T)+FOOT,to]})
      if(opened.has(q.path)) list.push({kind:'fold',p:q.p,of:q.path,path:q.path+'-',x0:-W/2+x-14,x1:-W/2+x+22,y0:y-2,y1:y+32}),y+=30
    }
    mates(n,0);kids(n,0)
    n.list=list;n.left=[];n.right=[]
    for(let d=n.depth;d===n.depth||d<Y.length&&Y[d]-(up[d]||R)-42<y;d++){n.left.push(-W/2);n.right.push(W/2)}
  }
  function place(n) {
    arrange(n)
    if(m.stack&&!n.main) return column(n)
    const kids=n.open?n.gs.toSorted((a,b)=>a.union-b.union).flatMap(g=>g.nodes):[],right=[],left=[]
    if(!kids.length) return
    kids.forEach((k,i)=>{
      place(k)
      let shift=0
      if(i) {shift=-Infinity;k.left.forEach((l,d)=>{if(right[d]!=null) shift=Math.max(shift,right[d]-l+(d&&!m.stack?22:4))})}
      k.x=shift
      k.left.forEach((l,d)=>{left[d]=Math.min(left[d]??Infinity,l+shift)})
      k.right.forEach((v,d)=>{right[d]=Math.max(right[d]??-Infinity,v+shift)})
    })
    const heir=kids.find(k=>k.main),only=n.gs.filter(g=>g.nodes?.length)
    // The line above stands over the middle of a family that fits, and otherwise straight over the next person on the line.
    const all=(left[0]+right[0])/2,x=heir&&(!n.wide||right[0]-left[0]>m.room)?heir.x:heir?all:(kids[0].x+kids.at(-1).x)/2-(only.length===1?only[0].union:0)
    for(const k of kids) k.x-=x
    n.left.push(...left.map(l=>l-x));n.right.push(...right.map(v=>v-x))
  }
  place(start)
  // 4. The list of everything to draw, each with its own box.
  const box={x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity}
  const put=n=>{items.push(n);if(n.kind!=='number'){box.x0=Math.min(box.x0,n.x0);box.x1=Math.max(box.x1,n.x1);box.y0=Math.min(box.y0,n.y0);box.y1=Math.max(box.y1,n.y1)}}
  const draw=(kind,d,xs,ys)=>lines.push({kind,d,x0:Math.min(...xs)-3,x1:Math.max(...xs)+3,y0:Math.min(...ys)-3,y1:Math.max(...ys)+3})
  const kindOf=p=>({probable:'probable',lead:'lead'})[standing(p)]||''
  const soul=(c,n,x,y,isMain,go)=>{
    const h=text(c.p,T)
    put({kind:'soul',place:placeOf(n,c),path:isMain||!c.g?n.path:n.path+'+'+c.p.id,p:c.p,word:wordFor(c.p),cx:x,cy:y,x0:x-C/2,x1:x+C/2,y0:y-R,y1:y+r+7+h+(go?28:0)+FOOT,h,note:notes.get(c.p.id),main:n.main&&(!c.g||go?.id===c.p.id),line:n.main&&!c.g,go})
  }
  ;(function set(n,x) {
    const y=Y[n.depth],go=follow(n)
    if(n.list) {
      soul(n.cells[0],n,x,y,true,null)
      for(const e of n.list) {
        if(e.kind==='rail') draw('sure',`M${x+e.d[0]} ${e.d[1]}V${e.d[2]}`,[x+e.d[0],x],[e.d[1],e.d[2]])
        else if(e.kind==='tick') draw(({probable:'probable',lead:'lead'})[e.s]||'sure',`M${x+e.d[0]} ${e.d[1]}H${x+e.d[2]}`,[x+e.d[0],x+e.d[2]],[e.d[1],e.d[1]])
        else put({...e,cx:x+(e.cx||0),x0:x+e.x0,x1:x+e.x1})
      }
      return
    }
    const beside=flat[n.depth]&&n.main
    for(const c of n.cells) {
      const goes=c.g&&go?.id===c.p.id?go:null
      if(!beside){soul(c,n,x+c.at,y,!c.g,goes);continue}
      const s=c.at<0?-1:1,h=text(c.p,m.out),all=up[n.depth],cx=x+c.at,far=cx+s*(r+12+m.out)
      put({kind:'card',place:placeOf(n,c),path:c.g?n.path+'+'+c.p.id:n.path,p:c.p,word:wordFor(c.p),cx,cy:y,s,h,line:!c.g,main:!c.g,go:goes,x0:Math.min(cx-s*(r+8),far),x1:Math.max(cx-s*(r+8),far),y0:y-all,y1:y+all})
    }
    for(const c of n.cells) if(c.g) {
      // A line between the two cards. With the wedding in the archive the rings stand in the middle of it; without rings the two are parents of the same children.
      const half=beside?r+8:C/2,p=x+n.cells[0].at,q=x+c.at,b=Math.max(p,q)-half,a=c.g.number>2?x+c.g.union-12:Math.min(p,q)+half
      draw('union',`M${a} ${y}H${b}`,[a,b],[y,y])
      if(c.g.wed) {const u=x+c.g.union;put({kind:'rings',path:n.path+'&'+c.p.id,ring:c.g.wed,cx:u,cy:y,x0:u-12,x1:u+12,y0:y-8,y1:y+8})}
      if(c.g.number) put({kind:'number',path:n.path+'#'+c.g.number,n:c.g.number,cx:x+c.g.union,x0:x+c.g.union-20,x1:x+c.g.union+20,y0:y-25,y1:y-7})
    }
    if(!n.main&&n.count&&!n.open) put({kind:'more',p:n.p,n:n.count,path:n.path+'*',of:n.path,x0:x-W/2,x1:x+W/2,y0:y+r+7+text(n.p,T)+FOOT,y1:y+r+41+text(n.p,T)+FOOT})
    const shown=n.gs.filter(g=>g.nodes?.length)
    shown.forEach((g,i)=>{
      const u=x+g.union,next=Y[n.depth+1],b=bar(n.depth+1,i),from=g.p?y:g.by?Math.min(b,y+r+7+text(g.by.p,T)+(go?.id===g.by.p.id?28:0)+FOOT):beside?y+up[n.depth]:y+r+7+text(n.p,T)+FOOT
      const heir=g.nodes.find(k=>k.main),weak=kindOf(n.p)||(looseUp(heir?.p)?'probable':''),spine=heir&&(weak?'on-'+weak:'on')
      draw(spine||'sure',`M${u} ${from}V${b}`,[u,u],[from,b])
      const down=(k,kind)=>{
        const kx=x+k.x+k.cells[0].at,to=next-(flat[k.depth]&&k.main?up[k.depth]:R)
        draw(kind,`M${u} ${b}`+(Math.round(kx-u)?`H${kx}`:'')+`V${to}`,[u,kx],[b,to])
        return kx
      }
      for(const k of g.nodes) if(k!==heir) down(k,({probable:'probable',lead:'lead'})[standingDown(k.p)]||'sure')
      if(!heir) return
      const kx=down(heir,spine)
      if(n.others>0&&!n.wide) {
        // +7 syskon, at the end of the line that the brothers and sisters hang from.
        const s=heir.cells[0].at>0?1:-1,edge=kx+s*(r+8)
        draw('sure',`M${kx} ${b}H${edge}`,[kx,edge],[b,b])
        put({kind:'sibs',path:n.path+'~',of:n.path,caption:siblingCount(db,n.gs.flatMap(g=>g.kids).filter(k=>k.id!==heir.p.id),true),p:heir.p,s,x0:s<0?edge-92:edge,x1:s<0?edge:edge+92,y0:b-12,y1:b+12})
      }
    })
    if(n.wide&&opened.has(n.path)&&shown.length) {const u=x+shown[0].union,b=bar(n.depth+1);put({kind:'fold',p:n.p,of:n.path,path:n.path+'-',x0:u-18,x1:u+18,y0:b-18,y1:b+18})}
    for(const g of shown) for(const k of g.nodes) set(k,x+k.x)
  })(start,0)
  const mainRow=new Map(items.filter(n=>n.line).map(n=>[n.p.id,n]))
  return {items,lines,byPath:new Map(items.map(n=>[n.path,n])),mainRow,box:{x0:box.x0-4,y0:box.y0-8,x1:box.x1+4,y1:box.y1+10},m,shown:chain.length,all:line.chain.length,first:find(db.people,chain[0]),spine:mainRow.get(chain.at(-1))?.cx??0}
}

// 'gift med Anna Ek · Ingift': a husband or wife who is not a blood relative is marked in the tree too.
const mateWords=(db,p,married)=>[t(married?'married to {name}':'with {name}',{name:shortName(p)}),outsideWord(db,p.id)].filter(Boolean).join(' · ')
const about=(db,p,word=kinWord(db,p.id))=>[named(p),word,outsideWord(db,p.id),years(p),statusWord(standing(p))].filter(Boolean).join(' · ')
const Who=memo(function Who({from,n,db,on,m,lang,over,step,quiet,many,s2,lit,mark,act,toggle,follow,wedding}) {
  if(n.kind==='rings') return <RingButton {...{db,lang}} e={find(db.events,n.ring)} x={n.cx} y={n.cy} open={wedding}/>
  const {p,kind}=n,at={'--gapx':m.r*2+'px','--r':m.r+'px','--n':p&&(callName(p).length*.6).toFixed(2),'--w':n.x1-n.x0+'px',width:n.x1-n.x0,height:n.y1-n.y0,transform:`translate(${n.x0}px,${n.y0}px)`}
  if(kind==='number') return <span className="number" style={at}>({n.n})</span>
  if(kind==='fold') return <button className="more fold" style={at} aria-label={t('Hide the relatives of {name}',{name:named(p)})} onClick={()=>toggle(n,false)}><span><Minus/></span></button>
  if(kind==='sibs') return <button className={'sibs '+(n.s<0?'left':'right')} style={at} aria-label={n.caption+' · '+t('Show the brothers and sisters of {name}',{name:named(p)})} onClick={()=>toggle(n,true)}>{n.caption}</button>
  if(kind==='more') return <button className="more unfold" style={at} aria-label={t('Show the children of {name}',{name:named(p)})} onClick={()=>toggle(n,true)}><span>{t('+{n} children',{n:n.n})}</span></button>
  if(kind==='mate') return <button className="mate" style={at} aria-description={about(db,p)} title={named(p)} onClick={()=>act(n)}><Mark s={standing(p)}/>{mateWords(db,p,n.married)}</button>
  const s=standing(p),word=n.word,r=kind==='mini'?MINI:m.r,card=kind==='card',born=!over&&kind!=='mini'&&birthplace(db,p),shown=years(p)||word
  const face={width:r*2,height:r*2,left:n.cx-n.x0-r,top:n.cy-n.y0-r}
  const words=card?{width:m.out,top:over?n.cy-n.y0:n.cy-n.y0-(n.h+(n.go?28:0))/2,...(n.s<0?{left:4}:{right:4})}:{left:0,right:0,top:n.cy-n.y0+r+(kind==='mini'?5:7)}
  return <>
    <button data-at={n.path} data-p={p.id} className={'soul '+kind+(kind==='mini'?' ':' pcard ')+s+' '+sideClass(db,p.id)+(n.line?' main':'')+(card?n.s<0?' to-left':' to-right':'')+(on?' on':'')+(lit?' '+lit:'')} style={at} aria-label={quiet?about(db,p,word):undefined} aria-description={[about(db,p,word),many>0&&placeText(many,s2)].filter(Boolean).join(' · ')} title={about(db,p,word)} onClick={()=>act(n)}>
      {kind!=='mini'&&<span className="band" style={card?{width:over?6:r+8,...n.s<0?{right:0}:{left:0}}:{height:over?6:m.pad+r}}/>}
      <Portrait p={p} style={face}/>
      <span className="words" style={words}>
        {over&&<Mark s={s}/>}
        {!quiet&&<b style={over?undefined:fitted(shortName(p),n.x1-n.x0-(card?r*2+22:kind==='mini'?12:16),kind==='mini'?13.5:m.card<110?13.6:14.5,kind==='mini'?.6:.65)}>{kind==='mini'&&!shown&&!over&&<Mark s={s}/>}{over&&!card?callName(p):shortName(p)}{over&&many>0&&<sup className="times-far">×{many}</sup>}</b>}
        {!over&&(shown||kind!=='mini')&&<small><Mark s={s}/>{shown||(s==='lead'?statusWord(s):'')}</small>}
        {!over&&word&&years(p)&&<small className="kin">{word}</small>}
        {!over&&n.note&&<small>{n.note}</small>}
        {born&&<i className="born">{born}</i>}
      </span>
    </button>
    {many>0&&!over&&<Times n={many} s={s2} why={whatAndWhy(db,p.id,from)} on={!!lit} name={named(p)} right={card&&n.s>0} x={card&&n.s>0?n.x1:n.x0} y={n.y0} open={()=>mark(p.id,n.place)}/>}
    {kind!=='mini'&&step>1&&(r>26||step>2)&&<span className={'play-at'+(r>26?'':' small')} style={{width:r*2,height:r*2,transform:`translate(${n.cx-r+(card?0:4)}px,${n.cy-r}px)`}}><BookButton db={db} id={p.id}/></span>}
    {n.go&&!over&&<button className={'follow'+(card?n.s<0?' to-left':' to-right':'')} style={{width:n.x1-n.x0+(card?0:16),...(card?{[n.s<0?'paddingRight':'paddingLeft']:r*2+20}:{}),transform:`translate(${n.x0-(card?0:8)}px,${card?n.cy+(n.h+28)/2-28:n.y1-FOOT-28+6}px)`}}
      aria-label={t(n.go.path.endsWith('1')?'Follow her line upwards: {name}':'Follow his line upwards: {name}',{name:named(p)})} onClick={()=>follow(n)}><ArrowUp/>{t(!card&&m.card<110?n.go.path.endsWith('1')?'Her line':'His line':n.go.path.endsWith('1')?'Follow her line':'Follow his line')}</button>}
  </>
})
export function Descent({apart,from,db,plan,win,selected,lang,several,states,twin,mark,act,toggle,follow,wedding}) {
  const {m}=plan,paths={},over=!!win.over,whos=[]
  for(const l of plan.lines) if(l.x1>win.x0&&l.x0<win.x1&&l.y1>win.y0&&l.y0<win.y1) paths[l.kind]=(paths[l.kind]||'')+l.d
  // Far out only portraits and names are left, and the names keep their size on the screen (see .over in styles.css).
  for(const n of plan.items) {
    if(over&&!['soul','card','mini'].includes(n.kind)) continue
    if(win.whole?n.x0<win.x0||n.x1>win.x1||n.y0<win.y0||n.y1>win.y1:n.x1<win.x0||n.x0>win.x1||n.y1<win.y0||n.y0>win.y1) continue
    const who=<Who key={n.path} {...{from,n,db,m,lang,over,mark,act,toggle,follow,wedding}} many={n.place!=null&&several?.get(n.p.id)?.length||0} s2={n.place!=null?states?.get(n.place):undefined} lit={twinClass(twin,n.p?.id,n.place)} step={win.step} on={selected===n.p?.id} quiet={over&&!n.line&&n.kind!=='card'&&((n.x1-n.x0)*win.k+8)/(callName(n.p).length*.54)<7}/>
    whos.push(apart?.(n.p?.id)?<div key={n.path} className="aside">{who}</div>:who)
  }
  return <>
    <svg className="lines" {...frame(win)} aria-hidden="true">
      {['union','sure','probable','lead','on','on-probable','on-lead'].map(k=>paths[k]&&<path key={k} className={'line-'+k} d={paths[k]}/>)}
    </svg>
    <div className={[over&&'over',m.card<110&&'narrow'].filter(Boolean).join(' ')||undefined}>{whos}</div>
  </>
}
