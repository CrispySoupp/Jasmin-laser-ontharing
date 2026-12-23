import test from 'node:test';
import assert from 'node:assert/strict';
import {prices,savings,renderPrices} from '../scripts/prices.mjs';
import {readFile} from 'node:fs/promises';

test('44 statische tarieven, inclusief 7 intieme zones',async()=>{
 const html=renderPrices(await readFile(new URL('../prijzen.html',import.meta.url),'utf8'));
 assert.equal(html.match(/class="price-row"/g).length,44);
 assert.equal(html.match(/data-zone="[vm]-intiem-/g).length,7);
 assert.equal(html.match(/class="zone-combo"/g).length,10);
 assert.equal(prices['v-boven'].schouders.eur,35);
 assert.equal(prices['m-boven'].schouders.eur,50);
});
test('tien voordelen en uitsluitingen',()=>{
 const values={};
 for(const [id,panel] of Object.entries(prices)){
   for(const [key,row] of Object.entries(panel)){
     if(!row.includes)continue;
     values[id+'-'+key]=savings(panel,row);
     if(key==='benen'){assert(!row.includes.includes('billen'));assert.equal(row.note,'Exclusief billen.')}
   }
 }
 assert.deepEqual(values,{'v-gezicht-lip-kin':5,'v-gezicht-gelaat':20,'v-boven-armen':40,'v-boven-romp':10,'v-boven-rug-schouders':30,'v-onder-benen':15,'m-gezicht-gelaat':30,'m-boven-armen':75,'m-boven-rug-schouders':30,'m-onder-benen':15});
});
test('geen dubbelgetelde, samengestelde of ontbrekende zones',()=>{
 for(const includes of [['baard','baardlijn'],['nek','nek'],['gelaat','nek'],['oren','onbekend']]){
   assert.throws(()=>savings(prices['m-gezicht'],{includes,eur:1}));
 }
});
