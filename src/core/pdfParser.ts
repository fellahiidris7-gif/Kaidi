import * as pdfjsLib from 'pdfjs-dist';
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PdfSectionChunk } from '../types';

if (typeof window !== 'undefined' && typeof workerSrc === 'string') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
}

export interface ParsedPdfResult {
  text: string;
  sections: PdfSectionChunk[];
  pageCount: number;
  fileSize: number;
  needsVisionAnalysis: boolean;
  base64Pdf?: string;
}

const MAX_STORED_TEXT_CHARS = 120000;
const MAX_SECTION_CHARS = 3000;
const MAX_BINARY_PDF_BYTES = 10 * 1024 * 1024;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function hasReadableArabicOrLatinText(text: string): boolean {
  const letters = text.match(/[\u0621-\u064A\u0671-\u06D3a-zA-Z]/g);
  return (letters?.length ?? 0) >= 40;
}

function cleanArabicPdfText(raw: string): string {
  return raw
    .replace(/اإل/g, 'الإ')
    .replace(/األ/g, 'الأ')
    .replace(/اآل/g, 'الآ')
    .replace(/(^|\s)يف(\s|$)/g, '$1في$2')
    .replace(/(^|\s)عىل(\s|$)/g, '$1على$2')
    .replace(/(^|\s)إىل(\s|$)/g, '$1إلى$2')
    .replace(/(^|\s)حىت(\s|$)/g, '$1حتى$2')
    .replace(/(^|\s)بني(\s|$)/g, '$1بين$2')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

export async function extractTextFromPdf(file: File): Promise<ParsedPdfResult> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
  const pdf = await loadingTask.promise;

  const pageCount = pdf.numPages;
  const sections: PdfSectionChunk[] = [];
  const pageTexts: string[] = [];

  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter((s) => s.trim().length > 0);

    if (strings.length > 0) {
      const cleanedPage = cleanArabicPdfText(strings.join(' '));
      pageTexts.push(cleanedPage);
      sections.push({
        ref: `صفحة ${pageNum}`,
        text: cleanedPage.slice(0, MAX_SECTION_CHARS),
      });
    }
  }

  const normalized = cleanArabicPdfText(pageTexts.join('\n')).replace(/\n{3,}/g, '\n\n');

  if (!normalized || !hasReadableArabicOrLatinText(normalized)) {
    if (file.size <= MAX_BINARY_PDF_BYTES) {
      return {
        text: '',
        sections: [],
        pageCount,
        fileSize: file.size,
        needsVisionAnalysis: true,
        base64Pdf: arrayBufferToBase64(buffer),
      };
    }
    throw new Error(
      'ملف PDF مصور وحجمه يتجاوز الحد المدعوم (10 ميجابايت). يرجى ضغط الملف أو لصق نص المنهاج يدوياً.'
    );
  }

  return {
    text: normalized.slice(0, MAX_STORED_TEXT_CHARS),
    sections: sections.slice(0, 80),
    pageCount,
    fileSize: file.size,
    needsVisionAnalysis: false,
  };
}

export function splitPastedTextIntoSections(text: string): PdfSectionChunk[] {
  const blocks = text
    .split(/\n{2,}|\r\n\r\n/)
    .map((b) => b.trim())
    .filter((b) => b.length > 0);

  if (blocks.length === 0) return [];
  return blocks.slice(0, 50).map((block, idx) => ({
    ref: `القسم ${idx + 1}`,
    text: block.slice(0, MAX_SECTION_CHARS),
  }));
}

export function buildBoundedAnalysisExcerpt(text: string, maxChars = 14000): string {
  const clean = text.trim();
  if (clean.length <= maxChars) return clean;
  const head = clean.slice(0, Math.floor(maxChars * 0.55));
  const midStart = Math.floor(clean.length * 0.45);
  const midLen = Math.floor(maxChars * 0.25);
  const mid = clean.slice(midStart, midStart + midLen);
  const tail = clean.slice(-Math.floor(maxChars * 0.18));
  return `${head}\n...\n${mid}\n...\n${tail}`;
}
