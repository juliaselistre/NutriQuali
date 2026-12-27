// Lê o texto do laudo no próprio aparelho. O arquivo não é enviado a nenhum serviço.
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.min.mjs';
import * as worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs';

globalThis.pdfjsWorker = worker;

export async function readPdfLines(file) {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false, disableFontFace: true, useSystemFonts: true }).promise;
  const lines = [];
  try {
    for (let n = 1; n <= Math.min(doc.numPages, 40); n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      const rows = [];
      items.filter(i => i.str?.trim()).forEach(i => {
        const x = i.transform[4], y = i.transform[5], r = rows.find(q => Math.abs(q.y - y) < 3);
        if (r) r.cells.push({ x, s: i.str }); else rows.push({ y, cells: [{ x, s: i.str }] });
      });
      rows.sort((a, b) => b.y - a.y).forEach(r => lines.push(r.cells.sort((a, b) => a.x - b.x).map(c => c.s).join(' ')));
    }
  } finally { await doc.destroy?.(); }
  return lines;
}
