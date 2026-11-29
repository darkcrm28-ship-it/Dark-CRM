import {NextRequest,NextResponse} from "next/server";
import {requireRole,ROLE} from "@/lib/auth";
import {websiteDb} from "@/lib/website-db";
import {validMedia} from "@/lib/property-media";
async function access(){
 const session=await requireRole([ROLE.GENERAL_MANAGER]);return session instanceof NextResponse?session:websiteDb()??new NextResponse(null,{status:503});
}
export async function GET(){
 const db=await access();if(db instanceof NextResponse)return db;
 const {results}=await db.prepare(`SELECT l.crm_id AS id,json_extract(l.public_json,'$.title') AS title,
 s.value_json FROM public_listings l LEFT JOIN site_settings s ON s.key='media:'||l.crm_id WHERE l.source_version>0 ORDER BY l.published_at DESC`).all();
 return NextResponse.json(results,{headers:{"Cache-Control":"private,no-store"}});
}
export async function PUT(req:NextRequest){
 const db=await access();if(db instanceof NextResponse)return db;
 const d=await req.json().catch(()=>null);
 if(!d || typeof d.id!=="string" || !validMedia(d.media) || !Number.isSafeInteger(d.revision) || d.revision<0)return new Response(null,{status:400});
 const key="media:"+d.id;
 const stored=await db.prepare(`INSERT INTO site_settings(key,value_json) SELECT ?,? WHERE EXISTS(SELECT 1 FROM public_listings WHERE crm_id=? AND source_version>0)
 AND (?=0 OR EXISTS(SELECT 1 FROM site_settings WHERE key=?))
 ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json WHERE json_extract(site_settings.value_json,'$.revision')=?`)
 .bind(key,JSON.stringify({video:d.media.video,tour:d.media.tour,floorPlan:d.media.floorPlan,schedule:d.media.schedule,revision:d.revision+1}),d.id,d.revision,key,d.revision).run();
 return new Response(null,{status:stored.meta.changes?204:409});
}
