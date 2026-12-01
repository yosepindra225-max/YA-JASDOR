import { createProviderAPI } from './provider.mjs';

export function createVercelHandler({api=createProviderAPI(),environment=()=>process.env}={}) {
  return async request => {
    const url=new URL(request.url);
    const endpoints=url.searchParams.getAll('endpoint');
    if(endpoints.length!==1 || !['config','outlets','status','menu','options'].includes(endpoints[0])) {
      return Response.json({error:'Endpoint tidak ditemukan.'},{status:404,headers:{'Cache-Control':'no-store'}});
    }
    url.pathname='/api/kk/'+endpoints[0];
    url.searchParams.delete('endpoint');
    return api(new Request(url,{method:request.method}),environment());
  };
}
