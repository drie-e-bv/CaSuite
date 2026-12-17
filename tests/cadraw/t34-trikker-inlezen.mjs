// CaDraw (17/12/2026, Peter: "Kunnen we van trikker bestand reverse een Dossier aanmaken?"): Trikker-bestand inlezen
// -> CaDraw (schema, situatieplan, muren) + CaDos-zekeringkast + klant/adres. Draait op cadraw-bron.html met het
// zelfgemaakte testbestand tests/cadraw/trikker-test.trik (opent ook in Trikker 1.5.98 zelf); geen server nodig.
// Peters echte Trikker-bestanden (met PDF-achtergrond) zijn bewust niet in de repo (klantgegevens).
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import path from 'path';
const dir = path.dirname(new URL(import.meta.url).pathname);
const ok = (c, m)=> console.log((c ? 'OK  ' : 'FOUT') + ' ' + m);
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
const p = await b.newPage({viewport:{width:1400,height:900}}); const errs = []; p.on('pageerror', e=> errs.push(e.message));
await p.route(/^https?:/, r=> r.fulfill({body:'', contentType:'text/javascript'}));
await p.goto('file://' + path.resolve(dir, '../../cadraw-bron.html')); await p.waitForTimeout(600);
await p.evaluate(()=>{ S = blank(); tab = 'doc'; render(); });
await p.setInputFiles('#trikFile', path.join(dir, 'trikker-test.trik'));
await p.waitForSelector('#bvja', {timeout:15000});
ok(/2 zekeringkasten/.test(await p.textContent('#ovl')), 'bevestiging met samenvatting');
await p.click('#bvja'); await p.waitForTimeout(600);
const r = await p.evaluate(()=>{
  const d = S.cadosLokaal, f = fromCaDos(d), b0 = S.borden[0], ks = b0.groepen.flatMap(g=> g.kringen), K = n=> ks.find(k=> k.naam.startsWith(n));
  const som = st=> st.borden.map(b=> b.naam + '|' + (b.geenHoofd ? '-' : b.hoofd.mA) + '|' + b.groepen.map(g=> (g.sub ? g.mA : 'd') + ':' + g.kringen.length + (g.voeding ? 'v' : '')).join(',')).join(' / ');
  const sk = K('Stopcontacten keuken'), vl = K('Verlichting living'), lp = K('Autolader');
  return { som:som(S), somCados:som(f), proj:S.project, inst:d.instellingen, kasten:d.zekeringen.kasten.map(k=> k.naam),
    sk:{kabel:sk.kabel, type:sk.kabelType, kA:sk.kA, A:sk.A, p:sk.punten.map(p=> p.type + 'x' + p.aantal + (p.hw ? 'hw' : '') + (p.type==='kb' ? '[' + p.tekst + '|' + (p.plaats||'') + ']' : ''))},
    vl:vl.punten.map(p=> p.type + 'x' + p.aantal), lp:{A:lp.A, polen:lp.polen, kabel:lp.kabel, type:lp.kabelType},
    lpGroep:(b0.groepen.find(g=> g.kringen.includes(lp)) || {}).mA, rem:!!K('Remautomaat').rem,
    plan:S.plannen.map(pl=> ({naam:pl.naam, n:pl.items.length, rot:pl.items.map(i=> i.rot), muren:pl.muren.length})),
    gekoppeld:S.borden.every(b=> b.kastId && b.groepen.every(g=> g.kringen.every(k=> k.bron))) };
});
console.log(JSON.stringify(r));
ok(r.som === 'Zekeringkast 1|300|d:4,30:1,30:1v / Voeding bord garage|-|d:1', 'borden en groepen: ' + r.som);
ok(r.som === r.somCados, 'CaDos leest dezelfde kast terug (ook de remautomaat als voeding)');
ok(r.kasten.length === 2 && r.gekoppeld, '2 CaDos-kasten, alles gekoppeld');
ok(r.proj.klant === 'Testklant' && r.proj.adres === 'Teststraat 1, 9880 Aalter' && r.proj.organisme === 'Testkeuring' && r.proj.tekenaar === 'Tester' && r.proj.voeding === 'EXVB 4x16' && r.proj.aarding === '< 25 Ω', 'projectgegevens');
ok(r.inst.klant === 'Testklant' && r.inst.spanning === '3F+N', 'klant en spanning in CaDos');
ok(r.sk.kabel === '3G2,5' && r.sk.type === 'XVB' && r.sk.kA === 3 && r.sk.A === 20, 'kring: kabel, kA ("3000" = 3 kA), A');
ok(r.sk.p.join() === 'sc_akx2,sc_akx1hw,kbx1[XVB 3G2,5|Ondergronds],sc_akx1', 'stopcontacten (Aantal "Twee", half waterdicht) en kabel in de kring: ' + r.sk.p);
ok(r.vl.join() === 'swwx1,li_spotx4,t_wasx1,kiezerx1', 'schakelaar met lichtpunten erachter, toestel, kiezer: ' + r.vl);
ok(r.lp.A === 32 && r.lp.polen === '4P' && r.lp.kabel === '5G6' && r.lp.type === 'VOB' && r.lpGroep === 30, 'automaat direct onder een differentieel (zonder verdeelbord)');
ok(r.rem, 'remautomaat herkend');
ok(r.plan.length === 1 && r.plan[0].naam === 'Gelijkvloers' && r.plan[0].n === 3 && r.plan[0].rot.join() === '1,0,2' && r.plan[0].muren === 2, 'situatieplan: naam, symbolen met draaiing, muren');
// rondgang: opnieuw exporteren en inlezen geeft dezelfde structuur
const rt = await p.evaluate(async()=>{ const r = await trikImport(trikExport(S), {pdf:false}); return [allK(S), r.info.kringen, S.plannen[0].items.length, r.info.planSym]; });
ok(rt[0] === rt[1] && rt[2] === rt[3], 'rondgang export -> import: ' + rt);
// deelplan zonder schema: duidelijke melding
const dp = await p.evaluate(()=>{ try{ trikLees('<?xml version="1.0"?><Document><RootNodes><StartNode Id="a"><Children><VerdeelbordGrondplan Id="b"/></Children></StartNode></RootNodes></Document>'); return ''; }catch(e){ return e.message; } });
ok(/deelplan/.test(dp), 'deelplan zonder schema geeft uitleg');
ok(!errs.length, 'geen fouten ' + errs.join(' | '));
await b.close();
