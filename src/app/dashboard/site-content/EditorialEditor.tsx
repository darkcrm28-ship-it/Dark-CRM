"use client";
import {useEffect,useState,type FormEvent} from "react";
import {sections,type Section,type Article} from "@/lib/editorial-sections";
type Item=Article & {section:Section;slug:string;locale:string;publish:boolean};
const empty:Item={section:"projects",slug:"",locale:"ar",title:"",summary:"",body:"",image:"",publish:false,revision:0};
export default function EditorialEditor(){
  const [projects,setProjects]=useState<{id:string;name:string}[]>([]);
  const [items,setItems]=useState<Item[]>([]),[item,setItem]=useState<Item>(empty);
  const [message,setMessage]=useState(""),[busy,setBusy]=useState(false);
  async function refresh(){
    const res=await fetch("/api/settings/editorial",{cache:"no-store"});
    if(!res.ok) throw new Error("تعذّر تحميل مواد الموقع");
    const rows:Item[]=await res.json();setItems(rows);return rows;
  }
  useEffect(()=>{fetch("/api/projects").then(async res=>{if(res.ok)setProjects(await res.json());}).catch(()=>setMessage("تعذّر تحميل مشروعات الإدارة"));},[]);
  useEffect(()=>{refresh().catch(e=>setMessage(e.message));},[]);
  async function save(e:FormEvent) {
    e.preventDefault();setBusy(true);setMessage("");
    try{
      const res=await fetch("/api/settings/editorial",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify(item)});
      if(!res.ok)throw new Error((await res.json()).error);
      const rows=await refresh();setItem(rows.find(r=>r.section===item.section && r.slug===item.slug && r.locale===item.locale) || empty);
      setMessage(item.publish?"تم النشر":"تم حفظ المسودة");
    }catch(error){setMessage(error instanceof Error ? error.message : "تعذّر الحفظ");}finally{setBusy(false);}
  }
  async function intro(enabled:boolean){
    try{const res=await fetch("/api/settings/brand-intro",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({enabled})});
      if(!res.ok)throw Error();setMessage(enabled?"تم تشغيل المقدمة":"تم إيقاف المقدمة");}catch{setMessage("تعذّر حفظ إعداد المقدمة");}
  }
  return <section className="card"><h2>مقدمة الشعار</h2><button onClick={()=>intro(true)}>تشغيل المقدمة التكيفية</button> <button onClick={()=>intro(false)}>إيقاف المقدمة</button><h2>محتوى أقسام الموقع</h2>
    <label>المادة <select value={item.revision?[item.section,item.slug,item.locale].join("/"):""} onChange={e=>setItem(items.find(r=>[r.section,r.slug,r.locale].join("/")===e.target.value)||empty)}>
      <option value="">مادة جديدة</option>{items.map(r=>{const id=[r.section,r.slug,r.locale].join("/");return <option key={id} value={id}>{r.title} · {r.locale} · {r.publish?"منشورة":"مسودة"}</option>;})}</select></label>
    <form onSubmit={save}><fieldset disabled={busy}><label>القسم <select disabled={!!item.revision} value={item.section} onChange={e=>setItem({...item,section:e.target.value as Section})}>
      {Object.entries(sections).map(([k,v])=><option value={k} key={k}>{v[0]}</option>)}</select></label>
    {item.section==="projects" && <label>المشروع المسجّل <select required disabled={!!item.revision} value={item.projectId || ""} onChange={e=>setItem({...item,projectId:e.target.value,slug:e.target.value})}><option value="">اختر مشروعًا</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
    <label>رابط المادة <input required disabled={!!item.revision || item.section==="projects"} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} value={item.slug} dir="ltr" onChange={e=>setItem({...item,slug:e.target.value})}/></label>
    <label>اللغة <select disabled={!!item.revision} value={item.locale} onChange={e=>setItem({...item,locale:e.target.value})}><option value="ar">العربية</option><option value="en">English</option></select></label>
    <label>العنوان <input required maxLength={150} value={item.title} onChange={e=>setItem({...item,title:e.target.value})}/></label>
    <label>ملخص <textarea maxLength={500} value={item.summary} onChange={e=>setItem({...item,summary:e.target.value})}/></label>
    <label>المحتوى <textarea required rows={9} maxLength={20000} value={item.body} onChange={e=>setItem({...item,body:e.target.value})}/></label>
    <label>رابط صورة ImageKit <input type="url" value={item.image} onChange={e=>setItem({...item,image:e.target.value})}/></label>
    <label><input type="checkbox" checked={item.publish} onChange={e=>setItem({...item,publish:e.target.checked})}/> إظهار المادة للزوار</label>
    <button className="btn btn-primary" disabled={busy}>حفظ المادة</button></fieldset></form>
    <p role="status">{message}</p>{item.publish && !!item.revision && <a href={`/${item.locale}/${item.section}/${item.slug}`}>فتح الصفحة المنشورة</a>}
  </section>;
}
