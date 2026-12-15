import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p=await b.newPage({viewport:{width:1400,height:950}});
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
await p.route(/^https?:\/\/(?!localhost)/,r=>{const u=r.request().url();
 if(/supabase/.test(u))return r.fulfill({path:'stub3.js',contentType:'text/javascript'});
 if(/pdf\.worker/.test(u))return r.fulfill({path:'pdf.worker.min.js',contentType:'text/javascript'});
 if(/pdf\.min\.js/.test(u))return r.fulfill({path:'pdf.min.js',contentType:'text/javascript'});
 return r.fulfill({body:'',contentType:'text/javascript'})});
const E=(code,arg)=> p.evaluate(([c,a])=> window.__cdEval('(function(A){ return ('+c+'); })')(a), [code, arg===undefined?null:arg]);
const ok=(c,m)=>console.log((c?'OK  ':'FOUT')+' '+m);
await p.goto('http://localhost:8771/index.html');await p.waitForTimeout(2500);
await p.click('#main-nav-btn-cados');await p.waitForTimeout(600);
const [fc]=await Promise.all([p.waitForEvent('filechooser'), p.selectOption('#global-project-select','__uit_offerte__')]);
await fc.setFiles('a508e6fe-Offerte_2600124_v7_0006.pdf');
await p.waitForSelector('#of-modal summary input',{timeout:30000});
await p.click('#of-modal #of-ok');await p.waitForTimeout(800);
if(await p.$('#dki-modal .dki-auto')) await p.click('#dki-modal .dki-auto'); else if(await p.$('.dq-ok')) await p.click('.dq-ok');
await p.waitForSelector('#of-modal #of-verder',{timeout:20000});
await p.click('#of-modal #of-verder'); await p.click('#of-modal #of-plan-over');
await p.waitForSelector('#zkw-modal .zkw-stap');
for(let i=0;i<5;i++){ await p.click('#zkw-verder'); await p.waitForTimeout(300); }
if(await p.$eval('#zkw-verder',x=>x.disabled)) await p.check('#zkw-negeer');
await p.click('#zkw-verder'); await p.waitForTimeout(1500); await p.click('#zkw-sluit');
await p.waitForSelector('#kv-modal'); await p.evaluate(()=>document.querySelector('#kv-modal .kv-annul')?.click()); await p.waitForTimeout(800);
// 1. volgorde stappenbalk + geen ⇄/↻
const st = await p.evaluate(()=> [...document.querySelectorAll('.dv-stap, [data-stap]')].map(x=>x.dataset.stap||x.textContent.trim().slice(0,20)));
await p.setViewportSize({width:1400,height:900});
const n0 = await E(`(()=>{ const k=state.zekeringen.kasten[0]; zekeringHuidigeKastId=k.id; let rk=k.rijen.flatMap(r=>r.items).find(m=>m.categorie==='Rijgklemmenmodule'); if(!rk){ rk={id:cryptoId(), categorie:'Rijgklemmenmodule', rijgklemKlemIds:[], breedte:2}; k.rijen[k.rijen.length-1].items.push(rk); } const n=rk.rijgklemKlemIds.length; rk.rijgklemKlemIds=[]; save(); return n; })()`);
console.log('module had', n0, 'klemmen; leeggemaakt');
await E(`selectTab('zekeringen')`); await p.waitForTimeout(800);
ok(await p.$('.ov-rk-update'), 'knop Rijgklemmen bijwerken bij de tabel');
await p.click('.ov-rk-update'); await p.waitForTimeout(800);
const n1 = await E(`state.zekeringen.kasten[0].rijen.flatMap(r=>r.items).find(m=>m.categorie==='Rijgklemmenmodule').rijgklemKlemIds.length`);
ok(n1>0 && n1>=n0, 'module weer gevuld: '+n1+' (was '+n0+')');
// nieuwe module in staging
const r = await E(`(()=>{ const m = {id:'rkNieuw', categorie:'Rijgklemmenmodule', rijgklemKlemIds:[], breedte:2}; const k=state.zekeringen.kasten[0]; const oud=k.rijen.flatMap(r=>r.items).find(x=>x.categorie==='Rijgklemmenmodule'); oud.rijgklemKlemIds=[]; const res=zkRijgklemmenBijwerken(k, m); return res.n; })()`);
ok(r>0, 'nieuwe module (staging) krijgt '+r+' klemmen');
await b.close(); console.log('klaar');
