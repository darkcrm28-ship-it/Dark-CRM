"use client";

import type {PropertyMedia} from "@/lib/property-media";
import { useEffect,useState } from "react";
import type { PublicListingDto } from "@/lib/public-listings";
import PublicHeader from "./PublicHeader";
import PublicFooter from "./PublicFooter";
import ViewingRequest from "./ViewingRequest";
import { SiteLink, usePublicSite } from "./PublicSiteContent";

export default function PropertyDetails({ property, images,media,recent,similar }: { property: PublicListingDto; images: string[];media:PropertyMedia|null; recent:{id:string;title:string|null}[]; similar:{id:string;title:string|null}[] }) {
  const en = usePublicSite().locale === "en";
  useEffect(()=>{
    const value=document.cookie.split("; ").find(c=>c.startsWith("darak-recent="))?.slice("darak-recent=".length) || "";
    const ids=[property.id,...value.split(",").filter(id=>id!==property.id && /^[a-zA-Z0-9-]{1,64}$/.test(id))].slice(0,5);
    document.cookie="darak-recent="+ids.join(",")+"; Path=/; Max-Age=2592000; SameSite=Lax";
  },[property.id]);
  const [photo, setPhoto] = useState(0);
  const [shareStatus, setShareStatus] = useState("");
  const title = property.title || property.projectName || (en ? "Property" : "وحدة عقارية");
  const specs = [
    [en ? "Handover month" : "شهر الاستلام", property.deliveryMonth],
    [en ? "Area" : "المساحة", property.size == null ? null : property.size + (en ? " m²" : " م²")],
    [en ? "Bedrooms" : "غرف النوم", property.bedrooms], [en ? "Bathrooms" : "الحمامات", property.bathrooms],
    [en ? "Finishing" : "التشطيب", property.finishing], [en ? "Type" : "النوع", property.unitType],
  ];
  return <div className="public-portal-root darak-home">
    <PublicHeader />
    <main className="portal-container darak-property">
      <SiteLink href="/properties">{en ? "Property catalog" : "الكتالوج العقاري"}</SiteLink>
      <h1>{title}</h1><p>{property.zone} · DK-{property.id.slice(0,6).toUpperCase()}</p>
      <button type="button" className="darak-save" onClick={async () => {
        const url = window.location.href;
        try {
          if (navigator.share) await navigator.share({ title, url });
          else { await navigator.clipboard.writeText(url); setShareStatus(en ? "Link copied" : "تم نسخ الرابط"); }
        } catch (error) {
          if (!(error instanceof DOMException && error.name === "AbortError")) setShareStatus(url);
        }
      }}>{en ? "Share listing" : "مشاركة الإعلان"}</button>
      <button type="button" className="darak-save" onClick={async () => {
        try {
          const response = await fetch("/api/public/portal",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"favorite",propertyId:property.id})});
          setShareStatus(response.ok ? (en ? "Saved to your favorites" : "تم الحفظ في المفضلة") : response.status === 401 ? (en ? "Sign in through My account to save favorites." : "ادخل من حسابي لحفظ المفضلة.") : (en ? "Could not save property." : "تعذّر حفظ الوحدة."));
        } catch { setShareStatus(en ? "Check your connection." : "راجع اتصال الإنترنت."); }
      }}>{en ? "Save to favorites" : "حفظ في المفضلة"}</button>
      <details className="darak-share-links"><summary>{en ? "Share on social media" : "مشاركة على السوشيال"}</summary>
        {Object.entries({Facebook:"https://www.facebook.com/sharer/sharer.php?u=",LinkedIn:"https://www.linkedin.com/sharing/share-offsite/?url=",WhatsApp:"https://wa.me/?text="}).map(([name,base])=>
          <a key={name} rel="noopener noreferrer" target="_blank" href={base+encodeURIComponent("https://darak-eg.pages.dev/properties/"+property.id)}>{name}</a>)}
      </details>
      <span role="status">{shareStatus}</span>
      {images.length > 0 && <figure>
        <div className="darak-watermarked"><img draggable={false} className="darak-property-photo" src={images[photo]} alt={title + " " + (photo + 1)} /><span aria-hidden="true">DARAK</span></div>
        {images.length > 1 && <figcaption>{images.map((_, i) => <button key={i} aria-pressed={photo === i} aria-label={(en ? "Photo " : "صورة ") + (i + 1)} onClick={() => setPhoto(i)}>{i+1}</button>)}</figcaption>}
      </figure>}
      <strong>{property.purpose === "RENT" ? (en ? "Monthly rent" : "الإيجار الشهري") : (en ? "Total price" : "السعر الإجمالي")} · {property.price ? property.price.toLocaleString(en ? "en-EG" : "ar-EG") + (en ? " EGP" : " ج.م") : en ? "On request" : "عند الطلب"}</strong>
      <dl>{specs.filter(([,value]) => value != null).map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      {property.description && <p>{property.description}</p>}
      {media?.floorPlan && <p><a href={media.floorPlan} target="_blank" rel="noopener noreferrer">{en?"Open the floor plan":"عرض المخطط"}</a></p>}
      {media?.video && <video controls preload="none" style={{width:"100%"}} src={media.video}/>}
      {media?.tour && <p><a href={media.tour} target="_blank" rel="noopener noreferrer">{en?"Start the 360° tour":"افتح الجولة الافتراضية ٣٦٠°"}</a></p>}
      {media?.schedule && <section><h2>{en?"Payment plan":"خطة السداد"}</h2><p style={{whiteSpace:"pre-line"}}>{media.schedule}</p></section>}
      <ViewingRequest id={property.id} />
      {[{title:en?"Similar homes":"عقارات مشابهة",rows:similar},{title:en?"Recently viewed":"شاهدتها مؤخرًا",rows:recent}].map(group=>group.rows.length>0 && <section key={group.title}><h2>{group.title}</h2><ul>{group.rows.map(row=><li key={row.id}><SiteLink href={"/properties/"+row.id}>{row.title || "DK-"+row.id.slice(0,6).toUpperCase()}</SiteLink></li>)}</ul></section>)}
    </main>
    <PublicFooter />
  </div>;
}
