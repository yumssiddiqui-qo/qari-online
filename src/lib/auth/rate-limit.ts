import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";

const memoryBuckets = new Map<string, { count: number; windowStart: number }>();

export async function checkRateLimit(
  key: string,
  maxAttempts = 10,
  windowMs = 15 * 60 * 1000
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const now = Date.now();

  if (!isSupabaseConfigured()) {
    const existing = memoryBuckets.get(key);
    if (!existing || now - existing.windowStart > windowMs) {
      memoryBuckets.set(key, { count: 1, windowStart: now });
      return { allowed: true, retryAfterSec: 0 };
    }
    if (existing.count >= maxAttempts) {
      return {
        allowed: false,
        retryAfterSec: Math.ceil((existing.windowStart + windowMs - now) / 1000),
      };
    }
    existing.count += 1;
    return { allowed: true, retryAfterSec: 0 };
  }

  try {
    const admin = getSupabaseAdmin();
    const { data: row } = await admin
      .from("rate_limits")
      .select("key, attempts, window_start, blocked_until")
      .eq("key", key)
      .maybeSingle();

    if (!row) {
      await admin.from("rate_limits").insert({
        key,
        attempts: 1,
        window_start: new Date(now).toISOString(),
      });
      return { allowed: true, retryAfterSec: 0 };
    }

    if (row.blocked_until && new Date(row.blocked_until).getTime() > now) {
      return {
        allowed: false,
        retryAfterSec: Math.ceil((new Date(row.blocked_until).getTime() - now) / 1000),
      };
    }

    const windowStartMs = new Date(row.window_start).getTime();
    if (now - windowStartMs > windowMs) {
      await admin
        .from("rate_limits")
        .update({
          attempts: 1,
          window_start: new Date(now).toISOString(),
          blocked_until: null,
        })
        .eq("key", key);
      return { allowed: true, retryAfterSec: 0 };
    }

    const nextAttempts = (row.attempts || 0) + 1;
    if (nextAttempts > maxAttempts) {
      const blockedUntil = new Date(now + windowMs).toISOString();
      await admin
        .from("rate_limits")
        .update({ attempts: nextAttempts, blocked_until: blockedUntil })
        .eq("key", key);
      return { allowed: false, retryAfterSec: Math.ceil(windowMs / 1000) };
    }

    await admin.from("rate_limits").update({ attempts: nextAttempts }).eq("key", key);
    return { allowed: true, retryAfterSec: 0 };
  } catch {
    return { allowed: true, retryAfterSec: 0 };
  }
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}
