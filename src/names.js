// Finds the people of a chapter in its running text. The story and the booklets use the same rules.
import {find} from './model'
import {callName,named,shortName} from './i18n'

export const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
export const words=p=>named(p).replace(/\s*\(.*?\)/g,'').trim().split(/\s+/)
// Turns the first mention of each person into a link: [text, 'p', id]. Only names that can mean one person here are linked. skip = people who are left as plain text.
export function linkNames(db,text,people,seen=new Set(),skip=()=>false) {
  const forms=new Map(),add=(s,id)=>{if(s&&s.length>2){if(!forms.has(s)) forms.set(s,new Set());forms.get(s).add(id)}}
  for(const p of people) {
    const w=words(p),c=callName(p)
    for(const s of [w.join(' '),shortName(p),w.slice(0,2).join(' '),w[0]+' '+w.at(-1),c,w[0]]) add(s.replace(/[,;]/g,''),p.id)
  }
  const usable=[...forms.keys()].sort((a,b)=>b.length-a.length)
  if(!usable.length) return [text]
  const re=new RegExp(`(?<!\\p{L})(?:${usable.map(esc).join('|')})(?=s?(?!\\p{L}))`,'gu'),out=[]
  let at=0
  for(const m of text.matchAll(re)) {
    const ids=forms.get(m[0]),id=[...ids][0],p=ids.size===1&&find(db.people,id)
    const alone=!m[0].includes(' ')&&(/^s? \p{Lu}/u.test(text.slice(m.index+m[0].length))||/[^.!?:”"] ?$/.test(text.slice(0,m.index))&&/(?:^|[^.!?] )\p{Lu}\p{L}* $/u.test(text.slice(0,m.index)))
    if(!p||alone||seen.has(id)||skip(p)) continue
    seen.add(id)
    if(m.index>at) out.push(text.slice(at,m.index))
    out.push([m[0],'p',id]);at=m.index+m[0].length
  }
  if(at<text.length) out.push(text.slice(at))
  return out
}
