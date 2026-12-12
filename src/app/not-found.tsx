import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-16 text-center">
      <h1 className="text-xl font-semibold">Halaman tidak ditemukan</h1>
      <Link href="/" className="mt-4 inline-block text-sm text-zinc-500 underline">
        Kembali ke beranda
      </Link>
    </div>
  );
}
