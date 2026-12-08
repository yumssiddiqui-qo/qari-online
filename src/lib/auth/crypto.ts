import argon2 from "argon2";
import crypto from "node:crypto";

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

export function hashOpaqueToken(token: string): string {
  const pepper = process.env.AUTH_REFRESH_PEPPER || "dev-pepper-change-in-prod";
  return crypto.createHmac("sha256", pepper).update(token).digest("hex");
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}
