"use server";

import { cookies } from "next/headers";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { COOKIE, checkPassword, isAdmin, tokenFor } from "@/lib/auth";
import { sql } from "@/lib/db";
import { slugify } from "@/lib/slug";
import type { ParsedQuestion } from "@/lib/parser";

export async function login(_prev: string | null, form: FormData) {
  const pw = String(form.get("password") ?? "");
  if (!process.env.ADMIN_PASSWORD) return "ADMIN_PASSWORD belum diatur di server.";
  if (!checkPassword(pw)) return "Password salah.";
  (await cookies()).set(COOKIE, tokenFor(process.env.ADMIN_PASSWORD), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  redirect("/admin");
}

export async function logout() {
  (await cookies()).delete(COOKIE);
  redirect("/admin");
}

export type SaveResult = { ok: true; url: string } | { ok: false; error: string };

export async function saveSubject(input: {
  semester: number;
  name: string;
  questions: ParsedQuestion[];
}): Promise<SaveResult> {
  if (!(await isAdmin())) return { ok: false, error: "Sesi admin berakhir, silakan login lagi." };
  const semester = Math.trunc(Number(input.semester));
  const name = String(input.name ?? "").trim();
  if (!semester || semester < 1 || semester > 14) return { ok: false, error: "Semester tidak valid." };
  if (!name) return { ok: false, error: "Nama mata kuliah wajib diisi." };
  const qs = (input.questions ?? []).filter((q) => q && String(q.question ?? "").trim());
  if (!qs.length) return { ok: false, error: "Tidak ada soal yang terbaca." };

  const slug = slugify(name);
  const db = sql();
  const rows = (await db`
    INSERT INTO subjects (semester, name, slug) VALUES (${semester}, ${name}, ${slug})
    ON CONFLICT (semester, slug) DO UPDATE SET name = EXCLUDED.name
    RETURNING id`) as { id: number }[];
  const id = rows[0].id;

  const payload = qs.map((q, i) => ({
    number: Number.isFinite(q.number) ? q.number : i + 1,
    question: String(q.question),
    options: (q.options ?? []).map((o) => ({ label: String(o.label), text: String(o.text) })),
    answer: q.answer ?? null,
    answer_text: q.answerText ?? null,
  }));

  await db.transaction([
    db`DELETE FROM questions WHERE subject_id = ${id}`,
    db`INSERT INTO questions (subject_id, number, question, options, answer, answer_text)
       SELECT ${id}, x.number, x.question, x.options, x.answer, x.answer_text
       FROM jsonb_to_recordset(${JSON.stringify(payload)}::jsonb)
         AS x(number int, question text, options jsonb, answer text, answer_text text)`,
  ]);

  updateTag("kisi");
  return { ok: true, url: `/semester/${semester}/${slug}` };
}

export async function deleteSubject(form: FormData) {
  if (!(await isAdmin())) return;
  const id = Number(form.get("id"));
  if (!id) return;
  await sql()`DELETE FROM subjects WHERE id = ${id}`;
  updateTag("kisi");
}
