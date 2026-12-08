import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { AdminKycClient, type KycQueueItem } from "@/components/admin/admin-kyc-client";

export const dynamic = "force-dynamic";

export default async function AdminKycPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") redirect("/app");

  const items: KycQueueItem[] = [];

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const { data: attempts } = await admin
      .from("kyc_attempts")
      .select(
        "id, teacher_id, attempt_number, status, mcq_score, mcq_total, submitted_at, teachers(id, status, users!teachers_user_id_fkey(full_name, email))"
      )
      .in("status", ["SUBMITTED", "RETEST_REQUESTED"])
      .order("submitted_at", { ascending: false })
      .limit(30);

    for (const att of attempts || []) {
      const tObj = Array.isArray(att.teachers) ? att.teachers[0] : att.teachers;
      const tUser =
        tObj && typeof tObj === "object" && "users" in tObj
          ? Array.isArray((tObj as { users: unknown }).users)
            ? (tObj as { users: { full_name?: string; email?: string }[] }).users[0]
            : (tObj as { users: { full_name?: string; email?: string } | null }).users
          : null;

      const [{ data: answers }, { data: docs }] = await Promise.all([
        admin
          .from("kyc_answers")
          .select("audio_storage_path")
          .eq("attempt_id", att.id)
          .not("audio_storage_path", "is", null)
          .limit(1),
        admin
          .from("teacher_documents")
          .select("id, doc_type, title, storage_path")
          .eq("teacher_id", att.teacher_id),
      ]);

      let audioSignedUrl: string | null = null;
      const audioPath = answers?.[0]?.audio_storage_path;
      if (audioPath) {
        const { data: signed } = await admin.storage
          .from("kyc-recordings")
          .createSignedUrl(audioPath, 3600);
        audioSignedUrl = signed?.signedUrl || null;
      }

      const docsWithUrls = await Promise.all(
        (docs || []).map(async (d) => {
          const { data: signedDoc } = await admin.storage
            .from("teacher-documents")
            .createSignedUrl(d.storage_path, 3600);
          return {
            id: d.id,
            docType: d.doc_type,
            title: d.title,
            signedUrl: signedDoc?.signedUrl || null,
          };
        })
      );

      items.push({
        attemptId: att.id,
        teacherId: att.teacher_id,
        teacherName: tUser?.full_name || "Teacher",
        teacherEmail: tUser?.email || "",
        teacherStatus: (tObj as { status?: string } | null)?.status || "KYC_REVIEW",
        attemptNumber: att.attempt_number,
        mcqScore: att.mcq_score,
        mcqTotal: att.mcq_total,
        submittedAt: att.submitted_at,
        audioSignedUrl,
        documents: docsWithUrls,
      });
    }
  }

  return <AdminKycClient items={items} />;
}
