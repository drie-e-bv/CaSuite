// Zekeringkast › ⇅ Opnieuw sorteren (11/12/2026, Peter): driverkast 1 → BA, 2 → CA, … daarna BB, …; reserves
// achteraan (BH, CH, …); hoofddifferentieel (A) blijft; REM blijft achter het hoofddifferentieel; ongedaan maken.
// Vereist stub3.js in de cwd en de testkopie (met testhaakje window.__cdEval) op poort 8790.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
const STUB = readFileSync('stub3.js','utf-8');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ok=(c,m)=>console.log((c?'OK  ':'FOUT')+' '+m);
const errs=[]; const p=await b.newPage({viewport:{width:1500,height:1000}}); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
await p.route(/^https?:\/\/(?!localhost)/, r=> /supabase-js/.test(r.request().url()) ? r.fulfill({body:STUB, contentType:'text/javascript'}) : r.fulfill({body:'', contentType:'text/javascript'}));
await p.goto('http://localhost:8790/cados.html'); await p.waitForTimeout(2500);
await p.evaluate(()=>{ const s=document.getElementById('global-project-select'); s.value='p1'; s.dispatchEvent(new Event('change',{bubbles:true})); });
await p.waitForTimeout(2000);
await p.evaluate(()=> window.__cdEval(`
  const M = (categorie, naam, x)=> Object.assign({id: 'm' + Math.random().toString(36).slice(2,8), categorie, naam, breedte: 2, polen: '2P'}, x||{});
  const H = M('Differentieel','HOOFD',{isHoofd:true, mA:'300mA', polen:'4P', breedte:4, id:'H'});
  const D1 = M('Differentieel','DIFF 1',{mA:'30mA', id:'D1'}), D2 = M('Differentieel','DIFF 2',{mA:'30mA', id:'D2'}), DR = M('Differentieel','RESERVE',{mA:'30mA', id:'DR'});
  const items = [H, M('Automaat','REMAUTOMAAT',{A:'80A', id:'REM', linkedDiffId:'H'}), M('Automaat','OVEN',{A:'20A', id:'OV', linkedDiffId:'H'}), M('Automaat','Reserve',{A:'20A', id:'R0', linkedDiffId:'H'}), M('Automaat','DRIVERKAST 3',{A:'16A', id:'DK3', linkedDiffId:'H'}),
    M('Voeding','KNX voeding',{id:'V1'}),
    D1, M('Automaat','STOPCONTACTEN KEUKEN',{A:'20A', linkedDiffId:'D1'}), M('Automaat','RESERVE',{A:'20A', id:'R1', linkedDiffId:'D1'}), M('Automaat','DRIVERKAST 2',{A:'16A', id:'DK2', linkedDiffId:'D1'}), M('Automaat','WASMACHINE',{A:'20A', linkedDiffId:'D1'}),
    D2, M('Automaat','STOPCONTACTEN LIVING',{A:'20A', linkedDiffId:'D2'}), M('Automaat','VERLICHTING',{A:'16A', id:'VL', linkedDiffId:'D2'}), M('Automaat','RESERVE',{A:'20A', id:'R2', linkedDiffId:'D2'}), M('Automaat','DRIVERKAST 1',{A:'16A', id:'DK1', linkedDiffId:'D2'}),
    M('HVAC','Verwarmingsactor',{id:'HV'}), M('Relais','Schakelactor',{id:'RE'}),
    DR];
  const k = state.zekeringen.kasten[0]; k.maat = 24; k.formaatVast = false;
  k.rijen = [newRij(), newRij(), newRij()]; k.rijen[0].items = items.slice(0,11); k.rijen[1].items = items.slice(11);
  zekeringHuidigeKastId = k.id; save();`));
await p.evaluate(()=>{ const h=document.getElementById('cados-project-hint-card'); if(h) h.style.display='none'; const w=document.getElementById('cados-app-wrap'); if(w) w.style.display=''; });
await p.$eval('#tabgroups button[data-grp="Elektro"]', b=>b.click()); await p.waitForTimeout(300);
await p.click('#tabbar button[data-id="zekeringen"]'); await p.waitForTimeout(800);
ok(await p.$('#zkSorteer') !== null, 'knop "Opnieuw sorteren" in de werkbalk');
await p.click('#zkSorteer'); await p.waitForTimeout(400);
const vb = await p.$eval('#zks-modal .zks-voorbeeld', e=> e.innerText);
ok(/3 driverkast\(en\) over 2 groep/.test(vb), 'voorbeeld: 3 driverkasten over 2 groepen van 30 mA (reservegroep telt niet)');
ok(/→ BA DRIVERKAST 1/.test(vb) && /→ CA DRIVERKAST 2/.test(vb) && /→ BB DRIVERKAST 3/.test(vb), 'voorbeeld toont BA, CA, BB');
ok(await p.evaluate(()=> window.__cdEval(`huidigeZekeringKast().rijen.flatMap(r=> r.items).find(x=> x.id==='DK1').linkedDiffId`)) === 'D2', 'voorbeeld verandert de kast zelf niet');
await p.click('#zks-modal .zks-ok'); await p.waitForTimeout(800);
const r = await p.evaluate(()=> window.__cdEval(`(()=>{ const k = state.zekeringen.kasten[0], f = k.rijen.flatMap(r=> r.items), w = id=> f.find(x=> x.id===id);
  return JSON.stringify({dk: w('DK1').linkedDiffId, r0: w('R0').linkedDiffId, r1: w('R1').linkedDiffId, r2: w('R2').linkedDiffId, vl: w('VL').linkedDiffId,
    na: f.map(x=> x.id).indexOf('REM') - f.map(x=> x.id).indexOf('H'), volg: f.map(x=> x.naam).join(','), rijen: k.rijen.length, n: f.length}); })()`));
