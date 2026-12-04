import type {
  CurriculumReferenceIndex,
  CurriculumRule,
  PdfSectionChunk,
  ScoutStage,
  StoredPdfCurriculum,
} from '../types';

/**
 * Strict stage isolation: returns ONLY the uploaded PDF curriculum belonging
 * to the active stage (never leaks other stages).
 */
export function resolveActivePdfReference(
  stage: ScoutStage,
  pdfCurricula: Partial<Record<ScoutStage, StoredPdfCurriculum>>
): StoredPdfCurriculum | null {
  return pdfCurricula[stage] ?? null;
}

/**
 * Builds a compact reference string from the indexed PDF summary
 * to ground Stage 1 & Stage 2 Gemini calls cleanly without blowing tokens.
 */
export function buildCompactReferenceGround(
  pdfRef: StoredPdfCurriculum | null,
  stageRule?: CurriculumRule
): string {
  const parts: string[] = [];

  if (stageRule?.pedagogyRule) {
    parts.push(`قواعد المرحلة: ${stageRule.pedagogyRule}`);
  }

  if (pdfRef?.referenceIndex) {
    const idx: CurriculumReferenceIndex = pdfRef.referenceIndex;
    parts.push(`مرجع المنهاج المعتمد (${pdfRef.fileName}):`);
    if (idx.summaryNote) parts.push(`الملخص: ${idx.summaryNote}`);
    if (idx.themes.length > 0) parts.push(`المحاور: ${idx.themes.slice(0, 6).join('، ')}`);
    if (idx.skills.length > 0) parts.push(`المهارات: ${idx.skills.slice(0, 12).join('، ')}`);
    if (idx.values.length > 0) parts.push(`القيم: ${idx.values.slice(0, 6).join('، ')}`);
    if (idx.keyRules.length > 0) parts.push(`الضوابط: ${idx.keyRules.slice(0, 6).join('؛ ')}`);
  }

  return parts.join(' | ');
}

const STOP_WORDS = new Set([
  'ما',
  'ماهو',
  'ماهي',
  'ماهى',
  'هي',
  'هو',
  'في',
  'من',
  'عن',
  'على',
  'الى',
  'إلى',
  'هذا',
  'هذه',
  'التي',
  'الذي',
  'كيف',
  'لماذا',
  'هل',
  'مع',
  'حول',
  'وفق',
  'حسب',
  'كم',
  'متى',
  'اين',
  'أين',
  'المنهاج',
  'المنهج',
  'المرفق',
  'المرجع',
  'الدليل',
  'الملف',
  'مرحله',
  'مراحل',
  'وحده',
]);

export const UBIQUITOUS_STAGE_WORDS = new Set([
  'كشاف',
  'كشافه',
  'كشفي',
  'كشفيه',
  'اشبال',
  'شبل',
  'متقدم',
  'جوال',
  'جواله',
]);

function normalizeRawArabic(text: string): string {
  return text
    .replace(/اإل/g, 'الإ')
    .replace(/األ/g, 'الأ')
    .replace(/اآل/g, 'الآ')
    .replace(/(^|\s)يف(\s|$)/g, '$1في$2')
    .replace(/(^|\s)عىل(\s|$)/g, '$1على$2')
    .replace(/(^|\s)إىل(\s|$)/g, '$1إلى$2')
    .replace(/(^|\s)حىت(\s|$)/g, '$1حتى$2')
    .replace(/(^|\s)بني(\s|$)/g, '$1بين$2')
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase();
}

