// The shelf with the booklets, and the reader. Fetched when they are needed (they are part of the page in the one-file version).
import './bookwords'
import React,{memo,useMemo} from 'react'
import {t} from './i18n'
import {anyBook,shelf} from './bookbuild'
import {address} from './bookroute'
import {Cover} from './BookCover'
import './books.css'
export {BookReader} from './BookReader'

export const Shelf=memo(function Shelf({db,side,lang,openBook}) {
  const books=useMemo(()=>shelf(db,side),[db,side,lang])
  const open=(e,id)=>{if(e.metaKey||e.ctrlKey||e.shiftKey) return;e.preventDefault();openBook(id)}
  return <div className="bk-shelf">
    <ul>{books.map(b=><li key={b.id}><a href={address(b.id)} data-book={b.id} onClick={e=>open(e,b.id)}><Cover {...{title:b.title,sub:b.sub,pattern:b.pattern,colour:b.colour}}/></a></li>)}</ul>
    <p>{t('Every ancestor and every place also has a booklet, at the bottom of its page.')}</p>
    <button className="link" onClick={()=>openBook(anyBook(db,side))}>{t('Open one at random')}</button>
  </div>
})
