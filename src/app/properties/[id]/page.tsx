import {cookies} from "next/headers";
import {websiteDb} from "@/lib/website-db";
import {validMedia} from "@/lib/property-media";
import { getApprovedPublicListing } from "@/lib/public-listings";
import { notFound } from "next/navigation";
import PropertyDetails from "@/components/public/PropertyDetails";
import { PublicSiteContent } from "@/components/public/PublicSiteContent";
import { getSitePageRender } from "@/lib/public-site";

export async function generateMetadata({ params }: { params:Promise<{id:string}> }) {
  const {id} = await params;
  const site = await getSitePageRender("properties");
  const listing = await getApprovedPublicListing(id);
  if (!listing) return { robots:{index:false,follow:false} };
  const title = listing.title || listing.projectName || (site.locale === "en" ? "Property at DARAK" : "عقار لدى دارك");
  const url = "https://darak-eg.pages.dev/properties/" + encodeURIComponent(id);
  let images: string[] = [];
  if (listing.images) {
    try { const parsed = JSON.parse(listing.images); images = Array.isArray(parsed) ? parsed : [parsed]; }
    catch { images = [listing.images]; }
  }
  const cover = images.find(image=>typeof image === "string" && /^https:\/\//i.test(image));
  return { title, description:listing.description || undefined, manifest:"/property-portal.webmanifest",
    alternates:{canonical:url},openGraph:{title,url,description:listing.description || undefined,images:cover?[cover]:[],siteName:"DARAK"} };
}

export const dynamic = "force-dynamic";

export default async function PublicPropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const site = await getSitePageRender("properties");

  const property = await getApprovedPublicListing(id);
  if (!property) notFound();

  let images: string[] = [];
  if (property.images) {
    try {
      const parsed = JSON.parse(property.images);
      if (Array.isArray(parsed)) images = parsed.filter((image): image is string => typeof image === "string" && !!image);
      else if (typeof parsed === "string") images = [parsed];
    } catch {
      images = [property.images];
    }
  }

  const db=websiteDb();
  const row=db && await db.prepare("SELECT value_json FROM site_settings WHERE key=?").bind("media:"+id).first<{value_json:string}>();
  const media=row ? JSON.parse(row.value_json) : null;
  const history=((await cookies()).get("darak-recent")?.value || "").split(",").filter(value=>/^[a-zA-Z0-9-]{1,64}$/.test(value) && value!==id).slice(0,4);
  type Preview = {id:string;title:string|null};
  const preview="SELECT crm_id AS id, coalesce(json_extract(public_json,'$.title'),json_extract(public_json,'$.projectName')) AS title FROM public_listings WHERE source_version>0 ";
  const recent=db && history.length ? (await db.prepare(preview+"AND crm_id IN ("+history.map(()=>"?").join(",")+")").bind(...history).all<Preview>()).results.sort((a,b)=>history.indexOf(a.id)-history.indexOf(b.id)) : [];
  const similar=db ? (await db.prepare(preview+"AND crm_id<>? AND purpose=? AND (zone=? OR unit_type=?) ORDER BY (zone=?) DESC,published_at DESC LIMIT 3").bind(id,property.purpose,property.zone??null,property.unitType??null,property.zone??null).all<Preview>()).results : [];
  return <PublicSiteContent value={site}><PropertyDetails property={property} images={images} media={validMedia(media)?media:null} recent={recent} similar={similar} /></PublicSiteContent>;
}
