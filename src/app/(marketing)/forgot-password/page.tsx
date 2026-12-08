"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card, NoticeBox } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

function ForgotPasswordInner() {
  const params = useSearchParams();
  const token = params.get("token");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    await fetch("/api/auth/token-actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "forgot-password", email }),
    });
    setDone(true);
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/auth/token-actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset-password", token, password }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error || "Invalid or expired reset link.");
      return;
    }
    setDone(true);
  }

  return (
    <Card className="mx-auto max-w-md p-6 sm:p-8">
      {done ? (
        <NoticeBox variant="success" title={token ? "Password Updated" : "Check Your Email"}>
          {token
            ? "Your password has been updated and active sessions revoked. You may now log in."
            : "If an account exists for that email, we sent a password reset link."}
          <div className="mt-3">
            <Button asChild size="sm" variant="primary">
              <Link href="/login">Go to Login</Link>
            </Button>
          </div>
        </NoticeBox>
      ) : token ? (
        <form onSubmit={handleReset} className="space-y-4">
          {error && <NoticeBox variant="danger">{error}</NoticeBox>}
          <div>
            <label className="mb-1.5 block text-xs font-semibold">New Password (8+ chars)</label>
            <Input
              type="password"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <Button type="submit" variant="primary" className="w-full">
            Reset Password
          </Button>
        </form>
      ) : (
        <form onSubmit={handleRequest} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Account Email</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <Button type="submit" variant="primary" className="w-full">
            Send Reset Link
          </Button>
        </form>
      )}
    </Card>
  );
}

export default function ForgotPasswordPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
      <h1 className="mb-6 text-center text-3xl font-extrabold text-[var(--primary-dark)]">
        Account Password Recovery
      </h1>
      <Suspense fallback={<p className="text-center text-sm">Loading...</p>}>
        <ForgotPasswordInner />
      </Suspense>
    </section>
  );
}
