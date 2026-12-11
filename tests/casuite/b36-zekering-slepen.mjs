// Zekeringkast: modules verplaatsen met slepen (11/12/2026). Muis: meteen slepen; touch: lang indrukken + slepen.
// Vereist stub3.js in de cwd en een server op poort 8771 met de repo als root.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
const STUB = readFileSync('stub3.js','utf-8');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ok=(c,m)=>console.log((c?'OK  ':'FOUT')+' '+m);
const errs=[];
async function open(opts){
  const ctx=await b.newContext(opts); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  await p.route(/^https?:\/\/(?!localhost)/, r=> /supabase-js/.test(r.request().url()) ? r.fulfill({body:STUB, contentType:'text/javascript'}) : r.fulfill({body:'', contentType:'text/javascript'}));
  await p.goto('http://localhost:8771/cados.html'); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ const s=document.getElementById('global-project-select'); s.value='p1'; s.dispatchEvent(new Event('change',{bubbles:true})); });
  await p.waitForTimeout(2000);
  await p.evaluate(()=>{ const h=document.getElementById('cados-project-hint-card'); if(h) h.style.display='none'; const w=document.getElementById('cados-app-wrap'); if(w) w.style.display=''; });
  await p.evaluate(()=>{ const t=document.querySelector('#tabbar button[data-id="zekeringen"]'); if(t) t.click(); });
  await p.waitForTimeout(800); return p;
}
const rijen = (p)=> p.$$eval('#kastwrap .rail-grid', gs=> gs.map(g=> [...g.querySelectorAll('.modchip[data-id]')].filter(c=>!c.classList.contains('cat-Leeg')).map(c=> c.dataset.id)));
const midden = async (p, sel)=>{ const r = await p.$eval(sel, e=>{ const b=e.getBoundingClientRect(); return {x:b.left+b.width/2, y:b.top+b.height/2, w:b.width}; }); return r; };
let p = await open({viewport:{width:1400,height:1000}});
let voor = await rijen(p);
ok(voor.length >= 2 && voor[0].length >= 3, 'kast met 2 rijen geladen (' + voor.map(r=>r.length).join('/') + ')');
const id = voor[0][2];
// 1. muis: module van rij 1 naar een vrij vakje in rij 2
let a = await midden(p, `#kastwrap .modchip[data-id="${id}"]`);
await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x+10, a.y+10, {steps:3}); await p.waitForTimeout(300);
ok(await p.$$eval('#kastwrap .slot-target', s=> s.length) > 0, 'muis slepen toont de vakjes');
ok(!!(await p.$('.zk-sleep-ghost')), 'een kopie volgt de muis');
const vak = await p.$$eval('#kastwrap .rail-grid', gs=>{ const v = gs[1].querySelectorAll('.slot-target:not(.insert-point)'); const e=v[0].getBoundingClientRect(); return {x:e.left+e.width/2, y:e.top+e.height/2}; });
await p.mouse.move(vak.x, vak.y, {steps:8}); await p.waitForTimeout(100);
ok(await p.$$eval('.zk-sleep-doel', s=> s.length) === 1, 'het vakje onder de muis licht op');
await p.mouse.up(); await p.waitForTimeout(500);
let na = await rijen(p);
ok(!na[0].includes(id) && na[1].includes(id), 'module staat nu in rij 2');
ok(!(await p.$('.zk-sleep-ghost')) && await p.$$eval('#kastwrap .slot-target', s=> s.length) === 0, 'na loslaten: geen kopie en geen verplaats-modus meer');
ok(!(await p.$('#panel-zekeringen .mod-editor')), 'loslaten opent geen editor');
// 2. muis: binnen rij 1 op de rechterhelft van een andere module laten vallen = erna
const [eerste, tweede] = [na[0][1], na[0][2]];
a = await midden(p, `#kastwrap .modchip[data-id="${eerste}"]`);
await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x+12, a.y, {steps:3}); await p.waitForTimeout(250);
const t = await midden(p, `#kastwrap .modchip[data-id="${tweede}"]`);
await p.mouse.move(t.x + t.w*0.3, t.y, {steps:8}); await p.mouse.up(); await p.waitForTimeout(500);
na = await rijen(p);
ok(na[0].indexOf(eerste) > na[0].indexOf(tweede), 'loslaten op de rechterhelft zet de module erna');
// 3. loslaten naast de kast = annuleren
const nu = JSON.stringify(await rijen(p));
a = await midden(p, `#kastwrap .modchip[data-id="${na[0][1]}"]`);
await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x, a.y+30, {steps:3}); await p.mouse.move(700, 60, {steps:6}); await p.mouse.up(); await p.waitForTimeout(400);
ok(JSON.stringify(await rijen(p)) === nu && await p.$$eval('#kastwrap .slot-target', s=> s.length) === 0, 'naast de kast loslaten verandert niets');
// 4. gewone klik opent nog steeds de editor
await p.click(`#kastwrap .modchip[data-id="${na[0][0]}"] .chip-code`); await p.waitForTimeout(300);
ok(!!(await p.$('#panel-zekeringen .mod-editor')), 'een klik (zonder slepen) opent de editor');
await p.close();
// 5. touch: lang indrukken + slepen
p = await open({viewport:{width:900,height:1000}, hasTouch:true, isMobile:false});
voor = await rijen(p);
const tid = voor[0][1];
const cdp = await p.context().newCDPSession(p);
a = await midden(p, `#kastwrap .modchip[data-id="${tid}"]`);
const tp = (type, x, y)=> cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type==='touchEnd'?[]:[{x, y}]});
await tp('touchStart', a.x, a.y); await p.waitForTimeout(650);
ok(await p.$$eval('#kastwrap .slot-target', s=> s.length) > 0, 'touch: lang indrukken zet de verplaats-modus aan');
const tv = await p.$$eval('#kastwrap .rail-grid', gs=>{ const v = gs[1].querySelectorAll('.slot-target:not(.insert-point)'); const e=v[0].getBoundingClientRect(); return {x:e.left+e.width/2, y:e.top+e.height/2}; });
for(let i=1;i<=10;i++){ await tp('touchMove', a.x + (tv.x-a.x)*i/10, a.y + (tv.y-a.y)*i/10); await p.waitForTimeout(20); }
await tp('touchEnd'); await p.waitForTimeout(500);
na = await rijen(p);
ok(na[1].includes(tid) && !na[0].includes(tid), 'touch: na slepen staat de module in rij 2');
// 6. touch: lang indrukken zonder slepen -> verplaats-modus blijft, vakje aantikken werkt
const tid2 = na[0][0];
a = await midden(p, `#kastwrap .modchip[data-id="${tid2}"]`);
await tp('touchStart', a.x, a.y); await p.waitForTimeout(650); await tp('touchEnd'); await p.waitForTimeout(300);
ok(await p.$$eval('#kastwrap .slot-target', s=> s.length) > 0, 'touch: zonder slepen blijft de verplaats-modus aan');
await p.$$eval('#kastwrap .rail-grid', gs=>{ const v = gs[1].querySelectorAll('.slot-target:not(.insert-point)'); v[0].click(); });
await p.waitForTimeout(400);
ok((await rijen(p))[1].includes(tid2), 'touch: daarna een vakje aantikken plaatst de module');
ok(errs.length === 0, 'geen JS-fouten ' + errs.slice(0,3).join(' | '));
await b.close();
