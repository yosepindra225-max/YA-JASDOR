import {outletSnapshot} from './outlets-snapshot.mjs';
const DIRECT_BASE='https://order.kopikenangan.com/web_order/api';
const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const sku=x=>typeof x==='string'&&/^[A-Za-z0-9._:-]{1,100}$/.test(x);
function fail(message){throw new Error(message);}
export function adaptMenu(data,code){
  if(!isObject(data)||!Array.isArray(data.menu_groups))fail('Struktur menu dari sumber berubah.');
  const seen=new Map();
  return {store_code:code,groups:data.menu_groups.map(group=>{
    if(!Array.isArray(group.menu_products))fail('Struktur kelompok menu berubah.');
    const products=[];
    for(const p of group.menu_products){
      if(!p||p.id==null||!sku(p.product_code)||typeof p.name!=='string'||typeof p.price!=='number')fail('Produk belum memiliki identitas atau harga valid.');
      const value={id:p.id,sku:p.product_code,name:p.name,price:p.price,original_price:p.orig_price,image:p.image,available:typeof p.is_sold_out==='boolean'?!p.is_sold_out:null};
      if(seen.has(String(p.id))){if(JSON.stringify(seen.get(String(p.id)))!==JSON.stringify(value))fail('Identitas produk tidak konsisten.');continue;}
      seen.set(String(p.id),value);products.push(value);
    }
    return {group_name:group.group_name,products};
  })};
}
export function adaptOptions(data,code,productId){
  if(!isObject(data)||!isObject(data.base_product)||String(data.base_product.id)!==productId||typeof data.is_sold_out!=='boolean')fail('Pilihan produk belum dapat diverifikasi.');
  const dimensions=(data.product_dimension_wording?.dimension_wordings||[]).map(d=>({code:d.dimension_code,name:d.dimension_text,values:(d.dimension_value_wordings||[]).map(v=>({id:v.value,label:v.value_text}))}));
  const addons=(data.product_addon_wording?.addon_wordings||[]).map(g=>({code:g.dimension_code,name:g.dimension_text,mandatory:g.mandatory,only_one:g.only_one,values:(g.dimension_value_wordings||[]).map(v=>({sku:v.addon_sku,label:v.value_text,price:v.addon_price}))}));
  if(!isObject(data.option_product_map))fail('Peta varian belum tersedia.');
  const variants={};
  for(const [key,v] of Object.entries(data.option_product_map)){
    if(v.is_sold_out!==undefined&&typeof v.is_sold_out!=='boolean')fail('Status varian tidak valid.');
    // If no per-variant flag is supplied, product-level availability applies.
    variants[key]={sku:v.product_code,name:v.name,price:v.price,sold_out:v.is_sold_out??data.is_sold_out,addon_skus:v.addon_skus||[]};
  }
  if(!Object.keys(variants).length&&!dimensions.length&&!addons.length){
    const base=data.base_product,defaultSKU=base.default_sku||base.base_sku;
    if(!sku(defaultSKU)||typeof base.price!=='number')fail('SKU standar belum dapat diverifikasi.');
    variants['']={sku:defaultSKU,name:base.name,price:base.price,sold_out:data.is_sold_out,addon_skus:[]};
  }
  return {store_code:code,product_id:productId,is_sold_out:data.is_sold_out,dimensions,addons,variants};
}
export function createDirectReader({fetcher=fetch,now=Date.now}={}){
  let token=null,tokenUntil=0,tokenPhone='',pending=null;
  const directory=new Map(outletSnapshot.map(s=>[s.code,s]));
  async function post(path,body,authorization){
    const response=await fetcher(DIRECT_BASE+path,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json',language:'id',time_zone:'7',...(authorization?{authorization}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(10000),redirect:'error'});
    if(!response.ok){const error=new Error('Server Kopi Kenangan sedang tidak tersedia.');error.code='KK_HTTP_'+response.status;error.stage=path;throw error;}
    const raw=await response.text();if(raw.length>4e6)fail('Respons sumber terlalu besar.');let payload;try{payload=JSON.parse(raw);}catch{const error=new Error('Format respons sumber belum dikenali.');error.code='KK_RESPONSE_FORMAT';error.stage=path;throw error;}
    if(!isObject(payload)||payload.error_code!==0){const error=new Error('Permintaan ke Kopi Kenangan belum berhasil.');error.authExpired=payload?.error_code===444;error.code=Number.isInteger(payload?.error_code)?'KK_ERROR_'+payload.error_code:'KK_RESPONSE_SCHEMA';error.stage=path;throw error;}
    return payload.data;
  }
  async function getToken(env){
    const phone=env.WA_ADMIN_PHONE;
    if(!/^62\d{8,13}$/.test(phone||''))fail('Nomor admin perlu diatur sebelum mengambil menu.');
    if(token&&tokenUntil>now()&&tokenPhone===phone)return token;
    if(!pending)pending=(async()=>{const data=await post('/create_web_token',{phone});if(typeof data?.web_order_session_token!=='string'||!data.web_order_session_token)fail('Sesi menu tidak tersedia.');token=data.web_order_session_token;tokenPhone=phone;tokenUntil=now()+8*60*1000;return token;})().finally(()=>{pending=null;});
    return pending;
  }
  async function authenticated(path,body,env){try{return await post(path,body,await getToken(env));}catch(error){if(!error.authExpired)throw error;token=null;tokenUntil=0;return post(path,body,await getToken(env));}}
  return async function read(path,env){
    const url=new URL(path,'https://ya.test');
    if(url.pathname==='/api/stores'){
      const q=(url.searchParams.get('q')||'').toLowerCase();const stores=outletSnapshot.filter(s=>(s.name+' '+s.address+' '+s.code).toLowerCase().includes(q));return {stores};
    }
    if(url.pathname==='/api/stores_realtime'){
      const code=url.searchParams.get('codes');
      try{const row=await post('/store/get_store',{store_code:code});if(!isObject(row)||row.code!==code||typeof row.name!=='string')fail('Outlet tidak valid.');return {stores:[{...row,_source:'kk_api'}]};}
      catch{const cached=directory.get(code);return {stores:cached?[cached]:[]};}
    }
    if(url.pathname.startsWith('/api/menu/')){
      const code=decodeURIComponent(url.pathname.slice('/api/menu/'.length));
      const data=await authenticated('/product/query_web_order_product_menu',{store_code:code,sales_type:10402},env);return adaptMenu(data,code);
    }
    if(url.pathname.startsWith('/api/options/')){
      const [code,productId]=url.pathname.slice('/api/options/'.length).split('/').map(decodeURIComponent);
      const data=await authenticated('/product/get_web_order_product_options',{store_code:code,product_id:Number(productId),sales_type:10402},env);return adaptOptions(data,code,productId);
    }
    fail('Endpoint tidak tersedia.');
  };
}
