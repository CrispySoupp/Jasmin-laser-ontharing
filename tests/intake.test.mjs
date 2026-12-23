import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet, onRequestPost, onRequest, validate } from '../functions/api/intake.js';
const env={INTAKE_ENABLED:'true',TURNSTILE_SITE_KEY:'public-test',TURNSTILE_SECRET_KEY:'test-secret',RESEND_API_KEY:'test-only-not-real',MAIL_FROM:'Jasmin <intake@mail.example.invalid>'};
const origin='https://jasminlaserontharing.be';
const sample={naam:'Testnaam',email:'audit@example.invalid',telefoon:'+32 400 00 00 00',zone:'intiem',bericht:'Test, niet verzenden',website:'',token:'fake-token',requestId:'b4dcf89a-44bd-4cc7-9bcc-46f2a0a9c619'};
const req=(data=sample,originHeader=origin,contentType='application/json')=>new Request(origin+'/api/intake',{method:'POST',headers:{Origin:originHeader,'Content-Type':contentType},body:JSON.stringify(data)});
const verifyOK=()=>Response.json({success:true,action:'intake',hostname:'jasminlaserontharing.be'});
const mockFetch=(t,handlers)=>{const calls=[];t.mock.method(globalThis,'fetch',async(url,options)=>{calls.push({url:String(url),options});const fn=handlers[calls.length-1];assert.ok(fn,`Unexpected network call ${url}`);return fn(url,options);});return calls;};
test('closed by default; config does not disclose secrets',async t=>{const calls=mockFetch(t,[]);const r=await onRequestPost({request:req(),env:{}});assert.equal(r.status,503);assert.equal(calls.length,0);const data=await onRequestGet({env}).json();assert.deepEqual(data,{enabled:true,siteKey:'public-test'});assert.equal((await onRequestGet({env:{...env,INTAKE_ENABLED:'false'}}).json()).enabled,false);});
test('wrong origin and content type rejected',async t=>{const calls=mockFetch(t,[]);assert.equal((await onRequestPost({request:req(sample,'https://other.invalid'),env})).status,403);assert.equal((await onRequestPost({request:req(sample,origin,'text/plain'),env})).status,415);assert.equal(calls.length,0);});
test('missing required, malformed emails, unknown zone, honeypot, bad UUID and controls',async t=>{const calls=mockFetch(t,[]);for(const data of [{...sample,naam:''},{...sample,email:'nope'},{...sample,zone:'unknown'},{...sample,website:'spam'},{...sample,requestId:'x'},{...sample,naam:'anna\r\nspam'},{...sample,bericht:'x'.repeat(1001)},{...sample,token:''},{...sample,telefoon:'malicious'}]){assert.equal((await onRequestPost({request:req(data),env})).status,400);}assert.equal(calls.length,0);});
test('oversize rejected',async t=>{const calls=mockFetch(t,[]);assert.equal((await onRequestPost({request:req({...sample,extra:'a'.repeat(17000)}),env})).status,413);assert.equal(calls.length,0);});
test('malformed JSON rejected',async t=>{const calls=mockFetch(t,[]);const r=new Request(origin+'/api/intake',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{'});assert.equal((await onRequestPost({request:r,env})).status,400);assert.equal(calls.length,0);});
test('failed bot check prevents email',async t=>{const calls=mockFetch(t,[()=>Response.json({success:false})]);assert.equal((await onRequestPost({request:req(),env})).status,403);assert.equal(calls.length,1);});
test('wrong action or hostname prevents email',async t=>{const calls=mockFetch(t,[()=>Response.json({success:true,action:'other',hostname:'jasminlaserontharing.be'}),()=>Response.json({success:true,action:'intake',hostname:'other.invalid'})]);for(let i=0;i<2;i++)assert.equal((await onRequestPost({request:req(),env})).status,403);assert.equal(calls.length,2);});
test('bot verification outage fails closed',async t=>{const calls=mockFetch(t,[()=>{throw new Error('test outage');}]);assert.equal((await onRequestPost({request:req(),env})).status,503);assert.equal(calls.length,1);});
test('provider failure returns error, no acknowledgement',async t=>{const calls=mockFetch(t,[verifyOK,()=>Response.json({error:'fake'},{status:500})]);assert.equal((await onRequestPost({request:req(),env:{...env,SEND_CONFIRMATION_EMAIL:'true'}})).status,502);assert.equal(calls.length,2);});
test('provider response without a message ID is not a success',async t=>{
  const calls=mockFetch(t,[verifyOK,()=>Response.json({id:'   '})]);
  const response=await onRequestPost({request:req(),env:{...env,SEND_CONFIRMATION_EMAIL:'true'}});
  assert.equal(response.status,502);
  assert.equal((await response.json()).ok,false);
  assert.equal(calls.length,2);
});
test('missing or whitespace-only configuration is disabled',async t=>{
  const calls=mockFetch(t,[]);
  for(const name of ['MAIL_FROM','RESEND_API_KEY','TURNSTILE_SECRET_KEY','TURNSTILE_SITE_KEY']){
    const incomplete={...env,[name]:'   '};
    assert.equal((await onRequestGet({env:incomplete}).json()).enabled,false);
    assert.equal((await onRequestPost({request:req(),env:incomplete})).status,503);
  }
  assert.equal(calls.length,0);
});
test('valid intake sends only to fixed business address; idempotency and reply-to set',async t=>{const calls=mockFetch(t,[verifyOK,()=>Response.json({id:'fake-message'})]);const r=await onRequestPost({request:req({...sample,to:'attacker@example.invalid'}),env});assert.equal(r.status,200);assert.equal((await r.json()).ok,true);assert.equal(calls.length,2);const mail=JSON.parse(calls[1].options.body);assert.deepEqual(mail.to,['info@jasminlaserontharing.be']);assert.equal(mail.reply_to,sample.email);assert.equal(calls[1].options.headers['Idempotency-Key'],'intake-'+sample.requestId);assert.match(mail.text,/Intieme zones/);assert.equal(mail.subject,'Nieuwe intakeaanvraag – Jasmin Laser Ontharing');});
test('optional acknowledgement contains no personal treatment or message details',async t=>{const calls=mockFetch(t,[verifyOK,()=>Response.json({id:'fake-message'}),()=>Response.json({id:'fake-ack'})]);const r=await onRequestPost({request:req(),env:{...env,SEND_CONFIRMATION_EMAIL:'true'}});assert.equal((await r.json()).confirmation,true);const mail=JSON.parse(calls[2].options.body);assert.deepEqual(mail.to,[sample.email]);assert.ok(!mail.text.includes(sample.naam));assert.ok(!mail.text.includes(sample.bericht));assert.ok(!mail.text.includes('Intieme'));assert.equal(calls[2].options.headers['Idempotency-Key'],'intake-ack-'+sample.requestId);});
test('acknowledgement failure does not invalidate accepted business request',async t=>{mockFetch(t,[verifyOK,()=>Response.json({id:'fake-message'}),()=>Response.json({error:'fake'},{status:429})]);const r=await onRequestPost({request:req(),env:{...env,SEND_CONFIRMATION_EMAIL:'true'}});assert.equal(r.status,200);const data=await r.json();assert.equal(data.ok,true);assert.equal(data.confirmation,false);});
test('unsupported method rejected',async()=>{const r=onRequest({request:new Request(origin+'/api/intake',{method:'DELETE'}),env});assert.equal(r.status,405);});
