// Cloudflare Pages Function. All secrets are configured in the Cloudflare dashboard.
const MAIL_TO = 'info@jasminlaserontharing.be';
const ZONES = Object.freeze({vrouwen:'Laserontharing vrouwen',mannen:'Laserontharing mannen',intiem:'Intieme zones / Brazilian','full-body':'Full body pakket',starter:'Starterpakket',comfort:'Comfortpakket',onzeker:'Nog niet zeker'});
const MAX_BODY_BYTES = 16384;
const action = 'intake';
const emailPattern = /^[^\s@\x00-\x1f]+@[^\s@\x00-\x1f]+\.[^\s@\x00-\x1f]+$/u;
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const headers = {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const reply = (status, data, extra={}) => new Response(JSON.stringify(data),{status,headers:{...headers,...extra}});
const configured = env => env.INTAKE_ENABLED === 'true' &&
  ['RESEND_API_KEY','MAIL_FROM','TURNSTILE_SECRET_KEY','TURNSTILE_SITE_KEY'].every(
    name => typeof env[name] === 'string' && env[name].trim().length > 0
  );

export function onRequestGet({env}) {
  return reply(200,{enabled:configured(env),siteKey:configured(env) ? env.TURNSTILE_SITE_KEY : null});
}
async function readJson(request) {
  if (!request.body) throw new Error('empty');
  const declared = request.headers.get('Content-Length');
  if (declared != null && Number(declared)>MAX_BODY_BYTES) throw new RangeError('size');
  let bytes=0; const decoder=new TextDecoder('utf-8',{fatal:true});let text=''; const reader=request.body.getReader();
  try { for (;;) { const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>MAX_BODY_BYTES){await reader.cancel();throw new RangeError('size');} text+=decoder.decode(value,{stream:true}); } text+=decoder.decode(); }
  finally { reader.releaseLock(); }
  return JSON.parse(text);
}
export function validate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const str = (key,max,required=false,multiline=false) => {
    const v=data[key]??''; if(typeof v!=='string') throw new Error('invalid'); const s=v.trim();
    if((required&&!s)||s.length>max|| (multiline ? /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/ : /[\x00-\x1f\x7f]/).test(s)) throw new Error('invalid');return s;
  };
  try {
    const naam=str('naam',100,true), email=str('email',254,true), telefoon=str('telefoon',30), zone=str('zone',20), bericht=str('bericht',1000,false,true), website=str('website',100), token=str('token',2048,true), requestId=str('requestId',36,true);
    if(website||!emailPattern.test(email)||!uuidPattern.test(requestId)||(zone&&!Object.hasOwn(ZONES,zone))||(telefoon&&!/^[+\d() .\-/]{5,30}$/.test(telefoon))) return null;
    return {naam,email,telefoon,zone,bericht,token,requestId};
  } catch { return null; }
}
async function verifyBot(data, env, origin) {
  const response=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({secret:env.TURNSTILE_SECRET_KEY,response:data.token}),signal:AbortSignal.timeout(8000)});
  if(!response.ok) return null;
  const result=await response.json();
  return result.success===true && result.action===action && result.hostname===new URL(origin).hostname;
}
async function sendMail(env,payload,key) {
  const response=await fetch('https://api.resend.com/emails',{method:'POST',headers:{'Authorization':`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':key},body:JSON.stringify(payload),signal:AbortSignal.timeout(10000)});
  if(!response.ok) return false;
  const body=await response.json(); return typeof body?.id==='string' && body.id.trim().length>0;
}
export async function onRequestPost({request,env}) {
  if(!configured(env))return reply(503,{ok:false,message:'Het online formulier is tijdelijk niet beschikbaar. Neem telefonisch contact op.'});
  const origin=new URL(request.url).origin;
  if(request.headers.get('Origin')!==origin)return reply(403,{ok:false,message:'Ongeldige aanvraag.'});
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))return reply(415,{ok:false,message:'Ongeldig aanvraagformaat.'});
  let data;try { data=validate(await readJson(request)); } catch(error) {return reply(error instanceof RangeError?413:400,{ok:false,message:'Controleer de ingevulde velden.'});}
  if(!data)return reply(400,{ok:false,message:'Controleer de ingevulde velden.'});
  let verified;try { verified=await verifyBot(data,env,origin); } catch { verified=null; }
  if(verified===null)return reply(503,{ok:false,message:'De beveiligingscontrole is tijdelijk niet beschikbaar. Probeer opnieuw.'});
  if(!verified)return reply(403,{ok:false,message:'De beveiligingscontrole is verlopen of mislukt. Probeer opnieuw.'});
  const text=[`Nieuwe intakeaanvraag via jasminlaserontharing.be`,`Naam: ${data.naam}`,`E-mail: ${data.email}`,`Telefoon: ${data.telefoon||'Niet ingevuld'}`,`Behandeling: ${ZONES[data.zone]||'Niet ingevuld'}`,`Bericht: ${data.bericht||'Niet ingevuld'}`,`Referentie: ${data.requestId}`].join('\n');
  let accepted=false;
  try {accepted=await sendMail(env,{from:env.MAIL_FROM,to:[MAIL_TO],reply_to:data.email,subject:'Nieuwe intakeaanvraag – Jasmin Laser Ontharing',text},`intake-${data.requestId}`);} catch {accepted=false;}
  if(!accepted)return reply(502,{ok:false,message:'We konden de aanvraag niet bevestigen. Probeer opnieuw of bel ons.'});
  // Optional fixed-content acknowledgement, never includes intimate/medical or free-text details.
  let confirmation=false;
  if(env.SEND_CONFIRMATION_EMAIL==='true') {
    try {confirmation=await sendMail(env,{from:env.MAIL_FROM,to:[data.email],reply_to:MAIL_TO,subject:'Ontvangst van je aanvraag – Jasmin Laser Ontharing',text:'Bedankt voor je aanvraag bij Jasmin Laser Ontharing. We nemen zo snel mogelijk contact met je op. Dit is nog geen bevestigde afspraak. Heb je deze aanvraag niet gedaan? Negeer dan dit bericht.'},`intake-ack-${data.requestId}`);} catch {confirmation=false;}
  }
  return reply(200,{ok:true,confirmation,message:'Bedankt! Je aanvraag is aanvaard voor verzending. We nemen zo snel mogelijk contact met je op. Dit is nog geen bevestigde afspraak.'});
}
// All other HTTP methods are rejected explicitly.
export function onRequest({request,env}) {if(request.method==='GET')return onRequestGet({env});if(request.method==='POST')return onRequestPost({request,env});return reply(405,{ok:false,message:'Methode niet toegestaan.'},{Allow:'GET, POST'});}
