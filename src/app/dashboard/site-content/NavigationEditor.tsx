"use client";

import { navigationGroups, navigationItems, type NavOptions } from "@/lib/site-navigation";
import { pageForSiteHref, type SiteVisibility, type SiteCopy } from "@/lib/public-site-types";

export default function NavigationEditor({ copy, disabled, onChange, visibility }: {
  visibility: SiteVisibility; copy: SiteCopy; disabled: boolean; onChange: (key: string, value: string) => void;
}) {
  const items = navigationItems(copy, "ar");
  const available = (href: string) => { const page = pageForSiteHref(href); return !page || visibility[page]; };
  const footer = navigationItems(copy, "ar", "footer").filter(item => item.options.footer && available(item.href));
  return <details className="card">
    <summary>إدارة روابط أقسام الموقع ومعاينتها</summary>
    {items.map(item => {
      const change = (patch: Partial<NavOptions>) => onChange(item.key, JSON.stringify({...item.options, ...patch}));
      return <details key={item.key}>
        <summary>{item.label}</summary>
        <fieldset disabled={disabled}>
          <label>اسم عربي<input className="input" maxLength={80} value={item.options.ar} placeholder={item.label}
            onChange={e => change({ar:e.target.value})}/></label>
          <label>اسم إنجليزي<input className="input" lang="en" dir="ltr" maxLength={80} value={item.options.en}
            onChange={e => change({en:e.target.value})}/></label>
          <label>المجموعة<select className="input" value={item.options.group}
            onChange={e => change({group:Number(e.target.value)})}>
            {navigationGroups.map(([title], index) => <option key={title} value={index}>{title}</option>)}
          </select></label>
          <label>ترتيب العرض<input className="input" type="number" min={0} max={999} value={item.options.order}
            onChange={e => change({order:Math.min(999, Math.max(0, Math.trunc(Number(e.target.value) || 0)))})}/></label>
          <label><input type="checkbox" checked={item.options.header} onChange={e => change({header:e.target.checked})}/> القائمة العلوية</label>
          <label><input type="checkbox" checked={item.options.footer} onChange={e => change({footer:e.target.checked})}/> دليل الأقسام في الفوتر</label>
          <button type="button" className="btn btn-secondary" onClick={() => onChange(item.key, "")}>استعادة الإعداد الافتراضي</button>
        </fieldset>
      </details>;
    })}
    <h3>معاينة القائمة قبل النشر</h3>
    {navigationGroups.map(([title], index) => {
      const visible = items.filter(item => available(item.href) && item.options.header && item.options.group === index);
      return visible.length > 0 && <p key={title}><strong>{title}</strong> · {visible.map(item => item.label).join("، ")}</p>;
    })}
    <h3>معاينة دليل الفوتر</h3><p>{footer.map(item => item.label).join("، ")}</p>
  </details>;
}
