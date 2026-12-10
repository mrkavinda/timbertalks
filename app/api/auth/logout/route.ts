import {NextResponse} from 'next/server';
import {allowedOrigin,deleteSession,sessionCookie} from '../../../../lib/server-auth';
export async function POST(req:Request){
 if(!allowedOrigin(req))return NextResponse.json({error:'Invalid origin.'},{status:403});
 await deleteSession();const response=NextResponse.json({ok:true});response.cookies.set(sessionCookie,'',{httpOnly:true,path:'/',maxAge:0,sameSite:'strict',secure:!!process.env.VERCEL||(process.env.APP_ORIGIN||'').startsWith('https://')});return response;
}
