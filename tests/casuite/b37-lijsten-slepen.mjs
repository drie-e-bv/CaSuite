// Slepen in de verticale lijsten (kringen, patchkast, ...) zoals in de zekeringkast (11/12/2026).
// Vereist stub3.js in de cwd en de testkopie (met testhaakje window.__cdEval) op poort 8790.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
const STUB = readFileSync('stub3.js','utf-8');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ok=(c,m)=>console.log((c?'OK  ':'FOUT')+' '+m);
const errs=[];
async function open(opts){
  const ctx=await b.newContext(opts); const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message+' @ '+(e.stack||'').split('\n').slice(1,3).join(' / '))); p.on('dialog',d=>d.accept());
  await p.route(/^https?:\/\/(?!localhost)/, r=> /supabase-js/.test(r.request().url()) ? r.fulfill({body:STUB, contentType:'text/javascript'}) : r.fulfill({body:'', contentType:'text/javascript'}));
  await p.goto('http://localhost:8790/cados.html'); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ const s=document.getElementById('global-project-select'); s.value='p1'; s.dispatchEvent(new Event('change',{bubbles:true})); });
  await p.waitForTimeout(2000);
  await p.evaluate(()=> window.__cdEval(`
    state.kringen.items.push(Object.assign(newKringItem(), {id:'k1', kamer:'Keuken'}), Object.assign(newKringItem(), {id:'k2', kamer:'Living'}), Object.assign(newKringItem(), {id:'k3', kamer:'Bureau'}));
    alleDrivers().forEach(d=>{ if(!d.armaturen) d.armaturen = []; }); // testgegevens: driver zonder armaturenlijst
    const pk = state.patchkast.kasten[0];
    const pp = Object.assign(newPatchItem('Patchpaneel'), {id:'pp', naam:'Paneel'}); pp.poorten[0].id = 'pp1';
    const ov = Object.assign(newPatchItem('Overig'), {id:'ov', naam:'Lade'});
    const sw = Object.assign(newPatchItem('Switch'), {id:'sw', naam:'Switch'}); sw.poorten[0].patchpaneelPoortId = 'pp1';
    pk.items.push(pp, ov, sw);
    save();`));
  await p.evaluate(()=>{ const h=document.getElementById('cados-project-hint-card'); if(h) h.style.display='none'; const w=document.getElementById('cados-app-wrap'); if(w) w.style.display=''; });
  return p;
}
const volg = (p)=> p.$$eval('.rackitem[data-id]:not(.slot-target)', bs=> bs.filter(x=> x.offsetParent).map(x=> x.dataset.id));
const midden = (p, sel)=> p.$eval(sel, e=>{ const b=e.getBoundingClientRect(); return {x:b.left+b.width/2, y:b.top+b.height/2, h:b.height}; });
let p = await open({viewport:{width:1400,height:1000}});
// 1. kringen: met de muis k1 onder k3 slepen
await p.$eval('#tabgroups button[data-grp="Domotica"]', b=>b.click()); await p.waitForTimeout(300);
await p.click('#tabbar button[data-id="kringen"]'); await p.waitForTimeout(600);
let v = await volg(p);
ok(v.join(',').includes('k1') && v.indexOf('k1') < v.indexOf('k3'), 'kringen geladen (' + v.filter(x=>/^k\d$/.test(x)).join(',') + ')');
let a = await midden(p, '.rackitem[data-id="k1"]');
await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x+8, a.y+8, {steps:3}); await p.waitForTimeout(250);
ok(!!(await p.$('.zk-sleep-ghost')) && await p.$$eval('.rackitem.slot-target', s=> s.length) > 0, 'kring slepen: kopie + vakjes');
let t = await midden(p, '.rackitem[data-id="k3"]');
await p.mouse.move(t.x, t.y + t.h*0.3, {steps:10}); await p.waitForTimeout(100);
ok(await p.$$eval('.rackitem.zk-sleep-doel', s=> s.length) === 1, 'vakje onder k3 licht op');
await p.mouse.up(); await p.waitForTimeout(500);
v = (await volg(p)).filter(x=>/^k\d$/.test(x));
ok(v.join(',') === 'k2,k3,k1', 'k1 staat nu onderaan (' + v.join(',') + ')');
// 2. patchkast: paneel onder de switch slepen, koppeling switchpoort blijft
await p.$eval('#tabgroups button[data-grp="Data & sturing"]', b=>b.click()); await p.waitForTimeout(300);
await p.click('#tabbar button[data-id="data"]'); await p.waitForTimeout(700);
a = await midden(p, '.rackitem[data-id="pp"]');
await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x+8, a.y+8, {steps:3}); await p.waitForTimeout(250);
t = await midden(p, '.rackitem[data-id="sw"]');
await p.mouse.move(t.x, t.y + t.h*0.3, {steps:10}); await p.mouse.up(); await p.waitForTimeout(500);
v = (await volg(p)).filter(x=> ['pp','ov','sw'].includes(x));
ok(v.indexOf('pp') > v.indexOf('sw'), 'patchpaneel staat nu onder de switch (' + v.join(',') + ')');
ok(await p.evaluate(()=> window.__cdEval("state.patchkast.kasten[0].items.find(i=>i.id==='sw').poorten[0].patchpaneelPoortId")) === 'pp1', 'switchpoort blijft aan het patchpaneel gekoppeld');
// 3. naast de lijst loslaten = annuleren
const nu = JSON.stringify(await volg(p));
a = await midden(p, '.rackitem[data-id="ov"]');
await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x+8, a.y+8, {steps:3}); await p.mouse.move(700, 40, {steps:6}); await p.mouse.up(); await p.waitForTimeout(400);
ok(JSON.stringify(await volg(p)) === nu && await p.$$eval('.rackitem.slot-target', s=> s.length) === 0, 'ernaast loslaten verandert niets');
// 4. gewone klik opent nog de editor
await p.click('.rackitem[data-id="ov"]'); await p.waitForTimeout(300);
ok(await p.$$eval('.rackitem.selected', s=> s.length) >= 1, 'klik zonder slepen selecteert/opent');
await p.close();
// 5. touch: kring lang indrukken + slepen
p = await open({viewport:{width:900,height:1000}, hasTouch:true});
await p.$eval('#tabgroups button[data-grp="Domotica"]', b=>b.click()); await p.waitForTimeout(300);
await p.$eval('#tabbar button[data-id="kringen"]', b=>b.click()); await p.waitForTimeout(600);
const cdp = await p.context().newCDPSession(p);
const tp = (type, x, y)=> cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type==='touchEnd'?[]:[{x, y}]});
a = await midden(p, '.rackitem[data-id="k3"]');
await tp('touchStart', a.x, a.y); await p.waitForTimeout(650);
for(let i=1;i<=3;i++){ await tp('touchMove', a.x, a.y - 5*i); await p.waitForTimeout(40); }
ok(!!(await p.$('.zk-sleep-ghost')), 'touch: lang indrukken + slepen start');
t = await midden(p, '.rackitem[data-id="k1"]');
for(let i=1;i<=10;i++){ await tp('touchMove', a.x, a.y - 15 + (t.y - t.h*0.3 - a.y + 15)*i/10); await p.waitForTimeout(25); }
await tp('touchEnd'); await p.waitForTimeout(500);
v = (await volg(p)).filter(x=>/^k\d$/.test(x));
ok(v.join(',') === 'k3,k1,k2', 'touch: k3 staat nu bovenaan (' + v.join(',') + ')');
ok(errs.length === 0, 'geen JS-fouten ' + errs.slice(0,3).join(' | '));
await b.close();
