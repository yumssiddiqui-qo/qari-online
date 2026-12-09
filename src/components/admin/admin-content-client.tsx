"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, NoticeBox } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Select } from "@/components/ui/input";

type FaqItem = {
  id: string;
  slug: string;
  category: string;
  question: string;
  answer: string;
  is_published: boolean;
  updated_at: string;
};

type AuditRow = {
  id: string;
  action: string;
  target_table: string;
  target_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
  users: { full_name: string; email: string } | null;
};

export function AdminContentClient({
  faqs,
  audits,
}: {
  faqs: FaqItem[];
  audits: AuditRow[];
}) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState("Getting Started");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");

  const [broadcastRole, setBroadcastRole] = useState("ALL");
  const [broadcastTitle, setBroadcastTitle] = useState("Platform Announcement");
  const [broadcastMessage, setBroadcastMessage] = useState("");

  async function upsertFaq(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      const res = await fetch("/api/admin/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPSERT_FAQ",
          slug: slug || undefined,
          category,
          question,
          answer,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Failed to save FAQ");
        return;
      }
      setMsg("FAQ saved.");
      setSlug("");
      setQuestion("");
      setAnswer("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function sendBroadcast(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    setErr("");
    try {
      const res = await fetch("/api/admin/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "BROADCAST_ALERT",
          targetRole: broadcastRole,
          title: broadcastTitle,
          message: broadcastMessage,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Broadcast failed");
        return;
      }
      setMsg(`Broadcast sent to ${data.count ?? 0} users.`);
      setBroadcastMessage("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  function loadFaq(f: FaqItem) {
    setSlug(f.slug);
    setCategory(f.category);
    setQuestion(f.question);
    setAnswer(f.answer);
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="gold">Content</Badge>
        <h1 className="mt-2 text-2xl font-extrabold text-[var(--primary-dark)]">
          FAQ, Broadcast &amp; Audit Log
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Manage CMS FAQ entries, send platform alerts, and review admin audit history.
        </p>
      </div>

      {msg && <NoticeBox variant="success">{msg}</NoticeBox>}
      {err && <NoticeBox variant="danger">{err}</NoticeBox>}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-5 space-y-4">
          <h2 className="text-base font-bold text-[var(--primary-dark)]">Upsert FAQ Item</h2>
          <form onSubmit={upsertFaq} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Slug (optional)</label>
              <Input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="free-trial-policy"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Category</label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Question</label>
              <Input value={question} onChange={(e) => setQuestion(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Answer</label>
              <Textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                required
                className="min-h-[120px]"
              />
            </div>
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? "Saving…" : "Save FAQ"}
            </Button>
          </form>

          <div className="space-y-2 border-t border-[var(--border)] pt-4">
            <h3 className="text-sm font-bold">Published FAQ ({faqs.length})</h3>
            {faqs.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">No CMS FAQ rows yet.</p>
            ) : (
              faqs.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => loadFaq(f)}
                  className="w-full rounded-xl border border-[var(--border)] p-3 text-left hover:bg-[var(--surface-alt)]"
                >
                  <p className="text-xs font-semibold text-[var(--primary)]">{f.category}</p>
                  <p className="text-sm font-bold">{f.question}</p>
                </button>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="text-base font-bold text-[var(--primary-dark)]">Broadcast Alert</h2>
          <form onSubmit={sendBroadcast} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Audience</label>
              <Select
                value={broadcastRole}
                onChange={(e) => setBroadcastRole(e.target.value)}
              >
                <option value="ALL">All active users</option>
                <option value="STUDENT">Students only</option>
                <option value="TEACHER">Teachers only</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Title</label>
              <Input
                value={broadcastTitle}
                onChange={(e) => setBroadcastTitle(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Message</label>
              <Textarea
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
                required
                className="min-h-[120px]"
              />
            </div>
            <Button type="submit" variant="gold" disabled={busy}>
              {busy ? "Sending…" : "Send Broadcast"}
            </Button>
          </form>
        </Card>
      </div>

      <Card className="p-5 space-y-3">
        <h2 className="text-base font-bold text-[var(--primary-dark)]">
          Audit Log ({audits.length})
        </h2>
        {audits.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No admin actions logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr>
                  <th className="px-2 py-2">When</th>
                  <th className="px-2 py-2">Actor</th>
                  <th className="px-2 py-2">Action</th>
                  <th className="px-2 py-2">Target</th>
                </tr>
              </thead>
              <tbody>
                {audits.map((a) => (
                  <tr key={a.id} className="border-t border-[var(--border)]">
                    <td className="px-2 py-2 whitespace-nowrap text-xs text-[var(--muted)]">
                      {new Date(a.created_at).toLocaleString()}
                    </td>
                    <td className="px-2 py-2">
                      <p className="font-semibold">{a.users?.full_name || "System"}</p>
                      <p className="text-xs text-[var(--muted)]">{a.users?.email}</p>
                    </td>
                    <td className="px-2 py-2 font-semibold text-[var(--primary-dark)]">
                      {a.action}
                    </td>
                    <td className="px-2 py-2 text-xs">
                      {a.target_table}
                      {a.target_id ? ` · ${a.target_id}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
