import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const dos=JSON.parse(fs.readFileSync('/home/claude/edstest/dieltjens.json','utf8'));
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p = await b.newPage({viewport:{width:1870,height:900}});const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
await p.route('**/jspdf.umd.min.js',r=>r.fulfill({path:'/home/claude/edstest/node_modules/jspdf/dist/jspdf.umd.min.js',contentType:'text/javascript'}));
await p.goto('file:///home/claude/casuite/cadraw-bron.html');await p.waitForTimeout(500);
await p.evaluate(d=>{
 // maak meer kringen zodat er meerdere bladen zijn
 const r=d.zekeringen.kasten[0].rijen;for(let i=0;i<10;i++)r[2].items.splice(3,0,{id:'xx'+i,categorie:'Automaat',naam:'STOPCONTACTEN '+i,polen:'2P',A:'20A',breedte:2,linkedDiffId:'mb5j9benn'});
 const st=fromCaDos(d);st.cadosLokaal=d;S=st;tab='schema';render()},dos);
await p.waitForTimeout(300);await p.click('[data-a=zfit]');await p.waitForTimeout(200);
await p.screenshot({path:'/home/claude/edstest/strip1.png'});
console.log('bladen auto',await p.evaluate(()=>allPages(S,{schema:true}).length));
await p.click('[data-a=pagMode][data-v=zelf]');await p.click('[data-a=mode][data-m=einde]');await p.waitForTimeout(200);
const n=await p.locator('[data-einde]').count();console.log('einde zones',n);
await p.locator('[data-einde]').nth(4).click();await p.waitForTimeout(200);
console.log('bladen zelf',await p.evaluate(()=>allPages(S,{schema:true}).map(x=>x.ops.length).length),await p.evaluate(()=>JSON.stringify(S.borden[0].einden)));
await p.screenshot({path:'/home/claude/edstest/strip2.png'});
// verplaatsen
await p.click('[data-a=mode][data-m=mv]');
const before=await p.evaluate(()=>S.borden[0].groepen[1].kringen.map(k=>k.naam).slice(0,4).join(','));
const hits=p.locator('#sch .hit');const ids=await hits.evaluateAll(h=>h.map(x=>x.dataset.h));
const k0=await p.evaluate(()=>'k:'+S.borden[0].groepen[1].kringen[0].id),k2=await p.evaluate(()=>'k:'+S.borden[0].groepen[1].kringen[2].id);
await p.locator(`#sch .hit[data-h="${k0}"]`).click();await p.waitForTimeout(100);await p.locator(`#sch .hit[data-h="${k2}"]`).click();await p.waitForTimeout(300);
console.log('voor',before,'| na',await p.evaluate(()=>S.borden[0].groepen[1].kringen.map(k=>k.naam).slice(0,4).join(',')));
console.log(errs.join('\n')||'no errors');await b.close();
