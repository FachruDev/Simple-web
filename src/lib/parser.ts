import type { Option } from "./types";

export type ParsedQuestion = {
  number: number;
  question: string;
  options: Option[];
  answer: string | null;
  answerText: string | null;
};

const LABELS = ["A", "B", "C", "D", "E"];

// "1. Soal", "1) Soal", "Soal 1. ..." , "No. 1 ..."
const Q_RE = /^\s*(?:soal|no\.?|nomor)?\s*(\d{1,3})\s*[.)]\s*(.*)$/i;
// "a. teks", "A) teks", "(a) teks"
const OPT_RE = /^\s*\(?([a-eA-E])\s*[.)]\s+(.*)$/;
// "Jawaban: B", "Kunci: B. teks", "Jawab = teks"
const ANS_RE =
  /^\s*(?:jawaban(?:\s+benar)?|jawab|jwb|kunci(?:\s+jawaban)?|answer|ans)\s*[:：=\-]\s*(.*)$/i;
// header bagian kunci jawaban di akhir dokumen
const KEY_HEADER_RE = /^\s*(?:kunci\s+jawaban|answer\s+key)\s*:?\s*$/i;
// tanda jawaban benar di akhir opsi
const MARK_RE = /\s*(?:\*+|✓|✔|☑|\(benar\)|\[benar\]|\(jawaban\))\s*$/i;

function clean(s: string) {
  return s.replace(/\s+/g, " ").trim();
}

/** Pecah teks yang berisi beberapa opsi dalam satu baris: "a. X b. Y c. Z" */
function splitInlineOptions(text: string, startLabel: string, paren = false): Option[] {
  const out: Option[] = [];
  let label = startLabel.toUpperCase();
  let rest = text;
  for (;;) {
    const idx = LABELS.indexOf(label);
    const next = LABELS[idx + 1];
    if (!next) {
      out.push({ label, text: rest });
      break;
    }
    // penanda berikutnya harus bergaya sama: "b." / "b)" atau "(b)"
    const re = new RegExp(`\\s${paren ? "\\(" : ""}[${next}${next.toLowerCase()}]\\s*[.)]\\s+`);
    const m = re.exec(rest);
    if (!m) {
      out.push({ label, text: rest });
      break;
    }
    out.push({ label, text: rest.slice(0, m.index) });
    rest = rest.slice(m.index + m[0].length);
    label = next;
  }
  return out;
}

/** Cari opsi yang ditulis inline di dalam teks soal: "Soal ...? a. X b. Y" */
function extractOptionsFromQuestion(text: string): { question: string; options: Option[] } {
  const m = /\s\(?([aA])\s*[.)]\s+(.+)$/.exec(text);
  if (!m) return { question: text, options: [] };
  const tail = m[2];
  if (!/\s\(?[bB]\s*[.)]\s+/.test(tail)) return { question: text, options: [] };
  return {
    question: text.slice(0, m.index),
    options: splitInlineOptions(tail, "A"),
  };
}

function resolveAnswer(q: ParsedQuestion, raw: string) {
  const v = clean(raw);
  if (!v) return;
  const letter = /^\(?([a-eA-E])\s*(?:[.):]|$|\s)/.exec(v);
  if (letter && q.options.some((o) => o.label === letter[1].toUpperCase())) {
    q.answer = letter[1].toUpperCase();
    return;
  }
  // cocokkan dengan teks opsi
  const lower = v.toLowerCase();
  const hit = q.options.find((o) => o.text.toLowerCase() === lower);
  if (hit) {
    q.answer = hit.label;
    return;
  }
  q.answerText = q.answerText ? `${q.answerText} ${v}` : v;
}

