// The small round play button on a portrait: it opens the person's booklet. Used in the booklets and made for the person cards in the tree.
// It is part of the first screen's code and therefore small: nothing of the reader or of the booklets is fetched or worked out before it is pressed.
//   <span style={{position:'relative'}}> …the round portrait… <BookButton db={db} id={p.id}/> </span>
// Put it beside the card's own button, never inside it: a button may not hold another button.
import React,{memo} from 'react'
import {find} from './model'
import {shortName,t} from './i18n'
import {openBooklet,personHasBook} from './bookroute'

export const PlayButton=memo(function PlayButton({id,name}) {
  return <button type="button" className="book-play" aria-label={t('Open the booklet about {name}',{name})} onClick={e=>{e.stopPropagation();openBooklet('person:'+id)}}>
    <span><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M11.4 9.1v9.8a.6.6 0 0 0 .9.5l7.7-4.9a.6.6 0 0 0 0-1l-7.7-4.9a.6.6 0 0 0-.9.5z"/></svg></span>
  </button>
})
// Nothing for a person without a booklet (see personHasBook in bookroute.js).
export function BookButton({db,id}) {
  const p=find(db.people,id)
  return personHasBook(db,p)?<PlayButton id={id} name={shortName(p)}/>:null
}
