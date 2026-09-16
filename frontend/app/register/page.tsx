"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { apiRequest } from "@/lib/api";
import { setStoredUser } from "@/lib/auth";

const roles = [
  { value: "FARMER",   label: "Farmer — I grow and sell produce" },
  { value: "FPO",      label: "FPO — I represent a farmer collective" },
  { value: "BUYER",    label: "Buyer — I procure produce for my business" },
  { value: "CONSUMER", label: "Consumer — I buy produce for personal use" },
];

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "FARMER" });
  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(""); setLoading(true);
    try {
      const data = await apiRequest<{ token: string; user?: { id?: string; name?: string; role: string } }>("/auth/register", {
        method: "POST",
        body: JSON.stringify(form),
      });
      localStorage.setItem("kisanflow_token", data.token);
      if (data.user) {
        setStoredUser(data.user);
      }
      router.push("/dashboard");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to create your account");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <p className="eyebrow">Join the network</p>
      <h2 className="mt-3 text-2xl font-bold tracking-tight text-white">
        Create your KisanFlow account
      </h2>
      <p className="mt-2 text-sm text-slate-400">
        Choose your role to get a tailored workspace for your operations.
      </p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="text-xs font-semibold text-slate-300" htmlFor="reg-name">
            Full name
          </label>
          <input
            id="reg-name"
            className="field mt-1.5" required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Your name"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300" htmlFor="reg-email">
            Email address
          </label>
          <input
            id="reg-email"
            className="field mt-1.5" type="email" required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300" htmlFor="reg-role">
            I am a
          </label>
          <select
            id="reg-role"
            className="field mt-1.5"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            {roles.map((r) => (
              <option key={r.value} value={r.value} className="bg-[#0f172a] text-slate-100">{r.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-300" htmlFor="reg-password">
            Password
          </label>
          <input
            id="reg-password"
            className="field mt-1.5" type="password" minLength={8} required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="At least 8 characters"
          />
        </div>

        {error && (
          <p className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-300">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full shadow-lg shadow-indigo-500/20">
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        Already have an account?{" "}
        <a className="font-semibold text-indigo-400 hover:text-indigo-300 underline underline-offset-4" href="/login">
          Log in
        </a>
      </p>
    </AuthShell>
  );
}
