import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { AdminSupportClient } from "@/components/admin/admin-support-client";

export const dynamic = "force-dynamic";

export default async function AdminSupportPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") redirect("/app");

  let tickets: {
    id: string;
    name: string;
    contact: string;
    topic: string;
    message: string;
    status: string;
    admin_notes: string | null;
    created_at: string;
  }[] = [];
  let disputes: {
    id: string;
    category: string;
    description: string;
    status: string;
    resolution_notes: string | null;
    created_at: string;
  }[] = [];
  let contacts: {
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: string;
    created_at: string;
  }[] = [];
  let chats: {
    id: string;
    visitor_name: string | null;
    anonymous_id: string;
    created_at: string;
    chat_messages: { sender: string; content: string; created_at: string }[];
  }[] = [];

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const [ticketRes, disputeRes, contactRes, chatRes] = await Promise.all([
      admin
        .from("support_tickets")
        .select("id, name, contact, topic, message, status, admin_notes, created_at")
        .order("created_at", { ascending: false })
        .limit(40),
      admin
        .from("disputes")
        .select("id, category, description, status, resolution_notes, created_at")
        .order("created_at", { ascending: false })
        .limit(40),
      admin
        .from("contact_messages")
        .select("id, name, email, subject, message, status, created_at")
        .order("created_at", { ascending: false })
        .limit(40),
      admin
        .from("chat_sessions")
        .select(
          "id, visitor_name, anonymous_id, created_at, chat_messages(sender, content, created_at)"
        )
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    tickets = ticketRes.data || [];
    disputes = disputeRes.data || [];
    contacts = contactRes.data || [];
    chats = (chatRes.data || []).map((c) => ({
      ...c,
      chat_messages: (c.chat_messages || []).sort(
        (a: { created_at: string }, b: { created_at: string }) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      ),
    })) as typeof chats;
  }

  return (
    <AdminSupportClient
      tickets={tickets}
      disputes={disputes}
      contacts={contacts}
      chats={chats}
    />
  );
}
