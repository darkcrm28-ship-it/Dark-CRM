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
import { navigationItems, navigationGroups } from "@/lib/site-navigation";
import DarakMark from "./DarakMark";
import MobileBottomNav from "./MobileBottomNav";

export default function PublicHeader() {
  const text = useSiteText(true);
  const { contact, canView, locale, shared } = usePublicSite();
  const router = useRouter();
  const pathname = usePathname().replace(/^\/(?:ar|en)(?=\/|$)/,"") || "/";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const links = navigationItems(shared, locale).filter(item => item.options.header && canView(item.href));
  const navTabs = links.filter(item => item.options.group === 0);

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
            {navigationGroups.slice(1).map((group, index) => links.some(item => item.options.group === index + 1) && (
              <section key={group[1]}>
                <h2>{group[locale === "en" ? 1 : 0]}</h2>
                {links.filter(item => item.options.group === index + 1).map(item => (
                  <Link key={item.id} href={item.href} onClick={() => setMobileMenuOpen(false)}
                    aria-current={pathname === "/" + item.id ? "page" : undefined} className="mobile-nav-link">
                    {item.label}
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
