'use client';
import {useEffect,useState,useRef} from 'react';
import {Image as ImageIcon} from 'lucide-react';
import {requestJson} from './ui-utils';
export function useMenuPhotos(shop:string,enabled:boolean){
 const [data,setData]=useState<{shop:string;photos:Record<string,string>}>({shop:'',photos:{}}),[error,setError]=useState(''),[revision,setRevision]=useState(0);
 useEffect(()=>{if(!enabled)return;let active=true;setError('');requestJson<{photos:Record<string,string>}>('/api/menu-images?shop='+encodeURIComponent(shop)).then(r=>{if(active)setData({shop,photos:r.photos})}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[shop,enabled,revision]);
 return {photos:data.shop===shop?data.photos:{},error,refresh:()=>setRevision(n=>n+1),uploaded:(id:string,version:string)=>setData(d=>({shop,photos:{...(d.shop===shop?d.photos:{}),[id]:version}}))};
}
export function MenuPhoto({shop,id,version,small=false}:{shop:string;id:string;version?:string;small?:boolean}){
 const [failed,setFailed]=useState('');const src=version?'/api/menu-images/'+encodeURIComponent(id)+'?shop='+encodeURIComponent(shop)+'&v='+encodeURIComponent(version):'';
 return <span className={'menu-photo'+(small?' menu-photo-small':'')}>{src&&failed!==src?<img src={src} alt="" loading="lazy" onError={()=>setFailed(src)}/>:<ImageIcon size={small?18:24} aria-label="ยังไม่มีรูปสินค้า"/>}</span>;
}
export function MenuPhotoManager({shop,menus,uploaded}:{shop:string;menus:{id:string;name:string}[];uploaded:(id:string,version:string)=>void}){
 const [menu,setMenu]=useState(''),[file,setFile]=useState<File|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');const lock=useRef(false),input=useRef<HTMLInputElement>(null);
 async function save(){if(lock.current)return;setError('');setMessage('');if(!menu||!file){setError('เลือกรายการขายและไฟล์รูปก่อน');return}if(file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type)){setError('เลือก JPG PNG หรือ WebP ขนาดไม่เกิน 5 MB');return}lock.current=true;setBusy(true);try{const form=new FormData();form.set('menu',menu);form.set('file',file);const r=await requestJson<{id:string;version:string}>('/api/menu-images?shop='+encodeURIComponent(shop),{method:'POST',body:form});uploaded(r.id,r.version);setMessage('บันทึกรูปแล้ว รูปเดิมถูกแทนที่');setFile(null);if(input.current)input.current.value=''}catch(e){setError((e as Error).message)}finally{lock.current=false;setBusy(false)}}
 return <details className="menu-photo-manager"><summary><ImageIcon size={16}/>จัดการรูปสินค้า</summary><div className="photo-fields"><label>รายการขาย / ชุดขาย<select disabled={busy} value={menu} onChange={e=>{setMenu(e.target.value);setMessage('');setError('')}}><option value="">เลือกรายการขาย</option>{menus.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label><label>รูป JPG PNG หรือ WebP · ไม่เกิน 5 MB<input ref={input} disabled={busy} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{setFile(e.target.files?.[0]||null);setError('');setMessage('')}}/></label><button type="button" className="secondary" disabled={busy||!menu||!file} onClick={save}>{busy?'กำลังอัปโหลด…':'บันทึกรูป'}</button></div>{error&&<p className="field-error" role="alert">{error}</p>}{message&&<p className="photo-success" role="status">{message}</p>}</details>;
}

export function CreationPhotoPicker({file,onChange}:{file:File|null;onChange:(file:File|null)=>void}){
 const [preview,setPreview]=useState('');const input=useRef<HTMLInputElement>(null);
 useEffect(()=>{if(!file){setPreview('');return}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url)},[file]);
 const invalid=file&&(file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type));
 return <div className="creation-photo"><label>รูปสินค้า (ไม่บังคับ)<input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>onChange(e.target.files?.[0]||null)}/><small>JPG PNG หรือ WebP ไม่เกิน 5 MB · บันทึกพร้อมข้อมูลสินค้า</small></label>{invalid?<p className="field-error" role="alert">เลือกรูป JPG PNG หรือ WebP ขนาดไม่เกิน 5 MB</p>:preview&&<img className="creation-photo-preview" src={preview} alt="ตัวอย่างรูปสินค้าที่เลือก"/>}{file&&<button type="button" className="text-button" onClick={()=>{onChange(null);if(input.current)input.current.value=''}}>ไม่ใช้รูปนี้</button>}</div>;
}
