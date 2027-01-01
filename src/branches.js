// The Stamtavla of a family with both parents of everybody: where each couple stands when the husband's parents and the wife's parents are shown above a card.
// One rule: his parents stand straight above the card, hers to the right of them. So the line of the family is a straight column, and both couples fit the width of a phone.
// Everything here is counted in columns (one card and the gap after it). Families.jsx draws it.
export const upKey=q=>'up|'+q
// at = path -> person. line.paths = the lines that are always there. ways.all = how many generations back everybody has both parents shown (0 = only the parents of those who married into a line); above that the lines go on as usual. ways.part = the side of the family the chart is about: the parents beside it stay closed until somebody opens them; ways.opened and ways.closed = what the reader has changed.
// again(q) = whether the person at q already stands nearer in this chart. With every branch open, what is above such a couple is folded, because it is drawn there. A tap unfolds all of it (free).
// base = the widest step between two people who have a card each at the bottom of the chart, so that the nearest generations stay together on the screen when the branches above are wide.
export function branches(at,line,count,ways,base,again=()=>false) {
  const all=ways.all||0,from=all&&ways.part!=null?ways.part.length:1
  const on=q=>line.paths.some(l=>l.startsWith(q)),many=q=>line.paths.filter(l=>l.startsWith(q)).length>1
  const parents=q=>q.length<count-1?['0','1'].map(b=>q+b).filter(p=>at.has(p)):[],known=q=>parents(q).length>0
  // The sign on the card of a couple: whose parents it shows or hides. The one on the line is never hidden.
  function sign(q,both,free) {
    const line=both.some(on),who=both.filter(p=>known(p)&&!on(p)),key=upKey(q),wide=q.length+2<=all,repeat=Number.isFinite(all)&&wide&&!line&&!free&&who.length>0&&who.every(again)
    // The couple nearest to the starting person was chosen in the heading (Tobias träd), so the other side is closed there.
    return who.length?{of:key,who,repeat,open:ways.opened.has(key)||!ways.closed.has(key)&&q.length>=from&&(wide&&!repeat||line)}:null
  }
  // The parents of q and everybody above them. right[i] = the last column that is used, i generations up; the first one is always 0.
  function above(q,free) {
    const both=parents(q)
    if(!both.length) return null
    const main=both.find(on)||both[0],more=sign(q,both,free),couple={child:q,x:0,lines:[main],mate:both.find(p=>p!==main),split:false,more},list=[couple],right=[0]
    let first=true
    for(const p of both) if(on(p)||more?.open) {
      const b=above(p,free||more?.repeat)
      if(!b) continue
      const shift=first?0:Math.max(...b.right.map((_,i)=>right[i+1]==null?0:right[i+1]+1));first=false
      for(const c of b.list) c.x+=shift
      b.right.forEach((x,i)=>{right[i+1]=Math.max(right[i+1]??0,x+shift)})
      list.push(...b.list)
    }
    return {list,right}
  }
  // The bottom of the chart: down to where every line is alone, each of two who both have lines has a card.
  const leaves=[],place=new Map(),couples=[],hers=new Set(),lean=new Map()
  ;(function find(q){
    if(!many(q)){leaves.push({q,b:above(q)});return}
    const both=parents(q)
    if(!both.length){leaves.push({q,b:null});return}
    const open=sign(q,both)?.open
    for(const p of both) if(on(p)) find(p); else if(open) leaves.push({q:p,b:above(p),mate:true})
  })('')
  const used=[]
  for(const [i,l] of leaves.entries()) {
    const rows=[...l.mate?[]:[[l.q.length,0]],...(l.b?.right||[]).map((x,i)=>[l.q.length+1+i,x])]
    l.at=Math.max(i?leaves[i-1].at+1:0,...rows.map(([d])=>used[d]==null?0:used[d]+1))
    for(const [d,x] of rows) used[d]=l.at+x
  }
  const near=leaves.filter(l=>!l.mate),level=leaves.every(l=>!l.mate&&l.q.length===leaves[0].q.length)
  near.forEach((l,i)=>{l.step=i?Math.min(l.at-near[i-1].at,level?base:Infinity):0;l.x=i?near[i-1].x+l.step:l.at})
  // The nearest generations stand under the middle of the branches. When these are so wide that nobody's line would then be on the screen, one of the lines in the middle goes straight up instead.
  if(level) {const off=near.map(l=>l.at-l.x),low=off[(near.length-1)>>1],high=off[near.length>>1],move=high-low>2?low:off.reduce((a,b)=>a+b,0)/off.length;for(const l of near) l.x+=move}
  near.forEach((l,i)=>{const step=Math.min(l.step||Infinity,near[i+1]?.step||Infinity);place.set(l.q,{x:l.x,span:step===Infinity?1:step})})
  const whole=near.at(-1).x-near[0].x+1
  ;(function set(q){
    if(place.has(q)) return place.get(q).x
    const both=parents(q),lines=both.filter(on),xs=lines.map(set),x=(xs[0]+xs.at(-1))/2
    couples.push({child:q,x,lines,mate:both.find(p=>!on(p)),split:lines.length>1,more:lines.length>1?null:sign(q,both)});place.set(q,{x,span:Math.max(1,q?Math.abs(xs[0]-xs.at(-1)):whole)});return x
  })('')
  for(const l of leaves) for(const c of l.b?.list||[]) {c.x+=l.at;couples.push(c)}
  for(const c of couples) {if(c.mate) hers.add(c.mate);for(const q of c.lines) if(!place.has(q)) place.set(q,{x:c.x,span:1})}
  // Lines that turn on their way down to the bottom never cross: the one that ends nearest to the middle turns highest.
  const left=near.filter(l=>l.b&&l.at<l.x-.01),right=near.filter(l=>l.b&&l.at>l.x+.01)
  left.forEach((l,i)=>lean.set(l.q,i));right.forEach((l,i)=>lean.set(l.q,right.length-1-i))
  return {couples,place,hers,lean,tops:[...new Set(line.paths.map(l=>l.slice(0,count-1)))]}
}
