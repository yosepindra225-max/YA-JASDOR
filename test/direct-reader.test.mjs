import test from 'node:test';
import assert from 'node:assert/strict';
import {createProviderAPI} from '../src/provider.mjs';
import {adaptMenu,adaptOptions,createDirectReader} from '../src/direct-reader.mjs';

test('directory works without paused third-party hosting or a token and never invents stock',async()=>{
  let calls=0;const api=createProviderAPI({fetcher:async()=>{calls++;throw Error();}});
  const result=await api(new Request('https://ya.test/api/kk/outlets?q=Banjarmasin'));
  assert.equal(result.status,200);const data=await result.json();assert.ok(data.outlets.length>0);assert.equal(calls,0);assert.ok(data.outlets.every(s=>s.isOpen===null&&s.source==='cached'));
});
test('direct menu creates a server-only guest session and requests pickup products',async()=>{
  const calls=[];const api=createProviderAPI({fetcher:async(url,init)=>{calls.push({url,init});const data=url.endsWith('/create_web_token')?{web_order_session_token:'synthetic-token'}:{menu_groups:[{group_name:'Coffee',menu_products:[{id:1,name:'Kopi',product_code:'KKM',price:18000,is_sold_out:true}]}]};return Response.json({error_code:0,data});}});
  const response=await api(new Request('https://ya.test/api/kk/menu?store=GI'),{WA_ADMIN_PHONE:'6280000000000'});
  assert.equal(response.status,200);const body=await response.json();assert.equal(body.products[0].available,false);assert.equal(JSON.parse(calls[1].init.body).sales_type,10402);assert.equal(calls[1].init.headers.authorization,'synthetic-token');assert.ok(!JSON.stringify(body).includes('synthetic-token'));
});
test('missing credentials and unreachable menu do not return fake available products',async()=>{
  const api=createProviderAPI({fetcher:async()=>{throw Error('ENOTFOUND');}});const response=await api(new Request('https://ya.test/api/kk/menu?store=GI'),{WA_ADMIN_PHONE:'6280000000000'});assert.equal(response.status,503);assert.equal((await response.json()).products,undefined);
});
test('raw no-options product can use an explicit default SKU',()=>{
  const options=adaptOptions({base_product:{id:7,default_sku:'STANDARD',name:'Tea',price:16000},is_sold_out:false,option_product_map:{}},'GI','7');assert.equal(options.variants[''].sku,'STANDARD');assert.throws(()=>adaptOptions({base_product:{id:7,name:'Tea',price:16000},is_sold_out:false,option_product_map:{}},'GI','7'));
});
test('raw menu deduplicates identical aliases but rejects changed identities',()=>{
  const p={id:1,name:'Kopi',product_code:'KKM',price:18000,is_sold_out:false};assert.equal(adaptMenu({menu_groups:[{group_name:'Coffee',menu_products:[p,p]}]},'GI').groups[0].products.length,1);assert.throws(()=>adaptMenu({menu_groups:[{group_name:'Coffee',menu_products:[p,{...p,price:1}]}]},'GI'));
});
test('status fallback marks outlet status unknown rather than copying old open values',async()=>{
  const reader=createDirectReader({fetcher:async()=>{throw Error();}});const result=await reader('/api/stores_realtime?codes=KK.BJM.AHMDYNI',{});assert.equal(result.stores[0]._source,'cached');assert.equal(result.stores[0].is_open,null);
});
