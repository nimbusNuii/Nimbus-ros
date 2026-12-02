// UI projections only. Real deductions and historical costs remain in domain.mjs.
export function roundsForOutput(amount, outputQty) {
 const n=Number(amount);return amount!==''&&Number.isFinite(n)&&n>0&&outputQty>0?Number((n*1000/outputQty).toFixed(6)):0;
}
export function productionPlan(recipe,items,rounds,actual) {
 const n=Number(rounds),out=Number(actual),validRounds=Number.isFinite(n)&&n>=0.001&&n<=100000000,valid=validRounds&&Number.isFinite(out)&&out>=0.001&&out<=100000000;
 const parts=recipe.parts.map(p=>{const i=items.find(i=>i.id===p.item);const needed=validRounds?Math.round(p.qty*n):0;return {...p,name:i?.name||'ไม่พบวัตถุดิบ',unit:i?.unit||'',stock:i?.stock||0,needed,missing:!i||needed>(i.stock||0),cost:i?.cost||0}});
 const cost=validRounds?Math.round(parts.reduce((sum,p)=>sum+Math.round(p.cost*p.qty/1000),0)*n):0;
 return {valid,validRounds,parts,short:parts.some(p=>p.missing),cost,output:Number.isFinite(out)?Math.round(out*1000):0,expected:validRounds?Math.round(recipe.outputQty*n):0};
}
