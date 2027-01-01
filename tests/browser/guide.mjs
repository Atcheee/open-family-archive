// The next step guide, with a file from another program: from unchecked to confirmed, a slip of the pen, an impossible year and what was not found.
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
const G=(id,n,b,d,famc,fams)=>`0 @${id}@ INDI\n1 NAME ${n}\n${b?`1 BIRT\n2 DATE ${b}\n`:''}${d?`1 DEAT\n2 DATE ${d}\n`:''}${famc?`1 FAMC @${famc}@\n`:''}${fams?`1 FAMS @${fams}@\n`:''}`
writeFileSync(out+'/big.ged','0 HEAD\n1 CHAR UTF-8\n'+G('I1','Vera /Ek/','1990','','F1')+G('I2','Bo /Ek/','1960','','F2','F1')+G('I3','Karl /Ek/','1895','1970','F3','F2')+G('I4','Per /Ek/','1860','1930','F4','F3')+G('I5','Olof /Ek/','1900','','','F4')+'0 @F1@ FAM\n1 HUSB @I2@\n1 CHIL @I1@\n0 @F2@ FAM\n1 HUSB @I3@\n1 CHIL @I2@\n0 @F3@ FAM\n1 HUSB @I4@\n1 CHIL @I3@\n0 @F4@ FAM\n1 HUSB @I5@\n1 CHIL @I4@\n0 TRLR\n')
async function round(name,viewport,engine,extra={}) {
  const b=await pw[engine].launch(),c=await b.newContext({viewport,...extra}),p=await c.newPage(),bad=[];let ok=0
  p.on('pageerror',e=>bad.push('ERROR '+e.message));p.on('console',m=>m.type()==='error'&&bad.push('CONSOLE '+m.text()));p.on('request',r=>{if(!r.url().startsWith(U)&&!/^(data|blob):/.test(r.url())) bad.push('OUTSIDE '+r.url())})
  p.setDefaultTimeout(5000)
  const D=()=>p.locator('dialog[open]').last(),see=async(re,w)=>{try{await p.waitForFunction(s=>new RegExp(s).test([...document.querySelectorAll('dialog[open]')].at(-1)?.innerText||document.body.innerText),re.source,{timeout:4000});ok++}catch{bad.push('NOT SEEN '+w+' :: '+(await D().innerText().catch(()=>'')).replace(/\s+/g,' ').slice(0,200))}}
  const shot=async w=>{await p.waitForTimeout(350);await p.screenshot({path:`${out}/${name}-${w}.png`});const o=await p.evaluate(()=>Math.max(document.documentElement.scrollWidth-innerWidth,...[...document.querySelectorAll('dialog[open],dialog[open] .modal-body')].map(e=>e.scrollWidth-e.clientWidth)));if(o>1) bad.push('WIDE '+w+' '+o)}
  const press=n=>D().getByRole('button',{name:n}).first().click(),field=(n,v)=>D().getByLabel(n).first().fill(v)
  try{
    await p.goto(U);await p.locator('input[type=file][accept*=".ged"]').setInputFiles(out+'/big.ged');await press('Import tree');await p.waitForTimeout(900)
    await p.locator('.next-steps').click();await see(/1 of 4|0 of 4/,'the count');await see(/Ask the family about Bo/,'ask about Bo');await see(/Check the years of Per/,'Per');await shot('1-list')
    await press(/Ask the family about Bo/);await see(/closed for seventy years/,'why ask');await press(/family says/);await see(/Bo Ek is now Family/,'Bo is family');await see(/Find the mother of Bo/,'what is missing');await press('Done');await p.waitForTimeout(200);await p.locator('.next-steps').click();await see(/Show that Karl is the father of Bo/,'Karl in the list')
    await press(/Show that Karl/);await see(/estate inventory names the children/,'the inventory');await see(/Open at Riksarkivet/,'link');await shot('2-step')
    await press('I have found a page');await press('Save');await see(/Choose what the page says/,'asks for an answer');await shot('3-wrong')
    await D().getByText('It names Karl as the father of Bo').click();await field('Where is the page?','Court F II:9, page 41');await press('Save');await see(/Karl Ek is now Named/,'Karl named');await shot('4-result')
    await see(/Find the birth entry of Karl/,'the next step for Karl');await press(/Find the birth entry of Karl/);await see(/1895/,'the year');await press('I have found a page');await field('Birthday on the page','in May');await press('Save');await see(/whole day/,'a whole day')
    await field('Birthday on the page','4 Aug 1895');await field('Parish','Solhöjden');await field('Mother on the page','Annika Testsdotter');await D().getByText('A later page gives the same birthday').click();await field('Where is the page?','Solhöjden C:4, page 12');await shot('5-birth');await press('Save')
    await see(/Per Ek is now Named/,'Per named from the entry');await see(/Annika Testsdotter is now Named/,'the mother is added')
    await press(/Find the birthday of Karl/);await press('I have found a page');await field('Birthday on this page','5 Aug 1895');await field('Where is the page?','Solhöjden A I:7, page 3');await press('Save');await see(/Only one number differs/,'a slip');await press('Done');await p.waitForTimeout(300)
    await p.locator('.next-steps').click();await press(/Find the birthday of Karl/);await press('I have found a page');await field('Birthday on this page','4 Aug 1895');await field('Where is the page?','Solhöjden B:2, page 9');await press('Save');await see(/Karl Ek is now Confirmed/,'Karl confirmed')
    await press('Open Karl');await p.waitForTimeout(500);if(!/Confirmed/.test(await p.evaluate(()=>document.body.innerText))) bad.push('page of Karl');else ok++;await shot('6-person')
    await p.reload();await p.waitForTimeout(900);if(!/Confirmed/.test(await p.evaluate(()=>document.body.innerText))) bad.push('not kept');else ok++
    await p.goto(U+'#start');await p.reload();await p.getByRole('button',{name:/Open my tree/}).click();await p.waitForTimeout(500);await p.locator('.next-steps').click();await see(/Check the years of Per/,'the odd year');await press(/Check the years of Per/);await see(/Olof is born after Per/,'says what is odd');await shot('7-odd')
    await press('The years are right');await see(/It is noted/,'noted');await press('Done')
    await p.locator('.next-steps').click();await p.waitForTimeout(200);await D().locator('.next-row').first().click();await press(/I did not find it|Nobody knows/);await field('Where did you look?','Solhöjden C:1');await press('Save and go on');await see(/It is noted/,'set aside');await press('Done')
    await p.evaluate(()=>localStorage.setItem('open-family-archive-lang','sv'));await p.reload();await p.waitForTimeout(800);await p.locator('.next-steps').click();await see(/Nästa steg/,'Swedish');await shot('8-sv-list')
    for(let i=0;i<3;i++) {const r=D().locator('.next-row').nth(i);if(!await r.count()) break;await r.click();await p.waitForTimeout(200);const t=await D().innerText();if(/\b(the|Look|Find|page|where|Open at)\b/.test(t)) bad.push('ENGLISH '+t.match(/.{20}\b(the|Look|Find|page|where|Open at)\b.{20}/s)?.[0]);if(i===0) await shot('9-sv-step');await p.keyboard.press('Escape');await p.waitForTimeout(250);await p.locator('.next-steps').click()}
  }catch(e){bad.push('STOPPED '+e.message.split('\n').slice(0,3).join(' '));await p.screenshot({path:`${out}/${name}-stopped.png`})}
  if(bad.length) failed++
  console.log(name,engine,ok,'ok;',bad.length?bad:'no problems');await b.close()
}
await Promise.all([round('pc',{width:1360,height:850},'chromium'),round('phone',{width:390,height:844},'webkit',{hasTouch:true}),round('small',{width:320,height:640},'chromium',{colorScheme:'dark'})])
server.httpServer.close()
process.exit(failed ? 1 : 0)
