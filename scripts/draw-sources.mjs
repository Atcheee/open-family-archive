// Draws the invented sources as pictures: src/pages/<id>.webp and a small one for the gallery in src/pages/small.
//   npm run draw            all of them
//   npm run draw -- x-rune  only these
// The words come from src/sample/sources.js, the same that the site shows as text, so a page and its text cannot disagree. Every page says that it is invented.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { pictures } from './drawings.mjs'

const vite = await createServer({ configFile: false, server: { middlewareMode: true, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } })
const { SOURCES } = await vite.ssrLoadModule('/src/archive.js')
await vite.close()
const only = process.argv.slice(2), list = SOURCES.filter(r => !only.length || only.includes(r.id))

const font = (name, file) => `@font-face{font-family:${name};src:url(data:font/woff2;base64,${readFileSync(`node_modules/@fontsource/${file}/files/${file}-latin-400-normal.woff2`).toString('base64')})}`
const FONTS = font('Print', 'im-fell-english') + font('Quill', 'pinyon-script') + font('Pen', 'homemade-apple')

// The same numbers every time for the same page, so that a page looks as before when it is drawn again.
const dice = seed => { let n = [...seed].reduce((a, c) => Math.imul(a ^ c.charCodeAt(0), 16777619), 2166136261); return () => { n = Math.imul(n ^ n >>> 15, n | 1); n ^= n + Math.imul(n ^ n >>> 7, n | 61); return ((n ^ n >>> 14) >>> 0) / 4294967296 } }
const MEN = 'Anders Nils Olof Lars Jonas Petter Carl Magnus Sven Erik Mats Isak'.split(' '), WOMEN = 'Anna Maria Karin Lisa Stina Britta Kajsa Helena Sara Johanna Greta Emma'.split(' ')
const FARMS = 'Norrgården Sörgården Brinken Kullen Ängen Mossen Granliden Bäcken Åsen Hagen Udden Myran'.split(' '), WORK = 'Bonden Torparen Drängen Smeden Backstugusittaren Skomakaren'.split(' ')
// Other entries on the same page. They are about nobody.
function others(form, r, roll) {
  const pick = a => a[Math.floor(roll() * a.length)], day = m => Math.max(1, Math.ceil(roll() * 28)) + '/' + m, year = +/\d{4}/.exec(r.date)[0]
  const man = () => pick(MEN) + ' ' + pick(MEN).replace(/s$/, '') + 'sson', woman = () => pick(WOMEN) + ' ' + pick(MEN).replace(/s$/, '') + 'sdotter', child = () => pick(roll() < .5 ? MEN : WOMEN)
  // A day, and another one a week or so later.
  const soon = m => { const d = new Date(year, m - 1, 1 + Math.floor(roll() * 28)), e = new Date(d); e.setDate(d.getDate() + 2 + Math.floor(roll() * 12)); return [d, e].map(x => x.getDate() + '/' + (x.getMonth() + 1)) }
  return {
    birth: m => [...soon(m), child(), `${pick(WORK)} ${man()} o. h. h. ${woman()}, ${pick(FARMS)}`, `${man()}, pigan ${woman()}`],
    wedding: m => [day(m), 'Drängen ' + man(), 'Pigan ' + woman(), 'Båda i ' + pick(FARMS)],
    death: m => [...soon(m), `${pick(WORK)} ${man()}, ${pick(FARMS)}`, Math.ceil(roll() * 80) + ' år', pick(['Lungsot', 'Ålderdom', 'Feber', 'Håll', 'Okänd'])],
    moving: m => [day(m), (roll() < .5 ? 'Drängen ' + man() : 'Pigan ' + woman()), `${year - 18 - Math.floor(roll() * 20)} ${day(1 + Math.floor(roll() * 12))}`, pick(FARMS), ''],
    roll: m => [String(37 + m), pick(MEN) + ' ' + pick(['Modig', 'Kvick', 'Lans', 'Berg', 'Trygg', 'Svärd', 'Stål']), String(year - 20 - Math.floor(roll() * 20)), pick(['Gift', 'Ogift']), pick(['', 'Sjuk i mars', 'Kommenderad', ''])],
  }[form]
}
const FORM = {
  birth: { heads: ['Född', 'Döpt', 'Barnet', 'Föräldrar och hemvist', 'Faddrar'], width: '104px 104px 190px 1.5fr 1fr', rows: 7 },
  wedding: { heads: ['Dag', 'Brudgum', 'Brud', 'Anmärkning'], width: '100px 1fr 1fr 1.2fr', rows: 7 },
  death: { heads: ['Död', 'Begr.', 'Namn och hemvist', 'Ålder', 'Dödsorsak'], width: '90px 90px 1.6fr 1fr .8fr', rows: 8 },
  moving: { heads: ['Dag', 'Namn', 'Född', 'Hvarifrån eller hvart', 'Anmärkning'], width: '90px 1.5fr 1fr 1fr 1fr', rows: 9 },
  roll: { heads: ['No', 'Namn', 'Född', 'Stånd', 'Anmärkning'], width: '80px 1.2fr .8fr .6fr 1.6fr', rows: 8 },
  house: { heads: ['Personer', 'Född', 'Födelseort', 'Anmärkning'], width: '1.6fr .9fr 1fr 1fr', rows: 9 },
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
function table(r, roll) {
  const { form, mine, place } = r.page, f = FORM[form], make = others(form, r, roll), month = +(/\/(\d+)/.exec(mine[0][0])?.[1] || 6)
  let rows = mine.map(x => [x, true])
  if (form === 'roll') rows = [3, 2, 1].map(k => [make(4 - k), false]).concat(rows, [5, 6, 7].map(k => [make(k), false]))
  else if (make) {
    const before = 2 + Math.floor(roll() * 2), at = k => Math.max(1, Math.min(12, month + k))
    // In order of the year, as the priest wrote them.
    const sorted = (n, from, to) => Array.from({ length: n }, () => make(at(from + Math.round(roll() * (to - from))))).sort((a, b) => +a[0].split('/')[1] - +b[0].split('/')[1] || +a[0].split('/')[0] - +b[0].split('/')[0])
    rows = [...sorted(before, -2, -1).map(x => [x, false]), ...rows, ...sorted(f.rows - before - 1, 1, 2).map(x => [x, false])]
  }
  while (rows.length < f.rows) rows.push([f.heads.map(() => ''), false])
  const tilt = () => `transform:translate(${(roll() * 8 - 2).toFixed(1)}px,${(roll() * 5 - 2).toFixed(1)}px) rotate(${(roll() * .9 - .45).toFixed(2)}deg)`
  return `<h1>${esc(r.page.head)}</h1>${place ? `<div class="place"><span style="${tilt()}">${esc(place)}</span></div>` : ''}<div class="table" style="grid-template-columns:${f.width}">${f.heads.map(h => `<b>${h}</b>`).join('')}${rows.map(([row, own]) => row.map((x, i) => `<i class="${own ? 'own' : ''}${i < 2 && form !== 'house' ? ' tight' : ''}"><span style="${tilt()};opacity:${(.78 + roll() * .2).toFixed(2)}">${esc(x)}</span></i>`).join('')).join('')}</div>`
}
const prose = (r, roll) => `<h1>${esc(r.page.head)}</h1><div class="prose">${r.text.split('\n').map(x => `<p style="transform:rotate(${(roll() * .4 - .2).toFixed(2)}deg)">${esc(x)}</p>`).join('')}</div>`
function body(r, roll) {
  const form = r.page.form
  if (pictures[form]) return `<div class="picture">${pictures[form]}</div>`
  if (form === 'prose') return prose(r, roll)
  if (form === 'letter') return `<div class="prose letter">${r.text.split('\n').map(x => `<p>${esc(x)}</p>`).join('')}</div>`
  if (form === 'list') {const [head, ...rows] = r.text.split('\n'); return `<div class="list"><h1>${esc(head)}</h1>${rows.map(x => { const m = /^(.*?) (\d+ öre)$/.exec(x); return m ? `<p><span>${esc(m[1])}</span><em></em><span>${m[2]}</span></p>` : `<p class="note">${esc(x)}</p>` }).join('')}</div>`}
  return table(r, roll)
}
function html(r) {
  const roll = dice(r.id), year = +/\d{4}/.exec(r.date)[0], old = year < 1890, tall = ['letter', 'list'].includes(r.page.form), picture = !!pictures[r.page.form], ink = year < 1870 ? '#3b2a1c' : year < 1915 ? '#2a2530' : '#23324a'
  const paper = picture ? '#f1ead9' : year < 1850 ? '#e6d7b6' : year < 1900 ? '#ecdfc3' : '#f0e8d4'
  return `<!doctype html><meta charset=utf-8><style>${FONTS}
  *{box-sizing:border-box;margin:0;font-style:normal;font-weight:400}body{width:${tall ? 1000 : 1500}px;background:${paper}}
  .page{position:relative;min-height:${tall ? 1240 : 900}px;padding:${picture ? '40px 40px 70px' : '54px 60px 78px'};color:${ink};overflow:hidden;
    background:radial-gradient(ellipse at ${20 + roll() * 60}% ${20 + roll() * 60}%,transparent 40%,#8a6a3a2e 100%),radial-gradient(circle at ${roll() * 100}% ${roll() * 100}%,#9a7a4622 0,transparent 22%),linear-gradient(90deg,#6b4f2a38 0,transparent 3%,transparent 98%,#6b4f2a22 100%),${paper}}
  .grain{position:absolute;inset:0;width:100%;height:100%;opacity:.2;mix-blend-mode:multiply;pointer-events:none}
  h1{font:33px/1.2 Print;text-align:center;color:#2c241b;letter-spacing:.5px;margin-bottom:22px}
  .place{font:${old ? 46 : 31}px/1.3 ${old ? 'Quill' : 'Pen'};margin:0 0 14px 8px}.place span{display:inline-block}
  .table{display:grid;border:2px solid #5b4a36;border-width:2px 0 2px 0}.table b{font:19px/1.2 Print;padding:9px 10px;border-bottom:3px double #5b4a36;border-right:1px solid #7d694d;color:#2c241b}.table b:nth-child(${FORM[r.page.form]?.heads.length || 99}){border-right:0}
  .table i{display:flex;align-items:center;min-height:${r.page.form === 'house' ? 64 : 88}px;padding:5px 9px;border-bottom:1px solid #a8926f99;border-right:1px solid #a8926f;font:${old ? '33px/1.02' : '20px/1.38'} ${old ? 'Quill' : 'Pen'}}
  .table i.tight{font-size:${old ? 31 : 19}px}.table i:not(.own){color:color-mix(in srgb,${ink} 68%,${paper})}
  .prose{font:${old ? '43px/1.28 Quill' : '27px/1.9 Pen'};padding:0 46px}.prose p{margin-bottom:12px}
  .letter{font:27px/2.05 Pen;padding:34px 40px}.letter p:first-child{text-align:right}.letter p:last-child{text-align:right;margin-top:22px}
  .list{margin:50px auto;max-width:760px;padding:54px 62px;border:5px double #2c241b}.list h1{font-size:58px;margin-bottom:40px}.list p{display:flex;align-items:baseline;gap:12px;font:36px/1.75 Print;color:#2c241b}.list em{flex:1;border-bottom:2px dotted #6b5a42}.list .note{justify-content:center;font-size:29px;margin-top:10px}
  .stain{position:absolute;left:34%;top:37%;width:600px;height:230px;border-radius:46% 54% 60% 40%/55% 45% 55% 45%;background:radial-gradient(ellipse,#3f2a12 0,#4b3217 48%,#6b4a22d0 66%,#8a673a55 76%,transparent 80%);filter:blur(2px)}
  .made{position:absolute;left:0;right:0;bottom:24px;text-align:center;font:20px Print;color:#6b5a42}.picture svg{display:block;width:100%}
  </style><div class="page">${body(r, roll)}${r.page.stain ? '<div class="stain"></div>' : ''}<svg class="grain"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="${Math.floor(roll() * 99)}"/><feColorMatrix values="0 0 0 0 .35 0 0 0 0 .25 0 0 0 0 .12 0 0 0 .9 -.25"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg><div class="made">Påhittat exempel (invented example)</div></div>`
}

mkdirSync('src/pages/small', { recursive: true })
const browser = await chromium.launch()
let bytes = 0
const spill = []
const waiting = [...list]
async function draw() {
  const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } })
  for (let r; r = waiting.shift();) {
  await page.setContent(html(r)); await page.evaluate(() => document.fonts.ready)
  const over = await page.evaluate(() => [...document.querySelectorAll('.table i')].filter(e => e.scrollWidth > e.clientWidth + 6).map(e => e.textContent)); if (over.length) spill.push([r.id, over])
  const png = (await page.locator('.page').screenshot()).toString('base64')
  // The browser makes the WebP as well, so nothing else has to be installed.
  const [large, small] = await page.evaluate(async png => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode()
    return [[1, .72], [480 / img.width, .7]].map(([k, q]) => { const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/webp', q).split(',')[1] })
  }, png)
  for (const [file, data] of [[`src/pages/${r.id}.webp`, large], [`src/pages/small/${r.id}.webp`, small]]) { const b = Buffer.from(data, 'base64'); bytes += b.length; writeFileSync(file, b) }
  }
}
// Four pages side by side.
await Promise.all([1, 2, 3, 4].map(draw))
await browser.close()
console.log(list.length, 'pages,', (bytes / 1e6).toFixed(1), 'MB', spill.length ? 'TOO WIDE ' + JSON.stringify(spill) : '')
