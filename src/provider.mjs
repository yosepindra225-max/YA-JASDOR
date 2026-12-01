import {createDirectReader} from './direct-reader.mjs';
export const DEFAULT_PROVIDER = 'https://order.kopikenangan.com';
const codePattern = /^[A-Za-z0-9]+(?:[._-][A-Za-z0-9]+)*$/;
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const label = x => typeof x === 'string' ? x.trim().slice(0,500) : '';
const identifier = x => (typeof x==='string'||typeof x==='number') && /^[A-Za-z0-9._:-]{1,100}$/.test(String(x));
const money = x => typeof x === 'number' && Number.isFinite(x) && x >= 0 && x < 1e8;
class ProviderError extends Error { constructor(message,status=502,code){super(message);this.status=status;this.code=code;} }
function invalid(){throw new ProviderError('Format data sumber berubah. Menu belum dapat digunakan.');}
function image(value){try{const u=new URL(value);return u.protocol==='https:'?u.href:'';}catch{return '';}}
export function normalizeStore(row, source='cached') {
  if(!object(row)||typeof row.code!=='string'||!codePattern.test(row.code)||!label(row.name))invalid();
  return {code:row.code,name:label(row.name),address:label(row.address),isOpen:typeof row.is_open==='boolean'?row.is_open:null,source:label(row._source)||source};
}
export function normalizeMenu(payload,storeCode) {
  if(!object(payload)||payload.store_code!==storeCode||!Array.isArray(payload.groups)||payload.groups.length>100)invalid();
  const products=new Map(),skus=new Set();
  for(const group of payload.groups){
    if(!object(group)||!label(group.group_name)||!Array.isArray(group.products))invalid();
    for(const row of group.products){
      if(!object(row)||!identifier(row.id)||!identifier(row.sku)||!label(row.name)||!money(row.price))invalid();
      const id=`${storeCode}:${row.id}`;
      const p={id,productId:String(row.id),sku:String(row.sku),storeCode,brand:'Kopi Kenangan',name:label(row.name),price:row.price,originalPrice:money(row.original_price)?row.original_price:null,image:image(row.image),category:label(group.group_name),available:typeof row.available==='boolean'?row.available:null,live:true};
      if(products.has(id)||skus.has(p.sku))invalid();products.set(id,p);skus.add(p.sku);
      if(products.size>500)invalid();
    }
  }
  return [...products.values()];
}
export function normalizeOptions(payload,storeCode,productId){
  if(!object(payload)||payload.store_code!==storeCode||String(payload.product_id)!==productId||!Array.isArray(payload.dimensions)||!Array.isArray(payload.addons)||!object(payload.variants)||typeof payload.is_sold_out!=='boolean')invalid();
  if(payload.dimensions.length>8||payload.addons.length>20||Object.keys(payload.variants).length>100)invalid();
  const codes=new Set();
  const dimensions=payload.dimensions.map(d=>{if(!object(d)||!identifier(d.code)||codes.has(String(d.code))||!label(d.name)||!Array.isArray(d.values)||!d.values.length||d.values.length>20)invalid();codes.add(String(d.code));const ids=new Set();return {code:String(d.code),name:label(d.name),values:d.values.map(v=>{if(!object(v)||!identifier(v.id)||ids.has(String(v.id))||!label(v.label))invalid();ids.add(String(v.id));return {id:String(v.id),label:label(v.label)};})};});
  const published=new Set(),addonCodes=new Set();
  const addons=payload.addons.map(g=>{if(!object(g)||!identifier(g.code)||addonCodes.has(String(g.code))||!label(g.name)||typeof g.mandatory!=='boolean'||typeof g.only_one!=='boolean'||!Array.isArray(g.values)||g.values.length>100)invalid();addonCodes.add(String(g.code));return {code:String(g.code),name:label(g.name),mandatory:g.mandatory,onlyOne:g.only_one,values:g.values.map(v=>{if(!object(v)||!identifier(v.sku)||published.has(String(v.sku))||!label(v.label)||!money(v.price))invalid();published.add(String(v.sku));return {sku:String(v.sku),label:label(v.label),price:v.price};})};});
  const variants={},seenSKUs=new Set();
  for(const [key,v] of Object.entries(payload.variants)){
    if(!object(v)||!identifier(v.sku)||seenSKUs.has(String(v.sku))||!money(v.price)||typeof v.sold_out!=='boolean'||!Array.isArray(v.addon_skus)||v.addon_skus.some(s=>!published.has(String(s)))||new Set(v.addon_skus).size!==v.addon_skus.length)invalid();
    if(dimensions.length){const parts=key.endsWith(':')?key.slice(0,-1).split(':'):[];if(parts.length!==dimensions.length)invalid();for(let i=0;i<parts.length;i++){const match=parts[i].split('-');if(match.length!==2||match[0]!==dimensions[i].code||!dimensions[i].values.some(x=>x.id===match[1]))invalid();}}
    else if(key!=='')invalid();
    seenSKUs.add(String(v.sku));variants[key]={sku:String(v.sku),name:label(v.name),price:v.price,soldOut:v.sold_out,addonSKUs:v.addon_skus.map(String)};
  }
  if(!Object.keys(variants).length)invalid();
  return {storeCode,productId,soldOut:payload.is_sold_out,dimensions,addons,variants};
}
export function createProviderAPI({fetcher=fetch,now=Date.now}={}){
  const cache=new Map(),directRead=createDirectReader({fetcher,now});
  return async function api(request,env={}){
    const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
    if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET'}});
    const url=new URL(request.url),route=url.pathname;
    if(!['/api/kk/config','/api/kk/outlets','/api/kk/status','/api/kk/menu','/api/kk/options'].includes(route))return json({error:'Endpoint tidak ditemukan.'},404);
    if(route==='/api/kk/config')return json({adminPhone:/^62\d{8,13}$/.test(env.WA_ADMIN_PHONE||'')?env.WA_ADMIN_PHONE:null});
    try{
      const base=new URL(env.KK_PROVIDER_BASE||DEFAULT_PROVIDER);if(base.protocol!=='https:'||base.username||base.password||base.search||base.hash||base.pathname!=='/')throw new ProviderError('Alamat penyedia data belum dikonfigurasi dengan benar.',503);
      const read=async(path)=>{
        const key=base.origin+path;const entry=cache.get(key);if(entry&&entry.expires>now())return entry.value;
        if(!env.KK_PROVIDER_BASE){
          let value;try{value=await directRead(path,env);}catch(error){const diagnostic=/^(KK_HTTP_\d+|KK_ERROR_-?\d+|KK_RESPONSE_FORMAT|KK_RESPONSE_SCHEMA)$/.test(error?.code||'')?error.code:'KK_READ_UNAVAILABLE';throw new ProviderError(error?.message==='Nomor admin perlu diatur sebelum mengambil menu.'?error.message:'Data Kopi Kenangan belum dapat dimuat. Silakan coba lagi.',503,diagnostic);}
          if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(key,{value,expires:now()+15000});return value;
        }
        let response;try{response=await fetcher(base.origin+path,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(12000),redirect:'error'});}catch{throw new ProviderError('Sumber data belum dapat dihubungi. Silakan coba lagi.',503);}
        if(!response.ok)throw new ProviderError(response.status===404?'Data outlet atau pilihan produk belum tersedia.':'Sumber data sedang tidak tersedia.',503);
        let value;try{const raw=await response.text();if(raw.length>4e6)throw new Error();value=JSON.parse(raw);}catch{throw new ProviderError('Respons sumber data belum dapat dibaca.');}
        if(!object(value)||value.error)throw new ProviderError('Sumber data belum mengembalikan hasil yang valid.');
        if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(key,{value,expires:now()+15000});return value;
      };
      const code=url.searchParams.get('store');
      if(route!=='/api/kk/outlets'&&(!code||code.length>100||!codePattern.test(code)))throw new ProviderError('Pilih outlet yang valid.',400);
      const meta={provider:base.origin,fetchedAt:new Date(now()).toISOString(),cacheNote:'Data sumber dapat tersimpan hingga 10 menit. Ketersediaan dikonfirmasi admin.'};
      if(route==='/api/kk/outlets'){
        const q=(url.searchParams.get('q')||'').trim();if(q.length>80)throw new ProviderError('Pencarian maksimal 80 karakter.',400);
        const data=await read(`/api/stores${q?`?q=${encodeURIComponent(q)}`:''}`);if(!Array.isArray(data.stores)||data.stores.length>5000)invalid();return json({...meta,outlets:data.stores.map(s=>normalizeStore(s,'cached'))});
      }
      if(route==='/api/kk/status'){
        const data=await read(`/api/stores_realtime?codes=${encodeURIComponent(code)}`);if(!Array.isArray(data.stores))invalid();const store=data.stores.find(s=>s.code===code);if(!store)throw new ProviderError('Outlet tidak ditemukan.',404);return json({...meta,store:normalizeStore(store)});
      }
      if(route==='/api/kk/menu'){
        const data=await read(`/api/menu/${encodeURIComponent(code)}`);return json({...meta,storeCode:code,products:normalizeMenu(data,code)});
      }
      const productId=url.searchParams.get('product');if(!productId||!/^\d{1,15}$/.test(productId))throw new ProviderError('Identitas produk belum mendukung pilihan varian.',400);
      const data=await read(`/api/options/${encodeURIComponent(code)}/${productId}`);return json({...meta,options:normalizeOptions(data,code,productId)});
    }catch(error){return json({error:error instanceof ProviderError?error.message:'Data belum dapat dimuat. Silakan coba lagi.',...(error instanceof ProviderError&&error.code?{code:error.code}:{})},error instanceof ProviderError?error.status:500);}
  };
}
