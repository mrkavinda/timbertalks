import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,mkdirSync,cpSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createClient} from '@libsql/client';
import {randomBytes,scryptSync} from 'node:crypto';
const base='http://127.0.0.1:5182',password=randomBytes(24).toString('hex'),salt=randomBytes(16).toString('hex');
mkdirSync('.test-data',{recursive:true});const data=mkdtempSync(path.resolve('.test-data/run-'));

const env={...process.env,PORT:'5182',HOSTNAME:'127.0.0.1',APP_ORIGIN:base,ADMIN_EMAIL:'qa@example.test',ADMIN_PASSWORD_HASH:salt+':'+scryptSync(password,salt,64).toString('hex'),TURSO_DATABASE_URL:pathToFileURL(path.join(data,'database.sqlite')).href,TURSO_AUTH_TOKEN:'',BLOB_READ_WRITE_TOKEN:'',NEXT_TELEMETRY_DISABLED:'1'};
delete env.VERCEL;
const database=createClient({url:env.TURSO_DATABASE_URL});
let child,logs='';
async function start(){child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','5182'],{env,stdio:['ignore','pipe','pipe']});child.stdout.on('data',x=>logs+=x);child.stderr.on('data',x=>logs+=x);for(let i=0;i<120;i++){try{if((await fetch(base+'/api/catalog')).ok)return}catch{}if(child.exitCode!==null)throw Error(logs);await new Promise(r=>setTimeout(r,500))}throw Error('Server did not become ready: '+logs)}
async function stop(){if(!child||child.exitCode!==null)return;await new Promise(resolve=>{child.once('exit',resolve);child.kill()})}
let cookie='';
const request=(route,body,admin=false,extra={})=>fetch(base+route,{method:'POST',headers:{Origin:base,'Content-Type':'application/json',...(admin?{Cookie:cookie}:{}),...extra},body:JSON.stringify(body)});
const catalog=async(admin=false)=>await(await fetch(base+'/api/catalog',{headers:admin?{Cookie:cookie}:{}})).json();
try{
 await start();
 assert.equal((await request('/api/catalog',{action:'seed'})).status,401);
 assert.equal((await request('/api/catalog',{action:'seed'},false,{'oai-authenticated-user-id':'vps-store-owner','oai-authenticated-user-email':'qa@example.test'})).status,401);
 assert.equal((await request('/api/auth/login',{email:'qa@example.test',password},false,{Origin:'https://wrong.example'})).status,403);
 assert.equal((await request('/api/auth/login',{email:'qa@example.test',password:'wrong'})).status,401);
 const signed=await request('/api/auth/login',{email:'qa@example.test',password});assert.equal(signed.status,200);cookie=signed.headers.get('set-cookie').split(';')[0];assert(signed.headers.get('set-cookie').includes('HttpOnly'));assert(signed.headers.get('set-cookie').includes('SameSite=strict'));
 assert.equal((await catalog(true)).admin,true);
 assert.equal((await request('/api/catalog',{action:'seed'},true)).status,200);
 const products=(await catalog()).products;assert(products.length>0);
 const product={...products[0],id:'vps-test-product',price:'10000',salePrice:'8000',subtitle:'Persistent VPS test'};
 assert.equal((await request('/api/catalog',{action:'product',product},true)).status,200);
 const form=new FormData();form.set('file',new File([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64')],'test.png',{type:'image/png'}));
 assert.equal((await fetch(base+'/api/upload',{method:'POST',headers:{Origin:base},body:form})).status,403);
 const upload=await fetch(base+'/api/upload',{method:'POST',headers:{Origin:base,Cookie:cookie},body:form});assert.equal(upload.status,503,'Missing Blob store must be reported');
 const image='/api/image/test-image',imageURL='https://test-store.public.blob.vercel-storage.com/products/test-image';
 await database.execute({sql:'INSERT INTO images(id,url,content_type) VALUES(?,?,?)',args:['test-image',imageURL,'image/png']});
 const imageResponse=await fetch(base+image,{redirect:'manual'});assert.equal(imageResponse.status,307);assert.equal(imageResponse.headers.get('location'),imageURL);
 assert.equal((await fetch(base+'/products/'+product.id)).status,200);
 assert.equal((await fetch(base+'/products/does-not-exist')).status,404);
 const review={name:'VPS test',rating:4,text:'A temporary test of the review approval workflow.'};
 assert.equal((await request('/api/reviews',{action:'submit',review})).status,201);
 assert.equal((await fetch(base+'/api/reviews?admin=1')).status,403);
 assert.equal((await(await fetch(base+'/api/reviews')).json()).reviews.length,0);
 const pending=(await(await fetch(base+'/api/reviews?admin=1',{headers:{Cookie:cookie}})).json()).reviews[0];assert.equal(pending.status,'pending');
 assert.equal((await request('/api/reviews',{action:'save',review:{...pending,status:'published'}},true)).status,200);
 await stop();await start();
 assert.equal((await catalog(true)).admin,true);assert((await catalog()).products.some(p=>p.id===product.id));assert.equal((await fetch(base+image,{redirect:'manual'})).status,307);assert.equal((await(await fetch(base+'/api/reviews')).json()).reviews.length,1);
 assert.equal((await request('/api/auth/logout',{},true)).status,200);assert.equal((await catalog(true)).admin,false);
 for(let i=0;i<10;i++)await request('/api/auth/login',{email:'qa@example.test',password:'wrong'});
 assert.equal((await request('/api/auth/login',{email:'qa@example.test',password})).status,429);
 console.log('PASS: login, spoofed identity rejection, origin checks, protected writes, missing Blob configuration, image redirect, product pages, moderation, libSQL restart persistence, logout and rate limiting. Live Turso and Blob require connected accounts.');
}finally{await stop();database.close()}
