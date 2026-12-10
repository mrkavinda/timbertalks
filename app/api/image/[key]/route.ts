import {env} from '../../../../lib/server-storage';
export const dynamic='force-dynamic';
export async function GET(req:Request,{params}:{params:Promise<{key:string}>}){
 const {key}=await params;const image=await env.BUCKET.get(key);
 if(!image)return new Response('Not found',{status:404});
 const url=new URL(image.url);
 if(url.protocol!=='https:'||!url.hostname.endsWith('.public.blob.vercel-storage.com'))return new Response('Invalid image location',{status:502});
 return Response.redirect(image.url,307);
}
