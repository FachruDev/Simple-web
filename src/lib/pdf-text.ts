type Item = { str: string; x: number; y: number; width: number; size: number };

type RawItem = {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
};

/** Teks per halaman, baris disusun ulang berdasarkan posisi. Teks miring/diagonal (watermark) dibuang. */
export async function pdfToText(file: File | Blob | ArrayBuffer | Uint8Array): Promise<string> {
  const { getDocumentProxy } = await import("unpdf");
  const data =
    file instanceof Uint8Array
      ? file
      : file instanceof ArrayBuffer
        ? new Uint8Array(file)
        : new Uint8Array(await (file as Blob).arrayBuffer());
  const pdf = await getDocumentProxy(data);
  const pages: string[][] = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const parts: Item[] = [];
    for (const raw of content.items as RawItem[]) {
      if (!raw.str || !raw.str.trim() || !raw.transform) continue;
      const [a, b, c, d, e, f] = raw.transform;
      // lewati teks yang diputar (watermark diagonal/vertikal)
      if (Math.abs(b) > 0.01 || Math.abs(c) > 0.01 || a <= 0 || d <= 0) continue;
      parts.push({ str: raw.str, x: e, y: f, width: raw.width ?? 0, size: Math.abs(d) || raw.height || 10 });
    }
    parts.sort((m, n) => n.y - m.y);

    const lines: Item[][] = [];
    for (const it of parts) {
      const line = lines[lines.length - 1];
      if (line && Math.abs(line[0].y - it.y) <= Math.max(2, it.size * 0.45)) line.push(it);
      else lines.push([it]);
    }

    pages.push(
      lines.map((line) => {
        line.sort((m, n) => m.x - n.x);
        let out = "";
        let end = -Infinity;
        for (const it of line) {
          if (out && it.x - end > it.size * 0.15 && !out.endsWith(" ") && !it.str.startsWith(" ")) out += " ";
          out += it.str;
          end = it.x + it.width;
        }
        return out.replace(/\s+/g, " ").trim();
      }),
    );
  }

  return removeRepeated(pages).join("\n");
}

const STRUCTURAL = /^\s*(?:\(?[a-eA-E]\s*[.)]|\d{1,3}\s*[.)]|jawaban|kunci)/i;

/**
 * Buang header/footer/watermark: baris yang muncul di banyak halaman.
 * Teks berulang yang menempel di akhir baris lain juga ikut dihapus.
 */
function removeRepeated(pages: string[][]): string[] {
  const all = pages.flat();
  if (pages.length < 3) return all;
  const pageCount = new Map<string, number>();
  for (const lines of pages) {
    for (const l of new Set(lines)) pageCount.set(l, (pageCount.get(l) ?? 0) + 1);
  }
  const min = Math.max(3, Math.ceil(pages.length * 0.3));
  const noise = [...pageCount]
    .filter(([l, n]) => n >= min && l.length >= 12 && !STRUCTURAL.test(l))
    .map(([l]) => l)
    .sort((a, b) => b.length - a.length);
  if (!noise.length) return all;
  const noiseSet = new Set(noise);

  const out: string[] = [];
  for (const line of all) {
    if (noiseSet.has(line)) continue;
    let l = line;
    for (const n of noise) {
      if (l.length > n.length && l.endsWith(n)) l = l.slice(0, -n.length).trimEnd();
    }
    if (l) out.push(l);
  }
  return out;
}
