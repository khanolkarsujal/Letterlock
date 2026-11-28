import type { TCreatedPdf } from "pdfmake";
import type { TDocumentDefinitions } from "pdfmake/interfaces";

export function extractSubject(letter: string): string {
  const match = letter.match(/^Subject:\s*(.+)$/m);
  return match ? match[1].trim() : "Formal Dispute Letter";
}

export function createLetterPdfDefinition(
  letterText: string,
): TDocumentDefinitions {
  const subject = extractSubject(letterText);
  const body = letterText
    .replace(/^Subject:[^\r\n]*(?:\r?\n)?/m, "")
    .replace(/^\r?\n+/, "");

  return {
    pageSize: "A4",
    pageMargins: [56.7, 56.7, 56.7, 56.7],
    defaultStyle: {
      font: "Roboto",
      fontSize: 11,
      lineHeight: 1.4,
    },
    content: [
      {
        text: subject,
        fontSize: 16,
        bold: true,
        margin: [0, 17, 0, 10],
      },
      ...(body ? [{ text: body }] : []),
    ],
  };
}

export async function createLetterPdf(
  letterText: string,
): Promise<TCreatedPdf> {
  const [
    { default: pdfMake },
    { default: virtualFileSystem },
  ] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ]);
  pdfMake.addVirtualFileSystem(virtualFileSystem);
  return pdfMake.createPdf(createLetterPdfDefinition(letterText));
}

export async function createLetterPdfFile(
  letterText: string,
  fileName: string,
): Promise<File> {
  const pdf = await createLetterPdf(letterText);
  const blob = await pdf.getBlob();
  return new File([blob], fileName, { type: "application/pdf" });
}
