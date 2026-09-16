"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { apiRequest } from "@/lib/api";
import { setStoredUser } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user?: { id?: string; name?: string; role: string } }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      localStorage.setItem("kisanflow_token", data.token);
      if (data.user) {
        setStoredUser(data.user);
      }
      router.push("/dashboard");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to log in");
    } finally {
      setLoading(false);
    }
  }

  async function loginAsDemo(demoEmail: string, demoPass: string) {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError("");
    setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user?: { id?: string; name?: string; role: string } }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: demoEmail, password: demoPass }),
      });
      localStorage.setItem("kisanflow_token", data.token);
      if (data.user) {
        setStoredUser(data.user);
      }
      router.push("/dashboard");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to log in");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <p className="eyebrow">Welcome back</p>
      <h2 className="mt-3 text-2xl font-bold tracking-tight text-white">
        Log in to KisanFlow
      </h2>
      <p className="mt-2 text-sm text-slate-400">
        Enter your credentials or pick a 1-click verified demo account below.
      </p>

      {/* Quick 1-Click Demo Accounts */}
      <div className="mt-6 rounded-xl border border-slate-800 bg-[#0f172a]/80 p-3.5 backdrop-blur-md">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
          <span className="text-indigo-400">⚡</span> 1-Click Quick Demo Accounts
        </p>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={() => loginAsDemo("admin@demo.kisanflow.local", "demo12345")}
            className="flex items-center justify-between rounded-lg border border-indigo-500/30 bg-indigo-950/30 px-3 py-2.5 font-medium text-indigo-300 hover:bg-indigo-900/40 hover:border-indigo-400/50 transition shadow-sm"
          >
            <span>👑 Admin</span>
            <span className="text-[10px] text-indigo-400/70 font-mono">1-click</span>
          </button>
          <button
            type="button"
            onClick={() => loginAsDemo("asha.devi@demo.kisanflow.local", "demo12345")}
            className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-3 py-2.5 font-medium text-emerald-300 hover:bg-emerald-900/40 hover:border-emerald-400/50 transition shadow-sm"
          >
            <span>🌾 Farmer</span>
            <span className="text-[10px] text-emerald-400/70 font-mono">1-click</span>
          </button>
          <button
            type="button"
            onClick={() => loginAsDemo("patna.fresh.mart@demo.kisanflow.local", "demo12345")}
            className="flex items-center justify-between rounded-lg border border-cyan-500/30 bg-cyan-950/30 px-3 py-2.5 font-medium text-cyan-300 hover:bg-cyan-900/40 hover:border-cyan-400/50 transition shadow-sm"
          >
            <span>🛒 Buyer</span>
            <span className="text-[10px] text-cyan-400/70 font-mono">1-click</span>
          </button>
          <button
            type="button"
            onClick={() => loginAsDemo("vananchal.farmers.fpo@demo.kisanflow.local", "demo12345")}
            className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-950/30 px-3 py-2.5 font-medium text-amber-300 hover:bg-amber-900/40 hover:border-amber-400/50 transition shadow-sm"
          >
            <span>🏢 FPO</span>
            <span className="text-[10px] text-amber-400/70 font-mono">1-click</span>
          </button>
        </div>
      </div>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="text-xs font-semibold text-slate-300" htmlFor="login-email">
            Email address
          </label>
          <input
            id="login-email"
            className="field mt-1.5"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300" htmlFor="login-password">
            Password
          </label>
          <input
            id="login-password"
            className="field mt-1.5"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-300">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full shadow-lg shadow-indigo-500/20"
        >
          {loading ? "Logging in…" : "Log in to Workspace"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        New to KisanFlow?{" "}
        <a className="font-semibold text-indigo-400 hover:text-indigo-300 underline underline-offset-4" href="/register">
          Create an account
        </a>
      </p>
    </AuthShell>
  );
}
