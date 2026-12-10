import {cookies} from 'next/headers';
import {createHash,randomBytes,scryptSync,timingSafeEqual} from 'node:crypto';
import {DB} from './server-storage';
export const sessionCookie='timber_admin';
const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
export function allowedOrigin(req:Request){return req.headers.get('origin')===(process.env.APP_ORIGIN||(process.env.VERCEL_URL?'https://'+process.env.VERCEL_URL:new URL(req.url).origin))}
export function clientIP(req:Request){return (process.env.VERCEL?req.headers.get('x-vercel-forwarded-for')||req.headers.get('x-forwarded-for'):'local')?.split(',')[0].trim()||'unknown'}
export function validPassword(password:string){
 const parts=(process.env.ADMIN_PASSWORD_HASH||'').split(':');
 if(parts.length!==2||!/^[a-f0-9]{32}$/.test(parts[0])||!/^[a-f0-9]{128}$/.test(parts[1]))return false;
 return timingSafeEqual(scryptSync(password,parts[0],64),Buffer.from(parts[1],'hex'));
}
export async function getAdmin(){
 const value=(await cookies()).get(sessionCookie)?.value;if(!value||!/^[a-f0-9]{64}$/.test(value))return null;
 const row=await DB.prepare('SELECT expires,password_stamp FROM sessions WHERE token=?').bind(hash(value)).first<{expires:number;password_stamp:string}>();
 if(!row||row.expires<Date.now()||row.password_stamp!==hash(process.env.ADMIN_PASSWORD_HASH||''))return null;
 return {userId:'vps-store-owner',email:process.env.ADMIN_EMAIL||'',displayName:'Store owner',fullName:null};
}
export async function createSession(){
 const token=randomBytes(32).toString('hex');const expires=Date.now()+8*3600000;
 await DB.prepare('DELETE FROM sessions WHERE expires<?').bind(Date.now()).run();
 await DB.prepare('INSERT INTO sessions(token,expires,password_stamp) VALUES(?,?,?)').bind(hash(token),expires,hash(process.env.ADMIN_PASSWORD_HASH||'')).run();
 await DB.prepare("INSERT OR IGNORE INTO records(id,kind,data) VALUES('owner','owner','vps-store-owner')").run();
 return token;
}
export async function deleteSession(){const value=(await cookies()).get(sessionCookie)?.value;if(value)await DB.prepare('DELETE FROM sessions WHERE token=?').bind(hash(value)).run()}
export async function loginAllowed(ip:string){
 const window=Math.floor(Date.now()/900000);
 await DB.prepare('DELETE FROM login_limits WHERE window<?').bind(window-1).run();
 for(const [key,limit] of [[hash(ip),10],['global',100]] as const){
  const r=await DB.prepare('INSERT INTO login_limits(key,window,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET window=excluded.window,count=CASE WHEN login_limits.window=excluded.window THEN login_limits.count+1 ELSE 1 END WHERE login_limits.window!=excluded.window OR login_limits.count<?').bind(key,window,limit).run();
  if(!r.meta.changes)return false;
 }
 return true;
}
