export const sections = {
  projects: ["المشروعات","Projects"], developers: ["المطورون","Developers"],
  locations: ["المناطق","Locations"], finishing: ["خدمات التشطيب","Finishing services"],
  news: ["الأخبار العقارية","Property news"], blog: ["المجلة العقارية","Property magazine"],
  investment: ["الاستثمار العقاري","Real estate investment"], campaign: ["الحملات","Campaigns"],
  about: ["عن دارك","About DARAK"], careers: ["الوظائف","Careers"], partners: ["شركاؤنا","Partners"],
  faq: ["الأسئلة الشائعة","Frequently asked questions"], privacy: ["الخصوصية","Privacy"],
  terms: ["شروط الاستخدام","Terms of use"], cookies: ["ملفات الارتباط","Cookies"],
} as const;
export type Section = keyof typeof sections;
export function isSection(key:string):key is Section { return Object.hasOwn(sections,key); }
export function validSlug(value:string) {return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length<=100;}
export function editorialPath(path:string) {
  const parts=path.split("/");
  return parts[0]==="" && isSection(parts[1]) && (parts.length===2 || (parts.length===3 && validSlug(parts[2])));
}
export interface Article {projectId?:string;title:string; summary:string; body:string; image:string; revision:number;}
