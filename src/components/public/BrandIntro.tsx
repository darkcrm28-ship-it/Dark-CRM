"use client";
import {useEffect,useState} from "react";
import styles from "./BrandIntro.module.css";
export default function BrandIntro({en}:{en:boolean}) {
  const [active,setActive]=useState(false);
  useEffect(()=>{
    const connection=(navigator as Navigator & {connection?:{saveData?:boolean}}).connection;
    try {
      if (sessionStorage.getItem("darak-intro-seen") || connection?.saveData ||
          !matchMedia("(prefers-reduced-motion: no-preference) and (min-width: 720px)").matches) return;
      sessionStorage.setItem("darak-intro-seen","1");setActive(true);
    }catch{return;}
    const timer=setTimeout(()=>setActive(false),2300);
    const stop=(event:KeyboardEvent)=>{if(event.key==="Escape" || event.key==="Tab")setActive(false);};
    window.addEventListener("keydown",stop);
    return ()=>{clearTimeout(timer);window.removeEventListener("keydown",stop);};
  },[]);
  if(!active)return null;
  return <div className={styles.intro}><div className={styles.scene} aria-hidden="true">
    <div className={styles.building}>{[0,1,2].map(n=><div key={n} className={styles.floor} style={{bottom:28*n,animationDelay:(n*140)+"ms"}}><i/><i/><i/></div>)}</div>
    <div className={styles.brand}>{[0,1,2].map(n=><span key={n} style={{clipPath:`inset(0 ${(2-n)*33}% 0 ${n*33}%)`,animationDelay:(1050+n*100)+"ms"}}/>)}</div>
    </div><button type="button" onClick={()=>setActive(false)}>{en?"Skip intro":"تخطي المقدمة"}</button></div>;
}
