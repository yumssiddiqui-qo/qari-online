"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Plus, Trash2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Card, NoticeBox } from "@/components/ui/card";

interface ChildDraft {
  displayName: string;
  age: number;
  level: "Beginner" | "Nazra" | "Tajweed" | "Hifz" | "Arabic";
  goal: string;
}

export function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initialRole = params.get("role") === "TEACHER" ? "TEACHER" : "STUDENT";

  const [role, setRole] = useState<"STUDENT" | "TEACHER">(initialRole);
  const [accountType, setAccountType] = useState<"ADULT" | "PARENT">("ADULT");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [timezone, setTimezone] = useState(() =>
    typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC"
  );
  const [preferredCurrency, setPreferredCurrency] = useState<"USD" | "GBP" | "CAD" | "AUD" | "AED">("USD");
  const [parentalConsent, setParentalConsent] = useState(false);
  const [children, setChildren] = useState<ChildDraft[]>([
    { displayName: "", age: 8, level: "Beginner", goal: "Learn Quran reading with Tajweed" },
  ]);

  // Teacher fields
  const [gender, setGender] = useState<"MALE" | "FEMALE">("MALE");
  const [languagesText, setLanguagesText] = useState("English, Arabic");
  const [specialties, setSpecialties] = useState<string[]>(["Nazra", "Tajweed"]);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function addChild() {
    setChildren((prev) => [
      ...prev,
      { displayName: "", age: 7, level: "Beginner", goal: "Build fluent recitation" },
    ]);
  }

  function removeChild(idx: number) {
    setChildren((prev) => prev.filter((_, i) => i !== idx));
  }

  function toggleSpecialty(s: string) {
    setSpecialties((prev) =>
      prev.includes(s) ? prev.filter((item) => item !== s) : [...prev, s]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    let anonId: string | undefined;
    try {
      anonId = localStorage.getItem("qari_anon_chat_id") || undefined;
    } catch {
      anonId = undefined;
    }

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          fullName,
          email,
          password,
          timezone,
          preferredCurrency,
          accountType,
          parentalConsentAccepted: accountType === "PARENT" ? parentalConsent : false,
          children:
            role === "STUDENT" && accountType === "PARENT"
              ? children.filter((c) => c.displayName.trim().length > 0)
              : undefined,
          gender: role === "TEACHER" ? gender : undefined,
          languages:
            role === "TEACHER"
              ? languagesText
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
              : undefined,
          specialties: role === "TEACHER" ? specialties : undefined,
          anonymousChatId: anonId,
        }),
      });

      const data = (await res.json()) as { error?: string; redirectTo?: string };
      if (!res.ok) {
        setError(data.error || "Sign up failed.");
        setLoading(false);
        return;
      }

      router.push(data.redirectTo || "/app");
      router.refresh();
    } catch {
      setError("Network error while creating account.");
      setLoading(false);
    }
  }

  return (
    <Card className="p-6 sm:p-8 max-w-2xl mx-auto">
      <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl bg-[var(--surface-alt)] p-1.5">
        <button
          type="button"
          onClick={() => setRole("STUDENT")}
          className={`rounded-xl py-2.5 text-sm font-bold transition ${
            role === "STUDENT"
              ? "bg-[var(--primary)] text-white shadow-sm"
              : "text-[var(--text)] hover:bg-white/60"
          }`}
        >
          Student / Parent
        </button>
        <button
          type="button"
          onClick={() => setRole("TEACHER")}
          className={`rounded-xl py-2.5 text-sm font-bold transition ${
            role === "TEACHER"
              ? "bg-[var(--primary)] text-white shadow-sm"
              : "text-[var(--text)] hover:bg-white/60"
          }`}
        >
          Apply as Teacher
        </button>
      </div>

      {error && (
        <NoticeBox variant="danger" title="Registration Error" className="mb-5">
          {error}
        </NoticeBox>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="signup-name" className="mb-1.5 block text-xs font-semibold">
              Full Name
            </label>
            <Input
              id="signup-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Omar Al-Faruq"
              required
            />
          </div>
          <div>
            <label htmlFor="signup-email" className="mb-1.5 block text-xs font-semibold">
              Email Address
            </label>
            <Input
              id="signup-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="signup-password" className="mb-1.5 block text-xs font-semibold">
              Password (8+ chars)
            </label>
            <Input
              id="signup-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>
          <div>
            <label htmlFor="signup-tz" className="mb-1.5 block text-xs font-semibold">
              Timezone
            </label>
            <Input
              id="signup-tz"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="signup-currency" className="mb-1.5 block text-xs font-semibold">
              Currency
            </label>
            <Select
              id="signup-currency"
              value={preferredCurrency}
              onChange={(e) =>
                setPreferredCurrency(e.target.value as "USD" | "GBP" | "CAD" | "AUD" | "AED")
              }
            >
              <option value="USD">USD ($)</option>
              <option value="GBP">GBP (£)</option>
              <option value="CAD">CAD (CA$)</option>
              <option value="AUD">AUD (A$)</option>
              <option value="AED">AED</option>
            </Select>
          </div>
        </div>

        {role === "STUDENT" ? (
          <div className="space-y-4 border-t border-[var(--border)] pt-5">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="radio"
                  name="accountType"
                  checked={accountType === "ADULT"}
                  onChange={() => setAccountType("ADULT")}
                />
                I am an adult learner
              </label>
              <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                <input
                  type="radio"
                  name="accountType"
                  checked={accountType === "PARENT"}
                  onChange={() => setAccountType("PARENT")}
                />
                I am a parent managing child profiles
              </label>
            </div>

            {accountType === "PARENT" && (
              <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-[var(--primary-dark)]">Child Profiles</p>
                  <Button type="button" size="sm" variant="secondary" onClick={addChild}>
                    <Plus className="h-3.5 w-3.5" />
                    Add Child
                  </Button>
                </div>

                {children.map((child, idx) => (
                  <div
                    key={idx}
                    className="grid gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:grid-cols-4 items-end"
                  >
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">Child Name</label>
                      <Input
                        value={child.displayName}
                        onChange={(e) => {
                          const next = [...children];
                          next[idx].displayName = e.target.value;
                          setChildren(next);
                        }}
                        placeholder="First name"
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">Age</label>
                      <Input
                        type="number"
                        min={3}
                        max={18}
                        value={child.age}
                        onChange={(e) => {
                          const next = [...children];
                          next[idx].age = Number(e.target.value);
                          setChildren(next);
                        }}
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold">Level</label>
                      <Select
                        value={child.level}
                        onChange={(e) => {
                          const next = [...children];
                          next[idx].level = e.target.value as ChildDraft["level"];
                          setChildren(next);
                        }}
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Nazra">Nazra</option>
                        <option value="Tajweed">Tajweed</option>
                        <option value="Hifz">Hifz</option>
                        <option value="Arabic">Arabic</option>
                      </Select>
                    </div>
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <label className="mb-1 block text-[11px] font-semibold">Goal</label>
                        <Input
                          value={child.goal}
                          onChange={(e) => {
                            const next = [...children];
                            next[idx].goal = e.target.value;
                            setChildren(next);
                          }}
                          required
                        />
                      </div>
                      {children.length > 1 && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => removeChild(idx)}
                          aria-label="Remove child"
                        >
                          <Trash2 className="h-4 w-4 text-[var(--danger)]" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}

                <label className="flex items-start gap-2.5 text-xs text-[var(--text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={parentalConsent}
                    onChange={(e) => setParentalConsent(e.target.checked)}
                    className="mt-0.5"
                    required
                  />
                  <span>
                    I confirm I am the parent or legal guardian and grant verifiable parental consent under COPPA &amp; UK Children&apos;s Code principles for my child&apos;s live 1-on-1 Quran instruction.
                  </span>
                </label>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4 border-t border-[var(--border)] pt-5">
            <NoticeBox variant="gold" title="Teacher KYC Process">
              New teacher accounts start in <strong>PENDING_KYC</strong> status. After creating your account, you will upload your certificates and complete our timed 8-minute Tajweed &amp; recitation check.
            </NoticeBox>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="teacher-gender" className="mb-1.5 block text-xs font-semibold">
                  Gender
                </label>
                <Select
                  id="teacher-gender"
                  value={gender}
                  onChange={(e) => setGender(e.target.value as "MALE" | "FEMALE")}
                >
                  <option value="MALE">Male (Qari / Ustadh)</option>
                  <option value="FEMALE">Female (Ustadha / Hafizah)</option>
                </Select>
              </div>
              <div>
                <label htmlFor="teacher-langs" className="mb-1.5 block text-xs font-semibold">
                  Languages Spoken (comma-separated)
                </label>
                <Input
                  id="teacher-langs"
                  value={languagesText}
                  onChange={(e) => setLanguagesText(e.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold">Teaching Specialties</p>
              <div className="flex flex-wrap gap-2">
                {["Nazra", "Tajweed", "Hifz", "Tafseer", "Arabic", "Islamic Studies"].map((spec) => (
                  <button
                    key={spec}
                    type="button"
                    onClick={() => toggleSpecialty(spec)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                      specialties.includes(spec)
                        ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary-dark)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                    }`}
                  >
                    {spec}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
          <ShieldCheck className="h-4 w-4" />
          {loading
            ? "Creating account..."
            : role === "TEACHER"
              ? "Continue to Teacher Onboarding & KYC"
              : "Create Student Account"}
        </Button>

        <p className="text-center text-xs text-[var(--muted)]">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-[var(--primary)] underline">
            Log in here
          </Link>
        </p>
      </form>
    </Card>
  );
}
