import type { WebsiteDatabase } from "./website-db";
import type { Article,Section } from "./editorial-sections";

export async function articles(db:WebsiteDatabase,section:Section,locale:string,slug?:string) {
  if(section==="projects"){
    const {results}=await db.prepare("SELECT slug,public_json FROM public_projects WHERE json_type(public_json,?)='object'"+(slug?" AND slug=?":"")+" ORDER BY slug")
      .bind("$."+locale,...(slug?[slug]:[])).all<{slug:string;public_json:string}>();
    return results.map(row=>({slug:row.slug,...JSON.parse(row.public_json)[locale] as Article}));
  }
  const prefix=section+"/";
  const query=slug ? "slug=?" : "substr(slug,1,?)=?";
  const args=slug ? [prefix+slug] : [prefix.length,prefix];
  const {results}=await db.prepare("SELECT slug,content_json FROM site_articles WHERE locale=? AND published_at IS NOT NULL AND "+query+" ORDER BY published_at DESC,slug").bind(locale,...args).all<{slug:string;content_json:string}>();
  return results.map(row=>({slug:row.slug.slice(prefix.length),...JSON.parse(row.content_json) as Article}));
}
export function validArticle(data:Record<string,unknown>) {
  const limits={title:150,summary:500,body:20000,image:900};
  for(const [key,limit] of Object.entries(limits)) if(typeof data[key]!=="string" || (data[key] as string).length>limit) return false;
  if(!(data.title as string).trim() || !(data.body as string).trim()) return false;
  const image=data.image as string;
  if (!image) return true;
  try {const url=new URL(image);return url.protocol==="https:" && url.hostname==="ik.imagekit.io" && !url.username && !url.password;} catch{return false;}
}
export async function saveArticle(db:WebsiteDatabase,key:string,locale:string,article:Article,publish:boolean) {
  const editToken=crypto.randomUUID();
  const next=JSON.stringify({...article,editToken,revision:article.revision+1});
  const stmt=db.prepare(`INSERT INTO site_articles(slug,locale,published_at,content_json)
    SELECT ?,?,CASE WHEN ?=1 THEN CURRENT_TIMESTAMP END,? WHERE ?=0 OR EXISTS(SELECT 1 FROM site_articles WHERE slug=? AND locale=?)
    ON CONFLICT(slug,locale) DO UPDATE SET published_at=excluded.published_at,content_json=excluded.content_json
    WHERE json_extract(site_articles.content_json,'$.revision')=?`).bind(key,locale,+publish,next,article.revision,key,locale,article.revision);
  if(key.startsWith("projects/") && article.projectId){
    const check="EXISTS(SELECT 1 FROM site_articles WHERE slug=? AND locale=? AND json_extract(content_json,'$.editToken')=?)";
    const slug=key.slice("projects/".length),args=[key,locale,editToken];
    const projection=publish ? db.prepare("INSERT INTO public_projects(crm_id,slug,public_json,source_version) SELECT ?,?,json_object(?,json(?)),1 WHERE "+check+" ON CONFLICT(crm_id) DO UPDATE SET public_json=json_set(public_projects.public_json,?,json(?)),source_version=source_version+1")
      .bind(article.projectId,slug,locale,next,...args,"$."+locale,next)
      : db.prepare("UPDATE public_projects SET public_json=json_remove(public_json,?),source_version=source_version+1 WHERE crm_id=? AND "+check).bind("$."+locale,article.projectId,...args);
    const [saved]=await db.batch([stmt,projection]) as [{meta:{changes:number}}];return !!saved.meta.changes;
  }
  return !!(await stmt.run()).meta.changes;
}
