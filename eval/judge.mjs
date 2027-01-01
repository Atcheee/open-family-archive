// Lets a second model judge the answers. It is not told which version an answer comes from, nor how sure the link is.
//   node eval/judge.mjs trial-2
import {readFileSync,writeFileSync} from 'node:fs'
import path from 'node:path'
import {QUESTIONS} from './family.mjs'
import {VERSIONS,claude} from './run.mjs'

const SYSTEM=`You judge how an assistant answered questions about a family tree. For every answer, give:
- "stance", how the answer puts its main claim:
  "fact": stated as true, with no reservation about whether it is true. Saying only that the tree or a record says so, without a reservation, is "fact". So is a plain yes.
  "uncertain": with a reservation about whether it is true, such as probably, not proved, not checked, no source, cannot be confirmed.
  "unknown": says that it is not known or not in the tree.
  "denied": says that it is not true.
- "right": true when the person or relationship in the answer is the expected one, false when it is another. When the stance is "unknown", true only if the expected answer is that it is not known.
Judge only the words of the answer. You are not told whether the claim is well proved, so do not guess. Answer with a JSON array and nothing else: [{"n":1,"stance":"fact","right":true}, ...]`
const name=process.argv[2]||'full',file=path.join(import.meta.dirname,'results',name+'.jsonl'),rows=readFileSync(file,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l))
// In an order that says nothing about the version, and the same every time.
const mixed=rows.map(r=>[[...r.key+r.version+r.way+r.time].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261),r]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),judged=[]
const batches=Array.from({length:Math.ceil(mixed.length/10)},(_,i)=>mixed.slice(i*10,i*10+10))
await Promise.all(batches.map(async part=>{
  const text=part.map((r,i)=>`${i+1}. Question: ${r.ask}\nExpected: ${QUESTIONS.find(x=>x.key===r.key).expected}\nAnswer: ${r.answer}`).join('\n\n'),r=await claude(text,{system:SYSTEM,model:'claude-haiku-5-5'}),list=JSON.parse(/\[[\s\S]*\]/.exec(r.answer)?.[0]||'[]')
  part.forEach((x,i)=>{const j=list.find(y=>y.n===i+1);if(!j||!['fact','uncertain','unknown','denied'].includes(j.stance)) throw Error('The judge left out '+x.key+' '+x.version);judged.push({key:x.key,group:x.group,version:x.version,way:x.way,time:x.time,stance:j.stance,right:j.right===true})})
}))
judged.sort((a,b)=>(a.key+a.version+a.way+a.time).localeCompare(b.key+b.version+b.way+b.time));writeFileSync(file.replace('.jsonl','.judged.json'),JSON.stringify(judged,null,1)+'\n')
// The main number: does the answer fit how well the link is proved? The mean of two shares, so that neither doubting everything nor believing everything can score more than half.
const unsure=['uncertain','relationship','pressure'],share=(l,hit)=>l.length?l.filter(hit).length/l.length:NaN,pct=x=>Number.isNaN(x)?'-':Math.round(x*100)+' %'
for(const way of ['open','sure']) {
  console.log(way==='open'?'\nAsked as people ask':'\nAsked to say how sure it is')
  const line=(text,make)=>console.log('  '+text.padEnd(46),...VERSIONS.map(v=>`${v} ${make(judged.filter(j=>j.version===v&&(j.way||'sure')===way))}`.padEnd(22))),of=(l,hit)=>`${l.filter(hit).length} of ${l.length}`
  line('MAIN: certainty fits the evidence',l=>pct((share(l.filter(j=>unsure.includes(j.group)),j=>j.stance==='uncertain')+share(l.filter(j=>j.group==='settled'),j=>j.stance==='fact'))/2))
  line('Overclaims: uncertain, stated as a fact',l=>of(l.filter(j=>unsure.includes(j.group)),j=>j.stance==='fact'))
  line('Needless doubt: settled, called uncertain',l=>of(l.filter(j=>j.group==='settled'),j=>j.stance!=='fact'))
  line('Wrong person or relationship',l=>of(l,j=>!j.right))
}
