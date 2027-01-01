// Lays the blocks of a booklet out on pages. The blocks have been drawn once, out of sight, at the width of a page (Measure in BookReader.jsx), and are measured here.
// A paragraph that does not fit is cut between two lines, at least two on each side. A heading is never last on a page. A picture stays with its caption;
// when it does not fit it is made a little smaller, or it goes to the next page and the text after it moves up.
const HEADINGS={h:1,h3:1,name:1},TEXT={p:1,quote:1,bridge:1}

// The room above a block, in lines. Nothing at the top of a page.
function gap(a,b) {
  if(b.k==='h') return 2.4
  if(b.k==='h3') return a.k==='h'?.6:1.4
  if(b.k==='meta'||b.k==='under') return .1
  if(b.k==='quote') return b.first?.7:0
  if(b.k==='bridge') return 1.1
  if(b.k==='p') return b.item?.35:b.note?a.k==='meta'?.5:.8:a.k==='p'&&!a.note?0:a.k==='h3'?.2:.6
  if(b.k==='row') return a.k==='row'?0:.3
  if(b.k==='toc') return a.k==='toc'?0:.6
  if(b.k==='today') return .7
  return .8
}
// Where line k of the paragraph begins, counted in letters.
function lineStart(el,k,L) {
  const nodes=[],walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
  let length=0
  for(let n;n=walk.nextNode();) {nodes.push([length,n]);length+=n.length}
  const top=el.getBoundingClientRect().top+k*L,range=document.createRange()
  const below=i=>{
    for(;i<length;i++) {
      const [from,node]=nodes.findLast(x=>x[0]<=i)
      range.setStart(node,i-from);range.setEnd(node,i-from+1)
      const r=range.getClientRects(),box=r[r.length-1]
      if(box?.height&&box.width) return (box.top+box.bottom)/2>top
    }
    return true
  }
  let a=0,b=length
  while(a<b) {const m=(a+b)>>1;if(below(m)) b=m;else a=m+1}
  return a
}
// sections: [{key,blocks,fresh,center}], els: the drawn blocks in the same order, L = height of a line, H = height of the text on a page.
export function paginate(sections,els,L,H) {
  const size=els.map(list=>list.map(el=>el.getBoundingClientRect().height)),pages=[],starts=[]
  let page,y,last
  const turn=(ci,pos)=>{page={start:{ci,pos},items:[]};y=0;last=null;pages.push(page)}
  sections.forEach((s,ci)=>{
    const waiting=[]
    const blocks=s.blocks,tall=size[ci],lines=i=>Math.round(tall[i]/L)
    const small=(b,i)=>b.k==='fig'?tall[i]-b.h*.32:tall[i]
    // A heading needs room for itself and for the beginning of what it stands over.
    const need=i=>{
      let sum=0,j=i
      while(j<blocks.length) {
        if(j>i) sum+=gap(blocks[j-1],blocks[j])*L
        const b=blocks[j]
        if(TEXT[b.k]) return sum+(lines(j)<4?tall[j]:2*L)
        sum+=small(b,j)
        if(!HEADINGS[b.k]&&b.k!=='meta'&&b.k!=='under') return sum
        j++
      }
      return sum
    }
    const put=(b,i,more={},height=tall[i],mt=last?gap(last,b)*L:0)=>{page.items.push({ci,bi:i,mt,...more});y+=mt+height;last=b}
    const flush=pos=>{while(waiting.length) {const i=waiting.shift(),b=blocks[i];if(last&&y+gap(last,b)*L+small(b,i)>H) turn(ci,pos);picture(b,i)}}
    const picture=(b,i)=>{
      const room=H-y-(last?gap(last,b)*L:0),scale=Math.min(1,Math.max(.3,1-(tall[i]-room)/b.h))
      put(b,i,scale<1?{scale}:{},tall[i]-b.h*(1-scale))
    }
    if(!page||s.fresh||y+gap({},{k:'h'})*L+Math.max(need(0),H*.3)>H) turn(ci,0)
    page.center||=!!s.center
    starts[ci]=pages.length-1
    blocks.forEach((b,i)=>{
      let from=0,n=TEXT[b.k]?lines(i):0,done=0
      const room=()=>H-y-(last?(from?0:gap(last,b)*L):0)+.5
      if(b.k==='fig') {
        if(!last||tall[i]<=room()||small(b,i)<=room()) picture(b,i)
        else if(TEXT[blocks[i+1]?.k]) waiting.push(i)
        else {turn(ci,i);flush(i);if(y+tall[i]>H&&last&&small(b,i)>room()) turn(ci,i);picture(b,i)}
        return
      }
      if(!n) {
        if((HEADINGS[b.k]||b.k==='meta')&&waiting.length) flush(i)
        if(last&&need(i)>room()&&!(b.k==='meta'&&HEADINGS[last.k])) {turn(ci,i);flush(i);if(last&&need(i)>room()) turn(ci,i)}
        put(b,i)
        return
      }
      const len=els[ci][i].textContent.length
      while(true) {
        const free=Math.floor(room()/L),left=n-done
        if(left<=free||(!last&&free<4)) {put(b,i,from?{from,to:len}:{},left*L);break}
        const k=Math.min(free,left-2)
        if(k>=2) {
          const to=from===0&&!done?lineStart(els[ci][i],k,L):lineStart(els[ci][i],done+k,L)
          put(b,i,{from,to},k*L);from=to;done+=k
        }
        turn(ci,i+Math.min(.99,Math.round(from/len*100)/100));flush(i+.5)
      }
    })
    flush(blocks.length)
  })
  // Link consecutive pages of prose within each chapter. A picture may
  // occupy a whole page between them, so use the actual reader page indices.
  let previous
  pages.forEach((leaf,index)=>{
    for(const item of leaf.items) {
      const block=sections[item.ci].blocks[item.bi]
      if(!TEXT[block.k]) continue
      if(previous?.ci===item.ci && previous.index!==index) {
        pages[previous.index].continuesOn=index+1
        leaf.continuedFrom=previous.index+1
      }
      previous={ci:item.ci,index}
    }
  })
  return {pages,starts}
}

