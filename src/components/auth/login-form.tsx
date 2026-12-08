"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock } from "lucide-react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    let anonId: string | undefined;
    try {
      anonId = localStorage.getItem("qari_anon_chat_id") || undefined;
    } catch {
      anonId = undefined;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, anonymousChatId: anonId }),
      });
      const data = (await res.json()) as { error?: string; redirectTo?: string };
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
        setLoading(false);
        return;
      }

      router.push(data.redirectTo || "/app");
      router.refresh();
    } catch {
      setError("Network error during sign in.");
      setLoading(false);
    }
  }

  return (
    <Card className="mx-auto max-w-md p-6 sm:p-8">
      {error && (
        <NoticeBox variant="danger" title="Sign In Failed" className="mb-4">
          {error}
        </NoticeBox>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold">
            Email Address
          </label>
          <Input
            id="login-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="text-xs font-semibold">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[var(--primary)] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <Input
            id="login-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
          <Lock className="h-4 w-4" />
          {loading ? "Signing in..." : "Sign In"}
        </Button>

        <p className="text-center text-xs text-[var(--muted)]">
          New to Qari Online?{" "}
          <Link href="/signup" className="font-semibold text-[var(--primary)] underline">
            Create an account
          </Link>
        </p>
      </form>
    </Card>
  );
}
