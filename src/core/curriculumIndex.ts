import type {
  CurriculumReferenceIndex,
  CurriculumRule,
  CurriculumScope,
  ScoutStage,
  StoredPdfCurriculum,
} from '../types';

export const CURRICULUM_SCOPES: { value: CurriculumScope; label: string }[] = [
  { value: 'عام', label: 'عام (لكل المراحل)' },
  { value: 'أشبال', label: 'أشبال' },
  { value: 'كشاف', label: 'كشاف' },
  { value: 'متقدم', label: 'متقدم' },
  { value: 'جوالة', label: 'جوالة' },
];

/**
 * Resolves the active PDF curriculum reference for a given ScoutStage:
 * prefers stage-specific PDF, falling back to general ('عام') PDF if uploaded.
 */
export function resolveActivePdfReference(
  stage: ScoutStage,
  pdfCurricula: Partial<Record<CurriculumScope, StoredPdfCurriculum>>
): StoredPdfCurriculum | null {
  return pdfCurricula[stage] ?? pdfCurricula['عام'] ?? null;
}

/**
 * Builds a compact ~120-180 token reference string from the indexed PDF summary
 * (never raw PDF text) to ground Stage 1 & Stage 2 Gemini calls.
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
    parts.push(`مرجع PDF (${pdfRef.fileName}):`);
    if (idx.themes.length > 0) parts.push(`المحاور: ${idx.themes.slice(0, 6).join('، ')}`);
    if (idx.skills.length > 0) parts.push(`المهارات: ${idx.skills.slice(0, 10).join('، ')}`);
    if (idx.values.length > 0) parts.push(`القيم: ${idx.values.slice(0, 5).join('، ')}`);
    if (idx.keyRules.length > 0) parts.push(`الضوابط: ${idx.keyRules.slice(0, 5).join('؛ ')}`);
  }

  return parts.join(' | ');
}
