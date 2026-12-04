import {menuImageKey,menuImageMime} from '../../../lib/menu-images';
import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../chatgpt-auth';
import {resolveShop,ShopAccessError,billKey,authorize} from '../../../lib/shops';
import {readStore,commitStores,ConflictError} from '../../../lib/repository';
import { apply, empty } from '../../../lib/domain.mjs';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const view=(state:any,role:string)=>role==='kitchen'?{name:state.name,demo:state.demo,items:[],recipes:[],menus:[],events:[],customers:[],orders:state.orders.map((o:any)=>({id:o.id,number:o.number,createdAt:o.createdAt,status:o.status,kitchenStatus:o.kitchenStatus,customerName:o.customerName,note:o.note})),printJobs:state.printJobs.filter((j:any)=>j.kind==='kitchen')}:state;
export async function GET(req:Request){const user=await getChatGPTUser();if(!user)return json({error:'กรุณาเข้าสู่ระบบ'},401);try{const shop=await resolveShop(user.userId,req,user.email),row=await readStore(shop.key);const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user.userId+':'+shop.key));const draftScope=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');return json({draftScope,shopId:shop.id,role:shop.role,revision:row.revision,state:view(row.state,shop.role),storage:'relational-v2'});}catch(e){return json({error:e instanceof Error?e.message:'โหลดร้านไม่สำเร็จ'},e instanceof ShopAccessError?404:e instanceof ConflictError?409:500)}}
export async function POST(req:Request){
 const user=await getChatGPTUser();if(!user)return json({error:'กรุณาเข้าสู่ระบบ'},401);
 if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'ต้นทางไม่ถูกต้อง'},403);
 const multipart=req.headers.get('content-type')?.startsWith('multipart/form-data');
 if(Number(req.headers.get('content-length')||0)>(multipart?6*1024*1024:150000))return json({error:'ข้อมูลใหญ่เกินไป'},413);
 try{const shop=await resolveShop(user.userId,req,user.email);let text:string,photo:File|null=null;if(multipart){const form=await req.formData();const payload=form.get('payload'),file=form.get('file');if(typeof payload!=='string'||!(file instanceof File)||!file.size||file.size>5*1024*1024)throw Error('เลือกรูป JPG PNG หรือ WebP ไม่เกิน 5 MB');text=payload;photo=file}else text=await req.text();if(text.length>150000)return json({error:'ข้อมูลใหญ่เกินไป'},413);const {command,id,revision}=JSON.parse(text);if(typeof id!=='string'||!/^[a-zA-Z0-9-]{8,80}$/.test(id)||!Number.isSafeInteger(revision))throw Error('ข้อมูลคำสั่งไม่ถูกต้อง');
 if(photo&&!['item','menu','itemEdit','menuEdit'].includes(command.type))throw Error('แนบรูปได้เฉพาะตอนเพิ่มสินค้าหรือรายการขาย');
 const row=await readStore(shop.key);
 const state=row.state;if(state.events.some((e:{id:string})=>e.id===id))return json({shopId:shop.id,role:shop.role,state:view(state,shop.role),revision:row.revision});
 if((row?.revision||0)!==revision)return json({error:'ข้อมูลเปลี่ยนจากอีกหน้าต่าง กรุณาโหลดใหม่แล้วลองอีกครั้ง'},409);
 if(command.bill){if((command.bill.shop||'default')!==shop.id||!/^[a-f0-9-]{36}$/.test(command.bill.id)||!(await env.BUCKET!.head(billKey(shop.owner,shop.storageId,command.bill.id))))throw Error('ไม่พบไฟล์บิลของคุณ กรุณาแนบใหม่')}
 authorize(shop.role,command.type);if(shop.role==='kitchen'&&(['queuePrint','printStatus'].includes(command.type))){const kind=command.type==='queuePrint'?command.kind:state.printJobs.find((j:any)=>j.id===command.target)?.kind;if(kind!=='kitchen')throw new ShopAccessError('สิทธิ์ครัวพิมพ์ได้เฉพาะใบงานครัว')}const next=apply(state,command,id,new Date().toISOString());
 if(photo){const bytes=new Uint8Array(await photo.arrayBuffer()),mime=menuImageMime(bytes);if(!mime)throw Error('รองรับรูป JPG PNG และ WebP เท่านั้น');await env.BUCKET!.put(menuImageKey(shop.owner,shop.storageId,['item','itemEdit'].includes(command.type)?'item-'+(command.target||id):(command.target||id)),bytes,{httpMetadata:{contentType:mime}})}
 for(const event of next.events.filter((e:any)=>e.id===id||e.id===id+'-replacement'))event.actor={name:user.displayName||user.email||user.userId,role:shop.role};await commitStores([{key:shop.key,before:row,next}]);return json({shopId:shop.id,role:shop.role,state:view(next,shop.role),revision:revision+1,storage:'relational-v2'});
 }catch(e){return json({error:e instanceof Error?e.message:'บันทึกไม่สำเร็จ'},e instanceof ShopAccessError?404:e instanceof ConflictError?409:400)}
}

