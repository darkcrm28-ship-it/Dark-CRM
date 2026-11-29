import {requireRole,ROLE} from "@/lib/auth";
import {NextResponse} from "next/server";
import {websiteDb} from "@/lib/website-db";
export async function PUT(request:Request){
  const session=await requireRole([ROLE.GENERAL_MANAGER]);if(session instanceof NextResponse)return session;
  const body=await request.json().catch(()=>null);
  if(typeof body?.enabled!=="boolean")return new Response(null,{status:400});
  const db=websiteDb();if(!db)return new Response(null,{status:503});
  await db.prepare("INSERT INTO site_settings(key,value_json) VALUES('brand_intro',?) ON CONFLICT(key) DO UPDATE SET value_json=excluded.value_json").bind(JSON.stringify(body.enabled)).run();
  return new Response(null,{status:204});
}
