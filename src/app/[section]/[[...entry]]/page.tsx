import {isVisitorTool,visitorTools} from "@/lib/public-tools";
import PaymentEstimate from "@/components/public/PaymentEstimate";
import FinishingEstimate from "@/components/public/FinishingEstimate";
import SearchAssistant from "@/components/public/SearchAssistant";
import AreaMap from "@/components/public/AreaMap";
import {getPublicCatalogZones} from "@/lib/public-listings";
import {notFound} from "next/navigation";
import Link from "next/link";
import {websiteDb} from "@/lib/website-db";
import {articles} from "@/lib/editorial";
import {sections,isSection,validSlug} from "@/lib/editorial-sections";
import {getSitePageRender} from "@/lib/public-site";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import {PublicSiteContent} from "@/components/public/PublicSiteContent";

export const dynamic="force-dynamic";
export default async function EditorialPage({params}:{params:Promise<{section:string;entry?:string[]}>}) {
  const {section,entry}=await params;
  if(isVisitorTool(section) && !entry){
    const site=await getSitePageRender("properties"),en=site.locale==="en";
    const zones=section==="map-search"?await getPublicCatalogZones():[];
    return <PublicSiteContent value={site}><div className="public-portal-root darak-home"><PublicHeader/><main className="portal-container darak-property">
      <h1>{visitorTools[section][en?1:0]}</h1>
      {section==="calculators" && <><PaymentEstimate/><FinishingEstimate en={en}/></>}
      {section==="assistant" && <SearchAssistant en={en}/>}
      {section==="map-search" && <><AreaMap zones={zones} en={en}/><ul>{zones.map(zone=><li key={zone}><Link href={`/${site.locale}/properties?zone=${encodeURIComponent(zone)}`}>{zone}</Link></li>)}</ul></>}
    </main><PublicFooter/></div></PublicSiteContent>;
  }
  if(!isSection(section) || (entry && (entry.length!==1 || !validSlug(entry[0])))) notFound();
  const site=await getSitePageRender(section==="projects" || section==="developers" || section==="locations" ? "properties" : section==="finishing" ? "finishes" : ["news","blog"].includes(section) ? "news" : "home");
  const en=site.locale==="en";
  const title=sections[section][en?1:0];
  const db=websiteDb();
  const items=db ? await articles(db,section,site.locale,entry?.[0]) : [];
  const detail=entry && items[0];
  if(entry && !detail) notFound();
  return <PublicSiteContent value={site}><div className="public-portal-root darak-home"><PublicHeader/>
    <main className="portal-container darak-property">
      {detail ? <article><Link href={`/${site.locale}/${section}`}>{title}</Link><h1>{detail.title}</h1>
      {detail.summary && <p>{detail.summary}</p>}{detail.image && <img className="darak-property-photo" src={detail.image} alt={detail.title}/>}
      <div className="darak-article-body">{detail.body}</div>
      {section==="finishing" && <Link href="/contact?service=finishing">{en?"Request a consultation":"اطلب استشارة تشطيب"}</Link>}</article> :
      <><h1>{title}</h1>{items.length ? items.map(item=><article key={item.slug}><h2><Link href={`/${site.locale}/${section}/${item.slug}`}>{item.title}</Link></h2><p>{item.summary}</p></article>) :
      <p>{en?"No entries have been published yet.":"لم تُنشر مواد في هذا القسم بعد."}</p>}</>}
    </main><PublicFooter/></div></PublicSiteContent>;
}
