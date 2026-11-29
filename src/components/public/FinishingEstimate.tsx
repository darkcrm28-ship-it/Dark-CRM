"use client";
import {useState} from "react";
export default function FinishingEstimate({en}:{en:boolean}){
 const [area,setArea]=useState(""),[rate,setRate]=useState(""),[extra,setExtra]=useState("0");
 const amount=Number(area)*Number(rate)*(1+Number(extra)/100);
 return <section className="darak-estimate portal-container"><h2>{en?"Finishing estimate":"تقدير تكلفة التشطيب"}</h2><div className="estimate-fields">
 <label>{en?"Area (m²)":"المساحة بالمتر المربع"}<input type="number" min="1" value={area} onChange={e=>setArea(e.target.value)}/></label>
 <label>{en?"Quoted cost per m² (EGP)":"السعر المعروض للمتر بالجنيه"}<input type="number" min="1" value={rate} onChange={e=>setRate(e.target.value)}/></label>
 <label>{en?"Contingency (%)":"احتياطي التكاليف ٪"}<input type="number" min="0" max="100" value={extra} onChange={e=>setExtra(e.target.value)}/></label>
 </div><output aria-live="polite">{Number(area)>0 && Number(rate)>0 && Number(extra)>=0 && Number(extra)<=100 && Number.isFinite(amount)?new Intl.NumberFormat(en?"en-EG":"ar-EG",{style:"currency",currency:"EGP"}).format(amount):en?"Enter the area and your quoted rate.":"أدخل المساحة وسعر المتر من عرض التشطيب."}</output></section>;
}
