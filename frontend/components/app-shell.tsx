"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import {
  AuthUser,
  clearAuth,
  getStoredUser,
  isRouteAllowedForRole,
  NAVIGATION_BY_ROLE,
  ROLE_BADGE_CLASSES,
  ROLE_DISPLAY_NAMES,
  setStoredUser,
} from "@/lib/auth";

type AppShellProps = {
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
};

export function AppShell({ children, backHref, backLabel }: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    const stored = getStoredUser();
    if (stored) {
      setUser(stored);
    }

    const token = localStorage.getItem("kisanflow_token");
    if (!token) {
      clearAuth();
      router.replace("/login");
      return;
    }

    // Verify session and role against backend /auth/me
    let isMounted = true;
    apiRequest<{ user: AuthUser }>("/auth/me")
      .then((data) => {
        if (!isMounted) return;
        if (data && data.user) {
          setUser(data.user);
          setStoredUser(data.user);
        }
      })
      .catch(() => {
        if (!isMounted) return;
        clearAuth();
        router.replace("/login");
      });

    return () => {
      isMounted = false;
    };
  }, [router]);

  function handleLogout() {
    clearAuth();
    router.push("/login");
  }

  const roleKey = (user?.role || "").toUpperCase();
  const navLinks = mounted && roleKey && NAVIGATION_BY_ROLE[roleKey] ? NAVIGATION_BY_ROLE[roleKey] : [];
  const roleDisplayName = mounted && roleKey ? ROLE_DISPLAY_NAMES[roleKey] || user?.role || "User" : "";
  const badgeClass = mounted && roleKey ? ROLE_BADGE_CLASSES[roleKey] || "badge-stone" : "badge-stone";

  // Check route-level permission
  const isAllowed = mounted && user ? isRouteAllowedForRole(pathname || "", user.role) : true;

  return (
    <div className="min-h-screen bg-[#080c16] text-slate-100">
      {/* ── Top Navigation Bar ── */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#0c1222]/90 backdrop-blur-md shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 lg:px-8">
          {/* Logo */}
          <Link href="/dashboard" className="flex items-center gap-2.5 font-bold text-white transition hover:opacity-90">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-xs font-bold text-white shadow-md shadow-indigo-600/30">
              K
            </span>
            <span className="tracking-tight text-base font-bold bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
              KisanFlow
            </span>
          </Link>

          {/* Desktop Role-Based Nav Links */}
          <nav className="hidden items-center gap-1.5 md:flex" aria-label="Role navigation">
            <Link
              href="/dashboard"
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                pathname === "/dashboard"
                  ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 shadow-xs"
                  : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
              }`}
            >
              Dashboard
            </Link>

            {navLinks.map((link) => {
              const isActive = pathname === link.href || (link.href !== "/dashboard" && pathname?.startsWith(link.href));
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 shadow-xs"
                      : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Right: Role Badge & Logout */}
          <div className="hidden items-center gap-3 md:flex">
            {roleDisplayName && (
              <span className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-semibold ${badgeClass}`}>
                {roleDisplayName}
              </span>
            )}
            {mounted && (
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-400 transition hover:bg-slate-800/80 hover:text-slate-200"
              >
                Log out
              </button>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800/60 text-slate-300 transition hover:bg-slate-800 md:hidden"
            aria-label="Toggle navigation"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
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

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-800 bg-[#0c1222] px-5 py-4 md:hidden">
            <div className="mb-3 flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Signed in as</span>
              {roleDisplayName && (
                <span className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-xs font-semibold ${badgeClass}`}>
                  {roleDisplayName}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1">
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  pathname === "/dashboard" ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30" : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                Dashboard
              </Link>

              {navLinks.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                    pathname === link.href ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30" : "text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  {link.label}
                </Link>
              ))}

              <div className="mt-3 border-t border-slate-800 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2 text-center text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                  Log out
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* ── Main Container ── */}
      <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        {backHref && (
          <Link href={backHref} className="back-link mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-indigo-400">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-4 w-4">
              <path fillRule="evenodd" d="M9.78 4.22a.75.75 0 0 1 0 1.06L7.06 8l2.72 2.72a.75.75 0 1 1-1.06 1.06L5.47 8.53a.75.75 0 0 1 0-1.06l3.25-3.25a.75.75 0 0 1 1.06 0Z" clipRule="evenodd" />
            </svg>
            <span>{backLabel || "Back"}</span>
          </Link>
        )}

        {/* Route Authorization Guard */}
        {!isAllowed ? (
          <div className="mx-auto max-w-lg my-12 rounded-2xl border border-amber-800/60 bg-[#12192c] p-8 text-center shadow-lg">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-950/80 border border-amber-700/60 text-xl">
              🔒
            </div>
            <h2 className="mt-4 text-xl font-bold text-white">Access Restricted</h2>
            <p className="mt-2 text-sm text-slate-400">
              This section is not accessible for your account role (<strong>{roleDisplayName}</strong>).
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <Link
                href="/dashboard"
                className="btn-primary text-xs font-semibold"
              >
                Return to Dashboard
              </Link>
            </div>
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
