import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSubjects } from "@/lib/data";

export default function SemesterPage({ params }: PageProps<"/semester/[sem]">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Memuat…</p>}>
      <SubjectList params={params} />
    </Suspense>
  );
}

async function SubjectList({ params }: Pick<PageProps<"/semester/[sem]">, "params">) {
  const { sem } = await params;
  const n = Number(sem);
  if (!Number.isInteger(n) || n < 1 || n > 14) notFound();
  const subjects = (await getSubjects()).filter((s) => s.semester === n);

  return (
    <div>
      <Link href="/" className="text-sm text-zinc-500 hover:text-zinc-900">
        ← Semua semester
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">Semester {n}</h1>
      {subjects.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-zinc-300 bg-white p-6 text-sm text-zinc-500">
          Belum ada kisi-kisi untuk semester ini.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-zinc-200 overflow-hidden rounded-xl border border-zinc-200 bg-white">
          {subjects.map((s) => (
            <li key={s.id}>
              <Link
                href={`/semester/${n}/${s.slug}`}
                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-zinc-50"
              >
                <span className="font-medium">{s.name}</span>
                <span className="shrink-0 text-sm text-zinc-500">{s.total} soal →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
