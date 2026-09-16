import { Navigation } from "@/components/navigation";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";

const stats = [
  { label: "Active growers", value: "2,480", detail: "+12% this month", icon: "" },
  { label: "Produce matched", value: "82 tonnes", detail: "Across 14 crop categories", icon: "" },
  { label: "Delivery routes", value: "36", detail: "Optimized for today", icon: "" },
];

const steps = [
  {
    step: "01",
    title: "List your harvest",
    body: "Farmers and FPOs list available produce with quantity, grade, and asking price.",
  },
  {
    step: "02",
    title: "Match with demand",
    body: "Buyers submit procurement requests. KisanFlow identifies the best available supply combination.",
  },
  {
    step: "03",
    title: "Deliver fresh",
    body: "Orders are confirmed, routes optimized, and deliveries tracked end-to-end.",
  },
];

const forFarmers = [
  "Know what buyers need before you harvest",
  "Get fair pricing based on market signals",
  "Receive orders directly — no middlemen",
  "Track payment and delivery status",
];

const forBuyers = [
  "Source fresh, traceable produce locally",
  "See supply, price, and quality before ordering",
  "Consolidate from multiple farmers in one order",
  "Track deliveries in real time",
];

export default function Home() {
  return (
    <main id="top" className="bg-[#080c16] text-slate-100 min-h-screen selection:bg-indigo-500 selection:text-white">
      <Navigation />

      {/* ── Hero ──────────────────────────────── */}
      <section className="relative overflow-hidden mx-auto max-w-7xl px-5 py-16 sm:py-24 lg:px-8">
        <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="pointer-events-none absolute top-1/2 right-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative z-10 grid gap-16 lg:grid-cols-[1fr_420px] lg:items-center">
          {/* Copy */}
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-300">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
              The AI Central Hub Network
            </div>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.15]">
              Autonomous Value From <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-cyan-300 to-blue-400">
                Every Single Harvest.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-300">
              KisanFlow operates as the centralized intelligence engine connecting farmers, FPOs, and enterprise buyers with real-time multi-supplier optimization and fair market pricing.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <a href="/register" className="btn-primary shadow-lg shadow-indigo-500/25">
                Join the Network
              </a>
              <a href="#how-it-works" className="btn-secondary">
                Explore Architecture
              </a>
            </div>
            <p className="mt-8 text-xs text-slate-400 flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" />
              Trusted by agricultural collectives, verified FPOs, and enterprise buyers nationwide.
            </p>
          </div>

          {/* Preview card */}
          <div className="card p-6 bg-[#101728]/90 border-slate-800 backdrop-blur-xl shadow-2xl shadow-indigo-950/30">
            <div className="rounded-xl bg-gradient-to-br from-indigo-950 via-[#101935] to-[#121128] p-5 text-white border border-indigo-500/30">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300 flex items-center justify-between">
                <span>Live Market Signal</span>
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
              </p>
              <p className="mt-2 text-xl font-bold">Surge Demand · Onions & Tomatoes</p>
              {/* Inline bar chart */}
              <div className="mt-4 flex items-end gap-1.5" aria-label="Demand chart" role="img">
                {[42, 58, 46, 72, 63, 88, 96].map((h, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t-sm bg-gradient-to-t from-indigo-600 to-cyan-400 transition-all hover:brightness-125"
                    style={{ height: `${h / 2.2}px` }}
                  />
                ))}
              </div>
              <p className="mt-2.5 text-xs text-indigo-300/80 font-mono">7-Day Realtime Regional Demand Index</p>
            </div>

            <div className="mt-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <p className="text-sm font-semibold text-slate-200">AI Multi-Supplier Match</p>
                  <p className="mt-0.5 text-xs text-slate-400">Patna Hub · 1,500 kg · Next-day dispatch</p>
                </div>
                <span className="badge-blue tabular-nums text-sm font-bold">₹28.50 / kg</span>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-200">Aggregated Pipeline</p>
                  <p className="mt-0.5 text-xs text-slate-400">Next 72 Hours</p>
                </div>
                <span className="text-sm font-bold font-mono text-cyan-400">18,400 kg</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ─────────────────────────────── */}
      <section id="for-farmers" className="border-y border-slate-800/80 bg-[#0c1222] py-14">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Network Velocity</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
                Data-driven operations from soil to settlement.
              </h2>
            </div>
            <a className="text-sm font-semibold text-indigo-400 hover:text-indigo-300" href="#how-it-works">
              See how it works →
            </a>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {stats.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>
        </div>
      </section>

      {/* ── For Farmers / Buyers ──────────────── */}
      <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8 sm:py-20">
        <div className="grid gap-8 lg:grid-cols-2">
          {/* Farmers */}
          <div className="card p-8 bg-[#101728] border-slate-800">
            <p className="eyebrow">For Farmers & FPOs</p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-white">
              Know what to grow. Guarantee fair returns.
            </h2>
            <ul className="mt-6 space-y-3.5">
              {forFarmers.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-300">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3 w-3">
                      <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" clipRule="evenodd" />
                    </svg>
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <a href="/register" className="btn-primary">
                Join as a Farmer / FPO
              </a>
            </div>
          </div>

          {/* Buyers */}
          <div className="card p-8 bg-[#101728] border-slate-800">
            <p className="eyebrow">For Buyers & Enterprises</p>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-white">
              Automated procurement with complete traceability.
            </h2>
            <ul className="mt-6 space-y-3.5">
              {forBuyers.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm text-slate-300">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="h-3 w-3">
                      <path fillRule="evenodd" d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z" clipRule="evenodd" />
                    </svg>
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-8">
              <a href="/register" className="btn-secondary">
                Join as a Buyer
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ──────────────────────── */}
      <section id="how-it-works" className="border-t border-slate-800/80 bg-[#0c1222] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="max-w-2xl">
            <p className="eyebrow">Zero Wastage Engine</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-white">
              End-to-End Orchestration via KisanFlow Central Hub.
            </h2>
            <p className="mt-4 text-slate-300 leading-relaxed">
              From real-time farmer price guidance to multi-supplier automated procurement, KisanFlow eliminates fragmentation and middlemen markups.
            </p>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {steps.map((s) => (
              <div key={s.step} className="card p-6 bg-[#101728] border-slate-800">
                <span className="text-xs font-bold font-mono text-indigo-400">{s.step}</span>
                <h3 className="mt-2 font-bold text-white text-lg">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────── */}
      <section id="for-buyers" className="border-t border-slate-800/80 bg-gradient-to-br from-[#0c1322] via-[#101728] to-[#130f26] py-16 text-white">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="eyebrow">Ready for Next-Gen Agri-Tech?</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white">
                Empower farmers. Simplify procurement. Scale sustainably.
              </h2>
            </div>
            <a
              href="/register"
              className="btn-primary shrink-0 shadow-lg shadow-indigo-500/25 px-6 py-3.5"
            >
              Get Started Today
            </a>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
