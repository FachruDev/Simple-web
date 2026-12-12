import Link from "next/link";
import { getSubjects, SEMESTERS } from "@/lib/data";

export default async function Home() {
  const subjects = await getSubjects();
  const max = Math.max(8, ...subjects.map((s) => s.semester));
  const list = Array.from(new Set([...SEMESTERS, ...subjects.map((s) => s.semester)]))
    .filter((n) => n <= max)
    .sort((a, b) => a - b);

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Pilih semester</h1>
      <p className="mt-1 text-sm text-zinc-500">Kisi-kisi mata kuliah dikelompokkan per semester.</p>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {list.map((n) => {
          const count = subjects.filter((s) => s.semester === n).length;
          return (
            <Link
              key={n}
              href={`/semester/${n}`}
              className={`rounded-xl border bg-white p-4 transition hover:border-zinc-400 hover:shadow-sm ${
                count ? "border-zinc-200" : "border-dashed border-zinc-200 opacity-60"
              }`}
            >
              <div className="text-xs uppercase tracking-wide text-zinc-500">Semester</div>
              <div className="text-3xl font-semibold">{n}</div>
              <div className="mt-1 text-xs text-zinc-500">
                {count ? `${count} mata kuliah` : "Belum ada"}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
