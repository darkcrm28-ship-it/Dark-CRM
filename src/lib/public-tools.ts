export const visitorTools = {"calculators":["الحاسبات","Calculators"],"map-search":["البحث بالخريطة","Map search"],"assistant":["مساعد البحث","Search assistant"]} as const;
export function isVisitorTool(value:string):value is keyof typeof visitorTools {return Object.hasOwn(visitorTools,value);}
export const publicShortcuts: Record<string,string> = {
  "/buy":"/properties?purpose=SALE","/rent":"/properties?purpose=RENT","/compare":"/properties/compare",
  "/favorites":"/client-portal","/portal":"/client-portal","/consultation":"/contact","/book-viewing":"/properties",
};
