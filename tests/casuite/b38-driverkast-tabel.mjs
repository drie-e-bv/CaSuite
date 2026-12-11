// Driverkast › Tabel: eerste weergave, met dezelfde functies als Blokjes (11/12/2026).
// Vereist stub3.js in de cwd en de testkopie (met testhaakje window.__cdEval) op poort 8790.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
const STUB = readFileSync('stub3.js','utf-8');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ok=(c,m)=>console.log((c?'OK  ':'FOUT')+' '+m);
const errs=[];
const p=await b.newPage({viewport:{width:1500,height:1000}}); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog',d=>d.accept());
await p.route(/^https?:\/\/(?!localhost)/, r=> /supabase-js/.test(r.request().url()) ? r.fulfill({body:STUB, contentType:'text/javascript'}) : r.fulfill({body:'', contentType:'text/javascript'}));
await p.goto('http://localhost:8790/cados.html'); await p.waitForTimeout(2500);
await p.evaluate(()=>{ const s=document.getElementById('global-project-select'); s.value='p1'; s.dispatchEvent(new Event('change',{bubbles:true})); });
await p.waitForTimeout(2000);
await p.evaluate(()=> window.__cdEval(`
  alleDrivers().forEach(d=>{ if(!d.armaturen) d.armaturen = []; });
  delete state.driverkast.lijstWeergave;
  const k = state.driverkast.kasten[0]; k.items = [];
  const mk = (kamer)=>{ const d = newDriverItem(); d.kamer = kamer; const a = newDriverArmatuur(); a.naam = 'Jullight Jules'; a.aantal = 2; a.kamer = kamer; d.armaturen.push(a); return d; };
  k.items.push(mk('Wasplaats'), mk('Berging'), mk('Wijnkelder'));
  state.driverkast.kasten.push(newDriverKast());
  save();`));
await p.evaluate(()=>{ const h=document.getElementById('cados-project-hint-card'); if(h) h.style.display='none'; const w=document.getElementById('cados-app-wrap'); if(w) w.style.display=''; });
await p.$eval('#tabgroups button[data-grp="Elektro"]', b=>b.click()); await p.waitForTimeout(300);
await p.click('#tabbar button[data-id="driverkast"]'); await p.waitForTimeout(800);
const ids = ()=> p.$$eval('.dk-tab-rij', rs=> rs.map(r=> r.dataset.id));
const D = await p.evaluate(()=> window.__cdEval('state.driverkast.kasten[0].items.map(d=>d.id)'));
ok(await p.$$eval('.dk-weergave button.actief', b=> b[0] && b[0].dataset.w) === 'tabel', 'Tabel is de eerste weergave');
ok((await ids()).length === 3 && await p.$$eval('.dk-tab-kast', s=> s.length) >= 1, 'tabel met 3 drivers (' + (await ids()).length + ')');
ok(await p.$$eval('.dk-tab-kop .kast-kamer, .dk-tab-kop .dk-sturing, .dk-tab-kop .dk-kast-aut, .dk-tab-add', x=> x.length) >= 4, 'kastinstellingen in de tabel (kamer, sturing, automaat, + Driver)');
const r1 = `.dk-tab-rij[data-id="${D[0]}"]`;
ok(await p.$$eval(r1 + ' .rb-up,' + r1 + ' .rb-down,' + r1 + ' .rb-copy,' + r1 + ' .rb-linkarm,' + r1 + ' .rb-230,' + r1 + ' .rb-leeg,' + r1 + ' .rb-remove,' + r1 + ' .rb-aut,' + r1 + ' .rb-kast', x=> x.length) === 9, 'alle driverknoppen per rij');
// aantal +
await p.click(r1 + ' .aa-plus'); await p.waitForTimeout(300);
ok((await p.textContent(r1 + ' .dk-tab-arm-naam')).startsWith('3×'), 'armatuur aantal + werkt (3×)');
// omlaag
await p.click(r1 + ' .rb-down'); await p.waitForTimeout(300);
ok((await ids())[1] === D[0], 'driver ▼ verplaatst hem één plaats');
// kopie
await p.click(`.dk-tab-rij[data-id="${D[1]}"] .rb-copy`); await p.waitForTimeout(300);
ok((await ids()).length === 4, 'kopie staat erbij');
// armatuur koppelen
await p.click(`.dk-tab-rij[data-id="${D[2]}"] .rb-linkarm`); await p.waitForTimeout(300);
ok(await p.$$eval(`.dk-tab-rij[data-id="${D[2]}"] .dk-tab-arm`, x=> x.length) === 2, '↳＋ koppelt een tweede armatuur');
// rij aantikken = editor
await p.click(`.dk-tab-rij[data-id="${D[2]}"] .dk-tab-driver`); await p.waitForTimeout(300);
ok(!!(await p.$('.dk-tab-editor .mod-editor, .dk-tab-editor > td > *')), 'rij aantikken opent de editor onder de rij');
await p.click(`.dk-tab-rij[data-id="${D[2]}"] .dk-tab-arm-naam`); await p.waitForTimeout(300);
ok(await p.$$eval('.dk-tab-editor', x=> x.length) === 1, 'armatuur aantikken opent zijn editor');
// leeg
await p.click(`.dk-tab-rij[data-id="${D[2]}"] .rb-leeg`); await p.waitForTimeout(300);
ok(await p.$eval(`.dk-tab-rij[data-id="${D[2]}"]`, r=> r.classList.contains('is-leeg')), '○ = nummer gereserveerd');
await p.click(`.dk-tab-rij[data-id="${D[2]}"] .rb-leeg`); await p.waitForTimeout(300);
// naar andere kast
const k2 = await p.$eval(`.dk-tab-rij[data-id="${D[1]}"] .rb-kast`, s=> s.options[1].value);
await p.selectOption(`.dk-tab-rij[data-id="${D[1]}"] .rb-kast`, k2); await p.waitForTimeout(400);
ok(await p.evaluate(()=> window.__cdEval('state.driverkast.kasten[1].items.length')) === 1, 'kast-keuze verplaatst de driver naar kast 2');
// verwijderen
const voor = (await ids()).length;
await p.click(`.dk-tab-rij[data-id="${D[0]}"] .rb-remove`); await p.waitForTimeout(400);
ok((await ids()).length === voor - 1, 'driver verwijderen');
// blokjes blijft werken
await p.click('.dk-weergave button[data-w="blok"]'); await p.waitForTimeout(400);
ok(await p.$$eval('.rackitem.cat-driver', x=> x.length) >= 2 && !(await p.$('.dk-tab-rij')), 'Blokjes blijft beschikbaar');
await p.click('.dk-weergave button[data-w="tabel"]'); await p.waitForTimeout(400);

