import BrandIntro from "@/components/public/BrandIntro";
import {websiteDb} from "@/lib/website-db";
import PublicPortalClient from "@/components/public/PublicPortalClient";
import { PublicSiteContent } from "@/components/public/PublicSiteContent";
import { getPublicSiteContent, getSitePageMetadata, getSitePageRender } from "@/lib/public-site";
import { getApprovedPublicListings } from "@/lib/public-listings";
import SiteUnavailable from "./not-found";

export const dynamic = "force-dynamic";

export function generateMetadata() {
  return getSitePageMetadata("home");
}

export default async function Page() {
  const settings = await getPublicSiteContent();
  if (!settings.home.enabled) return <SiteUnavailable />;
  const site = await getSitePageRender("home", settings);
  const featuredProperties = site.visibility.properties ? await getApprovedPublicListings(3) : [];
  const db=websiteDb();
  const intro=db && await db.prepare("SELECT value_json FROM site_settings WHERE key='brand_intro'").first<{value_json:string}>();
  return <PublicSiteContent value={site}>{intro?.value_json!=="false" && <BrandIntro en={site.locale==="en"}/>}<PublicPortalClient featuredProperties={featuredProperties} /></PublicSiteContent>;
}
