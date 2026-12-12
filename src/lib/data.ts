import { cacheLife, cacheTag } from "next/cache";
import { sql } from "./db";
import type { Question, Subject } from "./types";

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export async function getSubjects(): Promise<Subject[]> {
  "use cache";
  cacheLife("max");
  cacheTag("kisi");
  const rows = (await sql()`
    SELECT s.id, s.semester, s.name, s.slug, COUNT(q.id)::int AS total
    FROM subjects s LEFT JOIN questions q ON q.subject_id = s.id
    GROUP BY s.id ORDER BY s.semester, s.name`) as Subject[];
  return rows;
}

export async function getSubject(semester: number, slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag("kisi");
  const subjects = (await sql()`
    SELECT id, semester, name, slug FROM subjects
    WHERE semester = ${semester} AND slug = ${slug} LIMIT 1`) as Omit<Subject, "total">[];
  const subject = subjects[0];
  if (!subject) return null;
  const questions = (await sql()`
    SELECT id, number, question, options, answer, answer_text AS "answerText"
    FROM questions WHERE subject_id = ${subject.id}
    ORDER BY number, id`) as Question[];
  return { subject, questions };
}
