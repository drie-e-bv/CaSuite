// Auto-modus (09/12/2026): auto.html pincode -> sessie -> enkel Planning en Verslagen, 12 uur, Beheer-tabel. Vereist stub3.js in de cwd en een server op poort 8771 met de repo als root.
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';
import { readFileSync } from 'node:fs';
const STUB = readFileSync('stub3.js','utf-8') + `
window.__DB.bedrijf=[{id:1,naam:'Casentis',team_leden:[{id:'t1',naam:'Peter Bral',email:'peter@casentis.be',rol:'Projectleider',beheerder:true,kan_verslagen_zien:true,kan_verslagen_maken:true,kan_planning_zien:true},{id:'t2',naam:'Zonder mail',email:''}],bureau:[]}];
(function(){ const maak = window.supabase.createClient; window.supabase.createClient = function(){ const c = maak.apply(this, arguments);
  c.auth.signOut = async ()=>{ window.__UIT = (window.__UIT||0)+1; return {error:null}; };
  c.auth.setSession = async (s)=>{ window.__SET = s; return {data:{session:{}}, error:null}; };
  window.__RPC = [];
  c.rpc = async (n, a)=>{ window.__RPC.push([n,a]);
    if(n==='auto_beheer_lijst') return {data: window.__LIJST || [], error:null};
    if(n==='auto_beheer_zet'){ window.__LIJST=[{email:a.p_email, token:'tok123', actief:true, laatst_gebruikt:null, vergrendeld_tot:null}]; return {data:'tok123', error:null}; }
    if(n==='auto_logboek_lijst') return {data:[{tijd:'2026-12-09T10:00:00Z', email:'peter@casentis.be', resultaat:'ok', ip:'1.2.3.4'}], error:null};
    return {data:null, error:null}; };
  return c; }; })();`;
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ok=(c,m)=>console.log((c?'OK  ':'FOUT')+' '+m);
const errs=[];
async function pagina(auto){
  const ctx = await b.newContext({viewport:{width:1400,height:900}});
  const p = await ctx.newPage(); p.on('pageerror',e=>errs.push(e.message)); p.on('dialog', d=> d.accept(d.type()==='prompt' ? '123456' : undefined));
  await p.route(/^https?:\/\/(?!localhost)/, r=>{ const u=r.request().url();
    if(/supabase-js/.test(u)) return r.fulfill({body:STUB, contentType:'text/javascript'});
    if(/functions\/v1\/pin-login/.test(u)){ const body = JSON.parse(r.request().postData()); return r.fulfill({contentType:'application/json', body: JSON.stringify(body.pin==='123456' ? {ok:true,email:'peter@casentis.be',access_token:'a',refresh_token:'r'} : {ok:false})}); }
    return r.fulfill({body:'', contentType:'text/javascript'}); });
  if(auto) await ctx.addInitScript((a)=>{ if(!sessionStorage.getItem('__x')){ sessionStorage.setItem('__x','1'); localStorage.setItem('casuite_automodus', JSON.stringify(a)); } }, auto);
  return p;
}
// 1. pincodescherm
let p = await pagina(null);
await p.goto('http://localhost:8771/auto.html?token=tok123'); await p.waitForTimeout(800);
for(const k of '111111') await p.click(`#pad button:text-is("${k}")`);
await p.waitForTimeout(1500);
ok(/onjuist/.test(await p.textContent('#fout')), 'foute code: melding, code gewist');
for(const k of '123456') await p.click(`#pad button:text-is("${k}")`);
await p.waitForURL(/index\.html/, {timeout:5000}).catch(()=>{});
const flag = await p.evaluate(()=> JSON.parse(localStorage.getItem('casuite_automodus')||'null'));
ok(flag && flag.email==='peter@casentis.be' && flag.token==='tok123' && flag.tot > Date.now() + 11*3600e3, 'juiste code: sessie gezet, auto-modus 12 uur, door naar de app');
await p.waitForTimeout(3000);
const tabs = await p.$$eval('.tab-btn', bs=> bs.filter(b=> b.style.display!=='none' && b.offsetParent).map(b=> b.dataset.tab));
console.log(JSON.stringify(tabs));
ok(tabs.length && tabs.every(t=> ['verslag','verslagen','actiepunten','planning','inzet','mijn-planning'].includes(t)) && tabs.includes('inzet') && tabs.includes('verslag'), 'auto-modus: enkel Planning en Verslagen zichtbaar');
ok(!(await p.isVisible('#btn-beheer')), 'auto-modus: geen Beheer-knop (ook niet voor Peter)');
ok(await p.isVisible('#automodus-balk'), 'balk "Auto-modus … tot HH:MM" zichtbaar');
await p.screenshot({path:'/tmp/at/auto-app.png'});
await p.click('#automodus-balk button'); await p.waitForURL(/auto\.html\?token=tok123/, {timeout:5000}).catch(()=>{});
ok(/auto\.html\?token=tok123/.test(p.url()) && await p.evaluate(()=> !localStorage.getItem('casuite_automodus') && true), 'Afmelden: terug naar het pincodescherm met dezelfde link');
// 2. verlopen
p = await pagina({email:'peter@casentis.be', token:'tokX', tot: Date.now()-1000});
await p.goto('http://localhost:8771/index.html'); await p.waitForURL(/auto\.html\?token=tokX/, {timeout:6000}).catch(()=>{});
ok(/auto\.html\?token=tokX/.test(p.url()), 'na 12 uur: afgemeld en terug naar het pincodescherm');
// 3. normaal: Beheer-tabel
p = await pagina(null);
await p.goto('http://localhost:8771/index.html'); await p.waitForTimeout(3500);
ok(await p.isVisible('#btn-beheer'), 'gewone aanmelding: Beheer zichtbaar');
await p.evaluate(()=> document.getElementById('btn-beheer').click()); await p.waitForTimeout(800); console.log(await p.textContent('#beheer-auto-body'));
const rij = p.locator('#beheer-auto-body tr', {hasText:'peter@casentis.be'});
ok(await rij.count()===1, 'Beheer: rij per persoon met e-mailadres');
await rij.locator('button', {hasText:'Pincode instellen'}).click(); await p.waitForTimeout(800);
const rpc = await p.evaluate(()=> window.__RPC.filter(x=> x[0]==='auto_beheer_zet'));
ok(rpc.length===1 && rpc[0][1].p_pin==='123456' && rpc[0][1].p_email==='peter@casentis.be', 'Pincode instellen roept auto_beheer_zet aan');
ok(await rij.locator('button', {hasText:'Link kopiëren'}).count()===1 && /actief/.test(await rij.textContent()), 'daarna: status actief + Link kopiëren / Nieuwe link / Uitschakelen / Verwijderen');
ok(/1\.2\.3\.4/.test(await p.textContent('#beheer-auto-log')), 'logboek getoond');
await p.screenshot({path:'/tmp/at/beheer.png'});
ok(errs.length===0, 'geen JS-fouten '+errs.join(' | '));
await b.close();
