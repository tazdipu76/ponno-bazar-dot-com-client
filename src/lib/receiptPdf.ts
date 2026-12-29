export interface ReceiptRow {
  label: string;
  value: string;
}

// PDF content streams are byte strings (WinAnsi/Latin-1). Keep every
// character in that range so byte offsets in the xref table stay exact.
function sanitize(text: string): string {
  return text
    .replace(/[৳\u09F3]/g, "BDT ")
    .replace(/[\u2013\u2014\u00B7]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[^\u0020-\u00FF]/g, "?")
    .trim();
}

function pdfEscape(text: string): string {
  return sanitize(text)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapLine(text: string, maxChars: number): string[] {
  const words = sanitize(text).split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

/**
 * Builds a valid one-page PDF receipt (no external dependency) from
 * already-authenticated order/payment data. Returns a Blob suitable
 * for a direct anchor download - no popup window is involved.
 */
export function buildReceiptPdf(rows: ReceiptRow[]): Blob {
  const ops: string[] = [
    "BT /F2 18 Tf 50 770 Td (Ponno-Bazar.com - Payment Receipt) Tj ET",
    "0.6 w 50 752 m 562 752 l S",
  ];
  let y = 722;
  for (const row of rows) {
    if (y < 80) break;
    const lines = wrapLine(`${row.label}: ${row.value}`, 86);
    lines.forEach((line, i) => {
      if (i > 0) y -= 16;
      ops.push(`BT /F1 11 Tf 50 ${y} Td (${pdfEscape(line)}) Tj ET`);
    });
    y -= 30;
  }
  ops.push(
    "BT /F1 9 Tf 50 48 Td (Thank you for shopping with Ponno-Bazar.com) Tj ET",
  );
  const stream = ops.join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] " +
      "/Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  pdf +=
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n` +
    `startxref\n${xrefPos}\n%%EOF\n`;

  return new Blob([pdf], { type: "application/pdf" });
}
