import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "vedic_files_admin";
export const ADMIN_SESSION_SECONDS = 8 * 60 * 60;

export function getAdminSetupIssues() {
  const issues: string[] = [];
  if (!process.env.SUPABASE_URL) issues.push("SUPABASE_URL");
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) issues.push("SUPABASE_SERVICE_ROLE_KEY");
  if (!process.env.ADMIN_PASSWORD) issues.push("ADMIN_PASSWORD");
  if (!process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET.length < 32) {
    issues.push("ADMIN_SESSION_SECRET (at least 32 characters)");
  }
  return issues;
}

export function isReferenceCmsConfigured() {
  return getAdminSetupIssues().length === 0;
}

function getSessionSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must be set to at least 32 characters.");
  }
  return secret;
}

function signatureFor(expiresAt: string) {
  return createHmac("sha256", getSessionSecret()).update(expiresAt).digest("base64url");
}

export function passwordMatches(candidate: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const candidateHash = createHash("sha256").update(candidate).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(candidateHash, expectedHash);
}

export function createAdminSessionToken() {
  const expiresAt = String(Date.now() + ADMIN_SESSION_SECONDS * 1000);
  return `${expiresAt}.${signatureFor(expiresAt)}`;
}

export function isValidAdminSessionToken(token: string | undefined) {
  if (!token) return false;
  const separator = token.indexOf(".");
  if (separator <= 0) return false;

  const expiresAt = token.slice(0, separator);
  const providedSignature = token.slice(separator + 1);
  if (!/^\d+$/.test(expiresAt) || Number(expiresAt) <= Date.now()) return false;

  try {
    const expectedSignature = Buffer.from(signatureFor(expiresAt));
    const actualSignature = Buffer.from(providedSignature);
    return (
      expectedSignature.length === actualSignature.length &&
      timingSafeEqual(expectedSignature, actualSignature)
    );
  } catch {
    return false;
  }
}

export async function hasAdminSession() {
  const cookieStore = await cookies();
  return isValidAdminSessionToken(cookieStore.get(ADMIN_SESSION_COOKIE)?.value);
}

export async function setAdminSession() {
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, createAdminSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_SESSION_SECONDS,
  });
}

export async function clearAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_SESSION_COOKIE);
}
