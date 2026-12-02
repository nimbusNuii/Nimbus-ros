// Explicitly targets the loopback development database and local mock identity only.
import assert from 'node:assert/strict';
const base='http://127.0.0.1:5173';
const headers={cookie:'__sites_local_auth=1',origin:base};
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
const form=new FormData();form.set('file',new File([png],'TEST-receipt.png',{type:'image/png'}));
const uploaded=await fetch(base+'/api/bills',{method:'POST',headers,body:form});
assert.equal(uploaded.status,200,await uploaded.clone().text());const bill=await uploaded.json();
const file=await fetch(base+'/api/bills/'+bill.id,{headers});assert.equal(file.status,200);assert.equal(file.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await file.arrayBuffer()),png);
assert.equal((await fetch(base+'/api/bills/'+bill.id)).status,401);
const bad=new FormData();bad.set('file',new File(['<script>bad</script>'],'bad.png',{type:'image/png'}));
assert.equal((await fetch(base+'/api/bills',{method:'POST',headers,body:bad})).status,400);
assert.equal((await fetch(base+'/api/bills',{method:'POST',headers:{...headers,origin:'https://other.example'},body:form})).status,403);
const current=await (await fetch(base+'/api/store',{headers})).json();
const command={type:'expense',note:'TEST-บิล API ในฐานทดสอบ',amount:12.34,date:'2026-11-15',category:'ค่าไฟ',bill};
const saved=await fetch(base+'/api/store',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({revision:current.revision,id:crypto.randomUUID(),command})});
assert.equal(saved.status,200,await saved.clone().text());const next=await saved.json();assert.equal(next.state.events[0].bill.id,bill.id);assert.equal(next.state.events[0].at,'2026-11-15T05:00:00.000Z');
console.log('PASS: local bill upload/read, auth rejection, signature validation, cross-origin rejection, linked dated expense');
