import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
]);
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB

/**
 * Pluggable virus scan hook (ready for ClamAV / Cloudmersive / external AV scanner).
 * Checks magic-byte sanity and blocks executable signatures before upload.
 */
async function runVirusScanHook(buffer: Uint8Array, mimeType: string): Promise<"CLEAN" | "INFECTED"> {
  // Reject MZ/PE executables or ELF binaries masquerading as documents
  if (buffer.length >= 2 && buffer[0] === 0x4d && buffer[1] === 0x5a) return "INFECTED";
  if (buffer.length >= 4 && buffer[0] === 0x7f && buffer[1] === 0x45 && buffer[2] === 0x4c && buffer[3] === 0x46) {
    return "INFECTED";
  }
  if (mimeType === "application/pdf" && buffer.length >= 4) {
    const header = String.fromCharCode(buffer[0], buffer[1], buffer[2], buffer[3]);
    if (header !== "%PDF") return "INFECTED";
  }
  return "CLEAN";
}

export async function POST(req: Request) {
  const auth = await requireApiUser(["TEACHER"]);
  if ("error" in auth) return auth.error;

  const formData = await req.formData();
  const file = formData.get("file");
  const docType = String(formData.get("docType") || "IJAZAH");
  const title = String(formData.get("title") || "Certificate").slice(0, 120);

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only PDF, JPEG, PNG, or WEBP files are permitted." },
      { status: 400 }
    );
  }
  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "File size must be under 10 MB." },
      { status: 400 }
    );
  }

  const validDocTypes = ["IJAZAH", "HAFIZ_CERT", "TAJWEED_CERT", "ID_VERIFICATION", "OTHER"];
  if (!validDocTypes.includes(docType)) {
    return NextResponse.json({ error: "Invalid document type" }, { status: 400 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const scanResult = await runVirusScanHook(bytes, file.type);
  if (scanResult !== "CLEAN") {
    return NextResponse.json(
      { error: "File rejected by security/virus scan." },
      { status: 400 }
    );
  }

  const admin = getSupabaseAdmin();
  const { data: teacher } = await admin
    .from("teachers")
    .select("id")
    .eq("user_id", auth.user.id)
    .single();

  if (!teacher) {
    return NextResponse.json({ error: "Teacher profile missing" }, { status: 404 });
  }

  const safeExt = file.type === "application/pdf" ? "pdf" : file.type.split("/")[1] || "bin";
  const storagePath = `teachers/${teacher.id}/${Date.now()}-${docType.toLowerCase()}.${safeExt}`;

  const { error: uploadErr } = await admin.storage
    .from("teacher-documents")
    .upload(storagePath, bytes, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    return NextResponse.json(
      {
        error:
          "Private Storage bucket 'teacher-documents' upload failed. Ensure the bucket exists in Supabase Storage.",
      },
      { status: 500 }
    );
  }

  const { data: docRow, error: insertErr } = await admin
    .from("teacher_documents")
    .insert({
      teacher_id: teacher.id,
      doc_type: docType,
      title,
      storage_path: storagePath,
      mime_type: file.type,
      file_size_bytes: file.size,
      virus_scan_status: scanResult,
    })
    .select("id, doc_type, title, created_at")
    .single();

  if (insertErr) {
    return NextResponse.json({ error: "Failed to record document metadata." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, document: docRow });
}
