// Zekeringkast: modules verplaatsen met slepen (11/12/2026). Muis: meteen slepen; touch: lang indrukken + slepen.
// Vereist stub3.js in de cwd en de testkopie (met testhaakje window.__cdEval) op poort 8790.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
const STUB = readFileSync('stub3.js','utf-8');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ok=(c,m)=>console.log((c?'OK  ':'FOUT')+' '+m);
const errs=[];
async function open(opts){
  const ctx=await b.newContext(opts); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  await p.route(/^https?:\/\/(?!localhost)/, r=> /supabase-js/.test(r.request().url()) ? r.fulfill({body:STUB, contentType:'text/javascript'}) : r.fulfill({body:'', contentType:'text/javascript'}));
  await p.goto('http://localhost:8790/cados.html'); await p.waitForTimeout(2500);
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
ok(await p.$$eval('#kastwrap .group-selected', s=> s.length) === 1, 'touch: lang indrukken kiest de module (selectiemodus)');
for(let i=1;i<=3;i++){ await tp('touchMove', a.x, a.y + 6*i); await p.waitForTimeout(40); }
const tv = await p.$$eval('#kastwrap .rail-grid', gs=>{ const v = gs[1].querySelectorAll('.slot-target:not(.insert-point)'); const e=v[0].getBoundingClientRect(); return {x:e.left+e.width/2, y:e.top+e.height/2}; });
for(let i=1;i<=12;i++){ await tp('touchMove', a.x + (tv.x-a.x)*i/12, a.y + 18 + (tv.y-a.y-18)*i/12); await p.waitForTimeout(25); }
await tp('touchEnd'); await p.waitForTimeout(500);
na = await rijen(p);
ok(na[1].includes(tid) && !na[0].includes(tid), 'touch: lang indrukken en meteen slepen verplaatst de module');
// 6. touch: lang indrukken, loslaten, bijtikken, dan een gekozen module lang indrukken + slepen = samen verplaatsen
const [g1, g2] = await p.$$eval('#kastwrap .rail-grid', gs=> [...gs[0].querySelectorAll('.modchip.cat-Automaat')].slice(0,2).map(c=> c.dataset.id));
a = await midden(p, `#kastwrap .modchip[data-id="${g1}"]`);
await tp('touchStart', a.x, a.y); await p.waitForTimeout(650); await tp('touchEnd'); await p.waitForTimeout(400);
ok(await p.$$eval('#kastwrap .group-selected', s=> s.length) === 1 && !(await p.$('#panel-zekeringen .mod-editor')), 'touch: na loslaten blijft de module gekozen (geen editor)');
const b2 = await midden(p, `#kastwrap .modchip[data-id="${g2}"] .chip-code`);
await tp('touchStart', b2.x, b2.y); await tp('touchEnd'); await p.waitForTimeout(400);
ok(await p.$$eval('#kastwrap .group-selected', s=> s.length) === 2, 'touch: een tweede module bijgetikt');
a = await midden(p, `#kastwrap .modchip[data-id="${g2}"]`);
await tp('touchStart', a.x, a.y); await p.waitForTimeout(650);
ok(await p.$$eval('#kastwrap .slot-target', s=> s.length) > 0 && !!(await p.$('.zk-sleep-ghost .zk-ghost-n')), 'touch: gekozen module lang indrukken tilt de groep op (teller op de kopie)');
const tv2 = await p.$$eval('#kastwrap .rail-grid', gs=>{ const v = gs[1].querySelectorAll('.slot-target:not(.insert-point)'); const e=v[0].getBoundingClientRect(); return {x:e.left+e.width/2, y:e.top+e.height/2}; });
for(let i=1;i<=12;i++){ await tp('touchMove', a.x + (tv2.x-a.x)*i/12, a.y + (tv2.y-a.y)*i/12); await p.waitForTimeout(25); }
await tp('touchEnd'); await p.waitForTimeout(500);
na = await rijen(p);
ok(na[1].includes(g1) && na[1].includes(g2) && na[1].indexOf(g2) === na[1].indexOf(g1) + 1, 'touch: beide modules samen en in dezelfde volgorde naar rij 2');
await p.close();
// 7. muis: ingedrukt houden kiest, klikken kiest bij, slepen neemt de groep mee
p = await open({viewport:{width:1400,height:1000}});
voor = await rijen(p);
const [m1, m2, m3] = await p.$$eval('#kastwrap .rail-grid', gs=> [...gs[0].querySelectorAll('.modchip[data-id]:not(.cat-Differentieel):not(.cat-Leeg)')].slice(0,3).map(c=> c.dataset.id));
a = await midden(p, `#kastwrap .modchip[data-id="${m1}"]`);
await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.waitForTimeout(600); await p.mouse.up(); await p.waitForTimeout(300);
ok(await p.$$eval('#kastwrap .group-selected', s=> s.length) === 1 && !(await p.$('#panel-zekeringen .mod-editor')), 'muis: ingedrukt houden kiest de module');
await p.click(`#kastwrap .modchip[data-id="${m2}"] .chip-code`); await p.waitForTimeout(250);
await p.click(`#kastwrap .modchip[data-id="${m3}"] .chip-code`); await p.waitForTimeout(250);
ok(await p.$$eval('#kastwrap .group-selected', s=> s.length) === 3, 'muis: twee bijgeklikt (3 gekozen)');
a = await midden(p, `#kastwrap .modchip[data-id="${m2}"]`);
await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x+10, a.y+10, {steps:3}); await p.waitForTimeout(250);
ok((await p.textContent('.zk-sleep-ghost .zk-ghost-n')) === '3', 'muis: slepen van een gekozen module tilt alle 3 op');
const mv = await p.$$eval('#kastwrap .rail-grid', gs=>{ const v = gs[1].querySelectorAll('.slot-target:not(.insert-point)'); const e=v[0].getBoundingClientRect(); return {x:e.left+e.width/2, y:e.top+e.height/2}; });
await p.mouse.move(mv.x, mv.y, {steps:8}); await p.waitForTimeout(100);
ok(await p.$$eval('.zk-sleep-doel, .zk-sleep-doel-mee', s=> s.length) >= 3, 'muis: de vakjes voor de hele groep lichten op');
await p.mouse.up(); await p.waitForTimeout(500);
na = await rijen(p);
ok([m1,m2,m3].every(x=> na[1].includes(x)) && na[1].indexOf(m2) === na[1].indexOf(m1)+1 && na[1].indexOf(m3) === na[1].indexOf(m2)+1, 'muis: de 3 modules staan samen en in volgorde in rij 2');
ok(await p.$$eval('#kastwrap .group-selected', s=> s.length) === 0 && await p.$$eval('#kastwrap .slot-target', s=> s.length) === 0, 'muis: daarna geen selectie of verplaats-modus meer');
// 8. bugfix: verplaatsen houdt koppelingen (kring/driver blijft aan zijn automaat) en maakt geen dubbel bij "+" in een andere rij
await p.close();
p = await open({viewport:{width:1400,height:1000}});
voor = await rijen(p);
const kAut = voor[0][1];
await p.evaluate(id=> window.__cdEval(`state.kringen.items.push({id:'kr-test', naam:'Testkring', zekeringModuleId:'${id}'}); save();`), kAut);
await p.click(`#kastwrap .modchip[data-id="${kAut}"] .chip-code`); await p.waitForTimeout(300);
await p.click('#panel-zekeringen .me-move'); await p.waitForTimeout(300);
await p.$$eval('#kastwrap .rail-grid', gs=> gs[1].querySelector('.insert-point').click()); await p.waitForTimeout(400);
na = await rijen(p);
ok(na[1].includes(kAut) && !na[0].includes(kAut), '"+" in een andere rij: module verhuist (geen dubbel meer)');
ok(await p.evaluate(()=> window.__cdEval("state.kringen.items.find(k=>k.id==='kr-test').zekeringModuleId")) === kAut, 'na verplaatsen blijft de kring aan zijn automaat gekoppeld');
// 9. ongedaan maken (knop en Ctrl+Z)
ok(await p.isVisible('#zk-ongedaan.toon button'), 'balk "Ongedaan maken" verschijnt');
await p.click('#zk-ongedaan button'); await p.waitForTimeout(500);
ok(JSON.stringify(await rijen(p)) === JSON.stringify(voor), 'Ongedaan maken zet alles terug');
a = await midden(p, `#kastwrap .modchip[data-id="${voor[0][2]}"]`);
await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x+10, a.y+10, {steps:3}); await p.waitForTimeout(200);
const v3 = await p.$$eval('#kastwrap .rail-grid', gs=>{ const v = gs[1].querySelectorAll('.slot-target:not(.insert-point)'); const e=v[0].getBoundingClientRect(); return {x:e.left+e.width/2, y:e.top+e.height/2}; });
ok(await p.$$eval('#kastwrap .insert-point', s=> s.filter(x=> x.offsetParent).length) === 0, 'tijdens slepen geen "+"-vakjes tussen de modules');
await p.mouse.move(v3.x, v3.y, {steps:6}); await p.mouse.up(); await p.waitForTimeout(400);
ok((await rijen(p))[1].includes(voor[0][2]), 'gesleept');
await p.mouse.click(1300, 950); await p.keyboard.press('Control+z'); await p.waitForTimeout(500);
ok(JSON.stringify(await rijen(p)) === JSON.stringify(voor), 'Ctrl+Z zet het terug');
// 10. differentieel ingedrukt houden kiest zijn automaten mee
const diffId = await p.$$eval('#kastwrap .rail-grid', gs=> [...gs[1].querySelectorAll('.modchip.cat-Differentieel')][0].dataset.id);
a = await midden(p, `#kastwrap .modchip[data-id="${diffId}"]`);
await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.waitForTimeout(600); await p.mouse.up(); await p.waitForTimeout(300);
const gek = await p.$$eval('#kastwrap .group-selected', s=> s.length);
ok(gek >= 2, 'differentieel ingedrukt houden kiest ook zijn automaten (' + gek + ' gekozen)');
ok(!(await p.$('#toggleSelect')), 'knop Selecteren is weg');
ok(errs.length === 0, 'geen JS-fouten ' + errs.slice(0,3).join(' | '));
await b.close();
