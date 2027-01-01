// Every view of the invented family in both languages: nothing empty, nothing too wide, no picture missing, no English in Swedish.
//   npm run build && npm run test:browser
import { mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import pw from 'playwright-core'
import { preview } from 'vite'

// Serves the built site for the test and closes it afterwards. Pictures go to a folder outside the project.
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' })
const U = server.resolvedUrls.local[0], out = process.env.PICTURES || tmpdir() + '/open-family-archive-pictures'
mkdirSync(out, { recursive: true })
let failed = 0
async function round(name,viewport,engine,lang,extra={}) {
  const b=await pw[engine].launch(),c=await b.newContext({viewport,...extra});await c.addInitScript(l=>{localStorage.setItem('open-family-archive-lang',l);localStorage.setItem('open-family-archive-guide','seen')},lang)
  const p=await c.newPage(),bad=[];let ok=0
  p.on('pageerror',e=>bad.push('ERROR '+e.message));p.on('console',m=>m.type()==='error'&&bad.push('CONSOLE '+m.text()));p.on('request',r=>{if(!r.url().startsWith(U)&&!/^(data|blob):/.test(r.url())) bad.push('OUTSIDE '+r.url())});p.on('response',r=>r.status()>399&&bad.push(r.status()+r.url()))
  const see=async w=>{await p.waitForTimeout(650);const t=await p.evaluate(()=>document.body.innerText);if(t.length<40) bad.push('EMPTY '+w);if(/undefined|\bNaN\b|\[object/.test(t)) bad.push('WORDS '+w);if(lang==='sv'){const m=t.match(/.{0,25}\b(the|and his|was|Born|Show|Read)\b.{0,25}/);if(m) bad.push('ENGLISH '+w+': '+m[0].trim())}
    const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(o>1) bad.push('WIDE '+w);const img=await p.evaluate(()=>[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.src).length);if(img) bad.push('PICTURES '+w+' '+img);await p.screenshot({path:`${out}/${name}-${w}.png`});ok++}
  for(const [h,w] of [['#fokus','focus'],['#trad/solfjader','fan'],['#trad/antavla','tree'],['#kallor','sources'],['#kallor?kalla=x-august','page'],['#kallor?kalla=x-karta','map-page'],['#karta','map'],['#tidslinje','timeline'],['#berattelse','story'],['#berattelse/rune/c-war','chapter'],['#berattelse/langst-bak','oldest'],['#bocker','books'],['#bok/person:svenh','booklet'],['#fakta','facts'],['#fokus?person=svenh','mistake'],['#fokus?person=edvard','edvard']]) {await p.goto(U+'?v='+w+h);await see(w)}
  // The case study: from the first page, all of it there, and the way on to the example.
  const press=n=>p.getByRole('button',{name:n}).first().click(),sv=lang==='sv'
  await p.goto(U+'?v=case#start');await p.waitForTimeout(500);await press(sv?'Så gjordes det här':'How this was made');await p.waitForTimeout(700)
  const one=await p.evaluate(()=>({h:document.querySelectorAll('.case h2').length,rows:document.querySelectorAll('.case-levels>div').length,bar:[...document.querySelectorAll('.case-bar i')].map(e=>Math.round(e.getBoundingClientRect().width)),wide:document.documentElement.scrollWidth-innerWidth,hash:location.hash,pictures:[...document.querySelectorAll('.case img')].length}))
  if(one.h<8||one.rows!==5||one.bar.length!==3||!(one.bar[0]>one.bar[1]&&one.bar[1]>one.bar[2])||one.wide>1||one.hash!=='#case-study'||one.pictures!==1) bad.push('CASE '+JSON.stringify(one));else ok++
  await p.screenshot({path:`${out}/${name}-case-1.png`})
  for(const [n,sel] of [[2,'.case-levels'],[3,'.case-page'],[4,'.case-on']]) {await p.locator(sel).scrollIntoViewIfNeeded();await p.waitForTimeout(350);await p.screenshot({path:`${out}/${name}-case-${n}.png`})}
  await press(sv?/Se dig omkring i exemplet/:/Look around the example/);await p.waitForTimeout(600);if(!/Nora/.test(await p.evaluate(()=>document.body.innerText))) bad.push('CASE to the example');else ok++
  await p.goBack();await p.waitForTimeout(600);if(!await p.locator('.case h1').count()) bad.push('CASE back');else ok++
  if(bad.length) failed++
  console.log(name,engine,lang,ok,'views and steps;',bad.length?[...new Set(bad)]:'no problems');await b.close()
}
await Promise.all([round('pc',{width:1360,height:850},'chromium','en'),round('pcsv',{width:1360,height:850},'chromium','sv'),round('phone',{width:390,height:844},'webkit','sv',{hasTouch:true})])
server.httpServer.close()
process.exit(failed ? 1 : 0)
