"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Fuse from "fuse.js";
import { MessageCircle, X, Send, UserCheck, Sparkles, Cpu } from "lucide-react";
import { FAQ_ITEMS } from "@/data/faq";
import { DEFAULT_PLANS } from "@/data/plans";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

interface ChatMessageItem {
  id: string;
  sender: "USER" | "BOT";
  content: string;
  matchedFaqId?: string;
}

const FATWA_KEYWORDS = [
  "fatwa",
  "halal",
  "haram",
  "makruh",
  "permissible",
  "ruling",
  "divorce",
  "talaq",
  "inheritance",
  "zakat",
  "fiqh",
  "sin",
  "wudu",
  "ghusl",
  "prayer valid",
];

function isReligiousRulingQuery(text: string): boolean {
  const lower = text.toLowerCase();
  return FATWA_KEYWORDS.some((kw) => lower.includes(kw));
}

export function HelpBotWidget() {
  const [open, setOpen] = useState(false);
  const [visitorName, setVisitorName] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [anonId, setAnonId] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState("");
  const [showHumanForm, setShowHumanForm] = useState(false);
  const [humanContact, setHumanContact] = useState("");
  const [humanTopic, setHumanTopic] = useState("Trial Class & Pricing");
  const [humanMessage, setHumanMessage] = useState("");
  const [humanSubmitted, setHumanSubmitted] = useState(false);
  const [webGpuAvailable, setWebGpuAvailable] = useState(false);
  const [aiOptIn, setAiOptIn] = useState(false);
  const [aiStatus, setAiStatus] = useState<"idle" | "loading" | "ready" | "fallback">("idle");
  // Optional WebLLM engine (loaded only when package + WebGPU are available)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const webLlmEngineRef = useRef<any>(null);

  // Fuse.js matcher over FAQ + Pricing
  const fuse = useMemo(() => {
    const pricingDocs = DEFAULT_PLANS.map((p) => ({
      id: `plan-${p.slug}`,
      question: `${p.name} plan pricing`,
      answer: `${p.name} is $${(p.monthlyPriceUsdCents / 100).toFixed(0)}/month for ${p.classesPerMonth} classes (${p.classDurationMinutes} min each). ${p.description}`,
      keywords: [p.name.toLowerCase(), "price", "plan", "cost", "monthly"],
    }));

    return new Fuse([...FAQ_ITEMS, ...pricingDocs], {
      keys: [
        { name: "question", weight: 0.45 },
        { name: "keywords", weight: 0.35 },
        { name: "answer", weight: 0.2 },
      ],
      threshold: 0.45,
      includeScore: true,
    });
  }, []);

  useEffect(() => {
    try {
      let id = localStorage.getItem("qari_anon_chat_id");
      if (!id) {
        id = crypto.randomUUID();
        localStorage.setItem("qari_anon_chat_id", id);
      }
      setAnonId(id);

      const savedName = localStorage.getItem("qari_visitor_name") || "";
      if (savedName) {
        setVisitorName(savedName);
        setMessages([
          {
            id: "greet-1",
            sender: "BOT",
            content: `Assalamu Alaikum ${savedName}! Ask me about our trial classes, plans ($15–$45/mo), female teachers, or LiveKit classroom.`,
          },
        ]);
      }

      if (typeof navigator !== "undefined" && "gpu" in navigator) {
        setWebGpuAvailable(true);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  async function persistMessage(sender: "USER" | "BOT", content: string, matchedFaqId?: string, overrideName?: string) {
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "message",
          anonymousId: anonId,
          sessionId,
          visitorName: overrideName || visitorName,
          sender,
          content,
          matchedFaqId,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { sessionId?: string };
        if (data.sessionId && !sessionId) setSessionId(data.sessionId);
      }
    } catch {
      // non-blocking persistence
    }
  }

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) return;
    setVisitorName(cleaned);
    try {
      localStorage.setItem("qari_visitor_name", cleaned);
    } catch {
      // ignore
    }
    const greeting = `Assalamu Alaikum ${cleaned}! How can I help you today? You can ask about pricing, free trials, female teachers, or request to talk to a human.`;
    setMessages([{ id: "greet-1", sender: "BOT", content: greeting }]);
    await persistMessage("BOT", greeting, undefined, cleaned);
  }

  async function enableLocalWebLlm() {
    if (!webGpuAvailable || aiStatus === "loading" || aiStatus === "ready") return;
    setAiOptIn(true);
    setAiStatus("loading");
    try {
      // Optional package: skip bundling if not installed (FAQ matcher remains default)
      const mod = await import(
        /* webpackIgnore: true */
        "@mlc-ai/web-llm"
      ).catch(() => null);
      if (!mod) {
        setAiStatus("fallback");
        return;
      }
      const engine = await mod.CreateMLCEngine("Llama-3.2-1B-Instruct-q4f16_1-MLC");
      webLlmEngineRef.current = engine;
      setAiStatus("ready");
    } catch {
      setAiStatus("fallback");
    }
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");

    const userMsg: ChatMessageItem = {
      id: `u-${Date.now()}`,
      sender: "USER",
      content: text,
    };
    setMessages((prev) => [...prev, userMsg]);
    await persistMessage("USER", text);

    let reply = "";
    let matchedId: string | undefined;

    // Strict religious ruling guardrail
    if (isReligiousRulingQuery(text)) {
      reply =
        "I only assist with Qari Online schedules, pricing, teacher discovery, and technical support. For religious rulings (fatwas) or Fiqh questions, please ask your verified Quran teacher in class or consult a qualified Islamic scholar.";
    } else if (aiOptIn && aiStatus === "ready" && webLlmEngineRef.current) {
      try {
        const res = await webLlmEngineRef.current.chat.completions.create({
          messages: [
            {
              role: "system",
              content:
                "You are Qari Online's concise support assistant. Answer only about Qari Online plans ($15 Starter, $30 Growth, $45 Premium), free 25-min trial, KYC-verified male and female teachers, and LiveKit classroom. Never give fatwas or religious rulings; refer those to a teacher or scholar.",
            },
            { role: "user", content: text },
          ],
          max_tokens: 180,
        });
        reply = res.choices?.[0]?.message?.content || "";
      } catch {
        reply = "";
      }
    }

    if (!reply) {
      const results = fuse.search(text);
      if (results.length > 0 && (results[0].score ?? 1) < 0.55) {
        reply = results[0].item.answer;
        matchedId = results[0].item.id;
      } else {
        reply =
          "I couldn't find an exact match in our FAQ. You can ask about free trials, monthly plans ($15–$45), female teachers, or click 'Talk to a human' below to message our support team.";
      }
    }

    const botMsg: ChatMessageItem = {
      id: `b-${Date.now()}`,
      sender: "BOT",
      content: reply,
      matchedFaqId: matchedId,
    };
    setMessages((prev) => [...prev, botMsg]);
    await persistMessage("BOT", reply, matchedId);
  }

  async function handleHumanSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!humanContact.trim() || !humanMessage.trim()) return;
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "handoff",
        anonymousId: anonId,
        sessionId,
        name: visitorName || nameInput || "Website Visitor",
        contact: humanContact.trim(),
        topic: humanTopic,
        message: humanMessage.trim(),
      }),
    });
    if (res.ok) {
      setHumanSubmitted(true);
      setShowHumanForm(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `handoff-${Date.now()}`,
          sender: "BOT",
          content: "Your request has been sent to our human support team! An admin has been alerted and will reply shortly.",
        },
      ]);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {!open ? (
        <Button
          variant="primary"
          size="lg"
          onClick={() => setOpen(true)}
          aria-label="Open Qari Online Help Assistant"
          className="rounded-full shadow-qari"
        >
          <MessageCircle className="h-5 w-5" />
          <span className="hidden sm:inline">Help &amp; Trial Chat</span>
        </Button>
      ) : (
        <div
          role="dialog"
          aria-label="Qari Online Help Chat"
          className="flex h-[500px] w-[340px] flex-col overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface)] shadow-qari sm:w-[380px]"
        >
          <div className="flex items-center justify-between bg-[var(--primary-dark)] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--gold)]" />
              <div>
                <p className="text-sm font-bold leading-tight">Qari Online Help</p>
                <p className="text-[11px] text-white/75">
                  {aiStatus === "ready" ? "On-device WebGPU AI active" : "Instant FAQ & Support"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1 text-white/80 hover:bg-white/10 hover:text-white"
              aria-label="Close help chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {!visitorName ? (
            <form onSubmit={handleSaveName} className="flex flex-1 flex-col justify-center gap-4 p-5">
              <div className="space-y-1.5">
                <p className="text-base font-bold text-[var(--text)]">Assalamu Alaikum!</p>
                <p className="text-sm text-[var(--muted)]">
                  Before we start, what is your first name so we can personalize your help session?
                </p>
              </div>
              <Input
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Your name (e.g. Sarah)"
                required
                aria-label="Your name"
              />
              <Button type="submit" variant="primary" className="w-full">
                Start Chat
              </Button>
            </form>
          ) : (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto bg-[var(--bg)] p-4">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm ${
                      m.sender === "USER"
                        ? "ml-auto bg-[var(--primary)] text-white"
                        : "bg-[var(--surface)] text-[var(--text)] border border-[var(--border)]"
                    }`}
                  >
                    {m.content}
                  </div>
                ))}

                {showHumanForm && !humanSubmitted && (
                  <form
                    onSubmit={handleHumanSubmit}
                    className="space-y-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5"
                  >
                    <p className="text-xs font-bold text-[var(--primary-dark)]">
                      Talk to a Human Advisor
                    </p>
                    <Input
                      value={humanContact}
                      onChange={(e) => setHumanContact(e.target.value)}
                      placeholder="Email or WhatsApp / Phone"
                      required
                    />
                    <Input
                      value={humanTopic}
                      onChange={(e) => setHumanTopic(e.target.value)}
                      placeholder="Topic"
                      required
                    />
                    <Textarea
                      value={humanMessage}
                      onChange={(e) => setHumanMessage(e.target.value)}
                      placeholder="How can our team help?"
                      className="min-h-[70px]"
                      required
                    />
                    <div className="flex gap-2">
                      <Button type="submit" size="sm" variant="primary" className="flex-1">
                        Send Request
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setShowHumanForm(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                )}
              </div>

              <div className="border-t border-[var(--border)] bg-[var(--surface)] px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowHumanForm(true)}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--primary)] hover:underline"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Talk to a human
                </button>
                {webGpuAvailable && aiStatus === "idle" && (
                  <button
                    type="button"
                    onClick={enableLocalWebLlm}
                    className="inline-flex items-center gap-1 text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    <Cpu className="h-3.5 w-3.5" />
                    Enable Local AI
                  </button>
                )}
                {aiStatus === "loading" && (
                  <span className="text-[var(--muted)]">Loading WebGPU AI…</span>
                )}
              </div>

              <form
                onSubmit={handleSend}
                className="flex items-center gap-2 border-t border-[var(--border)] bg-[var(--surface)] p-3"
              >
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about plans, trials, teachers..."
                  className="h-10"
                  aria-label="Chat message"
                />
                <Button type="submit" size="icon" variant="primary" aria-label="Send message">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}
