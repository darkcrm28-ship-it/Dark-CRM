export type PropertyMedia={video:string;floorPlan:string;tour:string;schedule:string};
export function validMedia(item:unknown):item is PropertyMedia{
 if(!item || typeof item!=="object")return false;
 const data=item as Record<string,unknown>;
 if(typeof data.schedule!=="string" || data.schedule.length>4000)return false;
 return ["floorPlan","video","tour"].every(key=>{
   const value=data[key];if(value==="")return true;
   if(typeof value!=="string" || value.length>1000)return false;
   try{const url=new URL(value);
     if(url.protocol!=="https:" || url.username || url.password || url.port)return false;
     if(key==="tour")return url.hostname==="my.matterport.com" && url.pathname==="/show/" && /^[a-zA-Z0-9]+$/.test(url.searchParams.get("m") || "");
     return url.hostname==="ik.imagekit.io" && (key==="video"?/\.(mp4|webm)$/i:/\.(png|webp|jpe?g|pdf)$/i).test(url.pathname);
   }catch{return false;}
 });
}
