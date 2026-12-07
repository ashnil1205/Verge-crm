
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-client";

const allowedAdmins = [
  "db35825e-cfa7-4844-8754-2d0bd871b66a",
  "aa0dd5a9-60a6-44cb-aeab-c348aa660f71",
];

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();

    setLoading(true);
    setError("");

    const supabase = createClient();

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      setError(error?.message || "Unable to sign in.");
      setLoading(false);
      return;
    }

    if (!allowedAdmins.includes(data.user.id)) {
      await supabase.auth.signOut();
      setError("You are not authorised to access Verge CRM.");
      setLoading(false);
      return;
    }

    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-[#080808] text-white flex items-center justify-center px-6 relative overflow-hidden">
      <div className="absolute w-[500px] h-[500px] rounded-full bg-[#caff32]/10 blur-[150px]" />

      <div className="relative w-full max-w-md">
        <div className="mb-12 text-center">
          <h1 className="text-6xl font-black tracking-tighter">
            VERGE<span className="text-[#caff32]">.</span>
          </h1>
          <p className="mt-3 text-xs tracking-[0.35em] text-gray-500 uppercase">
            Internal Management System
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-[#111111] p-8 md:p-10 shadow-2xl">
          <div className="mb-8">
            <p className="text-[#caff32] text-xs font-semibold tracking-widest uppercase">
              Welcome Back
            </p>
            <h2 className="mt-3 text-3xl font-semibold">
              Sign in to Verge.
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Access your agency workspace.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="text-xs text-gray-400 uppercase tracking-wider">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#1b1b1b] px-4 py-4 text-sm outline-none transition focus:border-[#caff32]"
              />
            </div>

            <div>
              <label className="text-xs text-gray-400 uppercase tracking-wider">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#1b1b1b] px-4 py-4 text-sm outline-none transition focus:border-[#caff32]"
              />
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#caff32] py-4 font-bold text-black transition hover:bg-[#b8ed20] disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign In →"}
            </button>
          </form>

          <div className="mt-8 border-t border-white/10 pt-6 text-center">
            <p className="text-xs text-gray-600">
              PRIVATE WORKSPACE · AUTHORISED PERSONNEL ONLY
            </p>
          </div>
        </div>

        <p className="mt-8 text-center text-xs text-gray-700">
          © 2026 VERGE. ALL RIGHTS RESERVED.
        </p>
      </div>
    </main>
  );
}
