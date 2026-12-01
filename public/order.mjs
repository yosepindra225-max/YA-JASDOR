export function chooseVariant(options,selection,addonSKUs=[]){
  if(options.soldOut)throw new Error('Produk ini sedang habis.');
  const key=options.dimensions.map(d=>{if(!d.values.some(v=>v.id===selection[d.code]))throw new Error('Lengkapi pilihan '+d.name+'.');return `${d.code}-${selection[d.code]}`;}).join(':')+(options.dimensions.length?':':'');
  const variant=options.variants[key];if(!variant)throw new Error('Kombinasi pilihan ini belum tersedia.');if(variant.soldOut)throw new Error('Varian ini sedang habis.');
  if(new Set(addonSKUs).size!==addonSKUs.length)throw new Error('Pilihan tambahan tidak valid.');
  const allowed=new Set(variant.addonSKUs);let price=variant.price;const addons=[];
  for(const sku of addonSKUs)if(!allowed.has(sku))throw new Error('Tambahan ini tidak cocok dengan varian yang dipilih.');
  for(const group of options.addons){const picked=group.values.filter(v=>addonSKUs.includes(v.sku));if(group.mandatory&&!picked.length)throw new Error('Pilih '+group.name+'.');if(group.onlyOne&&picked.length>1)throw new Error('Pilih satu '+group.name+'.');for(const value of picked){price+=value.price;addons.push({sku:value.sku,label:value.label,price:value.price});}}
  return {sku:variant.sku,price,addons,variantLabel:options.dimensions.map(d=>`${d.name}: ${d.values.find(v=>v.id===selection[d.code]).label}`).join(' | ')||variant.name||'Pilihan standar'};
}
export function validSavedItem(x){return x&&typeof x.name==='string'&&typeof x.id==='string'&&typeof x.brand==='string'&&Number.isInteger(x.qty)&&x.qty>=1&&x.qty<=99&&Number.isFinite(x.price)&&x.price>=0&&typeof x.note==='string'&&x.note.length<=180&&(x.live!==true||(typeof x.storeCode==='string'&&typeof x.storeName==='string'&&typeof x.productId==='string'&&typeof x.sku==='string'&&x.selection&&typeof x.selection==='object'&&Array.isArray(x.addonSKUs)));}
export const cartTotal=cart=>cart.reduce((sum,x)=>sum+x.price*x.qty,0);
export function makeWhatsAppURL(cart,customer,outlet,note='',format=n=>`Rp${n.toLocaleString('id-ID')}`,adminPhone=''){
  if(!/^62\d{8,13}$/.test(adminPhone))throw new Error('Nomor WhatsApp admin belum diatur.');
  if(!cart.length||!customer.trim()||!outlet.trim())throw new Error('Lengkapi nama, outlet, dan pesanan.');
  const stores=new Set(cart.filter(x=>x.live).map(x=>x.storeCode));if(stores.size>1)throw new Error('Pesan satu outlet per keranjang.');if(stores.size&&cart.some(x=>!x.live))throw new Error('Pisahkan menu contoh dari pesanan outlet.');
  const lines=['Halo YA JASDOR! Saya ingin memesan.','',`Nama: ${customer.trim()}`,`Outlet: ${outlet.trim()}`];if(stores.size)lines.push(`Kode outlet: ${[...stores][0]}`);
  lines.push('','*Rincian pesanan:*');cart.forEach((x,i)=>{lines.push(`${i+1}. ${x.name} (${x.brand})`,`${x.qty} × ${format(x.price)} = ${format(x.price*x.qty)}`,x.variantLabel||'Pilihan standar');if(x.sku)lines.push(`SKU: ${x.sku}`);if(x.addons?.length)lines.push('Tambahan: '+x.addons.map(a=>a.label).join(', '));if(x.note)lines.push(`Catatan: ${x.note}`);});
  lines.push('',`*Subtotal sementara: ${format(cartTotal(cart))}*`,'Biaya jasa, harga akhir, dan ketersediaan mohon dikonfirmasi admin.');if(note.trim())lines.push(`Catatan pesanan: ${note.trim()}`);lines.push('','Terima kasih!');return 'https://wa.me/'+adminPhone+'?text='+encodeURIComponent(lines.join('\n'));
}
