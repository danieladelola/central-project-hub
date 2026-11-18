import { z } from "zod";

const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address.").max(200);

/** Validates a requested new email against the current one. Returns the normalized address or an error. */
export function checkNewEmail(current: string, next: string): { ok: true; email: string } | { ok: false; error: string } {
  const parsed = emailSchema.safeParse(next);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Enter a valid email address." };
  if (parsed.data === current.trim().toLowerCase()) return { ok: false, error: "That is already your email address." };
  return { ok: true, email: parsed.data };
}
