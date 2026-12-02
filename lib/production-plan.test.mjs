import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,apply} from './domain.mjs';
import {roundsForOutput,productionPlan} from './production-plan.mjs';
const at='2026-12-02T10:00:00Z';
test('quantity entry projection matches real stock deductions and cost for fractional rounds and actual yield',()=>{
 for(const target of [20,30,40,19.5]){
  const s=apply(empty(),{type:'seed'},'seed',at),r=s.recipes.find(r=>r.id==='grill'),rounds=roundsForOutput(String(target),r.outputQty),actual=target-1;
  const plan=productionPlan(r,s.items,rounds,actual),next=apply(s,{type:'produce',recipe:r.id,rounds,actual},'production',at),event=next.events[0];
  assert.equal(plan.valid,true);assert.equal(plan.short,false);assert.equal(plan.cost,event.productionCost);
  for(const p of plan.parts)assert.equal(next.items.find(i=>i.id===p.item).stock,s.items.find(i=>i.id===p.item).stock-p.needed);
  assert.equal(next.items.find(i=>i.id===r.output).stock,s.items.find(i=>i.id===r.output).stock+plan.output);
  assert.equal(event.expense,0);
 }
});
test('shortage and invalid inputs are not presented as a valid production',()=>{
 const s=apply(empty(),{type:'seed'},'seed',at),r=s.recipes.find(r=>r.id==='grill');
 const p=productionPlan(r,s.items,20,400);assert.equal(p.short,true);assert.throws(()=>apply(s,{type:'produce',recipe:r.id,rounds:20,actual:400},'bad',at),/ไม่พอ/);
 for(const [rounds,actual] of [['',20],[0,20],[1,''],[1,0],[Infinity,20]])assert.equal(productionPlan(r,s.items,rounds,actual).valid,false);
 assert.equal(roundsForOutput('',r.outputQty),0);assert.equal(roundsForOutput('not-a-number',r.outputQty),0);
});

test('clearing actual yield keeps the planned ingredient requirements visible',()=>{
 const s=apply(empty(),{type:'seed'},'seed',at),r=s.recipes.find(r=>r.id==='grill');
 const plan=productionPlan(r,s.items,1.5,'');assert.equal(plan.valid,false);assert.equal(plan.parts[0].needed,30000);assert.equal(plan.cost,10500);
});
