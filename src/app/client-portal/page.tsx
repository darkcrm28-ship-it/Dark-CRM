import {websiteMember,websiteMatches} from "@/lib/website-account";
import {readListing} from "@/lib/website-catalog";
import {websiteDb} from "@/lib/website-db";
import { getPortalListings } from "@/lib/public-listings";
import { prisma } from "@/lib/db";
import { getSitePageRender } from "@/lib/public-site";
import { portalMemberId } from "@/lib/portal-member";
import { PublicSiteContent } from "@/components/public/PublicSiteContent";
import PublicHeader from "@/components/public/PublicHeader";
import Account from "./Account";

export const dynamic = "force-dynamic";
export default async function Page({ searchParams }: { searchParams: Promise<{search?:string}> }) {
  const site = await getSitePageRender("properties");
  const id = await portalMemberId();
  const db=websiteDb();
  const member = id && db ? await websiteMember(db,id) : id ? await prisma.portalMember.findUnique({ where:{id}, select:{email:true,savedSearches:true,favorites:true,alertsSince:true} }) : null;
  const requests = member && id && db ? (await db.prepare("SELECT reference, received_at FROM website_leads WHERE json_extract(payload_json,'$.memberId')=? ORDER BY received_at DESC LIMIT 30").bind(id).all<{reference:string;received_at:string}>()).results.map(row=>({code:row.reference,createdAt:new Date(row.received_at+"Z")})) : member && id ? await prisma.customer.findMany({
    where:{customData:{path:["portalMemberId"],equals:id}},
    select:{code:true,createdAt:true}, orderBy:{createdAt:"desc"}, take:30,
  }) : [];
  const [favorites, alerts] = member && id && db ? await Promise.all([
    db.prepare("SELECT public_json FROM public_listings WHERE source_version>0 AND crm_id IN(SELECT value FROM portal_choices WHERE member_id=? AND kind='favorite') ORDER BY published_at DESC").bind(id).all<{public_json:string}>().then(r=>r.results.map(readListing)),
    member.alertsSince ? websiteMatches(db,member.savedSearches,member.alertsSince) : [],
  ]) : member ? await getPortalListings(member.favorites, member.savedSearches, member.alertsSince) : [[], []];
  const summarize = (items: typeof favorites) => items.map(p => ({id:p.id,title:p.title || p.projectName || "DK-" + p.id.slice(0,6)}));
  const finishing= member && id && db ? (await db.prepare(`SELECT j.id,j.title,u.id AS update_id,u.stage,u.note,u.progress,u.created_at
    FROM finishing_jobs j LEFT JOIN finishing_updates u ON u.job_id=j.id WHERE j.member_id=?
    ORDER BY j.created_at DESC,j.id,u.created_at DESC,u.rowid DESC`).bind(id).all<{id:string;title:string;update_id:string|null;stage:string;progress:number;note:string;created_at:string}>()).results : [];
  const search = (await searchParams).search;
  return <PublicSiteContent value={site}><div className="public-portal-root darak-home"><PublicHeader />
    <Account favorites={summarize(favorites)} alerts={summarize(alerts)} alertsEnabled={!!member?.alertsSince} member={member} search={typeof search === "string" ? search.slice(0,800) : ""} requests={requests.map(row=>({code:row.code,date:row.createdAt.toISOString().slice(0,10)}))} />
    {member && <p className="portal-container">{site.locale==="en"?"Your account ID":"رقم حسابك"} <bdi>{id}</bdi></p>}
    {finishing.length>0 && <section className="portal-container"><h2>{site.locale==="en"?"Finishing progress":"متابعة التشطيبات"}</h2>
    {finishing.map((row,i)=><div key={row.update_id || row.id}>{finishing[i-1]?.id!==row.id && <h3>{row.title}</h3>}
      {row.update_id && <p><time>{row.created_at.slice(0,10)}</time> · {row.stage} · {row.progress}%<br/>{row.note}</p>}</div>)}</section>}
  </div></PublicSiteContent>;
}
