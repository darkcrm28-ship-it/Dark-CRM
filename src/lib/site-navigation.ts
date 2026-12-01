import { sections } from "./editorial-sections";
import { visitorTools } from "./public-tools";
import type { SiteCopy } from "./public-site-types";

export const navigationGroups = [
  ["القائمة الرئيسية", "Main navigation"],
  ["العقارات", "Real estate"],
  ["الخدمات والاستثمار", "Services and investment"],
  ["أخبار دارك", "DARAK publications"],
  ["عن الشركة", "Company"],
] as const;
const primary = {
  home: ["الرئيسية", "Home"], properties: ["الكتالوج العقاري", "Properties"],
  portfolio: ["سابقة الأعمال والشركاء", "Portfolio"], sell: ["اعرض وحدتك للبيع", "Sell your unit"],
  contact: ["تواصل معنا", "Contact"],
} as const;
const labels = { ...primary, ...visitorTools, ...sections };
type Destination = keyof typeof labels;
const defaults: Destination[][] = [
  ["home", "properties", "portfolio", "sell", "contact"],
  ["map-search", "assistant", "projects", "developers", "locations"],
  ["finishing", "calculators", "investment", "campaign"], ["news", "blog"],
  ["about", "partners", "careers", "faq", "privacy", "terms", "cookies"],
];
export type NavOptions = { ar: string; en: string; group: number; order: number; header: boolean; footer: boolean };
export const navFields = defaults.flat().map(id => "navigation." + id);

export function decodeOptions(raw: string): NavOptions | null {
  try {
    const v = JSON.parse(raw);
    if (!v || typeof v !== "object" || typeof v.ar !== "string" || v.ar.length > 80 ||
        typeof v.en !== "string" || v.en.length > 80 || !Number.isInteger(v.group) ||
        v.group < 0 || v.group >= navigationGroups.length || !Number.isInteger(v.order) ||
        v.order < 0 || v.order > 999 || typeof v.header !== "boolean" || typeof v.footer !== "boolean") return null;
    return { ar: v.ar, en: v.en, group: v.group, order: v.order, header: v.header, footer: v.footer };
  } catch { return null; }
}

export function navigationItems(copy: SiteCopy, locale: "ar" | "en", location: "header" | "footer" = "header") {
  return defaults.flatMap((ids, group) => ids.map((id, index) => {
    const key = "navigation." + id;
    const options = decodeOptions(copy[key] || "") ?? { ar: "", en: "", group, order: (index+1)*10, header: true, footer: true };
    const legacyKey = location === "footer" ? "footer.text" + (index+5) : "header.navTabs" + (index+1) + "_label";
    const original = group === 0 ? copy[legacyKey] : "";
    const label = options[locale].trim() || original || labels[id][locale === "en" ? 1 : 0];
    const href = id === "home" ? "/" : group === 0 ? "/" + id : "/" + locale + "/" + id;
    return { key, id, label, href, options };
  })).sort((a,b) => a.options.group-b.options.group || a.options.order-b.options.order);
}
