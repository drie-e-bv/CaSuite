import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const raw=JSON.parse(fs.readFileSync('/home/claude/edstest/dieltjens.json','utf8'));const d=raw.data||raw;
const aut=d.zekeringen.kasten.flatMap(k=>k.rijen.flatMap(r=>r.items)).filter(m=>m.categorie==='Automaat');
const st=aut.find(m=>/STOPCONTACTEN/.test(m.naam));st.zkInhoud={soort:'stopcontacten',delen:[{kamer:'Slpk 2',n:5},{kamer:'Terras',n:2}]};
// oud dossier zonder zkInhoud: via de kringenlijst
const ander=aut.find(m=>/ALARM/.test(m.naam));ander.naam='STOPCONTACTEN KEUKEN';d.kringen={items:[{id:'x1',kamer:'Keuken',info:'Stopcontacten Keuken (6), Berging (2)',zekeringModuleId:ander.id,zkStop:true}]};
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p = await b.newPage();const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
await p.route('**/jspdf.umd.min.js',r=>r.fulfill({path:'/home/claude/edstest/node_modules/jspdf/dist/jspdf.umd.min.js',contentType:'text/javascript'}));
await p.setViewportSize({width:1600,height:900});
await p.goto('file:///home/claude/casuite/cadraw-bron.html');await p.waitForTimeout(500);
const r=await p.evaluate(dd=>{const st=fromCaDos(dd);st.cadosLokaal=JSON.parse(JSON.stringify(dd));S=st;gc();render();
 const ks=S.borden.flatMap(b=>b.groepen.flatMap(g=>g.kringen));
 const lijst=ks.filter(k=>k.punten.length).map(k=>k.naam+': '+k.punten.map(q=>`${q.aantal}x ${q.type} ${q.tekst}${q.hw?' hw':''}`).join(' | '));
 // opnieuw inlezen (keep) behoudt, en knop Uit offerte zet terug
 const k=ks.find(k=>/SLPK/.test(k.naam));k.punten[0].aantal=9;k.punten.push(newPunt('li',{tekst:'Slpk 2'}));
 const fr=keep(S,fromCaDos(dd));const k2=fr.borden.flatMap(b=>b.groepen.flatMap(g=>g.kringen)).find(x=>/SLPK/.test(x.naam));
 const naKeep=k2.punten.map(q=>q.aantal+q.type).join(',');fr.cadosLokaal=S.cadosLokaal;S=fr;render();
 return {lijst,naKeep,ofv:ofVan(k2).length}},d);
console.log(JSON.stringify(r,null,1));
await p.click('#tabs [data-tab=kring]').catch(()=>{});await p.waitForTimeout(300);
const kn=await p.$$eval('[data-a=ofOpnieuw]',x=>x.length);console.log('knoppen Uit offerte:',kn);
await p.evaluate(()=>{const ks=B().groepen.flatMap(g=>g.kringen);const k=ks.find(x=>/SLPK/.test(x.naam));const d=document.querySelector(`details.k[data-id="${k.id}"]`);d.open=true;d.querySelector('[data-a=ofOpnieuw]').click()});
await p.waitForTimeout(300);
console.log('na Uit offerte:',await p.evaluate(()=>B().groepen.flatMap(g=>g.kringen).find(x=>/SLPK/.test(x.naam)).punten.map(q=>q.aantal+q.type).join(',')));
console.log(errs.join('\n')||'no errors');await b.close();
