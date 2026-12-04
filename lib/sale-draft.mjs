export function saleCommand(menus,cart,options){return {type:'sale',lines:menus.filter(m=>cart[m.id]>0).map(m=>({menu:m.id,qty:cart[m.id]})),discount:options.discount,channel:options.channel,customerId:options.customerId,orderNote:options.orderNote,sendKitchen:options.sendKitchen}}
export function readSaleDraft(raw,state){
 if(!raw||raw.version!==1||!raw.cart||typeof raw.cart!=='object')return null;
 if(raw.pending?.id&&state.events.some(e=>e.id===raw.pending.id))return {completedId:raw.pending.id};
 const menus=new Set(state.menus.map(m=>m.id)),cart={};for(const [id,n] of Object.entries(raw.cart)){if(!menus.has(id)||!Number.isSafeInteger(n)||n<=0||n>100000000)return null;cart[id]=n}if(!Object.keys(cart).length||Object.keys(cart).length>1000)return null;
 if(typeof raw.discount!=='string'||!Number.isFinite(Number(raw.discount))||Number(raw.discount)<0||!['เงินสด','โอน','เดลิเวอรี'].includes(raw.channel)||typeof raw.customerId!=='string'||typeof raw.orderNote!=='string'||raw.orderNote.length>160||typeof raw.sendKitchen!=='boolean')return null;
 const customerId=state.customers?.some(c=>c.id===raw.customerId&&c.active)?raw.customerId:'';
 const pending=raw.pending&&typeof raw.pending.key==='string'&&/^[a-zA-Z0-9-]{8,80}$/.test(raw.pending.id)?raw.pending:null;
 return {version:1,cart,discount:raw.discount,channel:raw.channel,customerId,orderNote:raw.orderNote,sendKitchen:raw.sendKitchen,pending};
}
