// HR Owner server session client. Server = Supabase Edge Function hr-owner-auth.
// If the function is not deployed yet, falls back to the local device key and
// labels the state honestly as local fallback.
const HR_AUTH_URL = "https://xugmijuwrntoquoxywaa.supabase.co/functions/v1/hr-owner-auth";
const HR_TOKEN_KEY = "hr_owner_session_token";
const b64uDec = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const b64uEnc = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function hrAuth(op, payload = {}) {
  const r = await fetch(HR_AUTH_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op, ...payload }) });
  if (!r.ok) throw new Error("hr-auth " + r.status);
  return r.json();
}
async function hrServerSession() {
  const t = localStorage.getItem(HR_TOKEN_KEY);
  if (!t) return null;
  try { const v = await hrAuth("session_verify", { session_token: t }); return v.ok ? v : null; } catch { return null; }
}
async function hrServerLogin() {
  const o = await hrAuth("login_options");
  const cred = await navigator.credentials.get({ publicKey: { challenge: b64uDec(o.challenge), rpId: o.rpId, userVerification: "required", allowCredentials: o.allowCredentials.map((c) => ({ ...c, id: b64uDec(c.id) })) } });
  const res = await hrAuth("login_verify", { credential: { id: cred.id, response: { authenticatorData: b64uEnc(cred.response.authenticatorData), clientDataJSON: b64uEnc(cred.response.clientDataJSON), signature: b64uEnc(cred.response.signature) } } });
  if (!res.ok) throw new Error(res.error || "login failed");
  localStorage.setItem(HR_TOKEN_KEY, res.session_token);
  return res;
}
async function hrServerRegister() {
  const o = await hrAuth("register_options");
  const cred = await navigator.credentials.create({ publicKey: { challenge: b64uDec(o.challenge), rp: o.rp, user: { ...o.user, id: b64uDec(o.user.id) }, pubKeyCredParams: o.pubKeyCredParams, authenticatorSelection: o.authenticatorSelection, attestation: o.attestation } });
  const res = await hrAuth("register_verify", { credential: { id: cred.id, transports: cred.response.getTransports ? cred.response.getTransports() : [], response: { attestationObject: b64uEnc(cred.response.attestationObject), clientDataJSON: b64uEnc(cred.response.clientDataJSON) } } });
  if (!res.ok) throw new Error(res.error || "register failed");
  return res;
}
async function hrLogout() {
  const t = localStorage.getItem(HR_TOKEN_KEY);
  if (t) { try { await hrAuth("logout", { session_token: t }); } catch {} localStorage.removeItem(HR_TOKEN_KEY); }
}
