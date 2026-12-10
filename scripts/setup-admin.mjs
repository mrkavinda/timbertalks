import {createInterface} from 'node:readline/promises';
import {stdin,stdout} from 'node:process';
import {randomBytes,scryptSync} from 'node:crypto';
import {writeFileSync,existsSync,chmodSync} from 'node:fs';

if(!stdin.isTTY)throw Error('Run this interactively in a terminal. ');
const rl=createInterface({input:stdin,output:stdout});
if(existsSync('.env.admin')){const answer=await rl.question('Replace existing .env.admin and reset the admin password? Type RESET: ');if(answer!=='RESET'){rl.close();process.exit(0)}}
const origin=(await rl.question('Website URL, e.g. https://example.com: ')).trim().replace(/\/$/,'');
const url=new URL(origin);if(url.origin!==origin||url.username||url.password||(!process.argv.includes('--local')&&url.protocol!=='https:'))throw Error('Enter an HTTPS origin without a path. For local testing only, pass --local.');
const email=(await rl.question('Admin email: ')).trim();if(!/^[^\s@=]+@[^\s@=]+\.[^\s@=]+$/.test(email)||email.includes('$')||email.includes('"')||email.includes("'")||email.includes('#'))throw Error('Enter a valid email address.');
rl.close();
async function hidden(prompt){stdout.write(prompt);stdin.setRawMode(true);stdin.resume();stdin.setEncoding('utf8');return await new Promise((resolve,reject)=>{let value='';const finish=()=>{stdin.off('data',read);stdin.setRawMode(false);stdin.pause();stdout.write('\n')};function read(chunk){for(const c of chunk){if(c==='\u0003'){finish();reject(Error('Cancelled'));return}if(c==='\r'||c==='\n'){finish();resolve(value);return}if(c==='\u007f'||c==='\b')value=value.slice(0,-1);else if(c>=' ')value+=c;if(value.length>512){finish();reject(Error('Password too long'));return}}}stdin.on('data',read)})}
const password=await hidden('Admin password (at least 12 characters; hidden): ');
if(password.length<12)throw Error('Use at least 12 characters.');
if(password!==await hidden('Repeat password: '))throw Error('Passwords do not match.');
const salt=randomBytes(16).toString('hex');const digest=scryptSync(password,salt,64).toString('hex');
writeFileSync('.env.admin',`APP_ORIGIN=${origin}\nADMIN_EMAIL=${email}\nADMIN_PASSWORD_HASH=${salt}:${digest}\n`,{mode:0o600});
chmodSync('.env.admin',0o600);
console.log('Saved .env.admin. Copy its three values into Vercel Environment Variables, then redeploy. Do not upload this file to GitHub.');
