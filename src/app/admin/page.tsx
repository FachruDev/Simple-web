import Link from "next/link";
import { Suspense } from "react";
import { isAdmin } from "@/lib/auth";
import { getSubjects } from "@/lib/data";
import { deleteSubject, logout } from "./actions";
import LoginForm from "./LoginForm";
import ImportForm from "./ImportForm";
import DeleteButton from "./DeleteButton";

export const metadata = { title: "Kelola kisi-kisi" };

export default function AdminPage() {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-500">Memuat…</p>}>
      <Admin />
    </Suspense>
  );
}

async function Admin() {
  if (!(await isAdmin())) {
    return (
      <div className="mx-auto max-w-sm">
        <h1 className="text-2xl font-semibold tracking-tight">Kelola kisi-kisi</h1>
        <p className="mt-1 text-sm text-zinc-500">Masukkan password admin untuk menambah kisi-kisi.</p>
        <LoginForm />
      </div>
    );
  }

  const subjects = await getSubjects();

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Kelola kisi-kisi</h1>
        <form action={logout}>
          <button className="text-sm text-zinc-500 hover:text-zinc-900">Keluar</button>
        </form>
      </div>

      <section>
        <h2 className="font-semibold">Tambah dari PDF</h2>
        <p className="mt-1 text-sm text-zinc-500">
          PDF dibaca langsung di browser. Periksa hasilnya di pratinjau sebelum disimpan. Kalau nama mata kuliah sudah
          ada di semester yang sama, isinya akan diganti.
        </p>
        <ImportForm />
      </section>

      <section>
        <h2 className="font-semibold">Mata kuliah tersimpan</h2>
        {subjects.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">Belum ada.</p>
        ) : (
          <ul className="mt-3 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
            {subjects.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <Link href={`/semester/${s.semester}/${s.slug}`} className="min-w-0 hover:underline">
                  <span className="text-zinc-500">Smt {s.semester} · </span>
                  {s.name}
                  <span className="text-zinc-400"> · {s.total} soal</span>
                </Link>
                <form action={deleteSubject}>
                  <input type="hidden" name="id" value={s.id} />
                  <DeleteButton name={s.name} />
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
