import type {WebsiteDatabase} from "./website-db";
import {hashPassword,verifyPassword} from "./auth-server";
import {websiteFilters,readListing} from "./website-catalog";
import type {PublicListingDto} from "./public-listings";
const dummyHash="$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";
export async function authenticateWebsite(db:WebsiteDatabase,email:string,password:string,ip:string,register:boolean){
  const now=Date.now(),cutoff=now-600000;
  const attempts=await db.batch([
    db.prepare("DELETE FROM portal_attempts WHERE time<?").bind(cutoff),
    db.prepare("INSERT INTO portal_attempts(email,ip,time) SELECT ?,?,? WHERE (SELECT count(*) FROM portal_attempts WHERE email=? OR ip=?)<20").bind(email,ip,now,email,ip)
  ]) as {meta:{changes:number}}[];
  if(!attempts[1].meta.changes)return {status:429,id:undefined};
  const existing=await db.prepare("SELECT id,password_hash FROM portal_members WHERE email=?").bind(email).first<{id:string;password_hash:string}>();
  if(register && !existing){
    const id=crypto.randomUUID();
    const insert=await db.prepare("INSERT INTO portal_members(id,email,password_hash) VALUES(?,?,?) ON CONFLICT(email) DO NOTHING").bind(id,email,await hashPassword(password)).run();
    if(insert.meta.changes)return {status:200,id};
  }else if(await verifyPassword(password,existing?.password_hash || dummyHash) && existing && !register)return {status:200,id:existing.id};
  return {status:401,id:undefined};
}
export async function changeChoice(db:WebsiteDatabase,id:string,kind:"favorite"|"search",value:string,add:boolean){
  if(!await db.prepare("SELECT id FROM portal_members WHERE id=?").bind(id).first())return 401;
  if(!add){await db.prepare("DELETE FROM portal_choices WHERE member_id=? AND kind=? AND value=?").bind(id,kind,value).run();return 200;}
  const allowed=kind==="favorite"?"EXISTS(SELECT 1 FROM public_listings WHERE crm_id=? AND source_version>0)":"1";
  const limit=kind==="favorite"?50:20;
  const args=kind==="favorite"?[value]:[];
  const save=await db.prepare("INSERT INTO portal_choices(member_id,kind,value) SELECT ?,?,? WHERE "+allowed+" AND (SELECT COUNT(*) FROM portal_choices WHERE member_id=? AND kind=?)<? ON CONFLICT DO NOTHING")
    .bind(id,kind,value,...args,id,kind,limit).run();
  if(save.meta.changes || await db.prepare("SELECT 1 FROM portal_choices WHERE member_id=? AND kind=? AND value=?").bind(id,kind,value).first())return 200;
  if(kind==="favorite" && !await db.prepare("SELECT 1 FROM public_listings WHERE crm_id=? AND source_version>0").bind(value).first())return 404;
  return 409;
}
export async function websiteMember(db:WebsiteDatabase,id:string){
  const m=await db.prepare("SELECT email,alerts_since FROM portal_members WHERE id=?").bind(id).first<{email:string;alerts_since:string|null}>();
  if(!m)return null;
  const {results}=await db.prepare("SELECT kind,value FROM portal_choices WHERE member_id=? ORDER BY rowid").bind(id).all<{kind:string;value:string}>();
  return {email:m.email,alertsSince:m.alerts_since?new Date(m.alerts_since):null,favorites:results.filter(r=>r.kind==="favorite").map(r=>r.value),savedSearches:results.filter(r=>r.kind==="search").map(r=>r.value)};
}
export async function websiteMatches(db:WebsiteDatabase,queries:string[],since:Date){
  const seen=new Map<string,PublicListingDto>();
  for(const query of queries.slice(0,20)){
    const {clause,values}=websiteFilters(new URLSearchParams(query));
    const {results}=await db.prepare("SELECT public_json FROM public_listings WHERE "+clause+" AND EXISTS(SELECT 1 FROM sync_events e WHERE e.entity_type='property' AND e.entity_id=crm_id AND julianday(e.applied_at)>=julianday(?)) ORDER BY published_at DESC LIMIT 20").bind(...values,since.toISOString()).all<{public_json:string}>();
    for(const row of results){const p=readListing(row);seen.set(p.id,p);}
    if(seen.size>=20)break;
  }
  return [...seen.values()].slice(0,20);
}
