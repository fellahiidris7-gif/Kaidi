import type {
  AnnualPlanConfig,
  AnnualPlanItem,
  ChatMessage,
  CurriculumReferenceIndex,
  CurriculumRule,
  PdfSectionChunk,
  RowSuggestion,
  ScoutStage,
  SessionDetail,
  StoredPdfCurriculum,
} from '../types';
import {
  buildCompactReferenceGround,
  extractFocusedWindow,
  findRelevantCurriculumSections,
} from './curriculumIndex';
import { buildBoundedAnalysisExcerpt } from './pdfParser';

export interface AnalyzedPdfResponse {
  referenceIndex: CurriculumReferenceIndex;
  sections?: PdfSectionChunk[];
  extractedText?: string;
}

export async function apiAnalyzeCurriculumPdf(
  stage: ScoutStage,
  fileName: string,
  extractedText: string,
  pdfBase64?: string
): Promise<AnalyzedPdfResponse> {
  const textExcerpt = extractedText ? buildBoundedAnalysisExcerpt(extractedText) : '';
  const res = await fetch('/api/curriculum/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scope: stage, fileName, textExcerpt, pdfBase64 }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'تعذّر تحليل ملف المنهاج.');
  }
  return {
    referenceIndex: data.referenceIndex as CurriculumReferenceIndex,
    sections: Array.isArray(data.sections) ? (data.sections as PdfSectionChunk[]) : undefined,
    extractedText: typeof data.extractedText === 'string' ? data.extractedText : undefined,
  };
}

export async function apiGenerateAnnualPlan(
  config: AnnualPlanConfig,
  curriculum: CurriculumRule,
  pdfRef: StoredPdfCurriculum | null = null
): Promise<AnnualPlanItem[]> {
  const referenceGround = buildCompactReferenceGround(pdfRef, curriculum);
  const preferredSkills =
    pdfRef?.referenceIndex?.skills?.length
      ? pdfRef.referenceIndex.skills
      : curriculum.coreSkills;

  const res = await fetch('/api/annual-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...config,
      curriculumRule: curriculum.pedagogyRule,
      preferredSkills,
      referenceGround,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'تعذّر توليد البرنامج السنوي.');
  }
  return Array.isArray(data.plan) ? (data.plan as AnnualPlanItem[]) : [];
}

export async function apiAutoCompletePlan(
  config: AnnualPlanConfig,
  rows: AnnualPlanItem[],
  curriculum: CurriculumRule,
  pdfRef: StoredPdfCurriculum | null = null
): Promise<AnnualPlanItem[]> {
  const referenceGround = buildCompactReferenceGround(pdfRef, curriculum);
  const res = await fetch('/api/annual-plan/autocomplete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      stage: config.stage,
      goals: config.goals,
      rows: rows.map((r) => ({
        week: r.week,
        date: r.date,
        title: r.title,
        coreSkill: r.coreSkill,
      })),
      curriculumRule: curriculum.pedagogyRule,
      referenceGround,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'تعذّر إكمال الفراغات.');
  }
  return Array.isArray(data.plan) ? (data.plan as AnnualPlanItem[]) : rows;
}

export async function apiSuggestPlan(
  config: AnnualPlanConfig,
  rows: AnnualPlanItem[],
  curriculum: CurriculumRule,
  pdfRef: StoredPdfCurriculum | null = null
): Promise<RowSuggestion[]> {
  const referenceGround = buildCompactReferenceGround(pdfRef, curriculum);
  const res = await fetch('/api/annual-plan/suggest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      stage: config.stage,
      goals: config.goals,
      rows: rows.map((r) => ({
        week: r.week,
        title: r.title,
        coreSkill: r.coreSkill,
      })),
      curriculumRule: curriculum.pedagogyRule,
      referenceGround,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'تعذّر جلب الاقتراحات.');
  }
  return Array.isArray(data.suggestions) ? (data.suggestions as RowSuggestion[]) : [];
}

export async function apiImportAnnualFromPdfText(
  config: AnnualPlanConfig,
  extractedText: string
): Promise<AnnualPlanItem[]> {
  const textExcerpt = buildBoundedAnalysisExcerpt(extractedText, 13000);
  const res = await fetch('/api/annual-plan/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      stage: config.stage,
      startDate: config.startDate,
      textExcerpt,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'تعذّر استيراد البرنامج من ملف PDF.');
  }
  return Array.isArray(data.plan) ? (data.plan as AnnualPlanItem[]) : [];
}

