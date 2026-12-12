"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { parseKisi } from "@/lib/parser";
import { pdfToText } from "@/lib/pdf-text";
import { saveSubject, type SaveResult } from "./actions";

const SEMESTERS = Array.from({ length: 14 }, (_, i) => i + 1);

export default function ImportForm() {
  const [semester, setSemester] = useState(1);
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [reading, setReading] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);
  const [result, setResult] = useState<SaveResult | null>(null);
  const [saving, startSaving] = useTransition();

  const parsed = useMemo(() => parseKisi(text), [text]);
  const noAnswer = parsed.filter((q) => !q.answer && !q.answerText).length;

  async function onFile(file: File | undefined) {
    if (!file) return;
    setReadError(null);
    setResult(null);
    setReading(true);
    try {
      const t = await pdfToText(file);
      if (!t.trim()) {
        setReadError("Tidak ada teks di PDF ini. Kemungkinan PDF hasil scan (gambar), jadi teksnya perlu diketik/OCR dulu.");
      }
      setText(t);
      if (!name) setName(file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim());
    } catch (err) {
      setReadError(`Gagal membaca PDF: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setReading(false);
    }
  }

  function onSave() {
    setResult(null);
    startSaving(async () => {
      setResult(await saveSubject({ semester, name, questions: parsed }));
    });
  }

  return (
    <div className="mt-4 space-y-4 rounded-xl border border-zinc-200 bg-white p-4">
      <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
        <label className="text-sm">
          <span className="text-zinc-500">Semester</span>
          <select
            value={semester}
            onChange={(e) => setSemester(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-2 py-2"
          >
            {SEMESTERS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="text-zinc-500">Nama mata kuliah</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="mis. Basis Data"
            className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-500"
          />
        </label>
      </div>

      <label className="block text-sm">
        <span className="text-zinc-500">File PDF kisi-kisi</span>
        <input
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => onFile(e.target.files?.[0])}
          className="mt-1 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-900 file:px-3 file:py-2 file:text-white"
        />
      </label>
      {reading && <p className="text-sm text-zinc-500">Membaca PDF…</p>}
      {readError && <p className="text-sm text-red-600">{readError}</p>}

      <details className="text-sm" open={!!text && parsed.length === 0}>
        <summary className="cursor-pointer text-zinc-500">
          Teks hasil baca (bisa diedit / ditempel manual)
        </summary>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={14}
          placeholder={"1. Pertanyaan...\na. Opsi A\nb. Opsi B\nc. Opsi C\nd. Opsi D\nJawaban: B"}
          className="mt-2 w-full rounded-lg border border-zinc-300 p-3 font-mono text-xs outline-none focus:border-zinc-500"
        />
        <p className="mt-1 text-xs text-zinc-400">
          Format yang dikenali: nomor soal “1.” atau “1)”, opsi “a.” s/d “e.”, jawaban “Jawaban: B” / “Kunci: B”, tanda
          “*” di akhir opsi benar, atau bagian “Kunci Jawaban” di akhir (1. A 2. C …).
        </p>
      </details>

      {text && (
        <div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="font-medium">{parsed.length} soal terbaca</span>
            {noAnswer > 0 && <span className="text-amber-600">{noAnswer} soal tanpa jawaban</span>}
          </div>
          <ol className="mt-2 max-h-[28rem] space-y-2 overflow-y-auto rounded-lg border border-zinc-100 bg-zinc-50 p-3 text-sm">
            {parsed.map((q, i) => (
              <li key={i} className="grid grid-cols-[2rem_1fr] gap-2">
                <span className="text-right font-mono text-zinc-400">{q.number}.</span>
                <div>
                  <p>{q.question}</p>
                  {q.options.map((o) => (
                    <p key={o.label} className={q.answer === o.label ? "font-medium text-emerald-700" : "text-zinc-600"}>
                      {o.label}. {o.text}
                    </p>
                  ))}
                  {q.answerText && <p className="text-emerald-700">Jawaban: {q.answerText}</p>}
                  {!q.answer && !q.answerText && <p className="text-xs text-amber-600">jawaban tidak terdeteksi</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={onSave}
          disabled={saving || !name.trim() || parsed.length === 0}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
        >
          {saving ? "Menyimpan…" : "Simpan"}
        </button>
        {result?.ok === false && <span className="text-sm text-red-600">{result.error}</span>}
        {result?.ok && (
          <span className="text-sm text-emerald-700">
            Tersimpan.{" "}
            <Link href={result.url} className="underline">
              Lihat kisi-kisi
            </Link>
          </span>
        )}
      </div>
    </div>
  );
}
