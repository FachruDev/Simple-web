type Item = { str: string; x: number; y: number; width: number; size: number };

/** Ekstrak teks PDF di browser, menyusun ulang baris berdasarkan posisi. */
export async function pdfToText(file: File): Promise<string> {
  const { extractTextItems } = await import("unpdf");
  const buf = new Uint8Array(await file.arrayBuffer());
  const { items } = await extractTextItems(buf);
  const pages: string[] = [];

  for (const pageItems of items) {
    const parts: Item[] = pageItems
      .filter((it) => it.str && it.str.trim())
      .map((it) => ({
        str: it.str,
        x: it.x,
        y: it.y,
        width: it.width,
        size: it.fontSize || it.height || 10,
      }))
      .sort((a, b) => b.y - a.y);

    // kelompokkan item yang sejajar secara vertikal menjadi satu baris
    const lines: Item[][] = [];
    for (const it of parts) {
      const line = lines[lines.length - 1];
      if (line && Math.abs(line[0].y - it.y) <= Math.max(2, it.size * 0.45)) line.push(it);
      else lines.push([it]);
    }

    const text = lines.map((line) => {
      line.sort((a, b) => a.x - b.x);
      let out = "";
      let end = -Infinity;
      for (const it of line) {
        if (out && it.x - end > it.size * 0.15 && !out.endsWith(" ") && !it.str.startsWith(" ")) out += " ";
        out += it.str;
        end = it.x + it.width;
      }
      return out.replace(/\s+/g, " ").trim();
    });
    pages.push(text.join("\n"));
  }
  return pages.join("\n");
}
