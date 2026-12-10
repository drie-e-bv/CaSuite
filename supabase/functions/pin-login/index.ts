// pin-login (09/12/2026, Peter: aanmelden in de auto/tablet met persoonlijke link + pincode).
// Kijkt link + pincode na via auto_pin_check() (vergrendeling en logboek gebeuren daar) en maakt
// bij succes een gewone Supabase-sessie voor die persoon (eenmalige magic link, meteen ingewisseld).
// Zo blijven alle bestaande toegangsregels gelden: de pincode geeft nooit meer dan de persoon al had.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const slaap = (ms: number) => new Promise((r) => setTimeout(r, ms));

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false }, 405);
  const start = Date.now();
  // altijd minstens 900 ms antwoordtijd: een fout is niet te "voelen" aan de snelheid
  const wacht = async () => { const rest = 900 - (Date.now() - start); if (rest > 0) await slaap(rest); };
  let token = "", pin = "";
  try { const b = await req.json(); token = String(b.token || "").slice(0, 100); pin = String(b.pin || "").slice(0, 10); }
  catch { await wacht(); return json({ ok: false }); }
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "";
  const toestel = (req.headers.get("user-agent") || "").slice(0, 200);
  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: email, error } = await admin.rpc("auto_pin_check", { p_token: token, p_pin: pin, p_ip: ip, p_toestel: toestel });
  if (error || !email) { await wacht(); return json({ ok: false }); }
  const { data: link, error: e1 } = await admin.auth.admin.generateLink({ type: "magiclink", email: String(email) });
  const hash = link?.properties?.hashed_token;
  if (e1 || !hash) {
    await admin.from("auto_logboek").insert({ email, ip, toestel, resultaat: "sessie mislukt: " + (e1?.message || "geen link") });
    await wacht(); return json({ ok: false, reden: "sessie" });
  }
  const anon = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: v, error: e2 } = await anon.auth.verifyOtp({ type: "magiclink", token_hash: hash });
  if (e2 || !v?.session) {
    await admin.from("auto_logboek").insert({ email, ip, toestel, resultaat: "sessie mislukt: " + (e2?.message || "geen sessie") });
    await wacht(); return json({ ok: false, reden: "sessie" });
  }
  await wacht();
  return json({ ok: true, email, access_token: v.session.access_token, refresh_token: v.session.refresh_token });
});
