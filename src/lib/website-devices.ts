import type {WebsiteDatabase} from "./website-db";
import {websiteMatches,websiteMember} from "./website-account";
import webpush from "web-push";
import {isSupportedPushEndpoint} from "./push-endpoint";

export async function setDevice(db:WebsiteDatabase,member:string,endpoint:string,keys:{p256dh:string;auth:string},action:unknown){
  if(action==="off"){
    await db.prepare("DELETE FROM portal_devices WHERE endpoint=? AND member_id=?").bind(endpoint,member).run();return 204;
  }
  if(action!=="on")return 400;
  if(!await db.prepare("SELECT id FROM portal_members WHERE id=?").bind(member).first())return 401;
  const now=new Date();
  const saved=await db.prepare(`INSERT INTO portal_devices(endpoint,member_id,p256dh,auth,since,next_check)
    SELECT ?,?,?,?,?,? WHERE (SELECT count(*) FROM portal_devices WHERE member_id=?)<5 OR EXISTS
    (SELECT 1 FROM portal_devices WHERE endpoint=? AND member_id=?)
    ON CONFLICT(endpoint) DO UPDATE SET p256dh=excluded.p256dh,auth=excluded.auth WHERE member_id=excluded.member_id`)
    .bind(endpoint,member,keys.p256dh,keys.auth,now.toISOString(),now.getTime(),member,endpoint,member).run();
  if(saved.meta.changes)return 204;
  return await db.prepare("SELECT 1 FROM portal_devices WHERE endpoint=?").bind(endpoint).first()?409:429;
}
export async function sendWebsiteAlerts(db:WebsiteDatabase){
  const publicKey=process.env["NEXT_PUBLIC_VAPID_PUBLIC_KEY"],privateKey=process.env.VAPID_PRIVATE_KEY;
  if(!publicKey || !privateKey)return;
  const now=new Date(),lease=now.getTime()+900000;
  const {results}=await db.prepare("SELECT * FROM portal_devices WHERE next_check<=? ORDER BY next_check LIMIT 1").bind(now.getTime())
    .all<{endpoint:string;member_id:string;p256dh:string;auth:string;since:string;next_check:number}>();
  for(const device of results){
    const claimed=await db.prepare("UPDATE portal_devices SET next_check=? WHERE endpoint=? AND member_id=? AND next_check=?").bind(lease,device.endpoint,device.member_id,device.next_check).run();
    if(!claimed.meta.changes || !isSupportedPushEndpoint(device.endpoint))continue;
    try{
      const member=await websiteMember(db,device.member_id);
      if(member?.alertsSince){
        const since=new Date(Math.max(member.alertsSince.getTime(),Date.parse(device.since)));
        if((await websiteMatches(db,member.savedSearches,since)).length)
          await webpush.sendNotification({endpoint:device.endpoint,keys:{auth:device.auth,p256dh:device.p256dh}},
            JSON.stringify({title:"DARAK",body:"عقارات تطابق بحثك المحفوظ · New saved search matches",url:"/client-portal",tag:"darak-property-matches"}),
            {TTL:3600,timeout:5000,vapidDetails:{subject:process.env.VAPID_SUBJECT || "https://darak-eg.pages.dev",publicKey,privateKey}});
      }
      await db.prepare("UPDATE portal_devices SET since=? WHERE endpoint=? AND member_id=? AND next_check=?").bind(now.toISOString(),device.endpoint,device.member_id,lease).run();
    }catch(error){if([404,410].includes((error as {statusCode:number}).statusCode))await db.prepare("DELETE FROM portal_devices WHERE endpoint=? AND member_id=? AND next_check=?").bind(device.endpoint,device.member_id,lease).run();}
  }
}
