export function SiteFooter() {
  return (
    <footer className="border-t border-slate-800/80 bg-[#080c16] text-slate-400">
      <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-tr from-indigo-600 to-cyan-500 text-xs font-bold text-white shadow-md shadow-indigo-500/20">
              K
            </span>
            <span className="font-bold text-white">Kisan<span className="text-indigo-400">Flow</span></span>
          </div>
          <p className="text-sm text-slate-400">
            Autonomous Multi-Supplier Logistics & Market Intelligence.
          </p>
          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} KisanFlow. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
