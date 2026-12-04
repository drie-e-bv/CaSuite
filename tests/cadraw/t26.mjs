import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import fs from 'fs';
const dos=JSON.parse(fs.readFileSync('/home/claude/edstest/dieltjens.json','utf8'));
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const p = await b.newPage();const errs=[];p.on('pageerror',e=>errs.push('PAGEERR '+e.message));
await p.route('**/jspdf.umd.min.js',r=>r.fulfill({path:'/home/claude/edstest/node_modules/jspdf/dist/jspdf.umd.min.js',contentType:'text/javascript'}));
await p.goto('file:///home/claude/casuite/cadraw-bron.html');await p.waitForTimeout(500);
console.log(await p.evaluate(d=>{const st=fromCaDos(d);st.cadosLokaal=d;S=st;render();return S.borden[0].groepen.flatMap(g=>g.kringen.map(k=>`${k.code} ${k.polen} ${k.A}A -> ${k.kabel} (${k.kabelBron||'eigen'})`)).join('\n')},dos));
// kring met stopcontact 16A -> 2,5; wijzig A naar 32 -> 6
console.log(await p.evaluate(()=>{const k=S.borden[0].groepen[1].kringen[0];k.A=16;k.punten=[{id:'x1',type:'sc_ak',aantal:1}];render();const a=k.kabel;k.A=32;render();const b=k.kabel;k.punten=[];k.A=16;render();return a+' | '+b+' | '+k.kabel}));
console.log(await p.evaluate(()=>{const k=S.borden[0].groepen[1].kringen[0];k.kabel='3G1,5';delete k.kabelBron;k.A=20;return checks(S).filter(c=>/te dun/.test(c.msg)).map(c=>c.msg).join('\n')}));
console.log(errs.join('\n')||'no errors');await b.close();
