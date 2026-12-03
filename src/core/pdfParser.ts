import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

export interface ParsedPdfResult {
  text: string;
  pageCount: number;
  fileSize: number;
}

const MAX_STORED_TEXT_CHARS = 45000;

export async function extractTextFromPdf(file: File): Promise<ParsedPdfResult> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const pageCount = pdf.numPages;
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter((s) => s.trim().length > 0);
    if (strings.length > 0) {
      pageTexts.push(strings.join(' '));
    }
  }

  const normalized = pageTexts
    .join('\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!normalized) {
    throw new Error(
      'لم يتم العثور على نص قابل للاستخراج داخل ملف PDF (قد يكون ملفاً مصوراً). يمكنك لصق نص المنهج يدوياً كبديل.'
    );
  }

  return {
    text: normalized.slice(0, MAX_STORED_TEXT_CHARS),
    pageCount,
    fileSize: file.size,
  };
}

/**
 * Prepares a compact bounded excerpt for the one-time curriculum indexing call
 * so raw multi-page PDF text never inflates token consumption.
 */
export function buildBoundedAnalysisExcerpt(text: string, maxChars = 11000): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  const head = clean.slice(0, Math.floor(maxChars * 0.7));
  const tail = clean.slice(-Math.floor(maxChars * 0.25));
  return `${head}\n...\n${tail}`;
}
