import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser, recordAuditLog } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { dispatchNotification } from "@/lib/notifications/dispatch";

const kycDecisionSchema = z.object({
  attemptId: z.string().uuid(),
  teacherId: z.string().uuid(),
  decision: z.enum(["APPROVE", "REJECT", "RETEST"]),
  notes: z.string().max(1000).optional(),
});

export async function POST(req: Request) {
  const auth = await requireApiUser(["SUPER_ADMIN"], { allowDuringImpersonation: false });
  if ("error" in auth) return auth.error;

  const parsed = kycDecisionSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid KYC decision" }, { status: 400 });

  const { attemptId, teacherId, decision, notes } = parsed.data;
  const admin = getSupabaseAdmin();

  const { data: teacher } = await admin
    .from("teachers")
    .select("id, user_id")
    .eq("id", teacherId)
    .single();
  if (!teacher) return NextResponse.json({ error: "Teacher not found" }, { status: 404 });

  const attemptStatus =
    decision === "APPROVE"
      ? "APPROVED"
      : decision === "REJECT"
        ? "REJECTED"
        : "RETEST_REQUESTED";

  const teacherStatus =
    decision === "APPROVE"
      ? "ACTIVE"
      : decision === "REJECT"
        ? "REJECTED"
        : "RETEST_REQUIRED";

  await admin
    .from("kyc_attempts")
    .update({
      status: attemptStatus,
      reviewed_by: auth.user.id,
      reviewed_at: new Date().toISOString(),
      reviewer_notes: notes || null,
    })
    .eq("id", attemptId);

  await admin
    .from("teachers")
    .update({
      status: teacherStatus,
      kyc_rejection_reason: decision === "APPROVE" ? null : notes || "Review notes added",
      ...(decision === "APPROVE"
        ? { kyc_approved_at: new Date().toISOString(), kyc_approved_by: auth.user.id }
        : {}),
    })
    .eq("id", teacher.id);

  await recordAuditLog({
    actorUserId: auth.user.id,
    action: `KYC_${decision}`,
    targetTable: "teachers",
    targetId: teacher.id,
    details: { attemptId, notes },
  });

  await dispatchNotification({
    userId: teacher.user_id,
    type: "KYC_STATUS_UPDATE",
    title:
      decision === "APPROVE"
        ? "Congratulations! Your Teacher KYC is Approved"
        : decision === "RETEST"
          ? "Teacher KYC Retest Requested"
          : "Teacher KYC Application Update",
    body:
      decision === "APPROVE"
        ? "Your profile is now ACTIVE and visible to students for bookings."
        : notes || "Please review the admin feedback and update your submission.",
    actionUrl: decision === "APPROVE" ? "/app/teacher" : "/app/teacher/kyc",
  });

  return NextResponse.json({ ok: true, teacherStatus });
}
