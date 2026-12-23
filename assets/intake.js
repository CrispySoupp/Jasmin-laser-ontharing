const form = document.getElementById('intake');
const submit = document.getElementById('intake-submit');
const status = document.getElementById('intake-status');
const widget = document.getElementById('turnstile-widget');
let token = '', widgetId = null, busy = false, enabled = false, requestId = null;
const show = (message,state='') => {status.textContent=message; status.dataset.state=state;};
const update = () => { submit.disabled = !enabled || !token || busy; };
async function timedFetch(url, options, timeout) {
  const controller = new AbortController(); const timer = setTimeout(()=>controller.abort(),timeout);
  try {return await fetch(url,{...options,signal:controller.signal});} finally {clearTimeout(timer);}
}
const choice = new URLSearchParams(location.search).get('behandeling');
if (choice && [...form.elements.zone.options].some(option=>option.value===choice)) form.elements.zone.value=choice;
form.addEventListener('input',()=>{ if(!busy)requestId=null; });
function resetChallenge() {
  token='';update();
  if(widgetId!==null && window.turnstile)window.turnstile.reset(widgetId);
}
async function init() {
  try {
    const response=await timedFetch('/api/intake',{cache:'no-store'},10000);
    if(!response.ok)throw new Error('config'); const config=await response.json();
    if(!config.enabled || !config.siteKey){show('Het online formulier is nog niet beschikbaar. Je kunt ons telefonisch bereiken.','error');return;}
    const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=true;
    script.onerror=()=>show('De beveiligingscontrole kon niet laden. Gebruik telefonisch contact.','error');
    script.onload=()=>{
      try {
        enabled=true;
        widgetId=window.turnstile.render(widget,{sitekey:config.siteKey,action:'intake',callback:t=>{token=t;update();if(!busy&&!['success','error'].includes(status.dataset.state))show('Je kunt je aanvraag versturen.');},'expired-callback':()=>{token='';update();show('De beveiligingscontrole is verlopen. Wacht tot deze opnieuw klaar is.','error');},'error-callback':()=>{token='';update();show('De beveiligingscontrole is mislukt. Probeer opnieuw of bel ons.','error');},'response-field':false});
      } catch {enabled=false;show('De beveiligingscontrole kon niet starten. Bel ons.','error');update();}
    };
    document.head.append(script);
  } catch {show('Het online formulier kon niet laden. Bel ons om een intake aan te vragen.','error');}
}
form.addEventListener('submit',async event=>{
  event.preventDefault(); if(busy||!enabled||!token||!form.reportValidity())return;
  if(!globalThis.crypto?.randomUUID){show('Je browser ondersteunt deze beveiligde aanvraag niet. Bel ons.','error');return;}
  requestId ||= crypto.randomUUID();
  const payload = Object.fromEntries(new FormData(form)); payload.token=token;payload.requestId=requestId;
  busy=true;update();submit.textContent='Even geduld…';show('Je aanvraag wordt verwerkt.');
  const editable=[...form.querySelectorAll('input, select, textarea')];editable.forEach(e=>{e.disabled=true;});
  try {
    const response=await timedFetch('/api/intake',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)},30000);
    const data=await response.json();
    if(response.ok&&data.ok===true){show(data.message+(data.confirmation===true?' Er is ook een ontvangstmail aangevraagd.':''),'success');form.reset();requestId=null;}
    else show(data.message||'Versturen is niet gelukt. Probeer opnieuw of bel ons.','error');
  } catch {show('We konden de verzending niet bevestigen. Probeer opnieuw of bel ons.','error');}
  finally {editable.forEach(e=>{e.disabled=false;});busy=false; submit.textContent='Verstuur aanvraag';resetChallenge();update();}
});
init();
