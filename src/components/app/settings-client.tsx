"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Trash2, Plus } from "lucide-react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { SupportedCurrency } from "@/lib/utils";

export function SettingsClient({
  initialFullName,
  initialTimezone,
  initialCurrency,
  role,
  childrenProfiles,
}: {
  initialFullName: string;
  initialTimezone: string;
  initialCurrency: SupportedCurrency;
  role: string;
  childrenProfiles: { id: string; display_name: string; age: number; level: string; goal: string }[];
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialFullName);
  const [timezone, setTimezone] = useState(initialTimezone);
  const [currency, setCurrency] = useState<SupportedCurrency>(initialCurrency);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Add child
  const [childName, setChildName] = useState("");
  const [childAge, setChildAge] = useState(8);
  const [childLevel, setChildLevel] = useState<"Beginner" | "Nazra" | "Tajweed" | "Hifz" | "Arabic">("Beginner");
  const [childGoal, setChildGoal] = useState("Learn fluent Quran reading");
  const [consent, setConsent] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/account", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, timezone, preferredCurrency: currency }),
    });
    if (!res.ok) {
      setErr("Could not update settings.");
      return;
    }
    setMsg("Account settings saved.");
    router.refresh();
  }

  async function addChild(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    const res = await fetch("/api/student/children", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        displayName: childName,
        age: childAge,
        level: childLevel,
        goal: childGoal,
        parentalConsentAccepted: consent,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setErr(data.error || "Could not add child.");
      return;
    }
    setChildName("");
    setMsg("Child profile added!");
    router.refresh();
  }

  async function deleteAccount() {
    if (!confirm("Are you sure? This permanently deletes your personal profile and signs you out.")) {
      return;
    }
    const res = await fetch("/api/account", { method: "DELETE" });
    if (res.ok) {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">
        Account Settings, Family &amp; Privacy
      </h1>

      {msg && <NoticeBox variant="success">{msg}</NoticeBox>}
      {err && <NoticeBox variant="danger">{err}</NoticeBox>}

      <Card className="p-6">
        <h2 className="text-lg font-bold mb-4">Profile &amp; Regional Preferences</h2>
        <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-3 items-end">
          <div>
            <label className="mb-1 block text-xs font-semibold">Full Name</label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Timezone</label>
            <Input value={timezone} onChange={(e) => setTimezone(e.target.value)} required />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Currency</label>
            <Select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
            >
              <option value="USD">USD ($)</option>
              <option value="GBP">GBP (£)</option>
              <option value="CAD">CAD (CA$)</option>
              <option value="AUD">AUD (A$)</option>
              <option value="AED">AED</option>
            </Select>
          </div>
          <Button type="submit" variant="primary">
            Save Preferences
          </Button>
        </form>
      </Card>

      {role === "STUDENT" && (
        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold">Manage Children Profiles</h2>
          {childrenProfiles.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {childrenProfiles.map((c) => (
                <div key={c.id} className="rounded-xl border border-[var(--border)] p-3 text-sm">
                  <p className="font-bold">
                    {c.display_name} (Age {c.age})
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    Level: {c.level} • Goal: {c.goal}
                  </p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={addChild} className="grid gap-3 sm:grid-cols-4 items-end border-t border-[var(--border)] pt-4">
            <div>
              <label className="mb-1 block text-xs font-semibold">Child Name</label>
              <Input value={childName} onChange={(e) => setChildName(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Age</label>
              <Input
                type="number"
                min={3}
                max={18}
                value={childAge}
                onChange={(e) => setChildAge(Number(e.target.value))}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Level</label>
              <Select
                value={childLevel}
                onChange={(e) =>
                  setChildLevel(e.target.value as "Beginner" | "Nazra" | "Tajweed" | "Hifz" | "Arabic")
                }
              >
                <option value="Beginner">Beginner</option>
                <option value="Nazra">Nazra</option>
                <option value="Tajweed">Tajweed</option>
                <option value="Hifz">Hifz</option>
                <option value="Arabic">Arabic</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Goal</label>
              <Input value={childGoal} onChange={(e) => setChildGoal(e.target.value)} required />
            </div>
            <label className="sm:col-span-3 flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              I confirm parental consent for this child profile.
            </label>
            <Button type="submit" variant="secondary">
              <Plus className="h-4 w-4" />
              Add Child
            </Button>
          </form>
        </Card>
      )}

      <Card className="p-6 space-y-4">
        <h2 className="text-lg font-bold">GDPR, UK Children&apos;s Code &amp; COPPA Controls</h2>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <a href="/api/account" download="qari-online-data-export.json">
              <Download className="h-4 w-4" />
              Export My Data (JSON)
            </a>
          </Button>
          <Button variant="danger" onClick={deleteAccount}>
            <Trash2 className="h-4 w-4" />
            Delete My Account
          </Button>
        </div>
      </Card>
    </div>
  );
}
