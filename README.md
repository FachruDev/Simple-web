# Kisi-Kisi

Aplikasi sederhana untuk membaca kisi-kisi ujian per semester (Next.js + Neon Postgres, di-hosting di Vercel).

- **Beranda** → pilih semester → pilih mata kuliah.
- **Halaman kisi-kisi**: nomor di kiri, soal + semua pilihan jawaban (lengkap) di tengah, jawaban benar ditandai hijau.
- **Pencarian** dengan autocomplete untuk pertanyaan maupun jawaban (tekan `/` untuk fokus ke kolom cari).
- **Kelola** (`/admin`): upload PDF kisi-kisi, cek pratinjau, lalu simpan.

## Format PDF yang dikenali

```
1. Pertanyaan ...
a. Opsi A
b. Opsi B
c. Opsi C
d. Opsi D
Jawaban: B
```

Juga dikenali: `1)` untuk nomor, opsi dalam satu baris (`a. X b. Y c. Z`), `Kunci: B`, tanda `*` di akhir opsi
yang benar, soal essay (`Jawaban: teks`), dan bagian `Kunci Jawaban` di akhir dokumen (`1. A 2. C ...`).
Teks hasil baca PDF bisa diedit dulu sebelum disimpan.

## Environment variables

| Nama | Keterangan |
| --- | --- |
| `DATABASE_URL` | Connection string Neon |
| `ADMIN_PASSWORD` | Password halaman `/admin` |

## Skema database

```sql
CREATE TABLE subjects (
  id SERIAL PRIMARY KEY,
  semester INT NOT NULL CHECK (semester BETWEEN 1 AND 14),
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (semester, slug)
);

CREATE TABLE questions (
  id SERIAL PRIMARY KEY,
  subject_id INT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  number INT NOT NULL,
  question TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  answer TEXT,
  answer_text TEXT
);
```

## Development

```bash
npm install
npm run dev
```
