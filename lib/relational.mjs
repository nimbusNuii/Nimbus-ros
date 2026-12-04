import {catalogFields} from './catalog.mjs';
// Pure row codec. Only event-specific optional metadata remains JSON.
export const definitions={
 inventory_items:{columns:['shop','id','position','name','unit','kind','stock','cost','low'],pk:['shop','id']},
 purchase_units:{columns:['shop','item','name','factor'],pk:['shop','item','name']},
 production_recipes:{columns:['shop','id','position','name','output','output_qty'],pk:['shop','id']},
 sale_menus:{columns:['shop','id','position','name','price'],pk:['shop','id']},
 item_components:{columns:['shop','kind','parent','position','item','qty'],pk:['shop','kind','parent','position']},
 ledger_events:{columns:['shop','id','position','at','type','note','income','expense','cogs','details'],pk:['shop','id']},
 ledger_lines:{columns:['shop','event','position','menu','qty','name','unit_price','unit_cost','details'],pk:['shop','event','position']},
 stock_moves:{columns:['shop','event','position','item','qty','details'],pk:['shop','event','position']},
 customers:{columns:['shop','id','name','phone','note','active','created_at'],pk:['shop','id']},
 sales_orders:{columns:['shop','id','number','created_at','customer','status','kitchen_status','details'],pk:['shop','id']},
 print_jobs:{columns:['shop','id','order_id','kind','status','created_at','details'],pk:['shop','id']}
};
const except=(o,keys)=>Object.fromEntries(Object.entries(o).filter(([k])=>!keys.includes(k)));
export function toRows(shop,s){const rows=Object.fromEntries(Object.keys(definitions).map(k=>[k,[]]));
 s.items.forEach((i,p)=>{rows.inventory_items.push([shop,i.id,p,i.name,i.unit,i.kind,i.stock,i.cost,i.low]);for(const u of i.purchaseUnits||[])rows.purchase_units.push([shop,i.id,u.name,u.factor])});
 for(const [kind,list] of [['recipe',s.recipes],['menu',s.menus]])list.forEach((r,p)=>{rows[kind==='recipe'?'production_recipes':'sale_menus'].push(kind==='recipe'?[shop,r.id,p,r.name,r.output,r.outputQty]:[shop,r.id,p,r.name,r.price]);r.parts.forEach((part,k)=>rows.item_components.push([shop,kind,r.id,k,part.item,part.qty]))});
 s.events.forEach((e,p)=>{rows.ledger_events.push([shop,e.id,s.events.length-p,e.at,e.type,e.note,e.income,e.expense,e.cogs,JSON.stringify({...except(e,['id','at','type','note','income','expense','cogs','lines','moves']),__lines:Object.hasOwn(e,'lines'),__moves:Object.hasOwn(e,'moves')})]);(e.lines||[]).forEach((l,k)=>rows.ledger_lines.push([shop,e.id,k,l.menu,l.qty,l.name??null,l.unitPrice??null,l.unitCost??null,JSON.stringify(except(l,['menu','qty','name','unitPrice','unitCost']))]));(e.moves||[]).forEach((m,k)=>rows.stock_moves.push([shop,e.id,k,m.item,m.qty,JSON.stringify(except(m,['item','qty']))]))});
 for(const c of s.customers||[])rows.customers.push([shop,c.id,c.name,c.phone||'',c.note||'',c.active===false?0:1,c.createdAt]);
 for(const o of s.orders||[])rows.sales_orders.push([shop,o.id,o.number,o.createdAt,o.customerId||null,o.status,o.kitchenStatus,JSON.stringify(except(o,['id','number','createdAt','customerId','status','kitchenStatus']))]);
 for(const j of s.printJobs||[])rows.print_jobs.push([shop,j.id,j.orderId,j.kind,j.status,j.createdAt,JSON.stringify(except(j,['id','orderId','kind','status','createdAt']))]);
 return {meta:JSON.stringify({...except(s,['items','recipes','menus','events','customers','orders','printJobs']),_catalog:{items:Object.fromEntries(s.items.map(i=>[i.id,catalogFields(i)])),menus:Object.fromEntries(s.menus.map(m=>[m.id,catalogFields(m)]))},_storage:2}),rows};
}
export function fromRows(meta,r){const s={...JSON.parse(meta),items:[],recipes:[],menus:[],events:[],customers:[],orders:[],printJobs:[]};delete s._storage;const catalogue=s._catalog||{};delete s._catalog;
 const group=(rows,key)=>{const map=new Map;for(const row of rows){const k=key(row);if(!map.has(k))map.set(k,[]);map.get(k).push(row)}return map};
 const unitsByItem=group(r.purchase_units,x=>x.item),partsByParent=group(r.item_components,x=>JSON.stringify([x.kind,x.parent])),linesByEvent=group(r.ledger_lines,x=>x.event),movesByEvent=group(r.stock_moves,x=>x.event);
 s.items=r.inventory_items.sort((a,b)=>a.position-b.position).map(i=>{const units=(unitsByItem.get(i.id)||[]).map(u=>({name:u.name,factor:u.factor}));return {id:i.id,...catalogFields(catalogue.items?.[i.id]),name:i.name,unit:i.unit,kind:i.kind,stock:i.stock,cost:i.cost,low:i.low,...(units.length?{purchaseUnits:units}:{})}});
 for(const [kind,key,table] of [['recipe','recipes','production_recipes'],['menu','menus','sale_menus']])s[key]=r[table].sort((a,b)=>a.position-b.position).map(i=>({id:i.id,...(kind==='menu'?catalogFields(catalogue.menus?.[i.id]):{}),name:i.name,...(kind==='recipe'?{output:i.output,outputQty:i.output_qty}:{price:i.price}),parts:(partsByParent.get(JSON.stringify([kind,i.id]))||[]).sort((a,b)=>a.position-b.position).map(p=>({item:p.item,qty:p.qty}))}));
 s.events=r.ledger_events.sort((a,b)=>b.position-a.position).map(e=>{const d=JSON.parse(e.details),o={id:e.id,type:e.type,at:e.at,note:e.note,income:e.income,expense:e.expense,cogs:e.cogs,...except(d,['__lines','__moves'])};if(d.__lines)o.lines=(linesByEvent.get(e.id)||[]).sort((a,b)=>a.position-b.position).map(l=>({menu:l.menu,qty:l.qty,...(l.name!==null?{name:l.name}:{}),...(l.unit_price!==null?{unitPrice:l.unit_price}:{}),...(l.unit_cost!==null?{unitCost:l.unit_cost}:{}),...JSON.parse(l.details)}));if(d.__moves)o.moves=(movesByEvent.get(e.id)||[]).sort((a,b)=>a.position-b.position).map(l=>({item:l.item,qty:l.qty,...JSON.parse(l.details)}));return o});
 s.customers=r.customers.map(c=>({id:c.id,name:c.name,phone:c.phone,note:c.note,active:!!c.active,createdAt:c.created_at}));
 s.orders=r.sales_orders.map(o=>({id:o.id,number:o.number,createdAt:o.created_at,...(o.customer?{customerId:o.customer}:{}),status:o.status,kitchenStatus:o.kitchen_status,...JSON.parse(o.details)}));
 s.printJobs=r.print_jobs.map(j=>({id:j.id,orderId:j.order_id,kind:j.kind,status:j.status,createdAt:j.created_at,...JSON.parse(j.details)}));return s;
}
export function receiptNumber(id,at){return 'KK-'+new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok'}).format(new Date(at)).replaceAll('-','')+'-'+id.replaceAll('-','').slice(0,12).toUpperCase()}
export function upgradeState(input){const s=structuredClone(input);s.customers||=[];s.orders||=[];s.printJobs||=[];const orderIds=new Set(s.orders.map(o=>o.id));for(const e of s.events.filter(e=>e.type==='sale'))if(!orderIds.has(e.id))s.orders.push({id:e.id,number:receiptNumber(e.id,e.at),createdAt:e.at,status:e.voidedBy?'cancelled':'paid',kitchenStatus:'none',legacy:true,shopName:s.name,receipt:{paperWidth:80,footer:'ขอบคุณที่อุดหนุน'}});return s}
