"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Card, NoticeBox } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function VerifyEmailInner() {
  const params = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState<"verifying" | "ok" | "error">("verifying");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      return;
    }
    fetch("/api/auth/token-actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify-email", token }),
    })
      .then((res) => setStatus(res.ok ? "ok" : "error"))
      .catch(() => setStatus("error"));
  }, [token]);

  return (
    <Card className="mx-auto max-w-md p-6 text-center space-y-4">
      {status === "verifying" && <p className="text-sm">Verifying your email...</p>}
      {status === "ok" && (
        <NoticeBox variant="success" title="Email Verified">
          Your email address is now verified.
        </NoticeBox>
      )}
      {status === "error" && (
        <NoticeBox variant="danger" title="Verification Failed">
          This verification link is invalid or expired.
        </NoticeBox>
      )}
      <Button asChild variant="primary">
        <Link href="/app">Continue to App</Link>
      </Button>
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-14">
      <Suspense fallback={<p className="text-center text-sm">Loading...</p>}>
        <VerifyEmailInner />
      </Suspense>
    </section>
  );
}
