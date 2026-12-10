import {allowedOrigin} from '../../../lib/server-auth';
import {env} from '../../../lib/server-storage';
import {getChatGPTUser} from '../../chatgpt-auth';
export const runtime='nodejs';
export async function POST(req:Request){
 if(!allowedOrigin(req))return Response.json({error:'Invalid origin.'},{status:403});
 const user=await getChatGPTUser(),owner=await env.DB.prepare("SELECT data FROM records WHERE id='owner'").first<{data:string}>();
 if(!user||owner?.data!==user.userId)return Response.json({error:'Administrator access required.'},{status:403});
 if(!process.env.BLOB_READ_WRITE_TOKEN)return Response.json({error:'Connect a public Vercel Blob store, then redeploy.'},{status:503});
 if(Number(req.headers.get('content-length')||0)>4400000)return Response.json({error:'Use an image under 4 MB.'},{status:413});
 try{
  const file=(await req.formData()).get('file');
  if(!(file instanceof File)||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>4000000)return Response.json({error:'Use JPG, PNG or WebP under 4 MB.'},{status:400});
  const key=crypto.randomUUID();await env.BUCKET.put(key,await file.arrayBuffer(),{httpMetadata:{contentType:file.type}});
  return Response.json({url:'/api/image/'+key});
 }catch{return Response.json({error:'Photo upload failed. Check the Blob store connection and try again.'},{status:500})}
}
