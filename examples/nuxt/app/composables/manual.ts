// The PDF viewer's factory and the document it opens: a manual written
// here, byte by byte, so the demo carries no file. A visitor's own file
// opens through the same reader.
import { createPdf } from "#imports";
import { bytes } from "@zoobzio/pdf";
import { localEngine } from "@embedpdf/engine";

/**
 * One engine for the app. It costs nothing until a document is opened,
 * and that only happens in the browser, so the module is safe on the
 * server.
 */
const engine = localEngine();

export const useManual = createPdf("manual", { ...bytes, engine });

const CHAPTERS = [
  "Getting started",
  "The service",
  "The state container",
  "Readers and writers",
  "The viewer",
  "The Nuxt layer",
];

/** The lines of a chapter's page, the first its title. */
const lines = (chapter: string, index: number): string[] => [
  `${index + 1}. ${chapter}`,
  "",
  "This page was written by the demo, one object at a time.",
  "Select this text, search for the word viewer, or zoom in:",
  "the letters stay sharp, since the engine draws them again.",
  "",
  `Chapter ${index + 1} of ${CHAPTERS.length} in the outline beside the pages.`,
];

/**
 * The manual as a PDF: a letter page per chapter and an outline entry for
 * each, in the least a reader needs (a catalog, the pages, one font, the
 * outline, and the table of where each object starts).
 */
export const manual = (): Uint8Array => {
  const objects: string[] = [];
  const add = (body: string): number => objects.push(body);
  const count = CHAPTERS.length;
  const kids = CHAPTERS.map((_, index) => 4 + index * 2);
  const outline = 4 + count * 2;

  add(`<< /Type /Catalog /Pages 2 0 R /Outlines ${outline} 0 R >>`);
  add(
    `<< /Type /Pages /Count ${count} /Kids [${kids
      .map((kid) => `${kid} 0 R`)
      .join(" ")}] >>`,
  );
  add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  CHAPTERS.forEach((chapter, index) => {
    const [title = "", ...body] = lines(chapter, index);
    const stream = [
      `BT /F1 28 Tf 72 700 Td (${title}) Tj ET`,
      "BT /F1 13 Tf 18 TL 72 660 Td",
      ...body.map((line) => `(${line}) Tj T*`),
      "ET",
    ].join("\n");
    add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${
        (kids[index] ?? 0) + 1
      } 0 R >>`,
    );
    add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  });
  add(
    `<< /Type /Outlines /First ${outline + 1} 0 R /Last ${outline + count} 0 R /Count ${count} >>`,
  );
  CHAPTERS.forEach((chapter, index) => {
    const self = outline + 1 + index;
    const prev = index > 0 ? ` /Prev ${self - 1} 0 R` : "";
    const next = index < count - 1 ? ` /Next ${self + 1} 0 R` : "";
    add(
      `<< /Title (${chapter}) /Parent ${outline} 0 R${prev}${next} /Dest [${kids[index]} 0 R /Fit] >>`,
    );
  });

  let file = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(file.length);
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    file += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(file);
};
