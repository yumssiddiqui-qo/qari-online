"use client";

import { useState } from "react";
import Link from "next/link";
import { UploadCloud, ArrowRight, CheckCircle2 } from "lucide-react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Input, Textarea, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function TeacherOnboardingPage() {
  const [gender, setGender] = useState<"MALE" | "FEMALE">("MALE");
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [languages, setLanguages] = useState("English, Arabic");
  const [specialties, setSpecialties] = useState("Nazra, Tajweed");
  const [qualifications, setQualifications] = useState("Ijazah in Hafs 'an Asim");
  const [yearsExperience, setYearsExperience] = useState(3);
  const [timezone, setTimezone] = useState(() =>
    typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC"
  );
  const [profileSaved, setProfileSaved] = useState(false);

  const [docType, setDocType] = useState("IJAZAH");
  const [docTitle, setDocTitle] = useState("Ijazah Certificate");
  const [uploadedDocs, setUploadedDocs] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setMsg("");

    const defaultAvail = [1, 2, 3, 4, 5].map((day) => ({
      dayOfWeek: day,
      startMinute: 540,
      endMinute: 1080,
    }));

    const res = await fetch("/api/teacher/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gender,
        headline,
        bio,
        languages: languages.split(",").map((s) => s.trim()).filter(Boolean),
        specialties: specialties.split(",").map((s) => s.trim()).filter(Boolean),
        qualifications: qualifications.split(",").map((s) => s.trim()).filter(Boolean),
        yearsExperience: Number(yearsExperience),
        timezone,
        availability: defaultAvail,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setErr(data.error || "Failed to save profile");
      return;
    }
    setProfileSaved(true);
    setMsg("Profile & weekly availability saved! Upload any certificates and take your KYC test.");
  }

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const fileInput = e.currentTarget.elements.namedItem("docFile") as HTMLInputElement;
    const file = fileInput?.files?.[0];
    if (!file) return;

    const fd = new FormData();
    fd.append("file", file);
    fd.append("docType", docType);
    fd.append("title", docTitle);

    const res = await fetch("/api/teacher/documents", { method: "POST", body: fd });
    const data = (await res.json()) as { error?: string; document?: { title: string } };
    if (!res.ok) {
      setErr(data.error || "Document upload failed");
      return;
    }
    setUploadedDocs((prev) => [...prev, data.document?.title || docTitle]);
    fileInput.value = "";
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">
          Teacher Onboarding &amp; Credential Upload
        </h1>
        <p className="text-sm text-[var(--muted)]">
          Your status stays <strong>PENDING_KYC</strong> until you complete your profile, pass the 8-minute KYC test, and receive admin approval.
        </p>
      </div>

      {err && <NoticeBox variant="danger">{err}</NoticeBox>}
      {msg && <NoticeBox variant="success">{msg}</NoticeBox>}

      <Card className="p-6">
        <h2 className="text-lg font-bold mb-4">1. Teaching Profile &amp; Availability</h2>
        <form onSubmit={saveProfile} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Gender</label>
              <Select value={gender} onChange={(e) => setGender(e.target.value as "MALE" | "FEMALE")}>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Years Experience</label>
              <Input
                type="number"
                min={0}
                max={60}
                value={yearsExperience}
                onChange={(e) => setYearsExperience(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Timezone</label>
              <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} required />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Headline</label>
            <Input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Certified Tajweed & Hifz Instructor with 6 Years Experience"
              minLength={10}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">Bio &amp; Teaching Approach</label>
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Describe your Ijazah lineage, student levels taught, and lesson structure..."
              minLength={20}
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">Languages</label>
              <Input value={languages} onChange={(e) => setLanguages(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Specialties</label>
              <Input value={specialties} onChange={(e) => setSpecialties(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Qualifications</label>
              <Input value={qualifications} onChange={(e) => setQualifications(e.target.value)} />
            </div>
          </div>

          <Button type="submit" variant="primary">
            {profileSaved ? "Update Profile" : "Save Profile & Default Availability"}
          </Button>
        </form>
      </Card>

      <Card className="p-6">
        <h2 className="text-lg font-bold mb-2">2. Upload Certificates to Private Storage</h2>
        <p className="text-xs text-[var(--muted)] mb-4">
          Accepted formats: PDF, PNG, JPEG, WEBP (max 10MB). Files are scanned and stored privately for Super Admin review.
        </p>

        <form onSubmit={handleUpload} className="grid gap-3 sm:grid-cols-4 items-end">
          <div>
            <label className="mb-1 block text-xs font-semibold">Document Type</label>
            <Select value={docType} onChange={(e) => setDocType(e.target.value)}>
              <option value="IJAZAH">Ijazah</option>
              <option value="HAFIZ_CERT">Hafiz Certificate</option>
              <option value="TAJWEED_CERT">Tajweed Certificate</option>
              <option value="ID_VERIFICATION">ID Verification</option>
            </Select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Title</label>
            <Input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">File</label>
            <Input name="docFile" type="file" accept=".pdf,image/*" required />
          </div>
          <Button type="submit" variant="outline">
            <UploadCloud className="h-4 w-4" />
            Upload
          </Button>
        </form>

        {uploadedDocs.length > 0 && (
          <ul className="mt-4 space-y-1.5 text-xs text-[var(--primary-dark)]">
            {uploadedDocs.map((d, i) => (
              <li key={i} className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                Uploaded: {d}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="flex justify-end">
        <Button asChild variant="gold" size="lg">
          <Link href="/app/teacher/kyc">
            Proceed to 8-Minute Teacher KYC Exam
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
