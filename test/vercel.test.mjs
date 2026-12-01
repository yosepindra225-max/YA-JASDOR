import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createVercelHandler} from '../src/vercel-handler.mjs';
import {createProviderAPI} from '../src/provider.mjs';

test('WhatsApp config remains disabled until owner configures a valid public contact',async()=>{
  const handler=createVercelHandler({environment:()=>({WA_ADMIN_PHONE:'6280000000000'})});
  const configured=await handler(new Request('https://ya.vercel.app/api/kk?endpoint=config'));
  assert.equal((await configured.json()).adminPhone,'6280000000000');
  for(const value of ['', 'javascript:alert(1)', '+62 800']){
    const disabled=createVercelHandler({environment:()=>({WA_ADMIN_PHONE:value})});
    assert.equal((await (await disabled(new Request('https://ya.vercel.app/api/kk?endpoint=config'))).json()).adminPhone,null);
  }
});

test('Vercel rewrite keeps outlet queries and server environment',async()=>{
  let observed;
  const handler=createVercelHandler({api:async(request,env)=>{observed={url:new URL(request.url),env};return Response.json({ok:true});},environment:()=>({KK_PROVIDER_BASE:'https://my-provider.example'})});
  const response=await handler(new Request('https://ya.vercel.app/api/kk?endpoint=outlets&q=Banjarmasin'));
  assert.equal(response.status,200);assert.equal(observed.url.pathname,'/api/kk/outlets');assert.equal(observed.url.searchParams.get('q'),'Banjarmasin');assert.equal(observed.url.searchParams.has('endpoint'),false);assert.equal(observed.env.KK_PROVIDER_BASE,'https://my-provider.example');
});
test('Vercel handler cannot route to an external URL or transaction endpoint',async()=>{
  let calls=0;const handler=createVercelHandler({api:async()=>{calls++;return new Response();}});
  for(const query of ['endpoint=order','endpoint=https://evil.example','endpoint=menu&endpoint=outlets',''])assert.equal((await handler(new Request('https://ya.vercel.app/api/kk?'+query))).status,404);
  assert.equal(calls,0);
});
test('Vercel read-only route returns normalized upstream sold-out products',async()=>{
  const api=createProviderAPI({fetcher:async()=>Response.json({store_code:'GI',groups:[{group_name:'Coffee',products:[{id:1,sku:'KKM',name:'Kopi',price:18000,available:false}]}]})});
  const handler=createVercelHandler({api,environment:()=>({KK_PROVIDER_BASE:'https://provider.example'})});
  const response=await handler(new Request('https://ya.vercel.app/api/kk?endpoint=menu&store=GI'));
  assert.equal(response.status,200);assert.equal((await response.json()).products[0].available,false);
  assert.equal((await handler(new Request('https://ya.vercel.app/api/kk?endpoint=menu&store=GI',{method:'POST'}))).status,405);
});
test('Vercel output directory contains every entry point needed by the web',async()=>{
  const config=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url),'utf8'));
  assert.equal(config.outputDirectory,'public');assert.equal(config.rewrites[0].destination,'/api/kk?endpoint=:endpoint');
  for(const name of ['index.html','app.mjs','catalog.mjs','order.mjs','style.css'])assert.ok((await readFile(new URL('../public/'+name,import.meta.url))).length>0);
  const fn=(await import('../api/kk.mjs')).default;assert.equal(typeof fn.fetch,'function');
});
