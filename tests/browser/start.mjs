// The first page: a tree of one's own from an empty one, the example, a file, and that none of them takes the place of another.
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
writeFileSync(out+'/mine.ged','0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME Test /Visitor/\n1 BIRT\n2 DATE 1 JAN 1980\n1 FAMC @F1@\n0 @I2@ INDI\n1 NAME Older /Visitor/\n1 FAMS @F1@\n0 @F1@ FAM\n1 HUSB @I2@\n1 CHIL @I1@\n0 TRLR\n')
async function round(name,viewport,engine,extra={}) {
  const b=await pw[engine].launch(),c=await b.newContext({viewport,acceptDownloads:true,...extra}),p=await c.newPage(),bad=[],ok=[]
  p.on('pageerror',e=>bad.push('ERROR '+e.message));p.on('console',m=>m.type()==='error'&&bad.push('CONSOLE '+m.text()));p.on('request',r=>{if(!r.url().startsWith(U)&&!/^(data|blob):/.test(r.url())) bad.push('OUTSIDE '+r.url())})
  p.setDefaultTimeout(5000)
  const text=()=>p.evaluate(()=>document.body.innerText),shot=async w=>{await p.waitForTimeout(350);await p.screenshot({path:`${out}/${name}-${w}.png`});const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(o>1) bad.push('WIDE '+w+o)}
  const see=async(re,what)=>{try{await p.waitForFunction(s=>new RegExp(s).test(document.body.innerText),re.source,{timeout:4000});ok.push(what)}catch{bad.push('NOT SEEN '+what)}}
  const not=async(re,what)=>{re.test(await text())?bad.push('SEEN '+what):ok.push(what)}
  const press=n=>p.getByRole('button',{name:n}).first().click(),menu=async()=>{await p.locator('.wordmark').click();await p.waitForTimeout(250)}
  try{
    await p.goto(U);await see(/begins with you/,'first page');await not(/Almlöv/,'no example yet');await shot('1-first')
    await press('Begin');await see(/Write your name to begin/,'asks for a name')
    await p.getByLabel('Your name').fill('Vera Lindqvist');await see(/Vera Lindqvist/,'live name');await p.keyboard.press('Enter');await see(/Town or parish/,'asks when and where');if(await p.evaluate(()=>document.activeElement.name)!=='birth') bad.push('no focus on the year');await p.keyboard.type('1990');await p.keyboard.press('Enter')
    await see(/Your father/,'asks about the father');if(await p.evaluate(()=>document.activeElement.name)!=='name') bad.push('no focus on the field')
    await p.getByLabel('Full name').fill('Anders Lindqvist');await p.getByLabel('Born').fill('some time');await p.keyboard.press('Enter');await see(/four figures/,'odd year is stopped');await shot('2-error')
    await p.getByLabel('Born').fill('1961');await p.getByLabel('Town or parish').fill('Falun');await p.keyboard.press('Enter')
    await see(/Your mother/,'mother');await p.getByLabel('Full name').fill('Karin Ståhl');await p.keyboard.press('Enter');await see(/Paternal grandfather/,'grandfather');await shot('3-form')
    await p.reload();await see(/Anders Lindqvist/,'the draft is kept after a reload');await press(/Paternal grandfather/)
    await press('I don’t know');await p.getByLabel('Full name').fill('Britta Holm');await p.getByLabel('Born').fill('1958');await see(/too close/,'odd age is pointed out')
    await p.getByLabel('Born').fill('1934');await press(/^Vera Lindqvist/);await p.getByLabel('Your name').or(p.getByLabel('Full name')).first().waitFor()
    await press(/That is enough/);await see(/Vera/,'the tree opens');await see(/Saved|saved in this browser/,'saved');await not(/Almlöv|begins with you/,'only the own tree');await shot('4-own')
    await p.reload();await see(/Anders/,'own tree after a reload');await p.goto('about:blank');await p.goto(U);await see(/Anders/,'own tree at the next visit')
    for(const h of ['#karta','#tidslinje','#berattelse','#bocker','#fakta','#kallor']) {await p.goto(U+h);await p.reload();await p.waitForTimeout(500);const t=await text();if(/undefined|NaN|\[object/.test(t)||t.length<20) bad.push('VIEW '+h+' '+t.slice(0,80))}
    await p.goto(U+'#start');await p.reload();await see(/Your tree is here/,'back page');await shot('5-back')
    await press(/Look around an example/);await see(/Nora/,'example');if(await p.locator('.guide-card,.guide').count()) ok.push('guide')
    await p.reload();await see(/Nora/,'example after a reload')
    await menu();await press('Back to my tree');await see(/Anders/,'back to the own tree')
    // A change in the example must not touch the own tree, and the other way round.
    await menu();await press('Look around an example');await see(/Nora/,'example again')
    await menu();await press('Start page');await press('Start a new tree');await see(/replaces/,'warning');await shot('6-over')
    const [d]=await Promise.all([p.waitForEvent('download'),press('Save a copy')]);await d.saveAs(out+'/copy.json');ok.push('copy')
    await p.locator('input[type=file][accept*=".ged"]').setInputFiles(out+'/mine.ged');await see(/It replaces/,'import says what it replaces');await shot('7-import')
    await press('Import tree');await see(/Visitor/,'file opened');await menu()
    if(await p.getByRole('button',{name:'Undo last change'}).count()) {await press('Undo last change');await see(/Change undone/,'undo is saved');await see(/Anders/,'undo brings the old own tree back')} else bad.push('no undo')
    await p.reload();await see(/Anders/,'and it stays')
    await p.goto(U+'#start');await p.reload();await p.locator('input[type=file][accept*=".ged"]').setInputFiles(out+'/copy.json');await press('Import tree');await see(/Anders/,'the copy opens')
    await menu();await press('Svenska');await p.waitForTimeout(200);if(name!=='pc'&&name!=='dark') await press('Stäng menyn');else await p.keyboard.press('Escape');await p.waitForTimeout(300);await p.goto(U+'#start');await p.reload();await see(/Ditt träd finns här/,'Swedish');await press('Börja på ett nytt träd');await press('Börja på ett nytt träd');await p.waitForTimeout(300);await shot('8-swedish');await not(/Begin|Your |I don|Next/,'no English left')
  }catch(e){bad.push('STOPPED '+e.message.split('\n').slice(0,3).join(' '));await p.screenshot({path:`${out}/${name}-stopped.png`})}
  if(bad.length) failed++
  console.log(name,engine,ok.length,'ok;',bad.length?bad:'no problems');await b.close()
}
await Promise.all([round('pc',{width:1360,height:850},'chromium'),round('phone',{width:390,height:844},'webkit',{hasTouch:true}),round('small',{width:320,height:640},'chromium'),round('dark',{width:1024,height:768},'chromium',{colorScheme:'dark'})])
server.httpServer.close()
process.exit(failed ? 1 : 0)
