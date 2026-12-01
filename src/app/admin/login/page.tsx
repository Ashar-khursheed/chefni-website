"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@chefni.com");
  const [password, setPassword] = useState("chefni123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Invalid credentials.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-b from-sky/50 via-cream to-sand px-4 py-12">
      <div className="w-full max-w-md rounded-[2.25rem] bg-paper p-8 shadow-[0_30px_80px_-40px_rgb(61_38_48/0.4)] md:p-10">
        <div className="flex flex-col items-center text-center">
          <Logo className="h-16" />
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-rose">
            Admin Panel
          </p>
          <h1 className="mt-1 font-display text-3xl text-ink">Sign in to Chefni</h1>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Admin Email
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-2xl border border-ink/15 bg-cream/60 px-4 py-3 text-sm focus:border-rose focus:bg-paper focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-ink-soft">
              Password
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-2xl border border-ink/15 bg-cream/60 px-4 py-3 text-sm focus:border-rose focus:bg-paper focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}

          <Button type="submit" disabled={loading} className="w-full py-3.5">
            {loading ? "Signing in..." : "Sign in to Dashboard"}
          </Button>
        </form>

        <div className="mt-6 rounded-2xl bg-sand/70 p-4 text-center text-xs text-ink-soft">
          <p className="font-semibold text-ink">Default Local Admin Login</p>
          <p className="mt-1">
            Email: <code className="font-mono text-rose">admin@chefni.com</code> • Password:{" "}
            <code className="font-mono text-rose">chefni123</code>
          </p>
        </div>

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs font-semibold text-ink-soft hover:text-rose">
            ← Back to Chefni Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