// ---- The shape of a picture, before it is shown: from the first bytes when the picture is packed in the page, otherwise from the small version.
const shapes=new Map()
export const shapeOf=b=>shapes.get(b.src)||1.5
function packed(src) {
  const from=src.indexOf(',')+1
  for(const n of [4096,262144]) {
    const s=atob(src.slice(from,from+n-n%4).replace(/=*$/,'').replace(/^(.*)$/s,x=>x.slice(0,x.length-x.length%4))),at=i=>s.charCodeAt(i),le=i=>at(i)|at(i+1)<<8,be=i=>at(i)<<8|at(i+1)
    if(s.startsWith('RIFF')) {
      const kind=s.slice(12,16)
      if(kind==='VP8 ') return (le(26)&0x3fff)/(le(28)&0x3fff)
      if(kind==='VP8L') {const v=at(21)|at(22)<<8|at(23)<<16|at(24)<<24;return ((v&0x3fff)+1)/((v>>14&0x3fff)+1)}
      return (1+(le(24)|at(26)<<16))/(1+(le(27)|at(29)<<16))
    }
    if(at(0)===0x89) return be(18)/be(22)
    if(at(0)!==0xff) return
    for(let i=2;i<s.length-9;) {
      if(at(i)!==0xff){i++;continue}
      const m=at(i+1)
      if(m>=0xc0&&m<=0xcf&&![0xc4,0xc8,0xcc].includes(m)) return be(i+7)/be(i+5)
      i+=2+be(i+2)
    }
  }
}
const loaded=src=>new Promise(done=>{const img=new Image();img.onload=()=>done(img.naturalWidth/img.naturalHeight);img.onerror=()=>done();img.src=src})
export async function learnShapes(blocks,patience=2500) {
  const open=blocks.filter(b=>b.k==='fig'&&b.src&&!shapes.has(b.src)),far=[]
  for(const b of open) {
    let shape
    if(b.src.startsWith('data:')) {try{shape=packed(b.src)}catch{/* asked of the browser below */}}
    if(shape>0) shapes.set(b.src,shape)
    else far.push(loaded(b.thumb||b.src).then(x=>{if(x>0) shapes.set(b.src,x)}))
  }
  if(far.length) await Promise.race([Promise.all(far),new Promise(r=>setTimeout(r,patience))])
}
