import type {
  AnnualPlanConfig,
  AnnualPlanItem,
  CurriculumReferenceIndex,
  CurriculumRule,
  CurriculumScope,
  ScoutStage,
  SessionDetail,
  StoredPdfCurriculum,
} from '../types';
import { buildCompactReferenceGround } from './curriculumIndex';
import { buildBoundedAnalysisExcerpt } from './pdfParser';

export async function apiAnalyzeCurriculumPdf(
  scope: CurriculumScope,
  fileName: string,
  extractedText: string
): Promise<CurriculumReferenceIndex> {
  const textExcerpt = buildBoundedAnalysisExcerpt(extractedText);
  const res = await fetch('/api/curriculum/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scope, fileName, textExcerpt }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'تعذّر تحليل ملف المنهج.');
  }
  return data.referenceIndex as CurriculumReferenceIndex;
}

export async function apiGenerateAnnualPlan(
  config: AnnualPlanConfig,
  curriculum: CurriculumRule,
  pdfRef: StoredPdfCurriculum | null = null
): Promise<AnnualPlanItem[]> {
  const referenceGround = buildCompactReferenceGround(pdfRef);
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
  const referenceGround = buildCompactReferenceGround(pdfRef);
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

export async function apiGenerateSessionPack(
  stage: ScoutStage,
  goals: string,
  session: AnnualPlanItem,
  curriculum: CurriculumRule,
  pdfRef: StoredPdfCurriculum | null = null,
  leaderContext?: string
): Promise<SessionDetail> {
  const referenceGround = buildCompactReferenceGround(pdfRef);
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
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'تعذّر توليد تفاصيل الحصة.');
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
  const referenceGround = buildCompactReferenceGround(pdfRef);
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
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'تعذّر تعديل الحصة.');
  }
  return data.detail as SessionDetail;
}
