// Reads the little Markdown that CASE_STUDY.md uses: headings, paragraphs, lists, tables, pictures, bold, slanted and links. Nothing is drawn here (CaseStudy.jsx does that).
// A text in [brackets] that is no link is a place that the author has still to fill in. <!-- chart: 3 2 1 --> and <!-- shares of 36: Plain 34, Other 18 --> are drawings of their own.
const INLINE=/\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`|\[([^\]]+)\]\(([^)]+)\)|\[([^\]]+)\]/g
// A line of text as pieces: a string, or {k: 'b' | 'i' | 'code' | 'a' | 'todo', text, href}.
export function inline(text) {
  const out=[];let at=0
  for(const m of text.matchAll(INLINE)) {
    if(m.index>at) out.push(text.slice(at,m.index))
    out.push(m[1]!=null?{k:'b',text:m[1]}:m[2]!=null?{k:'i',text:m[2]}:m[3]!=null?{k:'code',text:m[3]}:m[4]!=null?{k:'a',text:m[4],href:m[5]}:{k:'todo',text:m[6]})
    at=m.index+m[0].length
  }
  if(at<text.length) out.push(text.slice(at))
  return out
}
export const slug=s=>s.toLowerCase().replace(/[^\p{L}\d]+/gu,'-').replace(/^-|-$/g,'')
const cells=l=>l.trim().replace(/^\||\|$/g,'').split('|').map(x=>inline(x.trim()))
export function blocks(source) {
  const out=[],lines=source.replace(/\r/g,'').split('\n');let i=0
  while(i<lines.length) {
    const l=lines[i],m=/^(#{1,3}) (.+)$/.exec(l),picture=/^!\[([^\]]*)\]\(([^)]+)\)$/.exec(l),chart=/^<!-- chart: ([\d ]+) -->$/.exec(l),shares=/^<!-- shares of (\d+): (.+) -->$/.exec(l)
    if(!l.trim()) i++
    else if(m) {out.push({k:'h'+m[1].length,text:m[2],id:slug(m[2])});i++}
    else if(picture) {out.push({k:'img',alt:picture[1],src:picture[2]});i++}
    else if(chart) {out.push({k:'chart',values:chart[1].trim().split(/\s+/).map(Number)});i++}
    else if(shares) {out.push({k:'shares',of:+shares[1],rows:shares[2].split(', ').map(x=>/^(.+) (\d+)$/.exec(x)).map(x=>[x[1],+x[2]])});i++}
    else if(/^\|/.test(l)) {const t=[];while(/^\|/.test(lines[i]||'')) t.push(lines[i++]);out.push({k:'table',head:cells(t[0]),rows:t.slice(2).map(cells)})}
    else if(/^(-|\d+\.) /.test(l)) {const items=[],k=/^-/.test(l)?'ul':'ol';while(/^(-|\d+\.) /.test(lines[i]||'')) items.push(inline(lines[i++].replace(/^(-|\d+\.) /,'')));out.push({k,items})}
    else {const p=[];while(lines[i]?.trim()&&!/^(#{1,3} |\||- |\d+\. |!\[|<!--)/.test(lines[i])) p.push(lines[i++].trim());out.push({k:'p',runs:inline(p.join(' '))})}
  }
  return out
}
// What is left before the text can be published: the places in brackets, and the line that says that it is a draft.
export function unfinished(source) {
  const runs=blocks(source).flatMap(b=>b.runs||b.items?.flat()||b.k==='table'&&b.rows.flat(2)||[])
  return [...runs.filter(r=>r.k==='todo').map(r=>r.text),...runs.filter(r=>r.k==='i'&&/^Draft\b/.test(r.text)).map(r=>r.text)]
}