export async function apiImportAnnualFromImage(
  config: AnnualPlanConfig,
  file: File
): Promise<AnnualPlanItem[]> {
  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('تعذّر قراءة ملف الصورة.'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/annual-plan/import-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      stage: config.stage,
      startDate: config.startDate,
      mimeType: file.type || 'image/jpeg',
      base64Data,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'تعذّر قراءة الجدول من الصورة.');
  }
  return Array.isArray(data.plan) ? (data.plan as AnnualPlanItem[]) : [];
}

function buildSessionPdfGround(
  pdfRef: StoredPdfCurriculum | null,
  curriculum: CurriculumRule,
  session: AnnualPlanItem,
  goals = ''
): string {
  const compact = buildCompactReferenceGround(pdfRef, curriculum);
  if (!pdfRef) return compact;
  const query = `${session.title} ${session.coreSkill} ${goals}`.trim();
  const matched = findRelevantCurriculumSections(pdfRef, query, 4);
  if (matched.length === 0) return compact;
  const excerptNotes = matched
    .map((m) => `[${m.ref}]: ${m.text.slice(0, 1100)}`)
    .join('\n');
  return `${compact}\n\nمقتطفات مطابقة من المنهاج المرفق:\n${excerptNotes}`;
}

export async function apiGenerateSessionPack(
  stage: ScoutStage,
  goals: string,
  session: AnnualPlanItem,
  curriculum: CurriculumRule,
  pdfRef: StoredPdfCurriculum | null = null,
  leaderContext?: string,
  customPrompt?: string
): Promise<SessionDetail> {
  const referenceGround = buildSessionPdfGround(pdfRef, curriculum, session, goals);
  const res = await fetch('/api/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      stage,
      goals,
      session,
      curriculumRule: curriculum.pedagogyRule,
      referenceGround,
      leaderContext,
      customPrompt,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'تعذّر توليد تفاصيل الحصة عبر Gemini.');
  }
  return data.detail as SessionDetail;
}

export async function apiRefineSession(
  stage: ScoutStage,
  session: AnnualPlanItem,
  currentDetail: SessionDetail,
  instruction: string,
  curriculum: CurriculumRule,
  pdfRef: StoredPdfCurriculum | null = null
): Promise<SessionDetail> {
  const referenceGround = buildSessionPdfGround(pdfRef, curriculum, session);
  const res = await fetch('/api/session/refine', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      stage,
      session,
      currentDetail,
      instruction,
      curriculumRule: curriculum.pedagogyRule,
      referenceGround,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'تعذّر تعديل الحصة عبر Gemini.');
  }
  return data.detail as SessionDetail;
}

export async function apiSendCurriculumChat(
  stage: ScoutStage,
  pdfRef: StoredPdfCurriculum,
  history: ChatMessage[],
  question: string
): Promise<{
  answer: string;
  grounded: boolean;
  sources: string[];
  excerpts: Array<{ ref: string; snippet: string }>;
}> {
  const compactIndex = buildCompactReferenceGround(pdfRef);
  const matchedExcerpts = findRelevantCurriculumSections(pdfRef, question, 6).map((m) => ({
    ref: m.ref,
    text: m.text.slice(0, 1400),
  }));
  const curriculumDigest = pdfRef.extractedText
    ? buildBoundedAnalysisExcerpt(pdfRef.extractedText, 12000)
    : '';

  const res = await fetch('/api/curriculum/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      stage,
      fileName: pdfRef.fileName,
      compactIndex,
      matchedExcerpts,
      curriculumDigest,
      history: history.slice(-4).map((m) => ({ role: m.role, text: m.text })),
      question,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'تعذّر الحصول على رد من مساعد المنهاج عبر Gemini.');
  }
  const reply = data.reply as { answer: string; grounded: boolean; sources: string[] };
  return {
    ...reply,
    excerpts: reply.grounded
      ? matchedExcerpts.slice(0, 2).map((m) => ({
          ref: m.ref,
          snippet: extractFocusedWindow(m.text, question, 260),
        }))
      : [],
  };
}
