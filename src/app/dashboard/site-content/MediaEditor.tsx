"use client";
import {useEffect,useState} from "react";
import type {PropertyMedia} from "@/lib/property-media";
const blank={floorPlan:"",video:"",tour:"",schedule:"",revision:0};
type Row={id:string;title:string|null;value_json:string|null};
export default function MediaEditor(){
 const [rows,setRows]=useState<Row[]>([]),[id,select]=useState(""),[media,setMedia]=useState(blank),[message,notify]=useState("");
 async function load(){const r=await fetch("/api/settings/property-media",{cache:"no-store"});if(!r.ok)throw Error();setRows(await r.json());}
 useEffect(()=>{load().catch(()=>notify("تعذّر تحميل مواد العقارات"));},[]);
 const fields:Record<keyof PropertyMedia,string>={floorPlan:"رابط المخطط من ImageKit",video:"رابط الفيديو من ImageKit",tour:"رابط جولة Matterport",schedule:"خطة السداد المعتمدة للنشر"};
 return <section className="card"><h2>مواد الإعلان المعتمدة للنشر</h2><label>العقار <select value={id} onChange={e=>{select(e.target.value);const row=rows.find(r=>r.id===e.target.value);setMedia(row?.value_json?JSON.parse(row.value_json):blank);}}>
 <option value="">اختر إعلانًا منشورًا</option>{rows.map(r=><option key={r.id} value={r.id}>{r.title || r.id}</option>)}</select></label>
 {id && <form onSubmit={async e=>{e.preventDefault();try{const res=await fetch("/api/settings/property-media",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({id,media,revision:media.revision})});
 if(!res.ok)throw Error();await load();setMedia({...media,revision:media.revision+1});notify("تم تحديث مواد الإعلان");}catch{notify("تعذّر الحفظ. راجع الروابط وحدّث القائمة.");}}}>
 {(Object.keys(fields) as (keyof PropertyMedia)[]).map(key=><label key={key}>{fields[key]}{key==="schedule"?<textarea maxLength={4000} value={media[key]} onChange={e=>setMedia({...media,[key]:e.target.value})}/>:<input type="url" maxLength={1000} value={media[key]} onChange={e=>setMedia({...media,[key]:e.target.value})}/>}</label>)}<button>نشر مواد الإعلان</button></form>}<p role="status">{message}</p></section>;
}
