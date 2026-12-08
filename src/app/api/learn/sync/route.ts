import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const syncSchema = z.object({
  items: z.array(
    z.object({
      lessonId: z.string().min(1).max(80),
      completed: z.boolean(),
      score: z.coerce.number().int().min(0).max(100),
    })
  ),
});

export async function POST(req: Request) {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;

  const parsed = syncSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid sync data" }, { status: 400 });

  const admin = getSupabaseAdmin();
  const rows = parsed.data.items.map((item) => ({
    user_id: auth.user.id,
    lesson_id: item.lessonId,
    completed: item.completed,
    score: item.score,
    updated_at: new Date().toISOString(),
  }));

  const { error } = await admin
    .from("learn_progress")
    .upsert(rows, { onConflict: "user_id,lesson_id" });

  if (error) return NextResponse.json({ error: "Sync failed" }, { status: 500 });
  return NextResponse.json({ ok: true, syncedCount: rows.length });
}
