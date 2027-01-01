// Whose tree it is. db.root is the archive's own starting person and stays that. The reader may be somebody else in the family: the views then start from them.
// Every view asks readerOf(db) and nothing else. asReader puts the choice on the data, as a new db object, so that everything worked out from it (per in model.js) is worked out anew.
// The choice stands beside the data in the browser, under a key without a version, so a new version of the archive does not touch it. It is never saved with the reader's changes.
import {find,per} from './model'

export const readerOf=db=>db.reader||db.root
// Without a choice, or with somebody whom the archive no longer has, the data is what it was.
export const asReader=(data,id)=>id&&id!==data.root&&find(data.people,id)?{...data,reader:id}:data
export const plain=db=>{if(!('reader' in db)) return db;const {reader,...data}=db;return data}
// The archive as its texts tell it: the story, the booklets and the facts are written from db.root, whoever reads them. tale = words such as Farfar would be wrong for this reader, so a name stands instead.
export const taleOf=db=>db.reader?per(db,'tale',()=>({...plain(db),tale:true})):db

// Whether the texts are told from somebody else than the one who reads.
export const notMine=db=>!!(db.tale||db.reader)

const KEY='open-family-archive-reader'
export const storedReader=()=>{try{return localStorage.getItem(KEY)}catch{return null}}
export const keepReader=id=>{try{id?localStorage.setItem(KEY,id):localStorage.removeItem(KEY)}catch{/* the choice lasts until the page closes */}}
// A personal link: ?jag=<person>. It is read once and taken out of the address; the rest of the address stays as it is.
let asked
export function askedReader() {
  if(asked===undefined) {
    const parts=location.search.slice(1).split('&').filter(Boolean),mine=parts.filter(x=>/^jag(=|$)/.test(x)),rest=parts.filter(x=>!mine.includes(x))
    try{asked=mine.length?decodeURIComponent(mine.at(-1).slice(4)):''}catch{asked=''}
    if(mine.length) try{history.replaceState(history.state,'',location.pathname+(rest.length?'?'+rest.join('&'):'')+location.hash)}catch{/* a file opened from disk in some browsers */}
  }
  return asked
}
