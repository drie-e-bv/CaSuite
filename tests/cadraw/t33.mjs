// CaDraw (16/12/2026, Peter: tussenvoegen, kopiëren en verplaatsen werkten niet bij een volle rij / ander differentieel):
// kastOp schuift een volle rij door naar de volgende rij (nieuwe rij als het moet, niet bij een vergrendeld formaat),
// differentieel vol = vraag (forceer = toch), 'mv' verplaatst naar een ander differentieel. Draait op cadraw-bron.html
// met het testdossier tests/cadraw/dieltjens.json (geen server nodig).
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
import path from 'path';
const dir = path.dirname(new URL(import.meta.url).pathname);
const raw = JSON.parse(fs.readFileSync(path.join(dir, 'dieltjens.json'), 'utf8')); const d = raw.data || raw;
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', args:['--no-sandbox']});
const p = await b.newPage(); const errs = []; p.on('pageerror', e=> errs.push(e.message));
await p.route(/^https?:/, r=> r.fulfill({body:'', contentType:'text/javascript'}));
await p.goto('file://' + path.resolve(dir, '../../cadraw-bron.html')); await p.waitForTimeout(500);
const ok = (c, m)=> console.log((c ? 'OK  ' : 'FOUT') + ' ' + m);
const r = await p.evaluate(dd=>{
  const kast = dd.zekeringen.kasten[0], maat = +kast.maat || 24, w = x=> parseInt(x.breedte) || 1;
  const aut = kast.rijen.flatMap(r=> r.items).filter(x=> x.categorie==='Automaat' && !x.isRem);
  // rij van de eerste automaat vol maken met lege plaatsen weg + extra automaten
  const r0 = kast.rijen.find(r=> r.items.includes(aut[0]));
  r0.items = r0.items.filter(x=> x.categorie!=='Leeg');
  while(r0.items.reduce((t,x)=> t + w(x), 0) + 2 <= maat) r0.items.push({id:uid(), categorie:'Automaat', polen:'2P', A:'16A', breedte:2, naam:'vul'});
  const rijenVoor = kast.rijen.length, volgorde = ()=> kast.rijen.flatMap(r=> r.items).map(x=> x.id);
  const res = {};
  const v0 = volgorde(); const gVoor = Object.fromEntries(Object.entries(cadosCodes(kast.rijen).groupOf).map(([k,v])=> [k, v && v.id]));
  const a = kastOp(dd, {t:'ins', kastId: kast.id, kring:{naam:'NIEUW', polen:'2P', A:20}, voor: aut[0].id});
  const gNa = cadosCodes(kast.rijen).groupOf; res.groepenGelijk = Object.keys(gVoor).every(k=> (gNa[k] && gNa[k].id) === gVoor[k]);
  res.ins = a.ok; res.door = a.door; res.rijOk = kast.rijen.every(r=> r.items.reduce((t,x)=> t + w(x), 0) <= maat);
  const v1 = volgorde(); res.volgorde = v1.indexOf(a.id) === v1.indexOf(aut[0].id) - 1 && v0.every(id=> v1.includes(id));
  // vergrendeld formaat en geen rij meer vrij: weigeren met uitleg
  const dd2 = JSON.parse(JSON.stringify(dd)), k2 = dd2.zekeringen.kasten[0]; k2.formaatVast = true;
  k2.rijen.forEach(r=> { r.items = r.items.filter(x=> x.categorie!=='Leeg'); while(r.items.reduce((t,x)=> t + w(x), 0) + 2 <= maat) r.items.push({id:uid(), categorie:'Automaat', polen:'2P', A:'16A', breedte:2, naam:'vul'}); });
  const b2 = kastOp(dd2, {t:'ins', kastId: k2.id, kring:{naam:'X', polen:'2P', A:20}, voor: k2.rijen[0].items.find(x=> x.categorie==='Automaat').id});
  res.vast = !b2.ok && /vergrendeld/.test(b2.msg);
  // differentieel vol -> vraag, met forceer toch
  const diff = kast.rijen.flatMap(r=> r.items).find(x=> x.categorie==='Differentieel' && !x.isHoofd);
  const {groupOf} = cadosCodes(kast.rijen);
  const leden = ()=> kast.rijen.flatMap(r=> r.items).filter(x=> x.categorie==='Automaat' && !x.isRem && cadosCodes(kast.rijen).groupOf[x.id] && cadosCodes(kast.rijen).groupOf[x.id].id===diff.id);
  while(leden().length < 8){ const q = kastOp(dd, {t:'ins', kastId: kast.id, kring:{naam:'vul8', polen:'2P', A:16}, groep: diff.id, forceer:true}); if(!q.ok) break; }
  const c = kastOp(dd, {t:'ins', kastId: kast.id, kring:{naam:'NEGEN', polen:'2P', A:16}, groep: diff.id});
  res.vraag = !c.ok && !!c.vraag;
  const c2 = kastOp(dd, Object.assign({t:'ins', kastId: kast.id, kring:{naam:'NEGEN', polen:'2P', A:16}, groep: diff.id}, {forceer:true}));
  res.toch = c2.ok && leden().length === 9;
  // verplaatsen naar een ander differentieel
  const hoofdAut = kast.rijen.flatMap(r=> r.items).find(x=> x.categorie==='Automaat' && !x.isRem && (!cadosCodes(kast.rijen).groupOf[x.id] || cadosCodes(kast.rijen).groupOf[x.id].id!==diff.id));
  const diff2 = kast.rijen.flatMap(r=> r.items).filter(x=> x.categorie==='Differentieel' && !x.isHoofd)[1] || diff;
  const m = kastOp(dd, {t:'mv', kastId: kast.id, a: hoofdAut.id, groep: diff2.id, forceer:true});
  res.mv = m.ok && cadosCodes(kast.rijen).groupOf[hoofdAut.id] && cadosCodes(kast.rijen).groupOf[hoofdAut.id].id === diff2.id;
  res.rijOk2 = kast.rijen.every(r=> r.items.reduce((t,x)=> t + w(x), 0) <= maat);
  return res;
}, d);
console.log(JSON.stringify(r));
ok(r.ins && r.door >= 1 && r.rijOk, 'tussenvoegen in een volle rij schuift door (' + r.door + ' module(s)), geen rij te breed');
ok(r.groepenGelijk, 'na doorschuiven blijft elke automaat bij zijn differentieel');
ok(r.volgorde, 'volgorde (letters) blijft behouden, nieuwe kring vóór de gekozen automaat');
ok(r.vast, 'vergrendeld kastformaat zonder plaats: weigert met uitleg');
ok(r.vraag, 'differentieel met 8 automaten: vraag i.p.v. weigeren');
ok(r.toch, 'met "Toch toevoegen" komt er een 9de bij');
ok(r.mv && r.rijOk2, 'verplaatsen naar een ander differentieel');
ok(!errs.length, 'geen fouten ' + errs.join(' | '));
await b.close();
