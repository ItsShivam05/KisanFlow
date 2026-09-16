"use client";

export type NavLink = {
  label: string;
  href: string;
};

export type AuthUser = {
  id?: string;
  name?: string;
  email?: string;
  role: string;
};

/**
 * Clean, role-partitioned navigation configuration without redundant pages.
 */
export const NAVIGATION_BY_ROLE: Record<string, NavLink[]> = {
  FARMER: [
    { label: "Crop Planning", href: "/crop-planning" },
    { label: "Price Intelligence", href: "/price-intelligence" },
    { label: "Orders", href: "/orders" },
    { label: "History", href: "/history" },
    { label: "Impact", href: "/impact" },
  ],
  BUYER: [
    { label: "Procurement", href: "/procurement" },
    { label: "Orders", href: "/orders" },
    { label: "History", href: "/history" },
    { label: "Impact", href: "/impact" },
  ],
  ADMIN: [
    { label: "Farmer Supplies", href: "/inventory" },
    { label: "Buyer Requests", href: "/procurement" },
    { label: "Price Intelligence", href: "/price-intelligence" },
    { label: "Orders", href: "/orders" },
    { label: "Logistics", href: "/logistics" },
    { label: "History", href: "/history" },
    { label: "Impact", href: "/impact" },
  ],
  FPO: [
    { label: "Crop Planning", href: "/crop-planning" },
    { label: "Price Intelligence", href: "/price-intelligence" },
    { label: "Collective Inventory", href: "/inventory" },
    { label: "Orders", href: "/orders" },
    { label: "History", href: "/history" },
    { label: "Impact", href: "/impact" },
  ],
  CONSUMER: [
    { label: "Orders", href: "/orders" },
    { label: "History", href: "/history" },
    { label: "Impact", href: "/impact" },
  ],
};

export const ROLE_DISPLAY_NAMES: Record<string, string> = {
  FARMER: "Farmer",
  BUYER: "Buyer",
  ADMIN: "Admin",
  FPO: "FPO",
  CONSUMER: "Consumer",
};

export const ROLE_BADGE_CLASSES: Record<string, string> = {
  FARMER: "bg-emerald-950/70 text-emerald-300 border-emerald-800/70",
  BUYER: "bg-blue-950/70 text-blue-300 border-blue-800/70",
  ADMIN: "bg-purple-950/70 text-purple-300 border-purple-800/70",
  FPO: "bg-amber-950/70 text-amber-300 border-amber-800/70",
  CONSUMER: "bg-slate-800/80 text-slate-300 border-slate-700",
};

/**
 * Retrieve user synchronously from localStorage or parse from JWT payload
 * to eliminate flash of unauthenticated / default navigation on page load.
 */
export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;

  try {
    const rawUser = localStorage.getItem("kisanflow_user");
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed && parsed.role) {
        return {
          ...parsed,
          role: parsed.role.toUpperCase(),
        };
      }
    }

    const token = localStorage.getItem("kisanflow_token");
    if (token && token.includes(".")) {
      const payloadPart = token.split(".")[1];
      if (payloadPart) {
        const decoded = JSON.parse(atob(payloadPart));
        if (decoded && decoded.role) {
          return {
            id: decoded.sub,
            role: decoded.role.toUpperCase(),
          };
        }
      }
    }
  } catch {
    // ignore parse errors
  }

  return null;
}

export function setStoredUser(user: AuthUser): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      "kisanflow_user",
      JSON.stringify({
        ...user,
        role: (user.role || "").toUpperCase(),
      })
    );
  } catch {
    // ignore
  }
}

export function clearAuth(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("kisanflow_token");
  localStorage.removeItem("kisanflow_user");
}

/**
 * Checks if a specific route is authorized for a given user role.
 */
export function isRouteAllowedForRole(pathname: string, role: string): boolean {
  if (!pathname) return true;
  const normRole = (role || "").toUpperCase();

  // Shared common routes
  if (
    pathname === "/dashboard" ||
    pathname === "/" ||
    pathname.startsWith("/history") ||
    pathname.startsWith("/impact")
  ) {
    return true;
  }

  if (pathname.startsWith("/orders")) {
    return normRole === "FARMER" || normRole === "BUYER" || normRole === "FPO" || normRole === "CONSUMER" || normRole === "ADMIN";
  }

  // Farmer & Admin crop/price intelligence
  if (
    pathname.startsWith("/crop-planning") ||
    pathname.startsWith("/price-intelligence")
  ) {
    return normRole === "FARMER" || normRole === "FPO" || normRole === "ADMIN";
  }

  // Buyer & Admin procurement
  if (pathname.startsWith("/procurement")) {
    return normRole === "BUYER" || normRole === "ADMIN";
  }

  // Inventory management (Farmer produce, FPO collective, Admin network inventory)
  if (pathname.startsWith("/inventory")) {
    return normRole === "FARMER" || normRole === "FPO" || normRole === "ADMIN";
  }

  return true;
}
