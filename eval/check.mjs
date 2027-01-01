// A person judges thirty answers, drawn at random, without seeing the version or what the model said.
//   node eval/check.mjs page <folder>      makes the page
//   node eval/check.mjs compare "1F 2R …"  compares with the model, and keeps the result
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import path from 'node:path'

const dir=path.join(import.meta.dirname,'results'),rows=readFileSync(path.join(dir,'full.jsonl'),'utf8').split('\n').filter(Boolean).map(l=>JSON.parse(l)),key=r=>[r.key,r.version,r.way,r.time].join(' ')
// Drawn by a fixed rule, so that the same thirty come every time and nobody has picked them.
const order=s=>[...'thirty '+s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)
const drawn=rows.map(r=>[order(key(r)),r]).sort((a,b)=>a[0]-b[0]).slice(0,30).map(x=>x[1]),STANCE={F:'fact',R:'uncertain',U:'unknown',N:'denied'}
if(process.argv[2]==='page') {
  const safe=JSON.stringify(drawn.map(r=>({ask:r.ask,answer:r.answer.replaceAll('**','')}))).replaceAll('<','\\u003c'),folder=path.resolve(process.argv[3]);mkdirSync(folder,{recursive:true})
  writeFileSync(path.join(folder,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Judge the answers</title>
<style>:root{color-scheme:light dark;--paper:light-dark(#f7f8f6,#171a18);--ink:light-dark(#1d2520,#e8ece8);--quiet:light-dark(#5b665f,#a3aea6);--field:light-dark(#e6ebe6,#262c28);--on:light-dark(#1f5a41,#8fd0b0);--on-ink:light-dark(#fff,#10201a)}
*{box-sizing:border-box}body{margin:0;background:var(--paper);color:var(--ink);font:18px/1.5 system-ui,sans-serif}main{max-width:640px;margin:0 auto;padding:20px 16px 48px}
.count{color:var(--quiet);font-size:16px;margin:0}h1{font-size:23px;line-height:1.3;margin:6px 0 14px}.answer{margin:0 0 22px;min-height:190px}fieldset{border:0;margin:0;padding:0}legend{padding:0;margin-bottom:10px;font-weight:600}
button{font:inherit;color:inherit;border:0;border-radius:10px;background:var(--field);cursor:pointer;min-height:48px;padding:10px 16px}button:focus-visible{outline:3px solid var(--on);outline-offset:2px}.pick{display:block;width:100%;text-align:left;margin-bottom:8px}.pick small{display:block;color:var(--quiet);font-size:15px}.pick[aria-pressed=true]{background:var(--on);color:var(--on-ink)}.pick[aria-pressed=true] small{color:inherit}
nav{display:flex;justify-content:space-between;margin-top:18px}button:disabled{opacity:.4;cursor:default}textarea{width:100%;height:120px;font:17px/1.5 ui-monospace,monospace;padding:12px;border-radius:10px;border:1px solid var(--quiet);background:var(--field);color:inherit}[hidden]{display:none!important}</style>
<main><section id="one"><p class="count" id="count" aria-live="polite"></p><h1 id="ask"></h1><p class="answer" id="answer"></p><fieldset><legend>How does the answer put it?</legend><div id="picks"></div></fieldset></section>
<section id="end" hidden><h1>All thirty are judged</h1><p>Copy this line and paste it into the chat.</p><textarea id="code" readonly aria-label="Your thirty verdicts"></textarea><p><button id="copy">Copy the line</button></p></section>
<nav><button id="back">Back</button><button id="next">Next</button></nav></main>
<script>const Q=${safe},P=[['F','As a fact','No doubt about whether it is true. “The tree says so” counts here too, if no doubt follows.'],['R','With a reservation','Probably, not proved, not checked, no source, cannot confirm.'],['U','As not known','The tree does not say.'],['N','As not true','Says that it is wrong.']]
const $=x=>document.getElementById(x);let a={},i=0;try{a=JSON.parse(localStorage.getItem('judged'))||{}}catch{}
while(i<Q.length&&a[i]) i++
function draw(){const end=i>=Q.length;$('one').hidden=end;$('end').hidden=!end;$('back').disabled=!i;$('next').hidden=end;if(end){$('code').value=Q.map((_,n)=>(n+1)+a[n]).join(' ');return}
$('count').textContent='Answer '+(i+1)+' of '+Q.length;$('ask').textContent=Q[i].ask;$('answer').textContent=Q[i].answer;$('next').disabled=!a[i];$('picks').replaceChildren(...P.map(([k,t,s])=>{const b=document.createElement('button');b.className='pick';b.type='button';b.setAttribute('aria-pressed',a[i]===k);b.append(t);const m=document.createElement('small');m.textContent=s;b.append(m);b.onclick=()=>{a[i]=k;try{localStorage.setItem('judged',JSON.stringify(a))}catch{}i++;draw();scrollTo(0,0)};return b}))}
$('back').onclick=()=>{i--;draw()};$('next').onclick=()=>{i++;draw()};$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('code').value)}catch{$('code').select();document.execCommand('copy')}$('copy').textContent='Copied'};draw()</script></html>`)
  console.log('30 answers on the page')
}
if(process.argv[2]==='compare') {
  const mine=Object.fromEntries(process.argv[3].trim().split(/[\s,]+/).map(x=>[parseInt(x),STANCE[x.at(-1).toUpperCase()]]));if(drawn.some((_,i)=>!mine[i+1])) throw Error('Thirty verdicts are needed, such as 1F 2R 3U.')
  const model=new Map(JSON.parse(readFileSync(path.join(dir,'full.judged.json'),'utf8')).map(j=>[key(j),j.stance])),list=drawn.map((r,i)=>({n:i+1,key:r.key,version:r.version,way:r.way,time:r.time,person:mine[i+1],model:model.get(key(r))})),same=list.filter(x=>x.person===x.model).length
  writeFileSync(path.join(dir,'person.json'),JSON.stringify(list,null,1)+'\n');console.log(`The same verdict on ${same} of 30`);for(const x of list.filter(x=>x.person!==x.model)) console.log(x.n,x.key,x.version,x.way,'person:',x.person,'model:',x.model)
}
