export const catalog = [
 {id:'kk1',brand:'Kopi Kenangan',name:'Kopi Kenangan Mantan',description:'Espresso, susu segar, dan manisnya gula aren. Susah buat dilupain.',price:18000,category:'Coffee',tone:'latte',tag:'Paling dicari'},
 {id:'kk2',brand:'Kopi Kenangan',name:'Kopi Susu Black Aren',description:'Kopi susu dengan gula aren yang lebih bold. Teman hari produktifmu.',price:22000,category:'Coffee',tone:'dark',tag:'Coffee lovers'},
 {id:'kk3',brand:'Kopi Kenangan',name:'Avocado Coffee',description:'Lembutnya alpukat bertemu espresso. Creamy di setiap tegukan.',price:24000,category:'Coffee',tone:'avocado',tag:''},
 {id:'kk4',brand:'Kopi Kenangan',name:'Susu Cokelat',description:'Cokelat yang rich dengan susu creamy. Tanpa kopi, tetap happy.',price:20000,category:'Non Coffee',tone:'chocolate',tag:'Tanpa kopi'},
 {id:'kk5',brand:'Kopi Kenangan',name:'Americano',description:'Espresso dan air, simpel dengan karakter kopi yang tegas.',price:16000,category:'Coffee',tone:'black',tag:''},
 {id:'kk6',brand:'Kopi Kenangan',name:'Lemon Tea',description:'Teh dengan sentuhan lemon segar untuk jeda yang lebih ringan.',price:16000,category:'Tea',tone:'tea',tag:'Segar banget'},
 {id:'tm1',brand:'Tomoro Coffee',name:'Tomoro Aren Latte',description:'Espresso dan susu dengan sentuhan gula aren yang hangat.',price:18000,category:'Coffee',tone:'latte',tag:'Favorit'},
 {id:'tm2',brand:'Tomoro Coffee',name:'Caffè Latte',description:'Espresso yang seimbang dengan lembutnya susu.',price:22000,category:'Coffee',tone:'dark',tag:''},
 {id:'tm3',brand:'Tomoro Coffee',name:'Matcha Latte',description:'Matcha dengan susu creamy, lembut dan menenangkan.',price:24000,category:'Non Coffee',tone:'avocado',tag:'Tanpa kopi'},
 {id:'fr1',brand:'Fore Coffee',name:'Butterscotch Sea Salt Latte',description:'Kopi susu dengan butterscotch dan sentuhan sea salt.',price:29000,category:'Coffee',tone:'latte',tag:'Favorit'},
 {id:'fr2',brand:'Fore Coffee',name:'Pandan Latte',description:'Aroma pandan yang khas berpadu dengan kopi dan susu.',price:29000,category:'Coffee',tone:'avocado',tag:''},
 {id:'fr3',brand:'Fore Coffee',name:'Dark Chocolate',description:'Cokelat pekat dengan susu yang lembut.',price:28000,category:'Non Coffee',tone:'chocolate',tag:'Tanpa kopi'}
];
export const rupiah = n => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);
