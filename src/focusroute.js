// Which person is in the middle of the focus view, and the way that was walked to them. The address and the browser's steps are written by route.js; the way is kept in the step, so a reload shows the same trail.
import {useCallback,useMemo,useRef,useState} from 'react'
import {find} from './model'
import {readerOf} from './reader'
import {goodWay,stepTo,wayTo} from './focusmodel'

export function useFocus(db,shown) {
  const [place,setPlace]=useState({}),id=find(db.people,place.id)?place.id:readerOf(db)
  const way=useMemo(()=>goodWay(db,place.way,id)?place.way:wayTo(db,id),[db,place,id])
  const now=useRef({});now.current={db,id,way,shown}
  // via = the people between the one in focus and the next one, for somebody who is more than one step away. way = a way that is already known.
  const go=useCallback((next,{via=[],way:known}={})=>{
    const {db,id,way,shown}=now.current
    // The same person again, but along another line, is a step of its own.
    if(!find(db.people,next)||shown&&next===id&&(!known||known.join()===way.join())) return
    setPlace({id:next,way:goodWay(db,known,next)?known:shown?[...via,next].reduce((w,x)=>stepTo(db,w,x),way):wayTo(db,next)})
  },[])
  // put = what an address or a step in the history says.
  const put=useCallback((id,way)=>setPlace({id,way}),[])
  return {id,way,go,put}
}
