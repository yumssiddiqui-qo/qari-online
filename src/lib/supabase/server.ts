import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SignJWT } from "jose";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const supabaseJwtSecret = process.env.SUPABASE_JWT_SECRET || "";

export function isSupabaseConfigured(): boolean {
  return Boolean(
    supabaseUrl &&
      supabaseServiceKey &&
      !supabaseUrl.includes("your-project") &&
      !supabaseServiceKey.includes("your-supabase")
  );
}

/**
 * Service-role client for privileged server-side writes and queries.
 * Never expose this client or key to the browser.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error("Supabase URL or Service Role Key is not configured.");
  }
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * Creates a user-scoped Supabase client whose Authorization header carries
 * our custom JWT signed with SUPABASE_JWT_SECRET (role + user_id claims),
 * enabling PostgreSQL RLS policies without using Supabase Auth.
 */
export async function getSupabaseForUser(
  userId: string,
  role: "STUDENT" | "TEACHER" | "SUPER_ADMIN"
): Promise<SupabaseClient> {
  if (!supabaseUrl || !supabaseAnonKey || !supabaseJwtSecret) {
    throw new Error("Supabase client environment variables are not configured.");
  }
  const secret = new TextEncoder().encode(supabaseJwtSecret);
  const rlsJwt = await new SignJWT({
    sub: userId,
    user_id: userId,
    role,
    aud: "authenticated",
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);

  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${rlsJwt}`,
      },
    },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