export function normalizeArabicTokens(text: string): string[] {
  return normalizeRawArabic(text)
    .split(/[^\p{L}\p{N}]+/u)
    .map((t) => {
      let s = t;
      if (s.length > 3 && /^[وبلفك]ال/.test(s)) {
        s = s.slice(3);
      } else if (s.startsWith('ال') && s.length > 3) {
        s = s.slice(2);
      } else if (s.length > 3 && /^[وبلك]/.test(s)) {
        s = s.slice(1);
      }
      if (s.length > 4 && (s.endsWith('ات') || s.endsWith('ون') || s.endsWith('ين'))) {
        s = s.slice(0, -2);
      } else if (s.length > 3 && s.endsWith('ه')) {
        s = s.slice(0, -1);
      }
      return s;
    })
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

export function getEffectiveSections(pdfRef: StoredPdfCurriculum): PdfSectionChunk[] {
  const existing = Array.isArray(pdfRef.sections) ? pdfRef.sections : [];
  if (
    existing.length > 1 ||
    (existing.length === 1 && existing[0].ref !== 'ملخص المنهاج') ||
    pdfRef.extractedText.length <= 1600
  ) {
    return existing.length > 0
      ? existing
      : [{ ref: 'ملخص المنهاج', text: pdfRef.extractedText.slice(0, 2000) }];
  }

  const clean = pdfRef.extractedText.trim();
  const chunks: PdfSectionChunk[] = [];
  const chunkSize = 1400;
  const step = 1200;
  for (let pos = 0, idx = 1; pos < clean.length && idx <= 80; pos += step, idx++) {
    chunks.push({
      ref: `قسم ${idx}`,
      text: clean.slice(pos, pos + chunkSize),
    });
  }
  return chunks;
}

/**
 * Retrieves top relevant sections using IDF weighting so rare specific query terms
 * (e.g. "وعد", "قانون", "تحية") outrank ubiquitous stage words (e.g. "كشاف").
 */
export function findRelevantCurriculumSections(
  pdfRef: StoredPdfCurriculum,
  query: string,
  maxSections = 5
): PdfSectionChunk[] {
  const allTokens = normalizeArabicTokens(query);
  const specificTokens = allTokens.filter((t) => !UBIQUITOUS_STAGE_WORDS.has(t));
  const queryTokens = specificTokens.length > 0 ? specificTokens : allTokens;
  const sections = getEffectiveSections(pdfRef);

  if (queryTokens.length === 0) {
    const substantive = sections.filter((s) => s.text.trim().length >= 80);
    return (substantive.length > 0 ? substantive : sections).slice(0, maxSections);
  }

  const normalizedSections = sections.map((sec) => normalizeArabicTokens(sec.text));
  const docFreq = new Map<string, number>();
  for (const token of queryTokens) {
    let count = 0;
    for (const secTokens of normalizedSections) {
      if (secTokens.some((st) => st === token || st.includes(token))) {
        count += 1;
      }
    }
    docFreq.set(token, count);
  }

  const scored = sections.map((sec, idx) => {
    const secTokens = normalizedSections[idx];
    const secJoined = secTokens.join(' ');
    let score = 0;
    let distinctHits = 0;

    for (const token of queryTokens) {
      const df = Math.max(docFreq.get(token) ?? 1, 1);
      const idfWeight = 1 + sections.length / df;
      const exactHit = secTokens.some((st) => st === token);
      const partialHit = !exactHit && secJoined.includes(token);

      if (exactHit) {
        score += 3 * idfWeight;
        distinctHits += 1;
      } else if (partialHit) {
        score += 1.5 * idfWeight;
        distinctHits += 1;
      }
    }

    // Bonus when multiple distinct query tokens appear in the same section
    if (distinctHits > 1) {
      score += distinctHits * 4;
    }

    return { sec, score, distinctHits, idx };
  });

  scored.sort((a, b) => b.score - a.score || b.distinctHits - a.distinctHits || a.idx - b.idx);
  const positive = scored.filter((item) => item.score > 0).slice(0, maxSections);

  if (positive.length > 0) {
    return positive.map((p) => p.sec);
  }

  const substantive = sections.filter((s) => s.text.trim().length >= 80);
  return (substantive.length > 0 ? substantive : sections).slice(0, Math.min(maxSections, sections.length));
}

/**
 * Extracts a focused passage (~360 chars) centered around the best matching keyword
 * inside a section, rather than blindly slicing from index 0.
 */
export function extractFocusedWindow(
  sectionText: string,
  query: string,
  windowChars = 360
): string {
  const cleanText = sectionText.trim();
  if (cleanText.length <= windowChars) return cleanText;

  const allTokens = normalizeArabicTokens(query);
  const specificTokens = allTokens.filter((t) => !UBIQUITOUS_STAGE_WORDS.has(t));
  const targetTokens = specificTokens.length > 0 ? specificTokens : allTokens;

  if (targetTokens.length === 0) {
    return `${cleanText.slice(0, windowChars)}...`;
  }

  // Scan raw text in small slices to find the exact character position of the rarest matched token
  const rawWords = cleanText.split(/\s+/);
  let charPos = 0;
  let bestPos = -1;
  let bestScore = 0;

  for (const word of rawWords) {
    const wordTokens = normalizeArabicTokens(word);
    for (const wt of wordTokens) {
      for (const qt of targetTokens) {
        if (wt === qt || wt.includes(qt)) {
          const score = wt === qt ? 3 : 1;
          if (score > bestScore) {
            bestScore = score;
            bestPos = charPos;
          }
        }
      }
    }
    charPos += word.length + 1;
  }

  if (bestPos < 0) {
    return `${cleanText.slice(0, windowChars)}...`;
  }

  let start = Math.max(0, bestPos - Math.floor(windowChars * 0.3));
  let end = Math.min(cleanText.length, start + windowChars);
  if (end - start < windowChars && start > 0) {
    start = Math.max(0, end - windowChars);
  }

  // Snap to word boundaries
  if (start > 0) {
    const nextSpace = cleanText.indexOf(' ', start);
    if (nextSpace > start && nextSpace - start < 24) {
      start = nextSpace + 1;
    }
  }
  if (end < cleanText.length) {
    const prevSpace = cleanText.lastIndexOf(' ', end);
    if (prevSpace > start + 100) {
      end = prevSpace;
    }
  }

  const prefix = start > 0 ? '...' : '';
  const suffix = end < cleanText.length ? '...' : '';
  return `${prefix}${cleanText.slice(start, end).trim()}${suffix}`;
}
