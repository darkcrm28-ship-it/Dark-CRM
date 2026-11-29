"use client";
import {useEffect,useState,type FormEvent} from "react";
export default function FinishingEditor() {
  const [jobs,setJobs]=useState<{id:string;title:string}[]>([]),[notice,notify]=useState(""),[busy,setBusy]=useState(false);
  async function load(){const res=await fetch("/api/settings/finishing",{cache:"no-store"});if(!res.ok)throw Error("تعذّر تحميل المشروعات");setJobs(await res.json());}
  useEffect(()=>{load().catch(e=>notify(e.message));},[]);
  async function send(e:FormEvent<HTMLFormElement>,action:string){
    e.preventDefault();const form=e.currentTarget, data=Object.fromEntries(new FormData(form));setBusy(true);
    try{const res=await fetch("/api/settings/finishing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({...data,action,progress:Number(data.progress)})});
      if(!res.ok)throw Error((await res.json().catch(()=>null))?.error || "تعذّر حفظ البيانات");
      form.reset();await load();notify("تم الحفظ في حساب العميل");}catch(error){notify(error instanceof Error?error.message:"تعذّر الحفظ");}finally{setBusy(false);}
  }
  return <section className="card"><h2>متابعة تشطيبات العملاء</h2>
  <form onSubmit={e=>send(e,"create")}><label>رقم حساب العميل بعد تأكيد هويته <input type="text" name="memberId" required/></label> <label>اسم العمل <input name="title" maxLength={160} required/></label> <button disabled={busy}>إنشاء مشروع تشطيب</button></form>
  {jobs.length>0 && <form onSubmit={e=>send(e,"update")}><label>المشروع <select name="id">{jobs.map(j=><option key={j.id} value={j.id}>{j.title} · {j.id.slice(0,8)}</option>)}</select></label>
  <label>المرحلة <input name="stage" maxLength={120} required/></label><label>نسبة الإنجاز <input type="number" name="progress" min={0} max={100} required/></label>
  <label>تحديث للعميل <textarea name="note" maxLength={2000}/></label><button disabled={busy}>إضافة تحديث</button></form>}<p role="status">{notice}</p></section>;
}
