import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {keepEmailLinks} from '../scripts/email.mjs';

const root=new URL('../',import.meta.url);
const read=name=>readFile(new URL(name,root),'utf8');
const origin='https://jasminlaserontharing.be';
const pages=(await readdir(root)).filter(n=>n.endsWith('.html'));
const route=name=>name==='index.html'?'/':'/'+name.slice(0,-5);
const noindex=['404.html','privacybeleid.html'];

test('sitemap bevat precies de indexeerbare canonieke pagina\'s',async()=>{
  const locs=[...(await read('sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]).sort();
  const expected=[];
  for(const name of pages){
    const html=await read(name);
    assert.equal(/<meta name="robots"[^>]*noindex/i.test(html),noindex.includes(name),name);
    if(noindex.includes(name))continue;
    assert.ok(html.includes(`<link rel="canonical" href="${origin+route(name)}"`),name);
    expected.push(origin+route(name));
  }
  assert.deepEqual(locs,expected.sort());
});
test('interne links wijzen rechtstreeks naar bestaande pagina\'s',async()=>{
  const routes=new Set(pages.map(route));
  for(const name of pages){
    for(const [,href] of (await read(name)).matchAll(/<a\b[^>]*?href="(\/[^"#?]*)/g)){
      assert.ok(routes.has(href),`${name}: ${href}`);
    }
  }
});
test('e-maillinks worden niet door Cloudflare herschreven',async()=>{
  for(const name of pages){
    const html=keepEmailLinks(await read(name));
    const protectedPart=html.slice(html.indexOf('<!--email_off-->'),html.indexOf('<!--/email_off-->'));
    assert.equal(protectedPart.split('mailto:').length,html.split('mailto:').length,name);
  }
});
