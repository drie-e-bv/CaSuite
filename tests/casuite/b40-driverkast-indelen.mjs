// Driverkast › ▦ Indelen… en Offerte inlezen → "Driverkasten indelen" (15/12/2026, todo Peter 14/12): aantal kasten,
// plaats (kamer + info) en naam per kast, drivers per kamer naar een kast, voorstel volgt de gekozen plaats,
// ongedaan maken; ofPasToe volgt de indeling uit het venster.
// Vereist stub3.js in de cwd en de testkopie (met testhaakje window.__cdEval) op poort 8790.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
const STUB = readFileSync('stub3.js','utf-8');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const errs=[]; const p=await b.newPage({viewport:{width:1500,height:1000}}); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
await p.route(/^https?:\/\/(?!localhost)/, r=> /supabase-js/.test(r.request().url()) ? r.fulfill({body:STUB, contentType:'text/javascript'}) : r.fulfill({body:'', contentType:'text/javascript'}));
await p.goto('http://localhost:8790/cados.html'); await p.waitForTimeout(2500);
await p.evaluate(()=>{ const s=document.getElementById('global-project-select'); s.value='p1'; s.dispatchEvent(new Event('change',{bubbles:true})); });
await p.waitForTimeout(2000);
const ok=(c,m)=>console.log((c?'OK  ':'FOUT')+' '+m);
await p.evaluate(()=> window.__cdEval(`(()=>{ const kamers = ['Leefruimte','Keuken','Nachthal','Slaapkamer 1','Slaapkamer 2','Badkamer'];
  kamers.forEach(k=> ensureKamerInLijst(k));
  const k1 = state.driverkast.kasten[0] || (state.driverkast.kasten.push(newDriverKast()), state.driverkast.kasten[0]);
  state.driverkast.kasten.length = 1; k1.items = []; k1.kamer = 'Leefruimte';
  [6,2,2,5,11,3].forEach((n, i)=>{ for(let j=0;j<n;j++){ const d = newDriverItem(); d.armaturen = [{id: cryptoId(), naam:'spot', ruimte: kamers[i], aantal:1}]; k1.items.push(d); } });
  save(); })()`));
await p.evaluate(()=>{ const h=document.getElementById('cados-project-hint-card'); if(h) h.style.display='none'; const w=document.getElementById('cados-app-wrap'); if(w) w.style.display=''; });
await p.evaluate(()=> window.__cdEval(`state.driverkast.kasten.forEach(k=> k.items.forEach(d=>{ if(!d.armaturen) d.armaturen = []; })); selectTab('driverkast')`)); await p.waitForTimeout(1200);
const voor = await p.evaluate(()=> window.__cdEval(`state.driverkast.kasten.map(k=> k.items.filter(d=>!d.leeg).length).join('/')`));
console.log('voor', voor);
await p.click('#dkIndelen'); await p.waitForTimeout(600);
ok(await p.$('#dki-modal') !== null, 'venster Indelen open');
await p.fill('#dki-modal .dki-aantal', '3'); await p.dispatchEvent('#dki-modal .dki-aantal', 'change'); await p.waitForTimeout(400);
const tot = await p.$eval('#dki-modal .dki-tot', e=> e.textContent); console.log('na 3:', tot);
ok(/kast 3:/.test(tot), '3 kasten');
// plaats van kast 2 = eerste kamer die er is
const kamer = await p.$eval('#dki-modal .dki-kamers details summary b', e=> e.textContent);
const opts = await p.$$eval('#dki-modal tr[data-i="1"] .dki-plaats option', os=> os.map(o=> o.value));
const kamerWaarde = opts.find(v=> v && kamer.endsWith(v)) || opts[1];
await p.selectOption('#dki-modal tr[data-i="1"] .dki-plaats', kamerWaarde); await p.waitForTimeout(300);
await p.fill('#dki-modal tr[data-i="1"] .dki-naam', 'DRIVER TEST'); await p.fill('#dki-modal tr[data-i="1"] .dki-info', 'boven toilet');
await p.click('#dki-modal .dki-voorstel'); await p.waitForTimeout(300);
const g0 = await p.$eval('#dki-modal .dki-kamers details .dki-g-kast', s=> s.value);
ok(g0 === '1', 'kamer "' + kamerWaarde + '" (plaats van kast 2) gaat naar kast 2 (' + g0 + ')');
await p.click('#dki-modal .dki-ok'); await p.waitForTimeout(800);
const na = JSON.parse(await p.evaluate(()=> window.__cdEval(`JSON.stringify({n: state.driverkast.kasten.map(k=> k.items.filter(d=>!d.leeg).length), naam: state.driverkast.kasten[1].kamer, pl: dkPlaats(dkFysiekeKasten().find(v=> v._bron===state.driverkast.kasten[1]) || {plan: state.driverkast.kasten[1].plan})})`)));
console.log('na', JSON.stringify(na));
ok(na.n.length === 3 && na.n.reduce((a,b)=>a+b,0) === voor.split('/').reduce((a,b)=>a+ +b,0), 'alle drivers in 3 kasten');
ok(na.naam === 'DRIVER TEST' && na.pl.kamer === kamerWaarde && na.pl.info === 'boven toilet', 'naam en plaats op kast 2');
await p.click('#dkvraag-modal .dq-undo'); await p.waitForTimeout(500);
ok(await p.evaluate(()=> window.__cdEval(`state.driverkast.kasten.map(k=> k.items.filter(d=>!d.leeg).length).join('/')`)) === voor, 'ongedaan maken');
// offerte-pad: ofPasToe met een indeling
const r = await p.evaluate(()=> window.__cdEval(`(()=>{ const mk = (kamer)=>{ const d = newDriverItem(); d.armaturen=[{id:cryptoId(), naam:'spot', ruimte:kamer, aantal:2}]; return d; };
  const drs = [mk('Keuken'), mk('Keuken'), mk('Bureau')];
  const leeg = {items:[], aantal:0};
  const V = {kop:{}, kamers:['Keuken','Bureau'], onderdelen: new Proxy({driverkast:{items:drs, aantal:3}}, {get:(t,k)=> t[k] || leeg})};
  V.indeling = {kasten:[{naam:'DK KEUKEN', sturing:'DALI', plaatsKamer:'Keuken', plaatsInfo:'kelder', drivers:[drs[0], drs[1]]}, {naam:'', sturing:'PUSH', plaatsKamer:'', plaatsInfo:'', drivers:[drs[2]]}]};
  const n0 = state.driverkast.kasten.length;
  const g = ofPasToe(V, {driverkast:true});
  const nieuw = state.driverkast.kasten.slice(n0);
  return JSON.stringify({g, n: nieuw.map(k=> [k.kamer, k.sturing, k.items.length, k.plan && k.plan.plaatsKamer, k.plan && k.plan.plaatsInfo])}); })()`)).catch(e=> 'fout ' + e.message);
console.log('offerte', r);
ok(/DK KEUKEN","DALI",2,"Keuken","kelder"/.test(r) && /"PUSH",1/.test(r), 'offerte-import volgt de indeling');
ok(!errs.length, 'geen fouten ' + errs.join(' | '));
await b.close();
