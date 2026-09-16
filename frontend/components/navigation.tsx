"use client";

import { useState } from "react";

const links = [
  { label: "For Farmers", href: "#for-farmers" },
  { label: "For Buyers", href: "#for-buyers" },
  { label: "How it works", href: "#how-it-works" },
];

export function Navigation() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#080c16]/90 backdrop-blur-md">
      <nav
        className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 lg:px-8"
        aria-label="Main navigation"
      >
        {/* Logo */}
        <a
          href="/"
          className="flex items-center gap-3 text-lg font-bold tracking-tight text-white"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white text-xs font-black shadow-md shadow-indigo-500/20">
            K
          </span>
          <span>Kisan<span className="text-indigo-400">Flow</span></span>
        </a>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-7 md:flex">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-sm font-medium text-slate-400 transition hover:text-white"
            >
              {link.label}
            </a>
          ))}

          <a
            href="/crop-planning"
            className="text-sm font-semibold text-indigo-400 transition hover:text-indigo-300"
          >
            What to Grow?
          </a>

          <a
            href="/price-intelligence"
            className="text-sm font-semibold text-cyan-400 transition hover:text-cyan-300"
          >
            Price Intelligence
          </a>
        </div>

        {/* Desktop CTA */}
        <div className="hidden items-center gap-3 md:flex">
          <a
            href="/login"
            className="text-sm font-semibold text-slate-300 transition hover:text-white"
          >
            Log in
          </a>

          <a href="/register" className="btn-primary text-sm shadow-md shadow-indigo-500/20">
            Join the network
          </a>
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 text-slate-400 transition hover:bg-slate-800 md:hidden"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-5 w-5"
            >
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          ) : (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-5 w-5"
            >
              <path
                fillRule="evenodd"
                d="M2 4.75A.75.75 0 0 1 2.75 4h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 4.75ZM2 10a.75.75 0 0 1 .75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 10Zm0 5.25a.75.75 0 0 1 .75-.75h14.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 15.25Z"
                clipRule="evenodd"
              />
            </svg>
          )}
        </button>
      </nav>

      {/* Mobile Menu */}
      {open && (
        <div className="border-t border-slate-800 bg-[#0c1222] px-5 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
              >
                {link.label}
              </a>
            ))}

            <a
              href="/crop-planning"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-indigo-400 transition hover:bg-slate-800"
            >
              What to Grow?
            </a>

            <a
              href="/price-intelligence"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-semibold text-cyan-400 transition hover:bg-slate-800"
            >
              Price Intelligence
            </a>

            <div className="mt-3 flex flex-col gap-2 border-t border-slate-800 pt-3">
              <a
                href="/login"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-center text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
              >
                Log in
              </a>

              <a
                href="/register"
                onClick={() => setOpen(false)}
                className="btn-primary text-center text-sm"
              >
                Join the network
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}