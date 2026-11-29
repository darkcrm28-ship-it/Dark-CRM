import {prisma} from "@/lib/db";
import {NextRequest,NextResponse} from "next/server";
import {requireRole,ROLE} from "@/lib/auth";
import {websiteDb} from "@/lib/website-db";
import {isSection,validSlug,type Article} from "@/lib/editorial-sections";
import {saveArticle,validArticle} from "@/lib/editorial";
async function access() {
  const session=await requireRole([ROLE.GENERAL_MANAGER]);
  if(session instanceof NextResponse) return session;
  return websiteDb() ?? NextResponse.json({error:"قاعدة الموقع غير متصلة"},{status:503});
}
export async function GET() {
  const db=await access();if(db instanceof NextResponse)return db;
  const {results}=await db.prepare("SELECT slug,locale,published_at,content_json FROM site_articles ORDER BY slug,locale").all<{slug:string;locale:string;published_at:string|null;content_json:string}>();
  return NextResponse.json(results.map(r=>({...JSON.parse(r.content_json),section:r.slug.split("/")[0],slug:r.slug.split("/")[1],locale:r.locale,publish:!!r.published_at})),{headers:{"Cache-Control":"private,no-store"}});
}
export async function PUT(req:NextRequest) {
  const db=await access();if(db instanceof NextResponse)return db;
  const d=await req.json().catch(()=>null);
  if(!d || !isSection(d.section) || typeof d.slug!=="string" || !validSlug(d.slug) || !["en","ar"].includes(d.locale) || !Number.isSafeInteger(d.revision) || d.revision<0 || typeof d.publish!=="boolean" || !validArticle(d))return NextResponse.json({error:"راجع الرابط والعنوان والمحتوى والصورة"},{status:400});
  const item:Article={title:d.title.trim(),summary:d.summary.trim(),body:d.body.trim(),image:d.image,revision:d.revision};
  if(d.section==="projects"){
    if(typeof d.projectId!=="string" || d.slug!==d.projectId || !await prisma.project.findUnique({where:{id:d.projectId},select:{id:true}}))
      return NextResponse.json({error:"اختر مشروعًا مسجلًا في نظام الإدارة"},{status:400});
    item.projectId=d.projectId;
  }
  const ok=await saveArticle(db,d.section+"/"+d.slug,d.locale,item,d.publish);
  return NextResponse.json(ok?{ok:true}:{error:"توجد نسخة أحدث. أعد تحميل القائمة."},{status:ok?200:409});
}
