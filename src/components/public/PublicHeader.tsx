"use client";

import { useSiteText, usePublicSite, publicWhatsAppLink, SiteLink as Link } from "@/components/public/PublicSiteContent";
import React, { useState } from "react";

import { usePathname, useRouter } from "next/navigation";
import {
  Calendar,
  MessageCircle,
  Menu,
  X,
} from "lucide-react";
import { sections } from "@/lib/editorial-sections";
import { visitorTools } from "@/lib/public-tools";
import DarakMark from "./DarakMark";
import MobileBottomNav from "./MobileBottomNav";

const destinations = { ...visitorTools, ...sections };
const groups = [
  { title: ["العقارات", "Real estate"], paths: ["map-search", "assistant", "projects", "developers", "locations"] },
  { title: ["الخدمات والاستثمار", "Services and investment"], paths: ["finishing", "calculators", "investment", "campaign"] },
  { title: ["أخبار دارك", "DARAK publications"], paths: ["news", "blog"] },
  { title: ["عن الشركة", "Company"], paths: ["about", "partners", "careers", "faq", "privacy", "terms", "cookies"] },
] as const;

export default function PublicHeader() {
  const text = useSiteText(true);
  const { contact, canView, locale } = usePublicSite();
  const router = useRouter();
  const pathname = usePathname().replace(/^\/(?:ar|en)(?=\/|$)/,"") || "/";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Equal-weight concise nav tabs
  const navTabs = [
    { label: text("header.navTabs1_label"), href: "/" },
    { label: text("header.navTabs2_label"), href: "/properties" },
    { label: text("header.navTabs3_label"), href: "/portfolio" },
    { label: text("header.navTabs4_label"), href: "/sell" },
    { label: text("header.navTabs5_label"), href: "/contact" },
  ];

  return (
    <><header className="public-header-navbar" onKeyDown={event => {
      if (event.key === "Escape" && mobileMenuOpen) {
        setMobileMenuOpen(false);
        event.currentTarget.querySelector<HTMLButtonElement>(".darak-menu-toggle")?.focus();
      }
    }}>
      <div className="portal-container nav-inner-wrap">
        {/* Brand with Transparent Custom Logo */}
        <Link href={["/", "/properties", "/portfolio", "/sell", "/contact"].find(canView) ?? "/login"} className="public-brand-link">
          <DarakMark animated={pathname === "/"} className="darak-header-mark" />
          <div className="brand-titles">
            <div className="brand-primary-name">
              <span className="gold-shimmer-text">{text("header.text1")}</span> {text("header.text2")}</div>
            <div className="brand-sub-tag">{text("header.text3")}</div>
          </div>
        </Link>

        {/* Desktop Harmonious Navigation Tabs */}
        <nav className="public-desktop-nav-tabs">
          {navTabs.map((tab) => {
            const isActive = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`unified-nav-tab ${isActive ? "active-tab" : ""}`}
              >
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Actions CTA: Sized identically to tabs */}
        <div className="public-header-actions">
          <Link href="/client-portal" className="darak-language">{locale === "en" ? "My account" : "حسابي"}</Link>
          <button className="darak-language" type="button" lang={locale === "ar" ? "en" : "ar"} onClick={() => {
            document.cookie = `darak-language=${locale === "ar" ? "en" : "ar"}; Path=/; Max-Age=31536000; SameSite=Lax`;
            router.push("/" + (locale === "ar" ? "en" : "ar") + (pathname === "/" ? "" : pathname) + window.location.search + window.location.hash);
          }}>{locale === "ar" ? "English" : "العربية"}</button>
          <Link href="/contact" className="btn-header-consultation">
            <Calendar size={14} />
            <span>{text("header.text4")}</span>
          </Link>

          {contact["details.whatsapp"] && <a
            href={publicWhatsAppLink(contact["details.whatsapp"] ?? "", contact["details.whatsappMessage"] ?? "")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-header-whatsapp"
            title={text("header.text5")}
          >
            <MessageCircle size={15} />
            <span>{text("header.text6")}</span>
          </a>}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-controls="darak-site-menu"
            className="darak-menu-toggle"
            aria-label={text("header.text7")}
          >
            {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}<span>{locale === "ar" ? "الأقسام" : "Sections"}</span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <nav id="darak-site-menu" aria-label={locale === "ar" ? "أقسام الموقع" : "Site sections"} className="darak-site-menu">
          <div className="portal-container mobile-drawer-inner">
            {navTabs.map((tab) => {
              const isActive = pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`mobile-nav-link ${isActive ? "active-mobile" : ""}`}
                >
                  <span>{tab.label}</span>
                </Link>
              );
            })}
            {groups.map(group => (
              <section key={group.title[1]}>
                <h2>{group.title[locale === "en" ? 1 : 0]}</h2>
                {group.paths.map(path => (
                  <Link key={path} href={`/${locale}/${path}`} onClick={() => setMobileMenuOpen(false)}
                    aria-current={pathname === "/" + path ? "page" : undefined} className="mobile-nav-link">
                    {destinations[path][locale === "en" ? 1 : 0]}
                  </Link>
                ))}
              </section>
            ))}
            <div className="mobile-drawer-cta-row">
              <Link
                href="/contact"
                onClick={() => setMobileMenuOpen(false)}
                className="btn-header-consultation w-full text-center justify-center py-3"
              >{text("header.text8")}</Link>
            </div>
          </div>
        </nav>
      )}

      {/* Modern Fixed Bottom Navigation Bar for Mobile */}
    </header><MobileBottomNav /></>
  );
}
