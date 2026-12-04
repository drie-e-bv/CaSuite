import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const dos=JSON.parse(fs.readFileSync('/home/claude/edstest/dieltjens.json','utf8'));
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
for(const [W,H] of [[1366,768],[1870,900]]){
const p = await b.newPage({viewport:{width:W,height:H}});const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
await p.route('**/jspdf.umd.min.js',r=>r.fulfill({path:'/home/claude/edstest/node_modules/jspdf/dist/jspdf.umd.min.js',contentType:'text/javascript'}));
await p.route('**/fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
await p.goto('file:///home/claude/casuite/cadraw-bron.html');await p.waitForTimeout(500);
await p.evaluate(d=>{const r=d.zekeringen.kasten[0].rijen;for(let i=0;i<10;i++)r[2].items.splice(3,0,{id:'xx'+i,categorie:'Automaat',naam:'STOPCONTACTEN '+i,polen:'2P',A:'20A',breedte:2,linkedDiffId:'mb5j9benn'});
 const st=fromCaDos(d);st.cadosLokaal=d;S=st;render()},dos);
for(const t of ['doc','schema','plan','kring','mat','print','extra']){
 await p.click(`#tabs [data-tab=${t}]`);await p.waitForTimeout(250);
 const r=await p.evaluate(()=>{const de=document.scrollingElement;const pageScroll=de.scrollHeight>de.clientHeight+1||de.scrollWidth>de.clientWidth+1;
  const hs=[],vs=[];document.querySelectorAll('*').forEach(e=>{const cs=getComputedStyle(e);if(e.closest('svg'))return;
   const hid=cs.scrollbarWidth==='none';
   if((cs.overflowX==='auto'||cs.overflowX==='scroll')&&e.scrollWidth>e.clientWidth+1&&!hid)hs.push((e.id?'#'+e.id:'')+'.'+[...e.classList].join('.')+'('+e.scrollWidth+'>'+e.clientWidth+')');
   if((cs.overflowY==='auto'||cs.overflowY==='scroll')&&e.scrollHeight>e.clientHeight+1&&!hid)vs.push((e.id?'#'+e.id:e.tagName)+'.'+[...e.classList].join('.'))});
  return{pageScroll,hs,vs}});
 console.log(W+'x'+H,t,'pageScroll',r.pageScroll,'| H-scroll:',r.hs.join(' ')||'-','| V-scroll:',r.vs.join(' ')||'-');
 await p.screenshot({path:`/home/claude/edstest/ui-${W}-${t}.png`});}
console.log(errs.join('\n')||'no errors');await p.close()}
await b.close();
