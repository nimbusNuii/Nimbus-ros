import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../chatgpt-auth';
import {resolveShop,billKey,ShopAccessError,authorize} from '../../../lib/shops';
export const dynamic='force-dynamic';
export async function POST(req:Request){
 const user=await getChatGPTUser();if(!user)return Response.json({error:'กรุณาเข้าสู่ระบบ'},{status:401});
 if(req.headers.get('origin')!==new URL(req.url).origin)return Response.json({error:'ต้นทางไม่ถูกต้อง'},{status:403});
 if(Number(req.headers.get('content-length')||0)>6*1024*1024)return Response.json({error:'บิลต้องไม่เกิน 5 MB'},{status:413});
 try{const shop=await resolveShop(user.userId,req,user.email);authorize(shop.role,'receipt');const form=await req.formData(),file=form.get('file');if(!(file instanceof File)||!file.size||file.size>5*1024*1024)throw Error('เลือกไฟล์บิลขนาดไม่เกิน 5 MB');
 const buffer=await file.arrayBuffer(),b=new Uint8Array(buffer),start=new TextDecoder().decode(b.slice(0,12));
 const mime=b[0]===255&&b[1]===216&&b[2]===255?'image/jpeg':b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71?'image/png':start.startsWith('%PDF-')?'application/pdf':start.startsWith('RIFF')&&start.slice(8)==='WEBP'?'image/webp':null;
 if(!mime)throw Error('รองรับบิลรูป JPG PNG WebP หรือ PDF เท่านั้น');
 const id=crypto.randomUUID(),filename=file.name.replace(/[\r\n]/g,'').slice(0,150)||'bill';
 await env.BUCKET!.put(billKey(shop.owner,shop.storageId,id),buffer,{httpMetadata:{contentType:mime},customMetadata:{filename,owner:user.userId,shop:shop.id}});
 return Response.json({id,name:filename,shop:shop.id},{headers:{'Cache-Control':'no-store'}});
 }catch(e){return Response.json({error:e instanceof Error?e.message:'แนบบิลไม่สำเร็จ'},{status:e instanceof ShopAccessError?404:400})}
}
