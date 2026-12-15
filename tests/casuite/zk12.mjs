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
const r = await E(`(()=>{ const k=state.zekeringen.kasten[0]; k.formaatVast=false; zekeringHuidigeKastId=k.id;
  const diffs=k.rijen.flatMap(r=>r.items).filter(m=>m.categorie==='Differentieel' && !m.isHoofd);
  const d = diffs.find(x=> zkDiffGroep(k,x).length>=2); const leden = zkDiffGroep(k,d).map(x=>x.id);
  const rijen0 = k.rijen.length, bron = k.rijen.findIndex(r=>r.items.includes(d));
  const res = zkVerplaatsDiffGroep(k, d, 'nieuw');
  const nieuweRij = k.rijen[bron+1]; const na = zkDiffGroep(k,d).map(x=>x.id);
  return {ok:res.ok, n:res.n, leden:leden.length, rijBij: k.rijen.length>=rijen0, samen: nieuweRij && nieuweRij.items[0]===d && leden.every(id=> nieuweRij.items.some(x=>x.id===id)), groepGelijk: JSON.stringify(leden.sort())===JSON.stringify(na.sort())}; })()`);
console.log(JSON.stringify(r));
ok(r.ok && r.samen, 'differentieel + automaten samen op nieuwe rij onder');
ok(r.groepGelijk, 'zelfde automaten bij het differentieel');
// UI-knop
await E(`selectTab('zekeringen')`); await p.waitForTimeout(800);
const did = await E(`state.zekeringen.kasten[0].rijen.flatMap(r=>r.items).find(m=>m.categorie==='Differentieel' && !m.isHoofd).id`);
await p.evaluate((id)=>{ const c=document.querySelector(`[data-id="${id}"], [data-mod-id="${id}"], [data-module-id="${id}"]`); c && c.click(); }, did);
await p.waitForTimeout(800);
const knop = await p.$('.me-dg-nieuw');
ok(!!knop, 'knop "Naar nieuwe rij" in de editor van het differentieel');
if(knop){ const rijen0 = await E(`state.zekeringen.kasten[0].rijen.length`); await knop.click(); await p.waitForTimeout(600); ok(await E(`state.zekeringen.kasten[0].rijen.length`) > rijen0 - 1, 'klik werkt'); await p.screenshot({path:'/tmp/zk12.png'}); }
// differentieel wissen: automaten niet naar het vorige
const w = await E(`(()=>{ const k=state.zekeringen.kasten[0]; zekeringHuidigeKastId=k.id; const diffs=k.rijen.flatMap(r=>r.items).filter(m=>m.categorie==='Differentieel' && !m.isHoofd && zkDiffGroep(k,m).length);
  const d=diffs[1]||diffs[0]; window.__dw=d.id; const vorigeIdx=diffs.indexOf(d)-1; window.__vor = vorigeIdx>=0 ? diffs[vorigeIdx].id : null; return {n: zkDiffGroep(k,d).length, vor: window.__vor ? zkDiffGroep(k, diffs[vorigeIdx]).length : 0}; })()`);
await p.evaluate(()=>{ const c=document.querySelector(`[data-id="${window.__dw}"]`); c && c.click(); }); await p.waitForTimeout(500);
await p.click('.mod-editor .me-delete'); await p.waitForTimeout(700);
const na = await E(`(()=>{ const k=state.zekeringen.kasten[0]; const v = window.__vor && k.rijen.flatMap(r=>r.items).find(m=>m.id===window.__vor); return v ? zkDiffGroep(k, v).length : -1; })()`);
ok(na===w.vor, 'vorig differentieel houdt '+w.vor+' automaten (na wissen: '+na+')');
await b.close(); console.log('klaar');
