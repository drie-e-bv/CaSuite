// Transcriptie inlezen (2026-12-08): tekst uit een los opnametoestel (bv. Pocket) plakken of als
// bestand kiezen -> dezelfde AI-taak en hetzelfde nakijkscherm als Meeluisteren. Vereist stub3.js in
// de cwd en een server op poort 8771 met de repo als root.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';

const STUB = readFileSync('stub3.js', 'utf-8') + `
// --- testoverride: de edge function 'ai-assist' nabootsen ---
(function(){
  const maak = window.supabase.createClient;
  window.supabase.createClient = function(){
    const c = maak.apply(this, arguments);
    c.functions = { invoke: async (naam, opt) => {
      (window.__INVOKES = window.__INVOKES || []).push({ naam, body: (opt && opt.body) || null });
      return { data: {
        samenvatting: 'Audioklachten, ledstrip en vervanging van de DALI-module.',
        punten: [
          { beschrijving: 'Knisperend geluid op de boksen in de fitness en de wasplaats oplossen.', categorie: 'Actiepunt', verantwoordelijke: '', deadline: '', kamer: 'Fitness', tijd: '00:12' },
          { beschrijving: 'Ledstrip slaapkamer adresseren, programmeren en in werking stellen.', categorie: 'Actiepunt', verantwoordelijke: '', deadline: '', kamer: 'Slaapkamer', tijd: '00:40', onzeker: true }
        ],
        afgewerkt: []
      }, error: null };
    } };
    return c;
  };
})();`;

const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message));
p.on('dialog', d => { errs.push('DIALOOG: ' + d.message()); d.accept(); });
await p.route(/^https?:\/\/(?!localhost)/, r => {
  if (/supabase/.test(r.request().url())) return r.fulfill({ body: STUB, contentType: 'text/javascript' });
  return r.fulfill({ body: '', contentType: 'text/javascript' });
});

let fout = 0;
const ok = (c, m) => { if (!c) fout++; console.log((c ? 'OK   ' : 'FOUT ') + m); };
// offsetParent is null bij position:fixed (de modals), dus op afmeting + display toetsen.
const zichtbaar = (sel) => p.evaluate(s => {
  const e = document.querySelector(s); if(!e) return false;
  const r = e.getBoundingClientRect();
  return getComputedStyle(e).display !== 'none' && r.width > 0 && r.height > 0;
}, sel);

await p.goto('http://localhost:8771/index.html');
await p.waitForTimeout(2500);

// 1. De tegel staat op het keuzescherm, naast Kladversie en Meeluisteren.
ok(await zichtbaar('#vk-tekst'), '1. tegel "Transcriptie inlezen" staat op het keuzescherm');
ok(!(await zichtbaar('#vk-tekst-los')), '1. "Zonder project inlezen" staat standaard niet in de weg');

// 2. Via de tegel kom je in de projectkeuze, met de juiste titel.
await p.click('#vk-tekst'); await p.waitForTimeout(400);
ok((await p.textContent('#vk-proj-titel')).includes('Transcriptie inlezen'), '2. projectkeuze toont "Transcriptie inlezen — kies een project"');
ok(await zichtbaar('#vk-tekst-los'), '2. "Zonder project inlezen" verschijnt wel in die stap');

// 3. Zonder project: het inleesvenster opent, de knop staat uit tot er tekst is.
await p.click('#vk-tekst-los'); await p.waitForTimeout(700);
ok(await zichtbaar('#tekst-overlay'), '3. het inleesvenster opent');
ok(await p.evaluate(() => document.getElementById('tekst-ok').disabled), '3. "Punten maken" staat uit zolang er niets geplakt is');
await p.fill('#tekst-invoer', 'Telefoon van Caroline Vincent: de audioklachten op de boksen in de fitness en de wasplaats moeten opgelost worden; de ledstrip in de slaapkamer moet nog geadresseerd en geprogrammeerd worden.');
await p.waitForTimeout(300);
ok(!(await p.evaluate(() => document.getElementById('tekst-ok').disabled)), '3. met tekst erin kan je op "Punten maken" klikken');
ok((await p.textContent('#tekst-teller')).includes('tekens'), '3. de tekenteller loopt mee');

