import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSubject } from "@/lib/data";
import KisiView from "@/components/KisiView";

export default function KisiPage({ params }: PageProps<"/semester/[sem]/[slug]">) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Memuat kisi-kisi…</p>}>
      <Kisi params={params} />
    </Suspense>
  );
}

async function Kisi({ params }: Pick<PageProps<"/semester/[sem]/[slug]">, "params">) {
  const { sem, slug } = await params;
  const n = Number(sem);
  if (!Number.isInteger(n)) notFound();
  const data = await getSubject(n, slug);
  if (!data) notFound();

  return (
    <div>
      <Link href={`/semester/${n}`} className="text-sm text-zinc-500 hover:text-zinc-900">
        ← Semester {n}
      </Link>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight">{data.subject.name}</h1>
      <p className="mt-1 text-sm text-zinc-500">{data.questions.length} soal</p>
      <KisiView questions={data.questions} />
    </div>
  );
}