export function parseKisi(input: string): ParsedQuestion[] {
  const lines = input.replace(/\r/g, "").split("\n");
  const out: ParsedQuestion[] = [];
  let cur: ParsedQuestion | null = null;
  // bagian yang sedang ditulis: soal, opsi terakhir, atau jawaban essay
  let mode: "q" | "opt" | "ans" = "q";
  // baris opsi mentah & gaya penomorannya, untuk dikembalikan ke soal bila ternyata sub-poin
  let rawOptions: string[] = [];
  let optParen = false;
  let keyMode = false;
  const keys = new Map<number, string>();

  const push = () => {
    if (!cur) return;
    cur.question = clean(cur.question);
    if (cur.options.length === 0) {
      const ex = extractOptionsFromQuestion(cur.question);
      cur.question = clean(ex.question);
      cur.options = ex.options;
    }
    cur.options = cur.options.map((o) => {
      let text = clean(o.text);
      if (MARK_RE.test(text)) {
        text = text.replace(MARK_RE, "").trim();
        if (!cur!.answer) cur!.answer = o.label;
      }
      return { label: o.label, text };
    });
    if (cur.answerText) {
      const text = clean(cur.answerText);
      cur.answerText = null;
      if (!cur.answer && cur.options.length) resolveAnswer(cur, text);
      else cur.answerText = text;
      if (cur.answer) cur.answerText = null;
    }
    if (cur.question || cur.options.length) out.push(cur);
    cur = null;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (KEY_HEADER_RE.test(line)) {
      push();
      keyMode = true;
      continue;
    }
    if (keyMode) {
      for (const m of line.matchAll(/(\d{1,3})\s*[.):\-=]?\s*([a-eA-E])\b/g)) {
        keys.set(Number(m[1]), m[2].toUpperCase());
      }
      continue;
    }

    const qm = Q_RE.exec(line);
    if (qm) {
      const n = Number(qm[1]);
      const expected = cur ? cur.number + 1 : null;
      // nomor 1 hanya dianggap awal bagian baru jika soal sebelumnya sudah lengkap
      // (punya opsi/jawaban); kalau belum, itu sub-poin di dalam soal.
      const restart = n === 1 && !!cur && (cur.options.length > 0 || !!cur.answer || !!cur.answerText);
      const ok = !cur || restart || (expected !== null && n >= expected && n <= expected + 3);
      if (ok) {
        push();
        cur = { number: n, question: qm[2], options: [], answer: null, answerText: null };
        rawOptions = [];
        mode = "q";
        continue;
      }
    }

    if (!cur) continue; // teks sebelum soal pertama (judul, dsb.)

    const am = ANS_RE.exec(line);
    if (am) {
      // pastikan opsi sudah bersih dulu agar pencocokan teks benar
      cur.options = cur.options.map((o) => ({ ...o, text: clean(o.text) }));
      resolveAnswer(cur, am[1]);
      mode = "ans";
      continue;
    }

    const om = OPT_RE.exec(line);
    if (om && mode !== "ans") {
      const label = om[1].toUpperCase();
      const paren = line.trimStart().startsWith("(");
      // "A." setelah daftar "(A) (B) (C)": daftar tadi ternyata bagian dari soal
      if (label === "A" && cur.options.length > 0 && paren !== optParen && !cur.answer) {
        cur.question += " " + rawOptions.join(" ");
        cur.options = [];
        rawOptions = [];
      }
      const expectedLabel = LABELS[cur.options.length];
      if (label === expectedLabel) {
        if (cur.options.length === 0) optParen = paren;
        cur.options.push(...splitInlineOptions(om[2], label, paren));
        rawOptions.push(line);
        mode = "opt";
        continue;
      }
    }

    // baris lanjutan
    if (mode === "q") cur.question += " " + line;
    else if (mode === "opt") {
      const last = cur.options[cur.options.length - 1];
      last.text += " " + line;
      rawOptions[rawOptions.length - 1] += " " + line;
    } else {
      cur.answerText = (cur.answerText ?? "") + " " + line;
    }
  }
  push();

  if (keys.size) {
    for (const q of out) {
      if (!q.answer && keys.has(q.number)) q.answer = keys.get(q.number)!;
    }
  }
  return out;
}
