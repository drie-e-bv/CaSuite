import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p = await b.newPage();const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
await p.route('**/jspdf.umd.min.js',r=>r.fulfill({path:'/home/claude/edstest/node_modules/jspdf/dist/jspdf.umd.min.js',contentType:'text/javascript'}));
await p.setViewportSize({width:1600,height:900});
await p.goto('file:///home/claude/casuite/cadraw-bron.html');await p.waitForTimeout(500);
// alle types in kringen van max 8, kabel-punt middenin de eerste
const r=await p.evaluate(()=>{const ts=Object.keys(TYPES).filter(t=>t!=='kb');const g=S.borden[0].groepen[S.borden[0].groepen.length-1];const nieuw=[];
 for(let i=0;i<ts.length;i+=8){const k=newKring({naam:'Test '+(i/8+1),polen:'2P',curve:'C',A:16,kA:3,kabelType:'XVB',kabel:'3G2,5'});k.punten=ts.slice(i,i+8).map(t=>newPunt(t,{tekst:''}));nieuw.push(k)}
 nieuw[0].punten.splice(3,0,newPunt('kb',{tekst:'XVB 3G1,5',plaats:'InWand',buis:true}));g.kringen.push(...nieuw);gc();render();
 return {n:ts.length,trik:trikExport(S)}});
fs.writeFileSync('/home/claude/edstest/alles.trik',r.trik);
const libs=await p.evaluate(()=>CATS.map(c=>c[0]+':'+libAll().filter(e=>e[2]===c[0]).length).join(' '));
await p.click('#tabs [data-tab=schema]').catch(()=>{});await p.waitForTimeout(400);
await p.evaluate(()=>{const e=document.querySelector('.pages.strip');if(e)e.scrollLeft=e.scrollWidth});await p.waitForTimeout(200);await p.screenshot({path:'/home/claude/edstest/t30-schema.png'});
console.log('types',r.n,libs);console.log(errs.join('\n')||'no errors');await b.close();
