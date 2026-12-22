import type { Actions, Bytes, Codec, Config } from "@zoobzio/pdf";

import { localEngine } from "@embedpdf/engine";

/** The viewer's own forms in and out: bytes opened, bytes saved. */
export const passthrough: Codec<Bytes> = {
  read: (source) => ({ kind: "bytes", bytes: source }),
  write: (document) => document,
};

export const fakeConfig: Config = {};

/** The box the tests show the pages in. */
export const box = { width: 800, height: 600 };

/**
 * One engine for a test file, as an app holds one: PDFium runs in this
 * process, natively where the platform has a build.
 */
export const makeEngine = (): Actions<Bytes, Bytes>["engine"] => localEngine();

/**
 * Writes a PDF by hand: letter pages, each reading `Page <n> of <count>`
 * and the word `needle` on every odd page, under an outline of two
 * chapters, the first holding one section. Small enough to read, and
 * real: the engine opens it as it opens any file.
 */
export const pdf = (count: number): Bytes => {
  const objects: string[] = [];
  const add = (body: string): number => objects.push(body);
  const kids = Array.from({ length: count }, (_, index) => 4 + index * 2);
  const outline = 4 + count * 2;
  const [first, section, second] = [outline + 1, outline + 2, outline + 3];
  const to = (page: number) => `[${kids[page] ?? kids[0]} 0 R /Fit]`;

  add(`<< /Type /Catalog /Pages 2 0 R /Outlines ${outline} 0 R >>`);
  add(
    `<< /Type /Pages /Count ${count} /Kids [${kids
      .map((kid) => `${kid} 0 R`)
      .join(" ")}] >>`,
  );
  add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  for (let index = 0; index < count; index += 1) {
    const line = `Page ${index + 1} of ${count}${
      index % 2 === 0 ? " needle" : ""
    }`;
    const stream = `BT /F1 24 Tf 72 700 Td (${line}) Tj ET`;
    add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${
        kids[index]! + 1
      } 0 R >>`,
    );
    add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  }
  add(`<< /Type /Outlines /First ${first} 0 R /Last ${second} 0 R /Count 2 >>`);
  add(
    `<< /Title (Chapter one) /Parent ${outline} 0 R /Next ${second} 0 R /First ${section} 0 R /Last ${section} 0 R /Count -1 /Dest ${to(
      0,
    )} >>`,
  );
  add(`<< /Title (Section) /Parent ${first} 0 R /Dest ${to(1)} >>`);
  add(
    `<< /Title (Chapter two) /Parent ${outline} 0 R /Prev ${first} 0 R /Dest ${to(
      count - 1,
    )} >>`,
  );

  let body = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(body.length);
    body += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    body += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${
    objects.length + 1
  } /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(body);
};
