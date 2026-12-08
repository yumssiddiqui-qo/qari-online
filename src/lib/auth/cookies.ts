import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const ACCESS_COOKIE = "qari_access";
export const REFRESH_COOKIE = "qari_refresh";
export const CSRF_COOKIE = "qari_csrf";
export const IMPERSONATE_COOKIE = "qari_impersonate";

const isProd = process.env.NODE_ENV === "production";

export function setAuthCookies(
  res: NextResponse,
  accessToken: string,
  refreshToken: string,
  csrfToken: string
) {
  res.cookies.set(ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 15, // 15 minutes
  });

  res.cookies.set(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30, // 30 days
  });

  res.cookies.set(CSRF_COOKIE, csrfToken, {
    httpOnly: false, // readable by client JS for double-submit header if needed
    secure: isProd,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearAuthCookies(res: NextResponse) {
  res.cookies.delete(ACCESS_COOKIE);
  res.cookies.delete(REFRESH_COOKIE);
  res.cookies.delete(CSRF_COOKIE);
  res.cookies.delete(IMPERSONATE_COOKIE);
}

export async function getCookieTokens() {
  const store = await cookies();
  return {
    accessToken: store.get(ACCESS_COOKIE)?.value || null,
    refreshToken: store.get(REFRESH_COOKIE)?.value || null,
    csrfToken: store.get(CSRF_COOKIE)?.value || null,
    impersonateUserId: store.get(IMPERSONATE_COOKIE)?.value || null,
  };
}
