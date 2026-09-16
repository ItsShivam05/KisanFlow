"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useLanguage } from "@/context/language-context";
import { apiRequest } from "@/lib/api";

type AppShellProps = {
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
  userRole?: string;
};

const roleBadgeStyles: Record<string, string> = {
  FARMER: "bg-leaf-50 text-leaf-700 border-leaf-200",
  FPO: "bg-amber-50 text-amber-700 border-amber-200",
  BUYER: "bg-blue-50 text-blue-700 border-blue-200",
  CONSUMER: "bg-purple-50 text-purple-700 border-purple-200",
  ADMIN: "bg-rose-50 text-rose-700 border-rose-200",
};

export function AppShell({ children, backHref, backLabel, userRole: propRole }: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isHindi, setLanguage, t, resetLanguageOnLogout } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [role, setRole] = useState<string | null>(propRole || null);

  useEffect(() => {
    if (propRole) {
      setRole(propRole);
      return;
    }
    const token = typeof window !== "undefined" ? localStorage.getItem("kisanflow_token") : null;
    if (token && !role) {
      void apiRequest<{ user: { role: string } }>("/auth/me")
        .then((data) => setRole(data.user.role))
        .catch(() => {});
    }
  }, [propRole, role]);

  const navLinks = [
    { label: t("navDashboard", "Dashboard"), href: "/dashboard" },
    { label: t("navCropPlanning", "Crop Planning"), href: "/crop-planning" },
    { label: t("navPriceIntelligence", "Price Intelligence"), href: "/price-intelligence" },
    { label: t("navMyProduce", "My Produce"), href: "/inventory" },
    { label: t("navProcurement", "Procurement"), href: "/procurement/new" },
    { label: t("navOrders", "Orders"), href: "/orders" },
    { label: t("navImpact", "Impact Metrics"), href: "/impact" },
  ];

  const roleLabel: Record<string, string> = {
    FARMER: isHindi ? "किसान" : "Farmer",
    FPO: isHindi ? "एफपीओ" : "FPO",
    BUYER: isHindi ? "खरीदार" : "Buyer",
    CONSUMER: isHindi ? "उपभोक्ता" : "Consumer",
    ADMIN: isHindi ? "एडमिन" : "Admin",
  };

  function logout() {
    resetLanguageOnLogout();
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-sand">
      {/* ── Top Bar / Navbar ── */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white shadow-xs">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 py-3">
          
          {/* LEFT: Logo */}
          <a
            href="/dashboard"
            className="flex items-center gap-2.5 font-bold text-stone-900 shrink-0 whitespace-nowrap hover:opacity-90 transition"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-leaf-700 text-xs font-bold text-white shadow-xs">
              K
            </span>
            <span className="text-base font-bold tracking-tight text-stone-900">
              {t("appName", "KisanFlow")}
            </span>
          </a>

          {/* CENTER: Navigation Links (Desktop lg+) */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  className={`px-3 py-1.5 text-xs xl:text-sm font-semibold whitespace-nowrap rounded-md transition ${
                    isActive
                      ? "bg-stone-100 text-stone-900 font-bold"
                      : "text-stone-600 hover:bg-stone-50 hover:text-stone-900"
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
          </nav>

          {/* RIGHT: Controls (Desktop lg+) */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {/* Language Switcher */}
            <div className="flex items-center rounded-full border border-stone-200 bg-stone-50 p-1 text-xs font-semibold text-stone-700 shadow-2xs whitespace-nowrap">
              <button
                type="button"
                onClick={() => void setLanguage("hi")}
                className={`rounded-full px-2.5 py-1 transition ${
                  isHindi
                    ? "bg-leaf-700 text-white font-bold shadow-2xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                हिंदी
              </button>
              <span className="text-stone-300 px-0.5">|</span>
              <button
                type="button"
                onClick={() => void setLanguage("en")}
                className={`rounded-full px-2.5 py-1 transition ${
                  !isHindi
                    ? "bg-leaf-700 text-white font-bold shadow-2xs"
                    : "text-stone-600 hover:text-stone-900"
                }`}
              >
                English
              </button>
            </div>

            {/* Role Badge */}
            {role && (
              <span
                className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-full border whitespace-nowrap ${
                  roleBadgeStyles[role] || "bg-stone-100 text-stone-600 border-stone-200"
                }`}
              >
                {roleLabel[role] || role}
              </span>
            )}

            {/* Logout Button */}
            <button
              type="button"
              onClick={logout}
              className="text-xs xl:text-sm font-semibold text-stone-500 hover:text-stone-900 whitespace-nowrap transition px-2 py-1"
            >
              {t("logout", "Log out")}
            </button>
          </div>

          {/* MOBILE / TABLET MENU TOGGLE (< lg) */}
          <div className="flex items-center gap-2 lg:hidden">
            {/* Compact Language Toggle for Tablet */}
            <button
              type="button"
              onClick={() => void setLanguage(isHindi ? "en" : "hi")}
              className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-bold text-stone-700"
            >
              {isHindi ? "English" : "हिंदी"}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100 transition"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
                  <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
                  <path fillRule="evenodd" d="M2 4.75A.75.75 0 0 1 2.75 4h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 4.75ZM2 10a.75.75 0 0 1 .75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 10Zm0 5.25a.75.75 0 0 1 .75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 15.25Z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* MOBILE / TABLET DROPDOWN MENU */}
        {mobileOpen && (
          <div className="border-t border-stone-200 bg-white px-4 py-3 lg:hidden shadow-lg space-y-3">
            <nav className="flex flex-col gap-1">
              {navLinks.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                      isActive ? "bg-leaf-50 text-leaf-900 font-bold" : "text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
            </nav>

            <div className="flex items-center justify-between border-t border-stone-100 pt-3">
              <div className="flex items-center gap-2">
                {role && (
                  <span
                    className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-full border ${
                      roleBadgeStyles[role] || "bg-stone-100 text-stone-600 border-stone-200"
                    }`}
                  >
                    {roleLabel[role] || role}
                  </span>
                )}
                {/* Language switch button */}
                <div className="flex items-center rounded-full border border-stone-200 bg-stone-50 p-0.5 text-xs font-semibold text-stone-700">
                  <button
                    type="button"
                    onClick={() => void setLanguage("hi")}
                    className={`rounded-full px-2 py-0.5 ${isHindi ? "bg-leaf-700 text-white" : "text-stone-600"}`}
                  >
                    हिंदी
                  </button>
                  <button
                    type="button"
                    onClick={() => void setLanguage("en")}
                    className={`rounded-full px-2 py-0.5 ${!isHindi ? "bg-leaf-700 text-white" : "text-stone-600"}`}
                  >
                    EN
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-stone-200 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition"
              >
                {t("logout", "Log out")}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ── Page Content Container ── */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {backHref && (
          <a href={backHref} className="back-link mb-4 inline-flex items-center gap-1 text-xs font-semibold text-stone-500 hover:text-stone-900 transition">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-4 w-4">
              <path fillRule="evenodd" d="M9.78 4.22a.75.75 0 0 1 0 1.06L7.06 8l2.72 2.72a.75.75 0 1 1-1.06 1.06L5.47 8.53a.75.75 0 0 1 0-1.06l3.25-3.25a.75.75 0 0 1 1.06 0Z" clipRule="evenodd" />
            </svg>
            {backLabel || t("backToDashboard", "Back")}
          </a>
        )}
        {children}
      </div>
    </div>
  );
}
