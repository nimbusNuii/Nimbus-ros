import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../../chatgpt-auth';
import {resolveShop} from '../../../../lib/shops';
import {menuImageKey,validMenuImageId} from '../../../../lib/menu-images';
export const dynamic='force-dynamic';
export async function GET(req:Request,{params}:{params:Promise<{id:string}>}){
 const u=await getChatGPTUser();if(!u)return new Response(null,{status:401});const {id}=await params;if(!validMenuImageId(id))return new Response(null,{status:404});
 try{const s=await resolveShop(u.userId,req,u.email);if(s.role==='kitchen')return new Response(null,{status:404});const image=await env.BUCKET!.get(menuImageKey(s.owner,s.storageId,id));if(!image)return new Response(null,{status:404});return new Response(image.body,{headers:{'Content-Type':image.httpMetadata?.contentType||'image/jpeg','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})}catch{return new Response(null,{status:404})}
}
