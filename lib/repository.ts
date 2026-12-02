import {env} from 'cloudflare:workers';
import {empty} from './domain.mjs';
import {definitions,toRows,fromRows,upgradeState} from './relational.mjs';
export class ConflictError extends Error {constructor(){super('ข้อมูลเปลี่ยนจากอีกหน้าต่าง กรุณาโหลดใหม่แล้วลองอีกครั้ง')}}
export type StoreRecord={revision:number;state:any;exists:boolean;legacy?:string};
const names=Object.keys(definitions);
export async function readStore(key:string,attempt=0):Promise<StoreRecord>{
 const result=await env.DB!.batch([env.DB!.prepare('SELECT revision,body FROM stores WHERE owner=?').bind(key),...names.map(table=>env.DB!.prepare(`SELECT * FROM ${table} WHERE shop=?`).bind(key))]);
 const row=result[0].results[0] as any;if(!row)return {revision:0,state:upgradeState(empty()),exists:false};
 if(JSON.parse(row.body)._storage!==2){const before={revision:row.revision,state:JSON.parse(row.body),exists:true,legacy:row.body};try{await commitStores([{key,before,next:upgradeState(before.state),revision:row.revision}])}catch(e){if(!(e instanceof ConflictError)||attempt>=3)throw e}return readStore(key,attempt+1)}
 const rows=Object.fromEntries(names.map((name,i)=>[name,result[i+1].results]));return {revision:row.revision,state:fromRows(row.body,rows),exists:true};
}
type Change={key:string;before:StoreRecord;next:any;revision?:number};
function keyOf(row:any[],d:any){return JSON.stringify(d.pk.map((c:string)=>row[d.columns.indexOf(c)]))}
export async function commitStores(changes:Change[]){const db=env.DB!,guard=crypto.randomUUID(),stmts:D1PreparedStatement[]=[];const conditions=changes.map(c=>c.before.exists?'(SELECT revision FROM stores WHERE owner=?)=?':'NOT EXISTS(SELECT 1 FROM stores WHERE owner=?)');const values=changes.flatMap(c=>c.before.exists?[c.key,c.before.revision]:[c.key]);
 stmts.push(db.prepare(`INSERT INTO operation_guards(id,value) VALUES(?,CASE WHEN ${conditions.join(' AND ')} THEN 1 ELSE NULL END)`).bind(guard,...values));
 for(const c of changes){const next=toRows(c.key,c.next),before=c.before.legacy?null:toRows(c.key,c.before.state);
  if(c.before.legacy)stmts.push(db.prepare('INSERT OR IGNORE INTO legacy_store_snapshots(shop,revision,body,created_at) VALUES(?,?,?,?)').bind(c.key,c.before.revision,c.before.legacy,new Date().toISOString()));
  for(const table of names){if(c.before.legacy)stmts.push(db.prepare(`DELETE FROM ${table} WHERE shop=?`).bind(c.key));const d=(definitions as any)[table],prev=new Map<string,any[]>(((before?.rows as any)?.[table]||[]).map((r:any[])=>[keyOf(r,d),r])),nextRows=(next.rows as any)[table] as any[][];const nextKeys=new Set(nextRows.map(r=>keyOf(r,d)));
   for(const [key,r] of prev)if(!nextKeys.has(key))stmts.push(db.prepare(`DELETE FROM ${table} WHERE ${d.pk.map((col:string)=>col+'=?').join(' AND ')}`).bind(...d.pk.map((col:string)=>r[d.columns.indexOf(col)])));
   const changed=nextRows.filter(r=>JSON.stringify(prev.get(keyOf(r,d)))!==JSON.stringify(r)),chunk=Math.floor(90/d.columns.length);
   for(let i=0;i<changed.length;i+=chunk){const rows=changed.slice(i,i+chunk);stmts.push(db.prepare(`INSERT INTO ${table}(${d.columns.join(',')}) VALUES ${rows.map(()=> '('+d.columns.map(()=>'?').join(',')+')').join(',')} ON CONFLICT(${d.pk.join(',')}) DO UPDATE SET ${d.columns.filter((col:string)=>!d.pk.includes(col)).map((col:string)=>col+'=excluded.'+col).join(',')}`).bind(...rows.flat()))}
  }
  stmts.push(db.prepare('INSERT INTO stores(owner,revision,body) VALUES(?,?,?) ON CONFLICT(owner) DO UPDATE SET revision=excluded.revision,body=excluded.body').bind(c.key,c.revision??c.before.revision+1,next.meta));
 }
 stmts.push(db.prepare('DELETE FROM operation_guards WHERE id=?').bind(guard));
 try{await db.batch(stmts)}catch(e){const message=(e as Error).message;if(message.includes('operation_guards.value')||message.includes('UNIQUE constraint failed: operation_guards'))throw new ConflictError();throw e}
}

// Read paths for kitchen polling and receipt rendering use indexed relational rows,
// without hydrating inventory, customer registry or the entire ledger.
export async function ensureRelational(key:string){const row=await env.DB!.prepare('SELECT body FROM stores WHERE owner=?').bind(key).first<{body:string}>();if(row&&JSON.parse(row.body)._storage!==2)await readStore(key)}
export function decodeOrder(row:any){return {id:row.id,number:row.number,createdAt:row.created_at,...(row.customer?{customerId:row.customer}:{}),status:row.status,kitchenStatus:row.kitchen_status,...JSON.parse(row.details)}}
export async function readOrderForPrint(key:string,id:string){await ensureRelational(key);const rows=await env.DB!.batch([
 env.DB!.prepare('SELECT body FROM stores WHERE owner=?').bind(key),
 env.DB!.prepare('SELECT o.*,e.at,e.note AS event_note,e.income,e.expense,e.cogs,e.details AS ledger_details FROM sales_orders o JOIN ledger_events e ON e.shop=o.shop AND e.id=o.id WHERE o.shop=? AND o.id=?').bind(key,id),
 env.DB!.prepare('SELECT l.*,m.name AS menu_name FROM ledger_lines l LEFT JOIN sale_menus m ON m.shop=l.shop AND m.id=l.menu WHERE l.shop=? AND l.event=? ORDER BY l.position').bind(key,id)
 ]);const row=rows[1].results[0] as any;if(!row)throw Error('ไม่พบบิล');const meta=rows[0].results[0] as any;const details=JSON.parse(row.ledger_details);delete details.__lines;delete details.__moves;return {name:JSON.parse(meta.body).name,orders:[decodeOrder(row)],menus:[],events:[{...details,id:row.id,type:'sale',at:row.at,note:row.event_note,income:row.income,expense:row.expense,cogs:row.cogs,lines:rows[2].results.map((l:any)=>({menu:l.menu,name:l.name||l.menu_name||'รายการเดิม',qty:l.qty,...(l.unit_price===null?{}:{unitPrice:l.unit_price})}))}]};
}
