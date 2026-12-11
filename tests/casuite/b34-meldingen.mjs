// Meldingsvensters in huisstijl (11/12/2026): casVraag / casInvoer / casMelding (alert). Vereist stub3.js in de cwd en een server op poort 8771 met de repo als root.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
const STUB = readFileSync('stub3.js','utf-8');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ok=(c,m)=>console.log((c?'OK  ':'FOUT')+' '+m);
const errs=[], natief=[];
const ctx = await b.newContext({viewport:{width:1400,height:900}});
await ctx.addInitScript(()=>{ window.__casNativeDialogs = false; });
const p = await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog', d=>{ natief.push(d.message()); d.accept(); });
await p.route(/^https?:\/\/(?!localhost)/, r=>{ const u=r.request().url();
  if(/supabase-js/.test(u)) return r.fulfill({body:STUB, contentType:'text/javascript'});
  return r.fulfill({body:'', contentType:'text/javascript'}); });
await p.goto('http://localhost:8771/index.html'); await p.waitForTimeout(2500);
const zichtbaar = ()=> p.$$eval('dialog.cas-dlg', ds=> ds.filter(d=> d.open).length);
// 1. vraag: Annuleren / OK
await p.evaluate(()=>{ window.__r = 'x'; casVraag('Deze pin verwijderen?').then(v=> window.__r = v); });
await p.waitForSelector('dialog.cas-dlg[open]');
ok(await p.$eval('dialog.cas-dlg .cas-dlg-ok', b=> b.classList.contains('cas-dlg-gevaar')), 'verwijdervraag: rode OK-knop');
await p.screenshot({path:'/tmp/bt/b34-vraag.png'});
await p.click('dialog.cas-dlg .cas-dlg-nee'); await p.waitForTimeout(100);
ok(await p.evaluate(()=> window.__r) === false && await zichtbaar() === 0, 'Annuleren geeft false en sluit het venster');
await p.evaluate(()=>{ casVraag('Doorgaan?').then(v=> window.__r = v); });
await p.waitForSelector('dialog.cas-dlg[open]'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
ok(await p.evaluate(()=> window.__r) === true, 'Enter (focus op OK) geeft true');
// 2. invoer
await p.evaluate(()=>{ casInvoer('Naam voor deze kast:', 'Kast 1').then(v=> window.__r = v); });
await p.waitForSelector('dialog.cas-dlg[open] input');
ok(await p.$eval('dialog.cas-dlg input', i=> i.value) === 'Kast 1', 'invoer toont de standaardwaarde');
await p.screenshot({path:'/tmp/bt/b34-invoer.png'});
await p.fill('dialog.cas-dlg input', 'Bureau'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
ok(await p.evaluate(()=> window.__r) === 'Bureau', 'invoer + Enter geeft de tekst');
await p.evaluate(()=>{ window.__esc = 0; document.addEventListener('keydown', e=>{ if(e.key==='Escape') window.__esc++; }); casInvoer('Iets?').then(v=> window.__r = v); });
await p.waitForSelector('dialog.cas-dlg[open] input'); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
ok(await p.evaluate(()=> window.__r) === null && await zichtbaar() === 0, 'Escape geeft null en sluit');
ok(await p.evaluate(()=> window.__esc) === 0, 'Escape in het venster bereikt de sneltoetsen van de app niet');
// 3. alert: wacht niet, toont na elkaar
await p.evaluate(()=>{ window.__na = 0; alert('Eerste melding'); alert('Tweede melding'); window.__na = 1; });
ok(await p.evaluate(()=> window.__na) === 1, 'alert blokkeert de code niet');
await p.waitForSelector('dialog.cas-dlg[open]');
ok(await zichtbaar() === 1 && /Eerste/.test(await p.textContent('dialog.cas-dlg[open]')), 'eerst enkel de eerste melding');
await p.click('dialog.cas-dlg[open] .cas-dlg-ok'); await p.waitForTimeout(150);
ok(/Tweede/.test(await p.textContent('dialog.cas-dlg[open]')), 'daarna de tweede');
await p.click('dialog.cas-dlg[open] .cas-dlg-ok'); await p.waitForTimeout(150);
ok(await zichtbaar() === 0, 'alles gesloten');
// 4. geen browservensters meer
ok(natief.length === 0, 'geen gewone browservensters (' + natief.length + ')');
// 5. testmodus: zonder vlag (webdriver) blijven de browservensters
const p2 = await b.newPage(); p2.on('dialog', d=>{ natief.push('N:' + d.message()); d.accept(); });
await p2.route(/^https?:\/\/(?!localhost)/, r=> /supabase-js/.test(r.request().url()) ? r.fulfill({body:STUB, contentType:'text/javascript'}) : r.fulfill({body:'', contentType:'text/javascript'}));
await p2.goto('http://localhost:8771/werf.html'); await p2.waitForTimeout(2000);
ok(await p2.evaluate(()=> casVraag('test?')) === true && natief.includes('N:test?'), 'geautomatiseerde tests houden de browservensters');
ok(errs.length === 0, 'geen JS-fouten ' + errs.slice(0,3).join(' | '));
await b.close();
