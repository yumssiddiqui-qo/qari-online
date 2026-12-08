import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";

const messageSchema = z.object({
  action: z.literal("message"),
  anonymousId: z.string().min(4).max(128),
  sessionId: z.string().uuid().nullable().optional(),
  visitorName: z.string().max(120).optional(),
  sender: z.enum(["USER", "BOT"]),
  content: z.string().min(1).max(3000),
  matchedFaqId: z.string().max(120).optional(),
});

const handoffSchema = z.object({
  action: z.literal("handoff"),
  anonymousId: z.string().min(4).max(128),
  sessionId: z.string().uuid().nullable().optional(),
  name: z.string().min(1).max(120),
  contact: z.string().min(3).max(180),
  topic: z.string().min(2).max(180),
  message: z.string().min(5).max(3000),
});

export async function POST(req: Request) {
  try {
    const json = await req.json();
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ ok: true, sessionId: null });
    }

    const admin = getSupabaseAdmin();

    if (json?.action === "handoff") {
      const parsed = handoffSchema.safeParse(json);
      if (!parsed.success) {
        return NextResponse.json({ error: "Invalid support request" }, { status: 400 });
      }

      const { data: ticket, error } = await admin
        .from("support_tickets")
        .insert({
          chat_session_id: parsed.data.sessionId || null,
          name: parsed.data.name,
          contact: parsed.data.contact,
          topic: parsed.data.topic,
          message: parsed.data.message,
          status: "OPEN",
        })
        .select("id")
        .single();

      if (error) {
        return NextResponse.json({ error: "Failed to submit ticket" }, { status: 500 });
      }

      const { data: admins } = await admin.from("users").select("id").eq("role", "SUPER_ADMIN");
      if (admins && admins.length > 0) {
        await admin.from("notifications").insert(
          admins.map((a) => ({
            user_id: a.id,
            type: "HUMAN_CHAT_REQUEST",
            title: `Human support request: ${parsed.data.topic}`,
            body: `${parsed.data.name} (${parsed.data.contact}) requested human assistance.`,
            action_url: "/app/admin",
            metadata: { ticketId: ticket.id },
          }))
        );
      }

      return NextResponse.json({ ok: true, ticketId: ticket.id });
    }

    const parsed = messageSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid chat payload" }, { status: 400 });
    }

    let sessionId = parsed.data.sessionId || null;
    if (!sessionId) {
      const { data: existing } = await admin
        .from("chat_sessions")
        .select("id")
        .eq("anonymous_id", parsed.data.anonymousId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existing) {
        sessionId = existing.id;
      } else {
        const { data: created } = await admin
          .from("chat_sessions")
          .insert({
            anonymous_id: parsed.data.anonymousId,
            visitor_name: parsed.data.visitorName || null,
          })
          .select("id")
          .single();
        sessionId = created?.id || null;
      }
    }

    if (sessionId) {
      await admin.from("chat_messages").insert({
        session_id: sessionId,
        sender: parsed.data.sender,
        content: parsed.data.content,
        matched_faq_id: parsed.data.matchedFaqId || null,
      });
    }

    return NextResponse.json({ ok: true, sessionId });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
