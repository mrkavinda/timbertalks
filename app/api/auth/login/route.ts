import {NextResponse} from 'next/server';
import {allowedOrigin,clientIP,validPassword,loginAllowed,createSession,sessionCookie} from '../../../../lib/server-auth';
export async function POST(req:Request){
 if(!allowedOrigin(req))return NextResponse.json({error:'Invalid origin.'},{status:403});
 const raw=await req.text();if(raw.length>4096)return NextResponse.json({error:'Invalid login.'},{status:400});
 if(!await loginAllowed(clientIP(req)))return NextResponse.json({error:'Too many attempts. Try again in 15 minutes.'},{status:429});
 let value:any;try{value=JSON.parse(raw)}catch{return NextResponse.json({error:'Invalid login.'},{status:400})}
 const password=typeof value?.password==='string'?value.password:'';
 const passwordOK=password.length<=512&&validPassword(password);
 if(!passwordOK||value.email!==process.env.ADMIN_EMAIL)return NextResponse.json({error:'Email or password is incorrect.'},{status:401});
 const token=await createSession();const response=NextResponse.json({ok:true},{headers:{'Cache-Control':'no-store'}});
 response.cookies.set(sessionCookie,token,{httpOnly:true,secure:!!process.env.VERCEL||(process.env.APP_ORIGIN||'').startsWith('https://'),sameSite:'strict',path:'/',maxAge:8*3600});return response;
}
