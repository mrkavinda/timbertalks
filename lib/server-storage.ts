import {createClient,type Client,type InValue} from '@libsql/client';
import {put,del} from '@vercel/blob';
let client:Client|undefined;
let ready:Promise<unknown>|undefined;
function connection(){
 if(!client){
  const url=process.env.TURSO_DATABASE_URL;
  if(!url)throw Error('Connect a Turso database and set TURSO_DATABASE_URL.');
  if(process.env.VERCEL&&!/^(libsql|https):\/\//.test(url))throw Error('Vercel requires a remote Turso database.');
  client=createClient({url,authToken:process.env.TURSO_AUTH_TOKEN});
 }
 return client;
}
async function database(){
 const db=connection();
 if(!ready)ready=db.batch([
  'CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY NOT NULL,kind TEXT NOT NULL,data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,expires INTEGER NOT NULL,password_stamp TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS login_limits(key TEXT PRIMARY KEY,window INTEGER NOT NULL,count INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS images(id TEXT PRIMARY KEY,url TEXT NOT NULL,content_type TEXT NOT NULL)'
 ],'write').catch(error=>{ready=undefined;throw error});
 await ready;return db;
}
class Query{
 constructor(readonly sql:string,readonly args:InValue[]=[]){ }
 bind(...args:InValue[]){return new Query(this.sql,args)}
 async run(){const result=await(await database()).execute({sql:this.sql,args:this.args});return {meta:{changes:result.rowsAffected}}}
 async first<T=Record<string,unknown>>(){const result=await(await database()).execute({sql:this.sql,args:this.args});return (result.rows[0] as unknown as T|undefined)||null}
 async all<T=Record<string,unknown>>(){const result=await(await database()).execute({sql:this.sql,args:this.args});return {results:result.rows as unknown as T[]}}
}
export const DB={prepare:(sql:string)=>new Query(sql),async batch(queries:Query[]){return(await database()).batch(queries.map(q=>({sql:q.sql,args:q.args})),'write')}};
const validKey=(key:string)=>/^[a-zA-Z0-9-]{1,100}$/.test(key);
export const BUCKET={
 async put(key:string,body:ArrayBuffer,options:{httpMetadata:{contentType:string}}){
  if(!validKey(key))throw Error('Invalid image key');
  if(!process.env.BLOB_READ_WRITE_TOKEN)throw Error('Connect a public Vercel Blob store.');
  const blob=await put('products/'+key,body,{access:'public',addRandomSuffix:false,contentType:options.httpMetadata.contentType});
  try{await DB.prepare('INSERT INTO images(id,url,content_type) VALUES(?,?,?)').bind(key,blob.url,options.httpMetadata.contentType).run()}
  catch(error){await del(blob.url).catch(()=>{});throw error}
 },
 async get(key:string){if(!validKey(key))return null;return DB.prepare('SELECT url,content_type FROM images WHERE id=?').bind(key).first<{url:string;content_type:string}>()}
};
export const env={DB,BUCKET};
