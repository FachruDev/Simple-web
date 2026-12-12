"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { Question } from "@/lib/types";

type Suggestion = {
  key: string;
  qid: number;
  number: number;
  kind: "Soal" | "Jawaban" | "Opsi";
  text: string;
};

function norm(s: string) {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

function tokens(q: string) {
  return norm(q).split(/\s+/).filter(Boolean);
}

function matches(text: string, toks: string[]) {
  if (!toks.length) return true;
  const t = norm(text);
  return toks.every((k) => t.includes(k));
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Tandai bagian teks yang cocok dengan kata kunci. */
function Highlight({ text, toks }: { text: string; toks: string[] }) {
  if (!toks.length) return <>{text}</>;
  // cocokkan pada teks yang dinormalisasi tapi tampilkan teks asli
  const normalized = norm(text);
  const n = normalized.length === text.length ? normalized : text.toLowerCase();
  const ranges: [number, number][] = [];
  for (const k of toks) {
    const re = new RegExp(escapeRe(k), "g");
    let m: RegExpExecArray | null;
    while ((m = re.exec(n))) ranges.push([m.index, m.index + k.length]);
  }
  if (!ranges.length) return <>{text}</>;
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  const parts: React.ReactNode[] = [];
  let i = 0;
  merged.forEach(([s, e], idx) => {
    if (s > i) parts.push(text.slice(i, s));
    parts.push(<mark key={idx}>{text.slice(s, e)}</mark>);
    i = e;
  });
  if (i < text.length) parts.push(text.slice(i));
  return <>{parts}</>;
}

export default function KisiView({ questions }: { questions: Question[] }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [showAnswer, setShowAnswer] = useState(true);
  const [flashId, setFlashId] = useState<number | null>(null);
  const deferred = useDeferredValue(query);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const toks = useMemo(() => tokens(deferred), [deferred]);

  const suggestions = useMemo<Suggestion[]>(() => {
    if (!toks.length) return [];
    const out: Suggestion[] = [];
    for (const q of questions) {
      if (matches(q.question, toks)) {
        out.push({ key: `q${q.id}`, qid: q.id, number: q.number, kind: "Soal", text: q.question });
      }
      for (const o of q.options) {
        if (matches(o.text, toks)) {
          out.push({
            key: `o${q.id}${o.label}`,
            qid: q.id,
            number: q.number,
            kind: q.answer === o.label ? "Jawaban" : "Opsi",
            text: `${o.label}. ${o.text}`,
          });
        }
      }
      if (q.answerText && matches(q.answerText, toks)) {
        out.push({ key: `a${q.id}`, qid: q.id, number: q.number, kind: "Jawaban", text: q.answerText });
      }
      if (out.length >= 30) break;
    }
    return out;
  }, [questions, toks]);

  const filtered = useMemo(() => {
    if (!toks.length) return questions;
    return questions.filter(
      (q) =>
        matches(q.question, toks) ||
        q.options.some((o) => matches(o.text, toks)) ||
        (q.answerText ? matches(q.answerText, toks) : false),
    );
  }, [questions, toks]);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "/" && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function pick(s: Suggestion) {
    setOpen(false);
    setFlashId(s.qid);
    // biarkan daftar tetap terfilter, lalu gulir ke soal yang dipilih
    requestAnimationFrame(() => {
      document.getElementById(`soal-${s.qid}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    setTimeout(() => setFlashId(null), 1700);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      if (open) setOpen(false);
      else setQuery("");
      return;
    }
    if (!suggestions.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      pick(suggestions[active] ?? suggestions[0]);
    }
  }

  return (
    <div className="mt-6">
      <div className="sticky top-0 z-20 -mx-4 bg-[#fafafa]/95 px-4 py-3 backdrop-blur">
        <div ref={boxRef} className="relative">
          <svg
            aria-hidden
            viewBox="0 0 20 20"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
          >
            <path
              fill="currentColor"
              d="M8.5 3a5.5 5.5 0 0 1 4.38 8.83l3.65 3.64a.75.75 0 1 1-1.06 1.06l-3.64-3.65A5.5 5.5 0 1 1 8.5 3Zm0 1.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"
            />
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setActive(0);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={onKeyDown}
            placeholder="Cari pertanyaan atau jawaban…  (tekan / )"
            role="combobox"
            aria-expanded={open && suggestions.length > 0}
            aria-controls="saran"
            aria-autocomplete="list"
            className="w-full rounded-xl border border-zinc-300 bg-white py-2.5 pl-9 pr-3 text-[15px] outline-none placeholder:text-zinc-400 focus:border-zinc-500 focus:ring-2 focus:ring-zinc-200"
          />
          {open && suggestions.length > 0 && (
            <ul
              id="saran"
              role="listbox"
              className="absolute left-0 right-0 top-full z-30 mt-1 max-h-96 overflow-y-auto rounded-xl border border-zinc-200 bg-white py-1 shadow-lg"
            >
              {suggestions.map((s, i) => (
                <li
                  key={s.key}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(s);
                  }}
                  className={`flex cursor-pointer gap-3 px-3 py-2 text-sm ${i === active ? "bg-zinc-100" : ""}`}
                >
                  <span className="w-8 shrink-0 text-right font-mono text-zinc-400">{s.number}</span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={`mr-2 inline-block rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                        s.kind === "Jawaban"
                          ? "bg-emerald-100 text-emerald-700"
                          : s.kind === "Soal"
                            ? "bg-zinc-200 text-zinc-700"
                            : "bg-zinc-100 text-zinc-500"
                      }`}
                    >
                      {s.kind}
                    </span>
                    <Highlight text={s.text} toks={toks} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
          <span>
            {toks.length ? `${filtered.length} dari ${questions.length} soal cocok` : `${questions.length} soal`}
          </span>
          <label className="flex cursor-pointer select-none items-center gap-1.5">
            <input
              type="checkbox"
              checked={showAnswer}
              onChange={(e) => setShowAnswer(e.target.checked)}
              className="accent-emerald-600"
            />
            Tampilkan jawaban
          </label>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-500">
          Tidak ada soal yang cocok dengan “{deferred}”.
        </p>
      ) : (
        <ol className="mt-2 space-y-3">
          {filtered.map((q) => (
            <li
              key={q.id}
              id={`soal-${q.id}`}
              className={`grid grid-cols-[2.5rem_1fr] gap-3 rounded-xl border border-zinc-200 bg-white p-4 sm:grid-cols-[3rem_1fr] ${
                flashId === q.id ? "flash" : ""
              }`}
            >
              <div className="pt-0.5 text-right font-mono text-sm font-semibold text-zinc-400">{q.number}.</div>
              <div className="min-w-0">
                <p className="whitespace-pre-wrap break-words leading-relaxed">
                  <Highlight text={q.question} toks={toks} />
                </p>

                {q.options.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {q.options.map((o) => {
                      const correct = showAnswer && q.answer === o.label;
                      return (
                        <li
                          key={o.label}
                          className={`flex gap-2 rounded-lg border px-3 py-2 text-[15px] leading-relaxed ${
                            correct
                              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                              : "border-zinc-100 bg-zinc-50/60"
                          }`}
                        >
                          <span className={`shrink-0 font-semibold ${correct ? "text-emerald-700" : "text-zinc-500"}`}>
                            {o.label}.
                          </span>
                          <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">
                            <Highlight text={o.text} toks={toks} />
                          </span>
                          {correct && (
                            <span className="shrink-0 self-start rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                              Jawaban
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {showAnswer && q.options.length > 0 && !q.answer && (
                  <p className="mt-2 text-xs text-amber-600">Kunci jawaban tidak tercantum di kisi-kisi.</p>
                )}

                {showAnswer && q.answerText && (
                  <div className="mt-3 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-[15px] leading-relaxed text-emerald-900">
                    <span className="mr-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">Jawaban</span>
                    <span className="whitespace-pre-wrap break-words">
                      <Highlight text={q.answerText} toks={toks} />
                    </span>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
