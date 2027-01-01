// The main menu: the parts its rows are put in. App says which rows there are and what they do.
// On a computer these two stand side by side, on a phone under each other.
import React,{useId} from 'react'
import './menu.css'

export const MenuColumns=({children})=><div className="menu-columns">{children}</div>
export function MenuGroup({name,note,children}) {
  const id=useId()
  return <section className="menu-group" aria-labelledby={id}><h3 id={id}>{name}</h3><div className="menu-rows">{children}</div>{note&&<p>{note}</p>}</section>
}
