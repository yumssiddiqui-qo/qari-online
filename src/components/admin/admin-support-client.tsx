"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, NoticeBox } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

type Ticket = {
  id: string;
  name: string;
  contact: string;
  topic: string;
  message: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
};

type Dispute = {
  id: string;
  category: string;
  description: string;
  status: string;
  resolution_notes: string | null;
  created_at: string;
};

type ContactMsg = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
};

type ChatSession = {
  id: string;
  visitor_name: string | null;
  anonymous_id: string;
  created_at: string;
  chat_messages: { sender: string; content: string; created_at: string }[];
};

export function AdminSupportClient({
  tickets,
  disputes,
  contacts,
  chats,
}: {
  tickets: Ticket[];
  disputes: Dispute[];
  contacts: ContactMsg[];
  chats: ChatSession[];
}) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [ticketNotes, setTicketNotes] = useState<Record<string, string>>({});
  const [disputeNotes, setDisputeNotes] = useState<Record<string, string>>({});
  const [openChat, setOpenChat] = useState<string | null>(chats[0]?.id || null);

  async function runAction(action: string, payload: Record<string, unknown>, key: string) {
    setBusy(key);
    setMsg("");
    setErr("");
    try {
      const res = await fetch("/api/admin/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error || "Action failed");
        return;
      }
      setMsg("Updated successfully.");
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="gold">Support</Badge>
        <h1 className="mt-2 text-2xl font-extrabold text-[var(--primary-dark)]">
          Support, Chats &amp; Disputes
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Handle human handoffs, read Help Bot transcripts, resolve disputes, and review contact form messages.
        </p>
      </div>

      {msg && <NoticeBox variant="success">{msg}</NoticeBox>}
      {err && <NoticeBox variant="danger">{err}</NoticeBox>}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-bold text-[var(--primary-dark)]">
            Support Tickets ({tickets.length})
          </h2>
          {tickets.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No tickets yet.</p>
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">
                      {t.topic} · {t.name}
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      {t.contact} · {new Date(t.created_at).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant={t.status === "RESOLVED" || t.status === "CLOSED" ? "green" : "orange"}>
                    {t.status}
                  </Badge>
                </div>
                <p className="text-sm text-[var(--text)]">{t.message}</p>
                {t.status !== "RESOLVED" && t.status !== "CLOSED" && (
                  <>
                    <Textarea
                      placeholder="Admin notes"
                      value={ticketNotes[t.id] || t.admin_notes || ""}
                      onChange={(e) =>
                        setTicketNotes((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        disabled={busy === t.id}
                        onClick={() =>
                          runAction(
                            "RESOLVE_TICKET",
                            {
                              ticketId: t.id,
                              status: "RESOLVED",
                              adminNotes: ticketNotes[t.id] || "",
                            },
                            t.id
                          )
                        }
                      >
                        Resolve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy === `${t.id}-prog`}
                        onClick={() =>
                          runAction(
                            "RESOLVE_TICKET",
                            {
                              ticketId: t.id,
                              status: "IN_PROGRESS",
                              adminNotes: ticketNotes[t.id] || "",
                            },
                            `${t.id}-prog`
                          )
                        }
                      >
                        Mark In Progress
                      </Button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-bold text-[var(--primary-dark)]">
            Disputes ({disputes.length})
          </h2>
          {disputes.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No disputes yet.</p>
          ) : (
            disputes.map((d) => (
              <div key={d.id} className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold">{d.category}</p>
                  <Badge variant={d.status === "RESOLVED" || d.status === "CLOSED" ? "green" : "orange"}>
                    {d.status}
                  </Badge>
                </div>
                <p className="text-sm">{d.description}</p>
                {d.status !== "RESOLVED" && d.status !== "CLOSED" && (
                  <>
                    <Input
                      placeholder="Resolution notes"
                      value={disputeNotes[d.id] || ""}
                      onChange={(e) =>
                        setDisputeNotes((prev) => ({ ...prev, [d.id]: e.target.value }))
                      }
                    />
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={busy === d.id}
                      onClick={() =>
                        runAction(
                          "RESOLVE_DISPUTE",
                          {
                            disputeId: d.id,
                            status: "RESOLVED",
                            notes: disputeNotes[d.id] || "",
                          },
                          d.id
                        )
                      }
                    >
                      Resolve Dispute
                    </Button>
                  </>
                )}
              </div>
            ))
          )}
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-bold text-[var(--primary-dark)]">
            Contact Messages ({contacts.length})
          </h2>
          {contacts.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No contact messages.</p>
          ) : (
            contacts.map((c) => (
              <div key={c.id} className="rounded-xl border border-[var(--border)] p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold">{c.subject}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {c.name} · {c.email} · {new Date(c.created_at).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant={c.status === "NEW" ? "orange" : "gray"}>{c.status}</Badge>
                </div>
                <p className="text-sm">{c.message}</p>
                {c.status === "NEW" && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy === c.id}
                    onClick={() =>
                      runAction("MARK_CONTACT", { contactId: c.id, status: "READ" }, c.id)
                    }
                  >
                    Mark Read
                  </Button>
                )}
              </div>
            ))
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-bold text-[var(--primary-dark)]">
            Help Bot Transcripts ({chats.length})
          </h2>
          {chats.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No chat sessions yet.</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-2">
                {chats.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setOpenChat(c.id)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      openChat === c.id
                        ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-dark)]"
                        : "border-[var(--border)] text-[var(--muted)]"
                    }`}
                  >
                    {c.visitor_name || "Anonymous"} · {c.chat_messages?.length || 0} msgs
                  </button>
                ))}
              </div>
              {chats
                .filter((c) => c.id === openChat)
                .map((c) => (
                  <div key={c.id} className="max-h-80 space-y-2 overflow-y-auto rounded-xl bg-[var(--surface-alt)] p-3">
                    {(c.chat_messages || []).map((m, idx) => (
                      <div
                        key={`${c.id}-${idx}`}
                        className={`rounded-xl px-3 py-2 text-sm ${
                          m.sender === "USER"
                            ? "bg-[var(--surface)]"
                            : "bg-[var(--primary-soft)] text-[var(--primary-dark)]"
                        }`}
                      >
                        <p className="text-[10px] font-bold uppercase tracking-wide opacity-70">
                          {m.sender}
                        </p>
                        <p>{m.content}</p>
                      </div>
                    ))}
                  </div>
                ))}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