// subkamer kiezen: een subkamer in een andere kast geeft geen melding "verspreid"
await p.evaluate(()=> window.__cdEval(`
  state.kamers = ['Master','Dressing']; state.kamerOuder = {Dressing:'Master'}; state.driverkast.verspreidOk = {}; dkOverzicht = true; dkAlleSel = null;
  state.driverkast.kasten.forEach(k=> k.items.forEach(d=> (d.armaturen||[]).forEach(a=> a.ruimte = 'Master')));
  save(); selectTab('driverkast');`)); await p.waitForTimeout(600);
ok(/verspreid/.test(await p.textContent('#panel-driverkast')), 'Master in 2 kasten: melding "verspreid"');
const inK2 = await p.evaluate(()=> window.__cdEval('state.driverkast.kasten[1].items[0].id'));
ok(await p.$$eval(`.dk-tab-rij[data-id="${inK2}"] .dk-kamer-keuze option`, os=> os.map(o=> o.textContent.trim()).join('|')).then(t=> t.includes('› Dressing')), 'kamerkeuze toont de subkamer (› Dressing)');
await p.selectOption(`.dk-tab-rij[data-id="${inK2}"] .dk-kamer-keuze`, 'Dressing'); await p.waitForTimeout(700);
ok(await p.evaluate(()=> window.__cdEval("state.driverkast.kasten[1].items[0].armaturen.every(a=> a.ruimte==='Dressing')")), 'subkamer gezet bij de armaturen van de driver');
ok(!/kamer\(s\) verspreid/.test(await p.textContent('#panel-driverkast')), 'subkamer in een andere kast: geen melding meer');

