import {allowedOrigin,clientIP} from '../../../lib/server-auth';
import {env} from '../../../lib/server-storage';
import {getChatGPTUser} from '../../chatgpt-auth';
import type {Review} from '../../review-data';
export const dynamic='force-dynamic';
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
async function isAdmin(){const user=await getChatGPTUser();if(!user)return false;const owner=await env.DB!.prepare("SELECT data FROM records WHERE id='owner'").first<{data:string}>();return owner?.data===user.userId;}
function validate(value:any){return value&&typeof value.name==='string'&&value.name.trim().length>0&&value.name.length<=80&&typeof value.text==='string'&&value.text.trim().length>=10&&value.text.length<=2000&&Number.isInteger(value.rating)&&value.rating>=1&&value.rating<=5&&(value.detail===undefined||(typeof value.detail==='string'&&value.detail.length<=100));}
export async function GET(req:Request){try{const admin=new URL(req.url).searchParams.get('admin')==='1';if(admin&&!await isAdmin())return json({error:'Administrator access required.'},403);const {results}=await env.DB!.prepare("SELECT data FROM records WHERE kind='review'"+(admin?'':" AND json_extract(data,'$.status')='published'")+" ORDER BY json_extract(data,'$.createdAt') DESC").all<{data:string}>();return json({reviews:results.map(r=>JSON.parse(r.data))});}catch{return json({error:'Reviews are temporarily unavailable.'},503);}}
export async function POST(req:Request){try{
  if(!allowedOrigin(req))return json({error:'Invalid origin.'},403);
  const raw=await req.text();if(raw.length>12000)return json({error:'Review is too long.'},413);
  let body:any;try{body=JSON.parse(raw);}catch{return json({error:'Invalid review.'},400);}
  if(!body||typeof body!=='object')return json({error:'Invalid review.'},400);
  const action=body.action;
  if(action!=='submit'&&action!=='save'&&action!=='delete')return json({error:'Unknown action.'},400);
  if(action!=='submit'&&!await isAdmin())return json({error:'Administrator access required.'},403);
  if(action==='delete'){if(!/^review-[a-zA-Z0-9-]+$/.test(body.id||''))return json({error:'Invalid review ID.'},400);await env.DB!.prepare("DELETE FROM records WHERE id=? AND kind='review'").bind(body.id).run();return json({ok:true});}
  if(action==='submit'&&body.website)return json({ok:true});
  const value=body.review;if(!validate(value))return json({error:'Enter a name (up to 80 characters), a rating from 1 to 5, and a review of 10–2,000 characters.'},400);
  if(action==='submit'){
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(clientIP(req)));
    const key='review-rate-'+Array.from(new Uint8Array(hash)).map(v=>v.toString(16).padStart(2,'0')).join('');
    const window=Math.floor(Date.now()/3600000);
    const result=await env.DB!.prepare(`INSERT INTO records(id,kind,data) VALUES (?,'review-rate',json_object('window',?,'count',1)) ON CONFLICT(id) DO UPDATE SET data=json_object('window',?,'count',CASE WHEN json_extract(data,'$.window')=? THEN json_extract(data,'$.count')+1 ELSE 1 END) WHERE json_extract(data,'$.window')!=? OR json_extract(data,'$.count')<3`).bind(key,window,window,window,window).run();
    if(!result.meta.changes)return json({error:'You have sent several reviews. Please try again in an hour.'},429);
  }
  const id=action==='save'&&value.id?String(value.id):'review-'+crypto.randomUUID();
  if(!/^review-[a-zA-Z0-9-]+$/.test(id))return json({error:'Invalid review ID.'},400);
  const existing=await env.DB!.prepare('SELECT kind,data FROM records WHERE id=?').bind(id).first<{kind:string;data:string}>();
  if(existing&&existing.kind!=='review')return json({error:'Invalid review ID.'},400);
  const review:Review={id,name:value.name.trim(),rating:value.rating,text:value.text.trim(),detail:(value.detail||'').trim(),status:action==='submit'?'pending':value.status==='pending'?'pending':'published',createdAt:existing?JSON.parse(existing.data).createdAt:new Date().toISOString()};
  await env.DB!.prepare("INSERT INTO records(id,kind,data) VALUES (?,'review',?) ON CONFLICT(id) DO UPDATE SET data=excluded.data").bind(id,JSON.stringify(review)).run();
  return json({ok:true,...(action==='save'?{review}:{})},action==='submit'?201:200);
}catch{return json({error:'Could not save your review. Please try again.'},500);}}
