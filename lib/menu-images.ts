export const validMenuImageId=(id:string)=>/^[a-zA-Z0-9-]{1,80}$/.test(id);
export const menuImagePrefix=(owner:string,shop:string)=>`menu-images/${encodeURIComponent(owner)}/${encodeURIComponent(shop)}/`;
export const menuImageKey=(owner:string,shop:string,id:string)=>menuImagePrefix(owner,shop)+id;
export function menuImageMime(b:Uint8Array){
 if(b.length<12)return null;
 if(b[0]===255&&b[1]===216&&b[2]===255)return 'image/jpeg';
 if([137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v))return 'image/png';
 const t=new TextDecoder().decode(b.slice(0,12));return t.startsWith('RIFF')&&t.slice(8)==='WEBP'?'image/webp':null;
}
