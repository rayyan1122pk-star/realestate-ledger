import { inflateSync } from "zlib";

/**
 * Minimal, dependency-free PDF text extractor.
 *
 * Rather than pull in pdf.js (which has well-documented worker-resolution
 * problems under Turbopack/webpack bundling — see pdf-parse issue trackers),
 * this walks the PDF's own object structure directly: finds each object's
 * `stream…endstream` body, inflates it if it's FlateDecode-compressed (the
 * overwhelming majority of real-world PDFs), and pulls text out of the
 * `(...) Tj` / `[...] TJ` show-text operators.
 *
 * This covers standard, non-scanned PDFs (anything exported from Word,
 * Google Docs, accounting software, invoicing tools, etc.) — which is what
 * this product is built for. Scanned image PDFs need OCR, out of scope here.
 */
export function extractPdfText(buffer: Buffer): string {
  const raw = buffer.toString("latin1");
  const streamRe = /(\d+)\s+0\s+obj\s*(<<[\s\S]*?>>)\s*stream\r?\n([\s\S]*?)\r?\nendstream/g;

  let match: RegExpExecArray | null;
  const textChunks: string[] = [];

  while ((match = streamRe.exec(raw)) !== null) {
    const [, , dict, streamBody] = match;
    const isFlate = /\/Filter\s*\/FlateDecode/.test(dict) || /\/Filter\s*\[[^\]]*FlateDecode/.test(dict);

    let bodyBuffer = Buffer.from(streamBody, "latin1");
    if (isFlate) {
      try {
        bodyBuffer = inflateSync(bodyBuffer);
      } catch {
        continue; // corrupted or non-standard stream, skip
      }
    }

    const content = bodyBuffer.toString("latin1");
    // Only treat this as a content stream if it actually has text-showing operators.
    if (!/\bT[jJ]\b/.test(content)) continue;

    textChunks.push(extractShowTextOperators(content));
  }

  return textChunks.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function decodePdfString(s: string): string {
  return s
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\")
    .replace(/\\(\d{1,3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

function extractShowTextOperators(content: string): string {
  const lines: string[] = [];
  // Tj: (text) Tj
  const tjRe = /\(((?:[^()\\]|\\.)*)\)\s*Tj/g;
  // TJ: [ (text) -120 (more text) ] TJ  — array form used for kerning
  const arrRe = /\[((?:[^\[\]]|\\.)*)\]\s*TJ/g;
  const strInArrRe = /\(((?:[^()\\]|\\.)*)\)/g;

  let m: RegExpExecArray | null;
  let lastIndex = 0;
  const ops: { index: number; text: string }[] = [];

  while ((m = tjRe.exec(content)) !== null) {
    ops.push({ index: m.index, text: decodePdfString(m[1]) });
  }
  while ((m = arrRe.exec(content)) !== null) {
    const arrContent = m[1];
    let parts = "";
    let sm: RegExpExecArray | null;
    strInArrRe.lastIndex = 0;
    while ((sm = strInArrRe.exec(arrContent)) !== null) {
      parts += decodePdfString(sm[1]);
    }
    ops.push({ index: m.index, text: parts });
  }

  ops.sort((a, b) => a.index - b.index);

  // Heuristic line-breaking: PDF text operators don't include newlines, so we
  // insert one whenever a big Y-position jump (Td/TD) happens between operators.
  const tdRe = /(-?\d+\.?\d*)\s+(-?\d+\.?\d*)\s+Td/g;
  const yPositions: { index: number; y: number }[] = [];
  let td: RegExpExecArray | null;
  while ((td = tdRe.exec(content)) !== null) {
    yPositions.push({ index: td.index, y: parseFloat(td[2]) });
  }

  let prevY: number | null = null;
  for (const op of ops) {
    const nearestTd = [...yPositions].reverse().find((p) => p.index <= op.index);
    const y = nearestTd ? nearestTd.y : null;
    if (prevY !== null && y !== null && Math.abs(y - prevY) > 0.1) {
      lines.push("\n");
    }
    lines.push(op.text);
    if (y !== null) prevY = y;
  }

  void lastIndex;
  return lines.join(" ").replace(/ \n /g, "\n");
}
