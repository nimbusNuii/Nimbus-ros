import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {resolveShop,billKey} from '../../../../lib/shops';
export const dynamic='force-dynamic';
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
 const user=await getChatGPTUser();if(!user)return new Response('กรุณาเข้าสู่ระบบ',{status:401});
 const {id}=await params;if(!/^[a-f0-9-]{36}$/.test(id))return new Response('ไม่พบบิล',{status:404});
 let shop;try{shop=await resolveShop(user.userId,req,user.email)}catch{return new Response('ไม่พบบิล',{status:404})}
 if(shop.role==='kitchen')return new Response('ไม่พบบิล',{status:404});const file=await env.BUCKET!.get(billKey(shop.owner,shop.storageId,id));if(!file)return new Response('ไม่พบบิล',{status:404});
 return new Response(file.body,{headers:{'Content-Type':file.httpMetadata?.contentType||'application/octet-stream','Content-Disposition':`inline; filename*=UTF-8''${encodeURIComponent(file.customMetadata?.filename||'bill')}`,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
}
