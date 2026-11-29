import {NextRequest,NextResponse} from "next/server";
import {requireRole,ROLE} from "@/lib/auth";
import {websiteDb} from "@/lib/website-db";
async function access() {
  const user=await requireRole([ROLE.GENERAL_MANAGER]);
  return user instanceof NextResponse ? user : websiteDb() ?? NextResponse.json({error:"D1 غير متصلة"},{status:503});
}
export async function GET() {
  const db=await access();if(db instanceof NextResponse)return db;
  const {results}=await db.prepare("SELECT id,title FROM finishing_jobs ORDER BY created_at DESC,id").all();
  return NextResponse.json(results,{headers:{"Cache-Control":"no-store"}});
}
export async function POST(request:NextRequest) {
  const db=await access();if(db instanceof NextResponse)return db;
  const data=await request.json().catch(()=>null);
  if(!data)return new Response(null,{status:400});
  if(data.action==="create"){
    if(typeof data.memberId!=="string" || data.memberId.length>64 || typeof data.title!=="string" || !data.title.trim() || data.title.length>160)return new Response(null,{status:400});
    const member=await db.prepare("SELECT id FROM portal_members WHERE id=?").bind(data.memberId.trim()).first<{id:string}>();
    if(!member)return NextResponse.json({error:"رقم الحساب غير مسجّل"},{status:404});
    const id=crypto.randomUUID();
    await db.prepare("INSERT INTO finishing_jobs(id,member_id,title) VALUES(?,?,?)").bind(id,member.id,data.title.trim()).run();
    return NextResponse.json({id});
  }
  if(data.action!=="update" || typeof data.id!=="string" || data.id.length>64 || typeof data.stage!=="string" || !data.stage.trim() || data.stage.length>120 || typeof data.note!=="string" || data.note.length>2000 || !Number.isInteger(data.progress) || data.progress<0 || data.progress>100)return new Response(null,{status:400});
  const result=await db.prepare("INSERT INTO finishing_updates(id,job_id,stage,note,progress) SELECT ?,id,?,?,? FROM finishing_jobs WHERE id=?")
    .bind(crypto.randomUUID(),data.stage.trim(),data.note.trim(),data.progress,data.id).run();
  return new Response(null,{status:result.meta.changes?204:404});
}