// plaats van de driverkast: kamer (met subkamer) + info, ook in de afdruk
await p.evaluate(()=> window.__cdEval(`dkOverzicht = true; dkAlleSel = null; selectTab('driverkast');`)); await p.waitForTimeout(500);
await p.selectOption('.dk-tab-kast .dk-plaats-kamer >> nth=0', 'Dressing'); await p.waitForTimeout(500);
await p.fill('.dk-tab-kast .dk-plaats-info >> nth=0', 'boven toilet'); await p.waitForTimeout(200);
ok(await p.evaluate(()=> window.__cdEval("JSON.stringify(dkPlaats(dkFysiekeKasten()[0]))")) === JSON.stringify({kamer:'Dressing', info:'boven toilet'}), 'plaats bewaard (Dressing — boven toilet)');
const afdruk = await p.evaluate(()=> window.__cdEval("crDriverRapport ? 1 : 0").catch?0:0).catch(()=>0);
const pagina = await p.evaluate(()=> window.__cdEval(`(()=>{ const v = dkFysiekeKasten()[0]; const f = Object.keys(window).length; return dkPlaatsTekst(v); })()`));
ok(pagina === 'Master › Dressing — boven toilet', 'plaatstekst voor de afdruk: ' + pagina);

// plaats van de driverkast: kamer (met subkamer) + info, ook in de afdruk
await p.evaluate(()=> window.__cdEval(`dkOverzicht = true; dkAlleSel = null; selectTab('driverkast');`)); await p.waitForTimeout(500);
await p.selectOption('.dk-tab-kast .dk-plaats-kamer >> nth=0', 'Dressing'); await p.waitForTimeout(500);
await p.fill('.dk-tab-kast .dk-plaats-info >> nth=0', 'boven toilet'); await p.waitForTimeout(200);
ok(await p.evaluate(()=> window.__cdEval("JSON.stringify(dkPlaats(dkFysiekeKasten()[0]))")) === JSON.stringify({kamer:'Dressing', info:'boven toilet'}), 'plaats bewaard (Dressing — boven toilet)');
const afdrukTekst = await p.evaluate(()=> window.__cdEval("crDriverRapport(dkFysiekeKasten()[0], {fmt:'A4'}).map(x=> x.textContent).join(' ')"));
ok(afdrukTekst.includes('Master › Dressing — boven toilet'), 'plaats staat op de afdruk (plan en componentenlijst)');
await p.evaluate(()=> window.__cdEval(`dkOverzicht = false; dkHuidigId = dkFysiekeKasten()[0].id; selectTab('driverplan')`)).catch(e=> console.log('x', e.message)); await p.waitForTimeout(1500);
ok(await p.$eval('#panel-driverplan .dk-plaats-zij .dk-plaats-kamer', s=> s.value).catch(()=> 'geen') === 'Dressing', 'plaats ook in de zijkolom van het Plan');

// lege kasten: aanvinken kan, en "Lege kasten verwijderen" ruimt ze op
await p.evaluate(()=> window.__cdEval(`state.driverkast.kasten.push(newDriverKast(), newDriverKast()); save(); selectTab('driverkast');`)); await p.waitForTimeout(600);
const nK = await p.evaluate(()=> window.__cdEval('state.driverkast.kasten.length'));
const legeVink = await p.$$eval('#dkKeuze input[data-v]', cs=> cs.map(c=> c.dataset.v));
await p.evaluate(()=>{ const b=[...document.querySelectorAll('#dkKeuze button[data-k]')].find(x=> x.dataset.k==='__alle'); if(b) b.click(); }); await p.waitForTimeout(300);
const laatste = legeVink[legeVink.length-1];
await p.click(`#dkKeuze input[data-v="${laatste}"]`); await p.waitForTimeout(300);
ok(!(await p.$eval(`#dkKeuze input[data-v="${laatste}"]`, c=> c.checked)), 'lege kast kan uitgevinkt worden');
await p.click(`#dkKeuze input[data-v="${laatste}"]`); await p.waitForTimeout(300);
ok(await p.$eval(`#dkKeuze input[data-v="${laatste}"]`, c=> c.checked), 'lege kast kan (terug) aangevinkt worden');
ok(await p.isVisible('#dkLegeWeg') && (await p.textContent('#dkLegeWeg')).includes('('), 'knop "Lege kasten verwijderen (n)" zichtbaar');
await p.click('#dkLegeWeg'); await p.waitForTimeout(600);
const nNa = await p.evaluate(()=> window.__cdEval('state.driverkast.kasten.length'));
ok(nNa < nK && await p.evaluate(()=> window.__cdEval('state.driverkast.kasten.every(k=> k.items.length)')), 'lege kasten verwijderd (' + nK + ' → ' + nNa + ')');
await p.screenshot({path:'/tmp/cd/dk-tabel.png'});
ok(errs.length === 0, 'geen JS-fouten ' + errs.slice(0,3).join(' | '));
await b.close();
