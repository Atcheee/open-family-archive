// Pan and zoom for the tree and the document view. It moves one layer with a CSS transform and never asks React to draw per frame.
// One finger or the mouse pans, two fingers or the wheel zoom, two quick taps go closer to that place. A tap on somebody waits a moment to see whether a second one follows. changed(view) is called once per painted frame.
export const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches
const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))

// While something moves, the layer is stretched by the transform, which is fast. Safari on the iPhone does not draw a stretched layer again by itself, so names stayed blurred after a zoom.
// So when it rests, nothing is stretched: real(z) lays the contents out at their real size z, and the transform only moves them. Below 1 the contents keep their size and are made smaller, which is always sharp.
export function panZoom(box,world,{limits,changed,keep,real}) {
  const v={x:0,y:0,k:1},points=new Map()
  let frame=0,rest=0,thrown=0,rect=null,start=null,dragged=false,speed=[0,0],at=0,caught=false,z=1,settling=0,touch=false,tapped=null,waiting=0,swallow=0
  const paint=()=>{
    frame=0
    // In a long pinch it is laid out anew on the way, so that it is never enlarged more than 1.7 times.
    if(real&&v.k/z>1.7&&!box.classList.contains('glide')) real(z=v.k)
    world.style.transform=`translate3d(${v.x}px,${v.y}px,0) scale(${v.k/z})`
    changed?.(v)
  }
  const ask=()=>{keep?.(v);frame||=requestAnimationFrame(paint)}
  // The sharp picture: no 3D, no layer of its own, no enlargement, and whole pixels.
  const settle=()=>{
    clearTimeout(settling);cancelAnimationFrame(frame);frame=0
    box.classList.remove('glide','moving')
    const next=real?Math.max(1,v.k):1,dot=1/(window.devicePixelRatio||1),whole=n=>Math.round(n/dot)*dot
    if(next!==z){z=next;real(z)}
    world.style.transform=`translate(${whole(v.x)}px,${whole(v.y)}px)`+(v.k===z?'':` scale(${v.k/z})`)
    box.dataset.k=v.k
    changed?.(v,true)
  }
  const glide=()=>{const soft=!still();box.classList.toggle('glide',soft);paint();clearTimeout(settling);if(soft) settling=setTimeout(settle,270); else settle()}
  // The layer is held by the graphics card while it moves. When it rests it is drawn again, so that text is sharp at the new size.
  const moving=()=>{
    box.classList.remove('glide');box.classList.add('moving')
    clearTimeout(settling);clearTimeout(rest);rest=setTimeout(settle,160)
  }
  const zoom=(k,x,y)=>{
    const [low,high]=limits(x,y,v),next=clamp(k,low,high),f=next/v.k
    v.x=x-(x-v.x)*f;v.y=y-(y-v.y)*f;v.k=next
  }
  const place=e=>[e.clientX-rect.left,e.clientY-rect.top]
  const halt=()=>{cancelAnimationFrame(thrown);thrown=0}
  function down(e) {
    if(e.button>0) return
    if(!points.size){caught=!!thrown;touch=e.pointerType==='touch'}
    halt()
    if(!points.size){rect=box.getBoundingClientRect();dragged=false;start=place(e);speed=[0,0]}
    points.set(e.pointerId,place(e));at=e.timeStamp
  }
  function move(e) {
    const old=points.get(e.pointerId)
    if(!old) return
    const now=place(e)
    if(!dragged) {
      if(points.size<2&&Math.hypot(now[0]-start[0],now[1]-start[1])<(e.pointerType==='mouse'?4:8)) return
      dragged=true
      for(const id of points.keys()) try{box.setPointerCapture(id)}catch{/* the finger is already lifted */}
    }
    if(points.size===2) {
      const other=[...points].find(([id])=>id!==e.pointerId)[1]
      const before=Math.hypot(old[0]-other[0],old[1]-other[1])||1,after=Math.hypot(now[0]-other[0],now[1]-other[1])
      v.x+=(now[0]-old[0])/2;v.y+=(now[1]-old[1])/2
      zoom(v.k*after/before,(now[0]+other[0])/2,(now[1]+other[1])/2)
      speed=[0,0]
    } else {
      v.x+=now[0]-old[0];v.y+=now[1]-old[1]
      const ms=Math.max(1,e.timeStamp-at)
      speed=[0,1].map(i=>speed[i]*.6+(now[i]-old[i])/ms*.4)
    }
    at=e.timeStamp
    points.set(e.pointerId,now);moving();ask()
  }
  function up(e) {
    if(!points.delete(e.pointerId)||points.size) return
    if(!dragged) {
      if(!touch||e.type==='pointercancel'||caught) return
      const now=place(e),twice=tapped&&e.timeStamp-tapped.at<320&&Math.hypot(now[0]-tapped.x,now[1]-tapped.y)<36
      tapped=twice?null:{x:now[0],y:now[1],at:e.timeStamp}
      if(twice) {
        clearTimeout(waiting);swallow=performance.now()
        zoom(v.k*2,...now);keep?.(v);glide()
      }
      return
    }
    tapped=null
    // A short glide after a flick.
    if(e.timeStamp-at>60||Math.hypot(...speed)<.25||still()) return
    let last=performance.now()
    const go=now=>{
      const ms=Math.min(40,now-last);last=now
      v.x+=speed[0]*ms;v.y+=speed[1]*ms
      speed=speed.map(s=>s*Math.exp(-ms/260))
      moving();keep?.(v);paint()
      thrown=Math.hypot(...speed)>.03?requestAnimationFrame(go):0
    }
    thrown=requestAnimationFrame(go)
  }
  function wheel(e) {
    e.preventDefault();halt()
    const r=box.getBoundingClientRect(),unit=e.deltaMode===1?16:e.deltaMode===2?r.height:1
    zoom(v.k*Math.exp(clamp(-e.deltaY*unit*(e.ctrlKey?.01:.0017),-.6,.6)),e.clientX-r.left,e.clientY-r.top)
    moving();ask()
  }
  const click=e=>{
    if(!e.isTrusted) return
    const stop=()=>{e.stopPropagation();e.preventDefault()}
    // Not a tap: the end of a drag, a finger that stopped a glide, or the second of two taps.
    if(e.detail!==0&&(dragged||caught||performance.now()-swallow<400)) return stop()
    if(!touch||e.detail===0||e.target.closest('button:not(.node,.soul)')) return
    stop();clearTimeout(waiting)
    const {target,clientX,clientY}=e
    waiting=setTimeout(()=>target.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,clientX,clientY})),240)
  }
  // Safari would otherwise zoom the whole page when two fingers are used.
  const gesture=e=>e.preventDefault()
  // Focus with the keyboard may scroll the box; the layer is moved by its transform only.
  const scroll=()=>{box.scrollLeft=0;box.scrollTop=0}
  const events=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['scroll',scroll]]
  for(const [name,f] of events) box.addEventListener(name,f)
  box.addEventListener('wheel',wheel,{passive:false})
  box.addEventListener('click',click,true);box.addEventListener('gesturestart',gesture)
  return {
    view:v,
    set(next,soft) {
      halt();Object.assign(v,next);keep?.(v)
      if(frame){cancelAnimationFrame(frame);frame=0}
      clearTimeout(rest)
      if(soft) glide(); else {paint();settle()}
    },
    zoomBy(f) {
      halt();zoom(v.k*f,box.clientWidth/2,box.clientHeight/2);keep?.(v)
      clearTimeout(rest);glide()
    },
    destroy() {
      halt();cancelAnimationFrame(frame);clearTimeout(rest);clearTimeout(waiting);clearTimeout(settling)
      for(const [name,f] of events) box.removeEventListener(name,f)
      box.removeEventListener('wheel',wheel);box.removeEventListener('click',click,true);box.removeEventListener('gesturestart',gesture)
    },
  }
}
