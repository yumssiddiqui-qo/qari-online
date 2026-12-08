"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Ban, CheckCircle } from "lucide-react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function AdminUsersClient({
  users,
  bookings,
}: {
  users: { id: string; full_name: string; email: string; role: string; status: string; created_at: string }[];
  bookings: { id: string; subject: string; start_time: string; status: string; is_trial: boolean }[];
}) {
  const router = useRouter();
  const [msg, setMsg] = useState("");

  async function toggleStatus(userId: string, nextStatus: "ACTIVE" | "SUSPENDED") {
    const res = await fetch("/api/admin/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "USER_STATUS", userId, status: nextStatus }),
    });
    if (res.ok) {
      setMsg(`User updated to ${nextStatus}`);
      router.refresh();
    }
  }

  async function impersonateReadOnly(userId: string, role: string) {
    const res = await fetch("/api/admin/impersonate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUserId: userId }),
    });
    if (res.ok) {
      router.push(role === "TEACHER" ? "/app/teacher" : "/app/student");
      router.refresh();
    }
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">
        User Management &amp; Class Bookings
      </h1>

      {msg && <NoticeBox variant="success">{msg}</NoticeBox>}

      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-bold">Students &amp; Teachers</h2>
        <div className="space-y-2.5">
          {users.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] p-3 text-sm"
            >
              <div>
                <p className="font-bold">
                  {u.full_name}{" "}
                  <span className="font-normal text-xs text-[var(--muted)]">({u.email})</span>
                </p>
                <div className="flex gap-2 mt-1">
                  <Badge variant="gold">{u.role}</Badge>
                  <Badge variant={u.status === "ACTIVE" ? "green" : "red"}>{u.status}</Badge>
                </div>
              </div>
              {u.role !== "SUPER_ADMIN" && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => impersonateReadOnly(u.id, u.role)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Read-Only View
                  </Button>
                  {u.status === "ACTIVE" ? (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => toggleStatus(u.id, "SUSPENDED")}
                    >
                      <Ban className="h-3.5 w-3.5" />
                      Suspend
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => toggleStatus(u.id, "ACTIVE")}
                    >
                      <CheckCircle className="h-3.5 w-3.5" />
                      Activate
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6 space-y-3">
        <h2 className="text-lg font-bold">Recent Class Bookings</h2>
        {bookings.map((b) => (
          <div key={b.id} className="flex items-center justify-between rounded-xl bg-[var(--surface-alt)] p-3 text-xs">
            <span className="font-bold">
              {b.is_trial ? "Trial" : b.subject} — {new Date(b.start_time).toLocaleString()}
            </span>
            <Badge variant={b.status === "CANCELLED" ? "red" : "green"}>{b.status}</Badge>
          </div>
        ))}
      </Card>
    </div>
  );
}
