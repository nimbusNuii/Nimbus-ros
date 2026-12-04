import {env} from 'cloudflare:workers';
export class ShopAccessError extends Error {}
export function shopKey(owner:string,id:string){return id==='default'?owner:`${owner}:${id}`}
export async function resolveShop(owner:string,request:Request,email?:string|null){
 const id=new URL(request.url).searchParams.get('shop')||'default';
 if(id==='default')return {id,key:owner,owner,storageId:id,role:'owner'};
 if(!/^[a-f0-9-]{36}$/.test(id))throw new ShopAccessError('ไม่พบร้านหรือไม่มีสิทธิ์');
 const own=await env.DB!.prepare('SELECT id FROM shop_catalog WHERE id=? AND owner=?').bind(id,owner).first();
 if(own)return {id,key:shopKey(owner,id),owner,storageId:id,role:'owner'};
 const member=await env.DB!.prepare('SELECT * FROM shop_members WHERE id=? AND (owner=? OR email=?)').bind(id,owner,(email||'').toLowerCase()).first<{owner:string;shop:string;role:string}>();
 if(!member)throw new ShopAccessError('ไม่พบร้านหรือไม่มีสิทธิ์');return {id,key:shopKey(member.owner,member.shop),owner:member.owner,storageId:member.shop,role:member.owner===owner?'owner':member.role};
}
export function billKey(owner:string,shop:string,id:string){return shop==='default'?`${owner}/${id}`:`${owner}/${shop}/${id}`}
export function authorize(role:string,type:string){const allowed:Record<string,string[]>={viewer:[],kitchen:['kitchenStatus','queuePrint','printStatus'],cashier:['sale','customer','queuePrint','printStatus'],stock:['receipt','produce','waste','stockCount'],manager:['sale','voidSale','editSale','receipt','produce','waste','stockCount','closeDay','expense','purchaseUnit','recipe','menu','item','menuEdit','itemEdit','overhead','customer','kitchenStatus','queuePrint','printStatus','receiptSettings']};if(role!=='owner'&&!allowed[role]?.includes(type))throw new ShopAccessError('ไม่มีสิทธิ์ทำรายการนี้')}
