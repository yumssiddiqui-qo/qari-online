import { SignJWT, jwtVerify } from "jose";

export type AppRole = "STUDENT" | "TEACHER" | "SUPER_ADMIN";

export interface AccessTokenPayload {
  user_id: string;
  role: AppRole;
  email: string;
  full_name: string;
  impersonated_by?: string;
}

function getJwtSecretBytes(): Uint8Array {
  const secret =
    process.env.SUPABASE_JWT_SECRET ||
    "dev-only-insecure-jwt-secret-replace-with-32-plus-chars";
  return new TextEncoder().encode(secret);
}

export async function signAccessJwt(payload: AccessTokenPayload): Promise<string> {
  return new SignJWT({
    sub: payload.user_id,
    user_id: payload.user_id,
    role: payload.role,
    email: payload.email,
    full_name: payload.full_name,
    ...(payload.impersonated_by ? { impersonated_by: payload.impersonated_by } : {}),
    aud: "authenticated",
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(getJwtSecretBytes());
}

export async function verifyAccessJwt(token: string): Promise<AccessTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes());
    if (!payload.user_id || !payload.role) return null;
    return {
      user_id: String(payload.user_id),
      role: payload.role as AppRole,
      email: String(payload.email || ""),
      full_name: String(payload.full_name || ""),
      impersonated_by: payload.impersonated_by ? String(payload.impersonated_by) : undefined,
    };
  } catch {
    return null;
  }
}