// 4. Punten maken: dezelfde AI-taak als Meeluisteren, en hetzelfde nakijkscherm.
await p.click('#tekst-ok'); await p.waitForTimeout(1200);
const inv = await p.evaluate(() => (window.__INVOKES || [])[0] || null);
ok(inv && inv.naam === 'ai-assist' && inv.body && inv.body.task === 'vergadering-naar-punten', '4. roept dezelfde taak "vergadering-naar-punten" aan');
ok(inv && inv.body && String(inv.body.tekst).includes('Caroline Vincent'), '4. stuurt de geplakte tekst mee');
ok(inv && inv.body && Array.isArray(inv.body.sterren) && inv.body.sterren.length === 0, '4. geen sterren (die bestaan enkel bij een eigen opname)');
ok(!(await zichtbaar('#tekst-overlay')), '4. het inleesvenster sluit');
ok(await zichtbaar('#luister-review-modal'), '4. het nakijkscherm verschijnt');
ok((await p.textContent('#luister-review-titel')).includes('ingelezen'), '4. de titel zegt dat de tekst ingelezen is');
ok(await p.evaluate(() => document.querySelectorAll('#luister-review-lijst .klad-rij').length === 2), '4. de twee voorgestelde punten staan er');
ok(await p.evaluate(() => document.getElementById('luister-review-ok').style.display !== 'none'), '4. de knop "Toevoegen aan verslag" staat er');

// 5. Overnemen: de punten komen in het verslag, de tekst blijft als strookje bewaard.
await p.click('#luister-review-ok'); await p.waitForTimeout(1200);
ok(await p.evaluate(() => document.querySelectorAll('#items-list .item-card').length >= 2), '5. de punten staan in het verslag');
ok((await p.textContent('#transcripties-strip')).includes('Ingelezen'), '5. de strook toont "📋 Ingelezen" i.p.v. "Vergadering"');

// 6. De knop in een open verslag opent hetzelfde venster.
await p.click('#btn-transcriptie'); await p.waitForTimeout(500);
ok(await zichtbaar('#tekst-overlay'), '6. de knop "Transcriptie inlezen" in het verslag opent het venster');
await p.click('#tekst-sluiten'); await p.waitForTimeout(300);
ok(!(await zichtbaar('#tekst-overlay')), '6. Annuleren sluit het venster');

// 7. Delen vanuit een andere app (Android): ?gedeeld_tekst=... wordt opgevangen.
await p.goto('http://localhost:8771/index.html?gedeeld_tekst=' + encodeURIComponent('Gedeelde testtranscriptie van de werfvergadering van vandaag.') + '&gedeeld_titel=' + encodeURIComponent('Pocket'));
await p.waitForTimeout(2600);
ok(!(await p.evaluate(() => location.search)), '7. de adresbalk wordt weer schoongemaakt');
ok((await p.textContent('#vk-proj-titel')).includes('Transcriptie inlezen'), '7. de app springt naar de projectkeuze van Transcriptie inlezen');
await p.click('#vk-tekst-los'); await p.waitForTimeout(700);
ok((await p.inputValue('#tekst-invoer')).includes('Gedeelde testtranscriptie'), '7. de gedeelde tekst staat al in het venster');

// 8. De manifesten melden de app aan als deelbestemming.
for (const m of ['manifest.json', 'manifest-werf.json']) {
  const j = await p.evaluate(async (f) => (await (await fetch('/' + f)).json()), m);
  ok(j.share_target && j.share_target.params && j.share_target.params.text === 'gedeeld_tekst', '8. ' + m + ' heeft een share_target');
  ok(j.share_target && String(j.share_target.action).startsWith('./') && j.share_target.action.includes(String(j.scope).replace('./', '')), '8. ' + m + ': de share_target-actie valt binnen de scope');
}

ok(errs.length === 0, '9. geen console-/paginafouten' + (errs.length ? ' — ' + errs.slice(0, 3).join(' | ') : ''));
console.log('\n' + (fout ? fout + ' FOUT' : 'alles OK'));
await b.close();
process.exit(fout ? 1 : 0);
