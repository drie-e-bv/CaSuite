// Printcentrum › Losse documenten › "Etiketten drivers (Avery 60x25-R)" (17/12/2026, Peter): kabelnummer, kamer, stroom,
// armaturen (+ andere velden met vinkjes), start op een etiket, marges, afdruk in een apart venster (A4, 3 x 9, 60 x 25 mm).
// Vereist stub3.js in de cwd en de testkopie (met testhaakje window.__cdEval) op poort 8790.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
const STUB = readFileSync('stub3.js','utf-8');
const ok=(c,m)=>console.log((c?'OK  ':'FOUT')+' '+m);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:1500,height:1000}});
await ctx.addInitScript(()=>{ window.print=()=>{}; if(/cados\.html/.test(location.href)) try{ localStorage.removeItem('cados_etiket_60x25r'); }catch(e){} });
const errs=[]; const p=await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
await ctx.route(/^https?:\/\/(?!localhost)/, r=> /supabase-js/.test(r.request().url()) ? r.fulfill({body:STUB, contentType:'text/javascript'}) : r.fulfill({body:'', contentType:'text/javascript'}));
await p.goto('http://localhost:8790/cados.html'); await p.waitForTimeout(2500);
await p.evaluate(()=>{ const s=document.getElementById('global-project-select'); s.value='p1'; s.dispatchEvent(new Event('change',{bubbles:true})); });
await p.waitForTimeout(2000);
await p.evaluate(()=> window.__cdEval(`(()=>{ ['Keuken','Badkamer'].forEach(k=> ensureKamerInLijst(k));
  const k1 = state.driverkast.kasten[0] || (state.driverkast.kasten.push(newDriverKast()), state.driverkast.kasten[0]);
  state.driverkast.kasten.length = 1; k1.items = [];
  for(let i=0;i<30;i++){ const d = newDriverItem(); d.armaturen = [{id: cryptoId(), naam: i%2 ? 'Spot A' : 'Strip B', ruimte: i<20 ? 'Keuken' : 'Badkamer', aantal: 2}]; k1.items.push(d); }
  const l = newDriverItem(); l.leeg = true; k1.items.push(l);
  save(); })()`));
await p.evaluate(()=>{ const h=document.getElementById('cados-project-hint-card'); if(h) h.style.display='none'; const w=document.getElementById('cados-app-wrap'); if(w) w.style.display=''; });
await p.evaluate(()=> window.__cdEval(`selectTab('export')`)); await p.waitForTimeout(800);
await p.click('#pcEtiketten'); await p.waitForTimeout(600);
ok(!!await p.$('#etk-modal'), 'venster open vanuit het Printcentrum');
ok((await p.textContent('#etk-modal .etk-tel')).startsWith('30 etiketten · 2 vellen'), '30 drivers (lege plaats niet), 2 vellen');
const std = await p.$$eval('#etk-modal .etk-v', cs=> cs.filter(c=> c.checked).map(c=> c.dataset.v).join());
ok(std === 'nr,stroom,kamer,arm', 'standaard: kabelnummer, stroom, kamer, armaturen');
// eigen stroom op D1
await p.fill('#etk-modal .etk-s >> nth=0', '500mA'); await p.dispatchEvent('#etk-modal .etk-s >> nth=0', 'input');
let vb = (await p.textContent('#etk-modal .etk-vb')).replace(/\s+/g,' ');
ok(/D1/.test(vb) && /500mA/.test(vb) && /Keuken/.test(vb) && /2× Strip B/.test(vb), 'voorbeeld: ' + vb);
await p.click('#etk-modal .etk-v[data-v="kamer"]'); await p.click('#etk-modal .etk-v[data-v="kast"]'); await p.waitForTimeout(200);
vb = (await p.textContent('#etk-modal .etk-vb')).replace(/\s+/g,' ');
ok(!/Keuken/.test(vb) && /Driverkast 1/.test(vb), 'kamer uit, driverkast aan: ' + vb);
// D2 niet afdrukken, start op etiket 3
await p.click('#etk-modal .etk-d >> nth=1');
await p.fill('#etk-modal .etk-start','3'); await p.dispatchEvent('#etk-modal .etk-start','input');
ok((await p.textContent('#etk-modal .etk-tel')).startsWith('29 etiketten · 2 vellen'), 'teller volgt keuze en start');
await p.click('#etk-modal summary'); await p.fill('#etk-modal .etk-m[data-m="dx"]','1'); await p.dispatchEvent('#etk-modal .etk-m[data-m="dx"]','input');
const [pop] = await Promise.all([ctx.waitForEvent('page'), p.click('#etk-modal .etk-ok')]);
await pop.waitForLoadState(); await pop.waitForTimeout(300);
const r = await pop.evaluate(()=>{ const e=[...document.querySelectorAll('.etk')]; const mm = s=> parseFloat(s); return {n:e.length, vel:document.querySelectorAll('.vel').length,
  eerste:{l:mm(e[0].style.left), t:mm(e[0].style.top), x:e[0].textContent}, tweede:e[1].textContent, laatste1:{l:mm(e[25].style.left), t:mm(e[25].style.top)}}; });
console.log(JSON.stringify(r));
ok(r.n === 29 && r.vel === 2, '29 etiketten op 2 vellen');
ok(r.eerste.l === 9 + 1 + 2*(60+6) && r.eerste.t === 12, 'eerste op plaats 3 (kolom 3, rij 1) met verschuiving 1 mm');
ok(/D1/.test(r.eerste.x) && /500mA/.test(r.eerste.x) && /D3/.test(r.tweede), 'D1 eerst, D2 overgeslagen');
ok(r.laatste1.l === 10 && r.laatste1.t === 12, 'tweede vel begint linksboven');
const bew = await p.evaluate(()=> JSON.parse(localStorage.getItem('cados_etiket_60x25r')||'{}'));
ok(bew.dx === 1 && bew.velden && bew.velden.kast === true, 'marges en veldkeuze onthouden');
ok(await p.evaluate(()=> window.__cdEval(`state.driverkast.kasten[0].items[0].etiketStroom`)) === '500mA', 'eigen stroom bewaard bij de driver');
// oude bewaarde bijstelling (zonder versie, op de geschatte maten) wordt genegeerd
const oud = await p.evaluate(()=>{ localStorage.setItem('cados_etiket_60x25r', JSON.stringify({links:7.5, boven:18, tusX:7.5, tusY:4.5, dx:0, dy:0, randen:true})); return window.__cdEval(`(()=>{ const o = etkInst(); return [o.links, o.boven, o.tusX, o.tusY, o.randen].join(); })()`); });
ok(oud === '9,12,6,6,true', 'oude marges (vóór het Avery-sjabloon) genegeerd: ' + oud);
ok(!errs.length, 'geen fouten ' + errs.join(' | '));
await b.close();