const R = JSON.parse(r);
const C = JSON.parse(await p.evaluate(()=> window.__cdEval(`(()=>{ const c = computeZekeringCodes(), f = state.zekeringen.kasten[0].rijen.flatMap(r=> r.items), o = {}; f.forEach(x=> o[x.id] = c[x.id]); return JSON.stringify(o); })()`)));
ok(C.DK1 === 'BA' && C.DK2 === 'CA' && C.DK3 === 'BB', 'driverkast 1 = BA, 2 = CA, 3 = BB (' + [C.DK1, C.DK2, C.DK3] + ')');
ok(C.R1 === 'BE' && C.R2 === 'CD', 'reserve achteraan in elke groep (' + [C.R1, C.R2] + ')');
ok(C.OV === 'AB' && C.R0 === 'AC' && R.r0 === 'H', 'hoofddifferentieel A blijft (enkel de driverkast ging weg)');
ok(R.vl === 'D2', 'verlichting bleef in zijn groep');
ok(R.na === 1, 'REM blijft vlak achter het hoofddifferentieel');
ok(/KNX voeding,Schakelactor,Verwarmingsactor$/.test(R.volg), 'overige modules per soort samen achteraan (' + R.volg.split(',').slice(-3).join(',') + ')');
ok(R.rijen === 3 && R.n === 19, 'zelfde aantal rijen en modules');
ok(await p.$eval('#zk-ongedaan', e=> getComputedStyle(e).display !== 'none' && /gesorteerd/i.test(e.innerText)).catch(()=> false), 'balk "Ongedaan maken" verschijnt');
await p.keyboard.press('Control+z'); await p.waitForTimeout(600);
ok(await p.evaluate(()=> window.__cdEval(`state.zekeringen.kasten[0].rijen.flatMap(r=> r.items).find(x=> x.id==='DK1').linkedDiffId`)) === 'D2', 'ongedaan maken zet alles terug');

// vaste positie (🔒 in het overzicht): STOPCONTACTEN KEUKEN blijft op BA, driverkasten nemen die plaats niet in
const vinkjes = await p.$$eval('.ov-tabel tr', trs=> trs.filter(tr=> tr.querySelector('.ov-vast')).map(tr=> tr.querySelector('td').innerText));
ok(vinkjes.length >= 11, 'vinkje Vast bij elke automaat in het overzicht (' + vinkjes.length + ')');
const keukenCode = await p.evaluate(()=> window.__cdEval(`(()=>{ const f = huidigeZekeringKast().rijen.flatMap(r=> r.items); const m = f.find(x=> x.naam==='STOPCONTACTEN KEUKEN'); return computeZekeringCodes()[m.id] + '|' + m.id; })()`));
const [kc, kid] = keukenCode.split('|');
await p.click(`.ov-tabel tr[data-id="${kid}"] .ov-vast`); await p.waitForTimeout(300);
ok(await p.evaluate((id)=> window.__cdEval(`!!huidigeZekeringKast().rijen.flatMap(r=> r.items).find(x=> x.id==='${id}').codeVast`), kid), 'vinkje zet codeVast (' + kc + ')');
await p.click('#zkSorteer'); await p.waitForTimeout(400);
ok(/🔒 1 automaat/.test(await p.$eval('#zks-modal .zks-voorbeeld', e=> e.innerText)), 'voorbeeld meldt 1 vaste positie');
await p.click('#zks-modal .zks-ok'); await p.waitForTimeout(800);
const C2 = JSON.parse(await p.evaluate(()=> window.__cdEval(`(()=>{ const c = computeZekeringCodes(), f = huidigeZekeringKast().rijen.flatMap(r=> r.items), o = {}; f.forEach(x=> o[x.naam + (x.id.length < 4 ? x.id : '')] = c[x.id]); return JSON.stringify(o); })()`)));
ok(C2['STOPCONTACTEN KEUKEN'] === kc, 'vaste automaat houdt zijn code ' + kc + ' (nu ' + C2['STOPCONTACTEN KEUKEN'] + ')');
ok(C2['DRIVERKAST 1DK1'] === 'BB' && C2['DRIVERKAST 3DK3'] === 'BC' && C2['DRIVERKAST 2DK2'] === 'CA', 'driverkasten schuiven op naast de vaste plaats (' + [C2['DRIVERKAST 1DK1'], C2['DRIVERKAST 3DK3'], C2['DRIVERKAST 2DK2']] + ')');
ok(!errs.length, 'geen fouten ' + errs.join(' | '));
await b.close();
