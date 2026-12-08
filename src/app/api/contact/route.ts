import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  subject: z.string().trim().min(2).max(180),
  message: z.string().trim().min(10).max(4000),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check your contact form fields." },
        { status: 400 }
      );
    }

    if (isSupabaseConfigured()) {
      const admin = getSupabaseAdmin();
      const { error } = await admin.from("contact_messages").insert({
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
        status: "NEW",
      });
      if (error) {
        return NextResponse.json({ error: "Unable to save message." }, { status: 500 });
      }

      // Alert super admins via notifications table
      const { data: admins } = await admin
        .from("users")
        .select("id")
        .eq("role", "SUPER_ADMIN");

      if (admins && admins.length > 0) {
        await admin.from("notifications").insert(
          admins.map((a) => ({
            user_id: a.id,
            type: "CONTACT_MESSAGE",
            title: `New contact message: ${parsed.data.subject}`,
            body: `From ${parsed.data.name} (${parsed.data.email})`,
            action_url: "/app/admin",
          }))
        );
      }
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
}
