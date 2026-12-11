// CaDos navigatie in 3 lagen (11/12/2026): groep als keuzeknop, tabbladen + dossierverloop-stap in één balk, Lijst/Plan/Uitvoering als schakelaar. Vereist stub3.js in de cwd en een server op poort 8771.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
const STUB = readFileSync('stub3.js','utf-8');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ok=(c,m)=>console.log((c?'OK  ':'FOUT')+' '+m);
const errs=[];
async function open(W){
  const p=await b.newPage({viewport:{width:W,height:900}}); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
  await p.route(/^https?:\/\/(?!localhost)/, r=> /supabase-js/.test(r.request().url()) ? r.fulfill({body:STUB, contentType:'text/javascript'}) : r.fulfill({body:'', contentType:'text/javascript'}));
  await p.goto('http://localhost:8771/cados.html'); await p.waitForTimeout(2500);
  await p.evaluate(()=>{ const s=document.getElementById('global-project-select'); s.value='p1'; s.dispatchEvent(new Event('change',{bubbles:true})); });
  await p.waitForTimeout(2000); return p;
}
const zicht = (p, sel)=> p.$$eval(sel, es=> es.filter(e=> e.offsetParent).length);
let p = await open(1400);
ok(await zicht(p, '#tabgroups button') === 1, 'pc: enkel de actieve groep zichtbaar');
const y = await p.$$eval('#tabgroups, #tabbar, #dossierverloop, #searchBar', es=> es.map(e=> Math.round(e.getBoundingClientRect().top + e.getBoundingClientRect().height/2)));
ok(Math.max(...y) - Math.min(...y) <= 6, 'groep, tabbladen, dossierverloop en zoeken op één lijn (' + y.join(',') + ')');
ok(await zicht(p, '#dossierverloop .dv-stap') === 1, 'dossierverloop toont enkel de huidige stap');
await p.click('#tabgroups button.active');
ok(await zicht(p, '#tabgroups button') > 3, 'keuzeknop opent alle groepen');
await p.click('#tabgroups button[data-grp="Domotica"]'); await p.waitForTimeout(400);
ok(await p.$eval('#tabgroups button.active', b=> b.dataset.grp) === 'Domotica' && await zicht(p, '#tabgroups button') === 1, 'andere groep kiezen wisselt en sluit');
await p.click('#tabgroups button.active'); await p.keyboard.press('Escape');
ok(await zicht(p, '#tabgroups button') === 1, 'Escape sluit de keuzelijst');
await p.click('#tabgroups button.active'); await p.mouse.click(700, 600);
ok(await zicht(p, '#tabgroups button') === 1, 'klik ernaast sluit de keuzelijst');
await p.$eval('#tabgroups button[data-grp="Elektro"]', b=> b.click()); await p.waitForTimeout(300);
await p.click('#dossierverloop .dv-alles'); await p.waitForTimeout(300);
ok(await zicht(p, '#dossierverloop .dv-stap') >= 8, 'Alle stappen toont alle stappen');
const yd = await p.$eval('#dossierverloop', e=> e.getBoundingClientRect().top), yt = await p.$eval('#tabbar', e=> e.getBoundingClientRect().bottom);
ok(yd >= yt, 'uitgeklapt dossierverloop op een eigen regel');
await p.click('#dossierverloop .dv-alles');
await p.close();
p = await open(390);
ok(await zicht(p, '#tabgroups button') >= 5, 'gsm: onderbalk met alle groepen blijft');
ok(errs.length === 0, 'geen JS-fouten ' + errs.slice(0,3).join(' | '));
await b.close();
