import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../chatgpt-auth';
import {resolveShop,authorize,ShopAccessError} from '../../../lib/shops';
import {readStore} from '../../../lib/repository';
import {menuImagePrefix,menuImageKey,menuImageMime,validMenuImageId} from '../../../lib/menu-images';
export const dynamic='force-dynamic';
export async function GET(req:Request){
 const u=await getChatGPTUser();if(!u)return Response.json({error:'กรุณาเข้าสู่ระบบ'},{status:401});
 try{const s=await resolveShop(u.userId,req,u.email);if(s.role==='kitchen')throw new ShopAccessError('ไม่มีสิทธิ์ดูรูปสินค้า');const prefix=menuImagePrefix(s.owner,s.storageId),photos:Record<string,string>={};let cursor:string|undefined;
 do{const page=await env.BUCKET!.list({prefix,cursor,limit:1000});for(const f of page.objects)photos[f.key.slice(prefix.length)]=f.etag;cursor=page.truncated?page.cursor:undefined}while(cursor);
 return Response.json({photos},{headers:{'Cache-Control':'no-store'}});
 }catch(e){return Response.json({error:(e as Error).message},{status:e instanceof ShopAccessError?404:400})}
}
export async function POST(req:Request){
 const u=await getChatGPTUser();if(!u)return Response.json({error:'กรุณาเข้าสู่ระบบ'},{status:401});
 if(req.headers.get('origin')!==new URL(req.url).origin)return Response.json({error:'ต้นทางไม่ถูกต้อง'},{status:403});
 if(Number(req.headers.get('content-length')||0)>6*1024*1024)return Response.json({error:'รูปต้องไม่เกิน 5 MB'},{status:413});
 try{const s=await resolveShop(u.userId,req,u.email);authorize(s.role,'menu');const form=await req.formData(),id=form.get('menu'),file=form.get('file');if(typeof id!=='string'||!validMenuImageId(id))throw Error('เลือกรายการขายก่อน');const row=await readStore(s.key);if(!row.state.menus.some((m:any)=>m.id===id))throw Error('ไม่พบรายการขายในร้านนี้');if(!(file instanceof File)||!file.size||file.size>5*1024*1024)throw Error('เลือกรูป JPG PNG หรือ WebP ไม่เกิน 5 MB');const data=new Uint8Array(await file.arrayBuffer()),mime=menuImageMime(data);if(!mime)throw Error('รองรับรูป JPG PNG และ WebP เท่านั้น');
 const image=await env.BUCKET!.put(menuImageKey(s.owner,s.storageId,id),data,{httpMetadata:{contentType:mime}});return Response.json({id,version:image.etag},{headers:{'Cache-Control':'no-store'}});
 }catch(e){return Response.json({error:(e as Error).message},{status:e instanceof ShopAccessError?404:400})}
}
