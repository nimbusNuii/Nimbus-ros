import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../chatgpt-auth';
import {empty,operatingFor} from '../../../lib/domain.mjs';
import {readStore} from '../../../lib/repository';
import {shopKey} from '../../../lib/shops';
export const dynamic='force-dynamic';
const json=(d:unknown,status=200)=>Response.json(d,{status,headers:{'Cache-Control':'no-store'}});
type Entry={key?:string;role?:string;id:string;body:string|null;name:string;revision:number|null};
export async function GET(req:Request){
 const user=await getChatGPTUser();if(!user)return json({error:'กรุณาเข้าสู่ระบบ'},401);
 const url=new URL(req.url),from=url.searchParams.get('from'),to=url.searchParams.get('to'),summary=url.searchParams.get('summary')==='1';
 const valid=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
 if((from&&!valid(from))||(to&&!valid(to))||(from&&to&&from>to))return json({error:'ช่วงวันที่ไม่ถูกต้อง'},400);
 const original=await env.DB!.prepare('SELECT body,revision FROM stores WHERE owner=?').bind(user.userId).first<{body:string;revision:number}>();
 const other=await env.DB!.prepare("SELECT c.owner || ':' || c.id AS key,c.id,c.name,s.body,s.revision FROM shop_catalog c LEFT JOIN stores s ON s.owner=c.owner || ':' || c.id WHERE c.owner=? ORDER BY c.created_at,c.id").bind(user.userId).all<Entry>();
 const entries:Entry[]=[{key:user.userId,id:'default',name:'ร้านของเรา',body:original?.body||null,revision:original?.revision||0},...other.results];const shared=await env.DB!.prepare("SELECT CASE WHEN m.shop='default' THEN m.owner ELSE m.owner || ':' || m.shop END AS key,m.role,m.id,c.name,s.body,s.revision FROM shop_members m LEFT JOIN shop_catalog c ON c.id=m.shop LEFT JOIN stores s ON s.owner=CASE WHEN m.shop='default' THEN m.owner ELSE m.owner || ':' || m.shop END WHERE m.email=? AND m.owner<>?").bind((user.email||'').toLowerCase(),user.userId).all<Entry>();entries.push(...shared.results);
 const shops=await Promise.all(entries.map(async row=>{const state=summary&&row.role!=='kitchen'?(await readStore(row.key!)).state:row.body?JSON.parse(row.body):empty();const base={id:row.id,name:row.body?state.name:row.name,demo:state.demo,role:row.role||'owner'};if(!summary||row.role==='kitchen')return base;
 const events=state.events.filter((e:{at:string})=>{const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'}).format(new Date(e.at));return (!from||day>=from)&&(!to||day<=to)});
 const sum=(field:string,type?:string)=>events.filter((e:{type:string})=>!type||e.type===type).reduce((n:number,e:Record<string,number>)=>n+Number(e[field]||0),0);
 const revenue=sum('income'),cogs=sum('cogs'),operating=operatingFor(state,events,from,to),purchases=sum('expense','receipt'),waste=sum('wasteCost');
 return {...base,summary:{revenue,cogs,operating,purchases,waste,profit:revenue-cogs-operating-waste,cash:revenue-purchases-sum('expense','expense'),bills:events.reduce((n:number,e:{type:string})=>n+(e.type==='sale'?1:['voidSale','editSale'].includes(e.type)?-1:0),0),value:state.items.reduce((n:number,i:{stock:number;cost:number})=>n+Math.round(i.stock*i.cost/1000),0)}};
 }));return json({shops,asOf:new Date().toISOString()});
}
export async function POST(req:Request){
 const user=await getChatGPTUser();if(!user)return json({error:'กรุณาเข้าสู่ระบบ'},401);
 if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'ต้นทางไม่ถูกต้อง'},403);
 try{const body=await req.text();if(body.length>2000)throw Error('ข้อมูลใหญ่เกินไป');const {id,name}=JSON.parse(body);
 if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)||typeof name!=='string'||!name.trim()||name.length>100)throw Error('ระบุชื่อร้านไม่เกิน100ตัวอักษร');
 const existing=await env.DB!.prepare('SELECT owner FROM shop_catalog WHERE id=?').bind(id).first<{owner:string}>();if(existing){if(existing.owner!==user.userId)return json({error:'ไม่พบร้านหรือไม่มีสิทธิ์'},404);return json({id})}
 const state={...empty(),name:name.trim()};
 const results=await env.DB!.batch([
 env.DB!.prepare('INSERT OR IGNORE INTO shop_catalog(id,owner,name,created_at) SELECT ?,?,?,? WHERE (SELECT count(*) FROM shop_catalog WHERE owner=?)<29').bind(id,user.userId,state.name,new Date().toISOString(),user.userId),
 env.DB!.prepare('INSERT OR IGNORE INTO stores(owner,revision,body) SELECT ?,0,? WHERE EXISTS(SELECT 1 FROM shop_catalog WHERE id=? AND owner=?)').bind(shopKey(user.userId,id),JSON.stringify(state),id,user.userId)
 ]);
 if(!results[0].meta.changes){const check=await env.DB!.prepare('SELECT owner FROM shop_catalog WHERE id=?').bind(id).first<{owner:string}>();if(check?.owner===user.userId)return json({id});throw Error('รุ่นนี้รองรับสูงสุด30ร้านต่อบัญชี')}
 return json({id});
 }catch(e){return json({error:e instanceof Error?e.message:'สร้างร้านไม่สำเร็จ'},400)}
}
