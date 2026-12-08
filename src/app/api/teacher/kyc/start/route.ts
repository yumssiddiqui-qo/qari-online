import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function POST() {
  const auth = await requireApiUser(["TEACHER"]);
  if ("error" in auth) return auth.error;

  const admin = getSupabaseAdmin();
  const { data: teacher } = await admin
    .from("teachers")
    .select("id, status")
    .eq("user_id", auth.user.id)
    .single();

  if (!teacher) {
    return NextResponse.json({ error: "Teacher profile not found" }, { status: 404 });
  }

  if (teacher.status === "ACTIVE") {
    return NextResponse.json({ error: "KYC already approved." }, { status: 400 });
  }

  // Check previous attempts (max 3 attempts, 1 per 24h cooldown)
  const { data: attempts } = await admin
    .from("kyc_attempts")
    .select("id, attempt_number, status, started_at, expires_at, question_ids")
    .eq("teacher_id", teacher.id)
    .order("attempt_number", { ascending: false });

  const existingAttempts = attempts || [];

  // Resume active non-expired IN_PROGRESS attempt if one exists
  const activeAttempt = existingAttempts.find(
    (a) => a.status === "IN_PROGRESS" && new Date(a.expires_at).getTime() > Date.now()
  );

  if (activeAttempt) {
    const { data: qs } = await admin
      .from("kyc_questions")
      .select("id, question_type, topic, prompt_en, arabic_text, highlighted_segment, audio_sample_url, options")
      .in("id", activeAttempt.question_ids);

    return NextResponse.json({
      attemptId: activeAttempt.id,
      attemptNumber: activeAttempt.attempt_number,
      expiresAt: activeAttempt.expires_at,
      questions: qs || [], // NEVER include correct_option_id
    });
  }

  if (existingAttempts.length >= 3) {
    return NextResponse.json(
      { error: "Maximum 3 KYC attempts reached. Contact support for manual review." },
      { status: 403 }
    );
  }

  if (existingAttempts.length > 0) {
    const last = existingAttempts[0];
    const hoursSinceLast = (Date.now() - new Date(last.started_at).getTime()) / (1000 * 60 * 60);
    if (hoursSinceLast < 24 && last.status !== "RETEST_REQUESTED") {
      const waitHours = Math.ceil(24 - hoursSinceLast);
      return NextResponse.json(
        { error: `One attempt per 24 hours allowed. Please wait ~${waitHours} hour(s).` },
        { status: 429 }
      );
    }
  }

  // Server-side randomization: 1 AUDIO_RECITATION + 2 PRONUNCIATION_MCQ + 2 TAJWEED_MCQ
  const { data: allQuestions } = await admin
    .from("kyc_questions")
    .select("id, question_type, topic, prompt_en, arabic_text, highlighted_segment, audio_sample_url, options")
    .eq("active", true);

  if (!allQuestions || allQuestions.length < 5) {
    return NextResponse.json(
      { error: "KYC question bank is not seeded yet." },
      { status: 503 }
    );
  }

  const audioQs = shuffleArray(allQuestions.filter((q) => q.question_type === "AUDIO_RECITATION"));
  const pronQs = shuffleArray(allQuestions.filter((q) => q.question_type === "PRONUNCIATION_MCQ"));
  const tajweedQs = shuffleArray(allQuestions.filter((q) => q.question_type === "TAJWEED_MCQ"));

  const selected = [
    ...audioQs.slice(0, 1),
    ...pronQs.slice(0, 2),
    ...tajweedQs.slice(0, 2),
  ];

  const attemptNumber = existingAttempts.length + 1;
  const startedAt = new Date();
  const expiresAt = new Date(startedAt.getTime() + 8 * 60 * 1000); // Hard 8-minute limit

  const { data: created, error: createErr } = await admin
    .from("kyc_attempts")
    .insert({
      teacher_id: teacher.id,
      attempt_number: attemptNumber,
      question_ids: selected.map((q) => q.id),
      status: "IN_PROGRESS",
      started_at: startedAt.toISOString(),
      expires_at: expiresAt.toISOString(),
    })
    .select("id")
    .single();

  if (createErr || !created) {
    return NextResponse.json({ error: "Could not start KYC attempt." }, { status: 500 });
  }

  return NextResponse.json({
    attemptId: created.id,
    attemptNumber,
    expiresAt: expiresAt.toISOString(),
    questions: selected,
  });
}
