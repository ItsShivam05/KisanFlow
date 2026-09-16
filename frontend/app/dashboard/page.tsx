"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { useLanguage } from "@/context/language-context";
import { AppShell } from "@/components/app-shell";

type User = { name: string; role: string; preferredLanguage?: string };

const roleBadge: Record<string, string> = {
  FARMER:   "bg-leaf-50 text-leaf-700 border-leaf-200",
  FPO:      "bg-amber-50 text-amber-700 border-amber-200",
  BUYER:    "bg-blue-50 text-blue-700 border-blue-200",
  CONSUMER: "bg-purple-50 text-purple-700 border-purple-200",
  ADMIN:    "bg-rose-50 text-rose-700 border-rose-200",
};

export default function DashboardPage() {
  const router = useRouter();
  const { isHindi, setLanguage, t, syncUserLanguage, resetLanguageOnLogout } = useLanguage();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("kisanflow_token");
    if (!token) { resetLanguageOnLogout(); router.replace("/login"); return; }
    void apiRequest<{ user: User }>("/auth/me")
      .then((data) => {
        setUser(data.user);
        if (data.user?.preferredLanguage) {
          syncUserLanguage(data.user.preferredLanguage);
        }
      })
      .catch((caught) => {
        resetLanguageOnLogout();
        setError(caught instanceof Error ? caught.message : t("error", "Your session has ended. Please log in again."));
        setTimeout(() => router.replace("/login"), 1400);
      });
  }, [router]);


  /* Loading */
  if (!user && !error) {
    return (
      <main className="grid min-h-screen place-items-center bg-sand">
        <div className="flex flex-col items-center gap-3 text-stone-500">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-leaf-600 border-t-transparent" />
          <p className="text-sm">{t("loading", "Loading your workspace…")}</p>
        </div>
      </main>
    );
  }

  /* Error */
  if (error) {
    return (
      <main className="grid min-h-screen place-items-center bg-sand p-6 text-center">
        <p className="text-stone-600">{error}</p>
      </main>
    );
  }

  if (!user) return null;

  const firstName = user.name.split(" ")[0];

  const roleCopy: Record<string, { greeting: string; description: string }> = {
    FARMER: {
      greeting: t("farmerRole", "Farmer Workspace"),
      description: t("farmerSubtitle", "Manage your harvest lots, track market prices, and plan your next crop."),
    },
    FPO: {
      greeting: t("fpoRole", "FPO Workspace"),
      description: t("fpoSubtitle", "Consolidate produce from member farmers and fulfill bulk procurement orders."),
    },
    BUYER: {
      greeting: t("buyerRole", "Buyer Procurement"),
      description: t("buyerSubtitle", "Create procurement requests, find verified farm suppliers, and track fresh deliveries."),
    },
    CONSUMER: {
      greeting: t("consumerRole", "Consumer Workspace"),
      description: t("consumerSubtitle", "Browse fresh, direct-from-farm produce."),
    },
    ADMIN: {
      greeting: t("adminRole", "System Admin Workspace"),
      description: t("adminSubtitle", "Monitor network operations, user accounts, and AI models."),
    },
  };

  const roleActions: Record<string, { label: string; description: string; href: string }[]> = {
    FARMER: [
      { label: t("navCropPlanning", "Crop Planning"), description: t("actionCropPlanningDesc", "AI recommendations on what to grow & expected demand"), href: "/crop-planning" },
      { label: t("navPriceIntelligence", "Price Intelligence"), description: t("actionPriceAdvisorDesc", "Mandi price forecasting & net profit advisor"), href: "/price-intelligence" },
      { label: t("actionListProduce", "List Produce"), description: t("actionListProduceDesc", "Add a new harvest lot to the marketplace with asking price."), href: "/inventory" },
      { label: t("navOrders", "Orders"), description: t("actionViewOrdersDesc", "View and update your sales orders"), href: "/orders" },
    ],
    FPO: [
      { label: t("navCropPlanning", "Crop Planning"), description: t("actionCropPlanningDesc", "Regional crop demand & acreage advice"), href: "/crop-planning" },
      { label: t("navPriceIntelligence", "Price Intelligence"), description: t("actionPriceAdvisorDesc", "Mandi price forecasts & multi-market allocation"), href: "/price-intelligence" },
      { label: t("actionListProduce", "Member Produce"), description: t("inventorySubtitleFarmer", "Add and manage collective inventory"), href: "/inventory" },
      { label: t("navOrders", "Orders & Dispatch"), description: t("actionViewOrdersDesc", "Track and manage all orders"), href: "/orders" },
    ],
    BUYER: [
      { label: t("inventoryTitleBuyer", "Browse Supply"), description: t("inventorySubtitleBuyer", "See available produce from farmers"), href: "/inventory" },
      { label: t("actionProcure", "Create Request"), description: t("actionProcureDesc", "Submit bulk produce procurement request with target price."), href: "/procurement/new" },
      { label: t("navOrders", "Orders & Delivery"), description: t("actionViewOrdersDesc", "Track your active orders"), href: "/orders" },
    ],
    CONSUMER: [
      { label: t("inventoryTitleBuyer", "Explore Produce"), description: t("consumerSubtitle", "Browse fresh produce near you"), href: "/inventory" },
      { label: t("navOrders", "My Orders"), description: t("actionViewOrdersDesc", "View your order history"), href: "/orders" },
      { label: t("navImpact", "Impact Metrics"), description: t("actionImpactDesc", "See KisanFlow's network impact"), href: "/impact" },
    ],
    ADMIN: [
      { label: t("navImpact", "Impact Metrics"), description: t("actionImpactDesc", "Network performance and savings"), href: "/impact" },
      { label: t("navProcurement", "Procurement"), description: t("actionProcureDesc", "Review procurement requests"), href: "/procurement/new" },
      { label: t("navOrders", "All Orders"), description: t("actionViewOrdersDesc", "Monitor all orders and logistics"), href: "/orders" },
    ],
  };

  const roleLabel: Record<string, string> = {
    FARMER:   isHindi ? "किसान" : "Farmer",
    FPO:      isHindi ? "एफपीओ" : "FPO",
    BUYER:    isHindi ? "खरीदार" : "Buyer",
    CONSUMER: isHindi ? "उपभोक्ता" : "Consumer",
    ADMIN:    isHindi ? "एडमिन" : "Admin",
  };

  const marketCards = [
    { label: t("marketDemand", "Market Demand"), crop: t("tomatoPatna", "Tomato (Patna / Ranchi)"), value: "34,398 kg", sub: isHindi ? "7 दिनों का पूर्वानुमान" : "Expected over 7 days", accent: "text-stone-900" },
    { label: t("priceGuidance", "Price Guidance"), crop: t("tomatoSpot", "Tomato spot price"), value: "₹34/kg", sub: isHindi ? "रांची/पटना मंडी अनुमान" : "Patna/Ranchi APMC estimate", accent: "text-stone-900" },
    { label: t("freshnessPriority", "Freshness Priority"), crop: t("currentBatch", "Current batch"), value: isHindi ? "उच्च" : "High", sub: t("dispatchRecommended", "Dispatch recommended soon"), accent: "text-amber-700" },
  ];

  const content = roleCopy[user.role] || roleCopy.CONSUMER;
  const actions = roleActions[user.role] || roleActions.CONSUMER;

  return (
    <AppShell userRole={user.role}>
      {/* Greeting */}
      <div>
        <p className="eyebrow">{content.greeting}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">
          {firstName}.
        </h1>
        <p className="mt-2 text-stone-500">{content.description}</p>
      </div>

      {/* ── Quick actions ── */}
      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-400">
          {isHindi ? "त्वरित कार्य" : "Quick actions"}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {actions.map((act) => (
            <a
              key={act.label}
              href={act.href}
              className="group card flex flex-col justify-between p-5 transition hover:border-leaf-200 hover:shadow-md"
            >
              <div>
                <p className="font-semibold text-stone-900">{act.label}</p>
                <p className="mt-1 text-sm text-stone-500">{act.description}</p>
              </div>
              <span className="mt-4 text-sm font-semibold text-leaf-700 transition group-hover:underline">
                {isHindi ? "खोलें →" : "Open →"}
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* ── Market signals (contextual, not "AI branding") ── */}
      <section className="mt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-stone-400">
            {t("marketSignals", "Market Signals")}
          </h2>
          <span className="text-xs text-stone-400">{isHindi ? "नियमीत रूप से अपडेटेड" : "Updated regularly"}</span>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {marketCards.map((mc) => (
            <div key={mc.label} className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">{mc.label}</p>
              <p className="mt-1 text-xs text-stone-500">{mc.crop}</p>
              <p className={`mt-2 text-2xl font-semibold tabular-nums ${mc.accent}`}>{mc.value}</p>
              <p className="mt-1 text-xs text-stone-500">{mc.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Role-specific recommendation ── */}
      {(user.role === "FARMER" || user.role === "FPO") && (
        <section className="mt-6">
          <div className="card border-amber-200 bg-amber-50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              {isHindi ? "एआई सलाह" : "Recommendation"}
            </p>
            <p className="mt-2 font-semibold text-stone-900">
              {isHindi ? "शीघ्र उपज बाज़ार में भेजने पर विचार करें" : "Consider dispatching produce soon"}
            </p>
            <p className="mt-1 text-sm text-stone-600">
              {isHindi
                ? "रांची और पटना क्षेत्र में टमाटर की मांग अधिक है। अगले 2 दिनों में भेजी जाने वाली उपज लगभग ₹34/किग्रा में बिकने की उम्मीद है।"
                : "Current market demand is high for Tomatoes in the Patna and Ranchi region. Listings dispatched in the next 2 days are likely to clear at ₹34/kg."}
            </p>
          </div>
        </section>
      )}
    </AppShell>
  );
}

