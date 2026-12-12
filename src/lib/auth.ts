import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "kisi_admin";

export function tokenFor(password: string) {
  return createHmac("sha256", password).update("kisi-kisi-admin").digest("hex");
}

export function checkPassword(input: string) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return false;
  const a = Buffer.from(tokenFor(input));
  const b = Buffer.from(tokenFor(pw));
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function isAdmin() {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return false;
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const a = Buffer.from(value);
  const b = Buffer.from(tokenFor(pw));
  return a.length === b.length && timingSafeEqual(a, b);
}
