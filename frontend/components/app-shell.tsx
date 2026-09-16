"use client";

import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

type AppShellProps = {
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
  fullWidth?: boolean;
  roleOverride?: string;
};

const baseNavLinks = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Crop Planning", href: "/crop-planning" },
  { label: "Price Intelligence", href: "/price-intelligence" },
  { label: "Inventory", href: "/inventory" },
  { label: "Procurement", href: "/procurement/new" },
  { label: "Orders", href: "/orders" },
  { label: "Impact", href: "/impact" },
];

export function AppShell({ children, backHref, backLabel, fullWidth, roleOverride }: AppShellProps) {
  const router = useRouter();
  const [userRole, setUserRole] = useState<string>("ADMIN");

  useEffect(() => {
    if (roleOverride) {
      setUserRole(roleOverride.toUpperCase());
      return;
    }
    const savedRole = localStorage.getItem("kisanflow_role");
    if (savedRole) {
      setUserRole(savedRole.toUpperCase());
    } else {
      const userStr = localStorage.getItem("kisanflow_user");
      if (userStr) {
        try {
          const u = JSON.parse(userStr);
          if (u.role) setUserRole(u.role.toUpperCase());
        } catch {}
      }
    }
  }, [roleOverride]);

  function logout() {
    localStorage.removeItem("kisanflow_token");
    localStorage.removeItem("kisanflow_role");
    localStorage.removeItem("kisanflow_user");
    router.push("/login");
  }

  // Section 19: Role Visibility
  // ADMIN -> "🚚 Route Optimization" & "⚠️ Inventory Risk"
  // FARMER / FPO -> "🚚 Logistics / Collection Route"
  // BUYER / CONSUMER -> Hidden completely
  let logisticsNav: { label: string; href: string } | null = null;
  let inventoryRiskNav: { label: string; href: string } | null = null;
  if (userRole === "ADMIN") {
    logisticsNav = { label: "🚚 Route Optimization", href: "/logistics-simulator" };
    inventoryRiskNav = { label: "⚠️ Inventory Risk & Wastage", href: "/admin/inventory-risk" };
  } else if (userRole === "FARMER" || userRole === "FPO") {
    logisticsNav = { label: "🚚 Logistics / Collection Route", href: "/logistics-simulator" };
  }

  const navLinks = [...baseNavLinks];
  if (logisticsNav) {
    // Insert after Price Intelligence (index 3)
    navLinks.splice(3, 0, logisticsNav);
  }
  if (inventoryRiskNav) {
    // Insert right after Inventory
    navLinks.splice(5, 0, inventoryRiskNav);
  }

  const maxWidthClass = fullWidth ? "max-w-7xl" : "max-w-5xl";


  return (
    <div className="min-h-screen bg-sand">
      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white">
        <div className={`mx-auto flex ${maxWidthClass} items-center justify-between px-5 py-3.5 lg:px-8`}>
          <a href="/dashboard" className="flex items-center gap-2.5 font-bold text-stone-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-leaf-700 text-xs font-bold text-white">K</span>
            KisanFlow
          </a>

          <nav className="hidden items-center gap-5 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-sm font-medium text-stone-500 transition hover:text-stone-900"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <button
            onClick={logout}
            className="text-sm font-medium text-stone-500 transition hover:text-stone-800"
          >
            Log out
          </button>
        </div>
      </header>

      {/* Page */}
      <div className={`mx-auto ${maxWidthClass} px-5 py-8 lg:px-8`}>

        {backHref && (
          <a href={backHref} className="back-link">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-4 w-4">
              <path fillRule="evenodd" d="M9.78 4.22a.75.75 0 0 1 0 1.06L7.06 8l2.72 2.72a.75.75 0 1 1-1.06 1.06L5.47 8.53a.75.75 0 0 1 0-1.06l3.25-3.25a.75.75 0 0 1 1.06 0Z" clipRule="evenodd" />
            </svg>
            {backLabel || "Back"}
          </a>
        )}
        {children}
      </div>
    </div>
  );
}
