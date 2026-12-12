"use client";

export default function DeleteButton({ name }: { name: string }) {
  return (
    <button
      className="text-red-600 hover:underline"
      onClick={(e) => {
        if (!confirm(`Hapus kisi-kisi "${name}"?`)) e.preventDefault();
      }}
    >
      Hapus
    </button>
  );
}
