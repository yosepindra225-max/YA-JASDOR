import {readFile,writeFile,mkdir} from 'node:fs/promises';
const root=new URL('../',import.meta.url),names=['index.html','style.css','app.mjs','catalog.mjs','order.mjs'],assets={};
for(const name of names)assets[name]=await readFile(new URL(`public/${name}`,root),'utf8');
const snapshot=await readFile(new URL('src/outlets-snapshot.mjs',root),'utf8');
const direct=(await readFile(new URL('src/direct-reader.mjs',root),'utf8')).replace(/^import .*?;\r?\n/gm,'');
const provider=(await readFile(new URL('src/provider.mjs',root),'utf8')).replace(/^import .*?;\r?\n/gm,'');
const backend=snapshot+'\n'+direct+'\n'+provider;
const worker=backend+`\nconst assets=${JSON.stringify(assets)};\nconst api=createProviderAPI();\nexport default {async fetch(request,env){const path=new URL(request.url).pathname;if(path.startsWith('/api/'))return api(request,env);if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});const name=path==='/'?'index.html':path.slice(1);if(!Object.hasOwn(assets,name))return new Response('Not found',{status:404});const type=name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8';return new Response(request.method==='HEAD'?null:assets[name],{headers:{'Content-Type':type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}});}};\n`;
await mkdir(new URL('dist/server/',root),{recursive:true});await writeFile(new URL('dist/server/index.js',root),worker);console.log('Worker built with 5 embedded assets.');
