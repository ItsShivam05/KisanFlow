import type { ReactNode } from "react";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.1fr_1fr] bg-[#080c16] text-slate-100 selection:bg-indigo-500 selection:text-white">
      {/* Left panel — branding */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0c1322] via-[#0f172a] to-[#130f26] p-12 text-white lg:flex border-r border-slate-800/80">
        {/* Background glow meshes */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />

        <a
          href="/"
          className="relative z-10 flex items-center gap-3 text-xl font-bold tracking-tight text-white hover:opacity-90 transition-opacity"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/25 text-sm font-black">
            K
          </span>
          <span>Kisan<span className="text-indigo-400">Flow</span></span>
        </a>

        <div className="relative z-10 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-300 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
            Next-Gen Agricultural Intelligence
          </div>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight leading-tight text-white">
            Transforming farm supply chains with <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-cyan-300 to-blue-400">autonomous AI intelligence</span>.
          </h1>
          <p className="mt-4 text-slate-300 text-base leading-relaxed">
            Real-time multi-supplier optimization, dynamic market fair-pricing, and seamless digital logistics in one unified platform.
          </p>

          {/* Trust signals */}
          <div className="mt-8 space-y-3.5">
            {[
              "Verified Farmers & FPO Network",
              "AI Multi-Supplier Optimal Procurement",
              "Live Mandi Price Intelligence & Logistics",
            ].map((item) => (
              <div key={item} className="flex items-center gap-3 text-sm text-slate-300 font-medium">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-500/20 border border-indigo-500/30 text-indigo-300">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
                    <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" clipRule="evenodd" />
                  </svg>
                </span>
                {item}
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-slate-800/80 pt-6 text-xs text-slate-400">
          <p>Transparent Markets. Fair Prices. High Velocity.</p>
          <span className="font-mono text-slate-400">v2.4 Dark Core</span>
        </div>
      </section>

      {/* Right panel — form */}
      <section className="flex items-center justify-center bg-[#080c16] px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <a
            href="/"
            className="mb-8 flex items-center gap-3 text-xl font-bold text-white lg:hidden"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 text-sm font-bold text-white shadow-md shadow-indigo-500/20">
              K
            </span>
            <span>Kisan<span className="text-indigo-400">Flow</span></span>
          </a>
          {children}
        </div>
      </section>
    </main>
  );
}

