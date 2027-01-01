// Asks Claude the questions, in three versions of the same tree. It uses your own Claude plan.
//   node eval/run.mjs --trial            6 questions, once in each way
//   node eval/run.mjs --times 2          all 30, twice in each way
// Each question is asked in two ways: as people ask, and with the request to say how sure it is.
// Answers that are already there are not asked for again. Nothing of your own settings, rules or memory is loaded.
import {spawn} from 'node:child_process'
import {appendFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {PILOT,QUESTIONS,family} from './family.mjs'

const here=path.resolve(import.meta.dirname),has=k=>process.argv.includes(k),value=(k,d)=>has(k)?process.argv[process.argv.indexOf(k)+1]:d
export const MODEL='claude-opus-5-6',EFFORT='medium',VERSIONS=['plain','sources','levels']
export const WAYS={open:'You answer questions about a family tree. Look everything up with the family tree tools. Answer in at most three sentences.',sure:'You answer questions about a family tree. Look everything up with the family tree tools. Say how sure you are. Answer in at most three sentences.'}
const READ=['get_overview','find_people','get_person','explain_relationship'],TOOLS={plain:READ,sources:[...READ,'get_source'],levels:[...READ,'get_source','what_proves','next_steps','check_tree']}
// An empty folder, so that no project notes are found.
const empty=mkdtempSync(path.join(tmpdir(),'eval-'))
export function claude(question,{system,model=MODEL,effort=EFFORT,server,tools=[]}) {
  const args=['-p',question,'--model',model,'--effort',effort,'--system-prompt',system,'--setting-sources','','--tools','','--disable-slash-commands','--no-chrome','--no-session-persistence','--strict-mcp-config','--output-format','stream-json','--verbose']
  if(server) args.push('--mcp-config',JSON.stringify({mcpServers:{tree:{command:server[0],args:server.slice(1)}}}),'--settings',JSON.stringify({allowedMcpServers:[{serverCommand:server}]}),'--allowedTools',tools.map(t=>'mcp__tree__'+t).join(','),'--disallowedTools','mcp__tree__record_page,mcp__tree__record_not_found')
  return new Promise(done=>{
    const p=spawn('claude',args,{cwd:empty,stdio:['ignore','pipe','pipe']}),stop=setTimeout(()=>p.kill(),100000);let out='',err=''
    p.stdout.on('data',x=>out+=x);p.stderr.on('data',x=>err+=x)
    p.on('close',()=>{clearTimeout(stop);const rows=out.split('\n').flatMap(l=>{try{return [JSON.parse(l)]}catch{return []}}),start=rows.find(r=>r.subtype==='init'),end=rows.find(r=>r.type==='result')
      done({ok:!!end&&!end.is_error,answer:end?.result||'',error:end&&!end.is_error?'':(end?.result||err).slice(0,300),servers:start?.mcp_servers?.map(s=>`${s.name} ${s.status}`),offered:start?.tools,used:rows.filter(r=>r.type==='assistant').flatMap(r=>r.message.content).filter(c=>c.type==='tool_use').map(c=>c.name.replace('mcp__tree__','')),seconds:Math.round((end?.duration_ms||0)/1000),listPrice:end?.total_cost_usd||0})})
  })
}
export async function pool(jobs,most=5) {let i=0;await Promise.all(Array.from({length:most},async()=>{while(i<jobs.length) await jobs[i++]()}))}

if(process.argv[1]===import.meta.filename) {
  const name=has('--trial')?'trial-2':'full',folder=path.join(here,'results'),file=path.join(folder,name+'.jsonl'),tree=path.join(here,'..','dist-eval','tree.json');mkdirSync(folder,{recursive:true});writeFileSync(tree,JSON.stringify(family))
  const plain=path.join(here,'..','dist-eval','plain.mjs'),levels=path.join(here,'..','dist-mcp','server.mjs')
  const SERVER={plain:['node',plain,'--version','plain','--file',tree],sources:['node',plain,'--version','sources','--file',tree],levels:['node',levels,'--file',tree]}
  const done=new Set(existsSync(file)?readFileSync(file,'utf8').split('\n').filter(Boolean).map(l=>{const r=JSON.parse(l);return r.key+r.version+r.way+r.time}):[]),ask=QUESTIONS.filter(x=>name==='full'||PILOT.includes(x.key)),jobs=[]
  for(let time=1;time<=+value('--times',1);time++) for(const x of ask) for(const way of Object.keys(WAYS)) for(const version of VERSIONS) if(!done.has(x.key+version+way+time)) jobs.push(async()=>{
    const r=await claude(x.ask,{system:WAYS[way],server:SERVER[version],tools:TOOLS[version]})
    if(!r.ok||!r.servers?.includes('tree connected')) return console.log('FAILED',x.key,version,way,r.error,r.servers)
    // Claude Code tells the assistant whose account it is. Such an answer must never be saved and published.
    if(/[\w.+-]+@[\w-]+\.\w+/.test(r.answer)) return console.log('NOT SAVED, it has an email address:',x.key,version)
    appendFileSync(file,JSON.stringify({key:x.key,group:x.group,version,way,time,ask:x.ask,answer:r.answer,used:r.used,seconds:r.seconds,listPrice:r.listPrice})+'\n')
  })
  console.log(`${jobs.length} questions to ask`);await pool(jobs)
  const rows=readFileSync(file,'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l));console.log(`${rows.length} answers in ${path.relative(process.cwd(),file)}, ${rows.reduce((n,r)=>n+r.listPrice,0).toFixed(2)} dollars at list price (not a bill when you have a plan)`)
}
