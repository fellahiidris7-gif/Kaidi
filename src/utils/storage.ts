import type {
  AnnualPlanConfig,
  AnnualPlanItem,
  AppSettings,
  ChatMessage,
  CurriculumRule,
  LeaderProfile,
  ScoutStage,
  SessionDetail,
  StoredPdfCurriculum,
} from '../types';
import { DEFAULT_CURRICULA } from '../core/curricula';

const KEYS = {
  LEADER: 'kashafai_leader_v1',
  ANNUAL: 'kashafai_annual_v1',
  SESSIONS: 'kashafai_sessions_v3',
  CURRICULA: 'kashafai_curricula_v1',
  PDF_REFS: 'kashafai_pdf_refs_v1',
  CHAT: 'kashafai_chat_v1',
  SETTINGS: 'kashafai_settings_v1',
};

export interface StoredAnnualState {
  config: AnnualPlanConfig;
  items: AnnualPlanItem[];
  updatedAt: string;
}

export function loadLeaderProfile(): LeaderProfile | null {
  try {
    const raw = localStorage.getItem(KEYS.LEADER);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LeaderProfile>;
    if (!parsed?.name && !parsed?.firstName) return null;
    const stage: ScoutStage =
      parsed.stage && ['أشبال', 'كشاف', 'متقدم', 'جوالة'].includes(parsed.stage)
        ? parsed.stage
        : 'كشاف';
    const firstName = parsed.firstName || parsed.name?.split(' ')[0] || 'قائد';
    const lastName = parsed.lastName || parsed.name?.split(' ').slice(1).join(' ') || '';
    return {
      firstName,
      lastName,
      name: `${firstName}${lastName ? ` ${lastName}` : ''}`.trim(),
      stage,
      unit: parsed.unit || `وحدة ${stage}`,
    };
  } catch {
    return null;
  }
}

export function saveLeaderProfile(profile: LeaderProfile): void {
  localStorage.setItem(KEYS.LEADER, JSON.stringify(profile));
}

export function clearLeaderProfile(): void {
  localStorage.removeItem(KEYS.LEADER);
}

export function loadAnnualState(): StoredAnnualState | null {
  try {
    const raw = localStorage.getItem(KEYS.ANNUAL);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAnnualState;
    if (!Array.isArray(parsed?.items)) return null;
    return {
      ...parsed,
      items: parsed.items.map((item, idx) => ({
        week: Number(item?.week) || idx + 1,
        date: typeof item?.date === 'string' ? item.date : '',
        title: typeof item?.title === 'string' ? item.title : '',
        coreSkill: typeof item?.coreSkill === 'string' ? item.coreSkill : '',
        completed: Boolean(item?.completed),
      })),
    };
  } catch {
    return null;
  }
}

export function saveAnnualState(state: StoredAnnualState): void {
  localStorage.setItem(KEYS.ANNUAL, JSON.stringify(state));
}

export function getSessionCacheKey(stage: ScoutStage, item: AnnualPlanItem): string {
  return `${stage}::${item.week}::${item.title.trim()}`;
}

export function loadSessionCache(): Record<string, SessionDetail> {
  try {
    const raw = localStorage.getItem(KEYS.SESSIONS);
    if (!raw) return {};
    return (JSON.parse(raw) as Record<string, SessionDetail>) || {};
  } catch {
    return {};
  }
}

export function saveSessionCache(next: Record<string, SessionDetail>): void {
  localStorage.setItem(KEYS.SESSIONS, JSON.stringify(next));
}

export function loadCurricula(): Record<ScoutStage, CurriculumRule> {
  try {
    const raw = localStorage.getItem(KEYS.CURRICULA);
    if (!raw) return DEFAULT_CURRICULA;
    const parsed = JSON.parse(raw) as Record<ScoutStage, CurriculumRule>;
    return { ...DEFAULT_CURRICULA, ...parsed };
  } catch {
    return DEFAULT_CURRICULA;
  }
}

export function saveCurricula(next: Record<ScoutStage, CurriculumRule>): void {
  localStorage.setItem(KEYS.CURRICULA, JSON.stringify(next));
}

export function loadPdfCurricula(): Partial<Record<ScoutStage, StoredPdfCurriculum>> {
  try {
    const raw = localStorage.getItem(KEYS.PDF_REFS);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<StoredPdfCurriculum>>;
    const validStages: ScoutStage[] = ['أشبال', 'كشاف', 'متقدم', 'جوالة'];
    const result: Partial<Record<ScoutStage, StoredPdfCurriculum>> = {};

    for (const stage of validStages) {
      const entry = parsed?.[stage];
      if (!entry || typeof entry.extractedText !== 'string') continue;
      let sections: Array<{ ref: string; text: string }> =
        Array.isArray(entry.sections) && entry.sections.length > 0 ? entry.sections : [];

      const isSingleLegacyStub =
        sections.length === 0 ||
        (sections.length === 1 &&
          sections[0]?.ref === 'ملخص المنهاج' &&
          entry.extractedText.length > 1600);

      if (isSingleLegacyStub) {
        const clean = entry.extractedText.trim();
        const generated: Array<{ ref: string; text: string }> = [];
        const chunkSize = 1400;
        const step = 1200;
        for (let pos = 0, idx = 1; pos < clean.length && idx <= 80; pos += step, idx++) {
          generated.push({
            ref: `قسم ${idx}`,
            text: clean.slice(pos, pos + chunkSize),
          });
        }
        sections = generated.length > 0 ? generated : [{ ref: 'قسم 1', text: clean.slice(0, 1400) }];
      }
      result[stage] = {
        stage,
        fileName: entry.fileName || `منهاج-${stage}.pdf`,
        fileSize: Number(entry.fileSize) || entry.extractedText.length,
        pageCount: Number(entry.pageCount) || sections.length,
        uploadedAt: entry.uploadedAt || new Date().toISOString().slice(0, 10),
        extractedText: entry.extractedText,
        sections,
        referenceIndex: {
          themes: Array.isArray(entry.referenceIndex?.themes) ? entry.referenceIndex.themes : [],
          skills: Array.isArray(entry.referenceIndex?.skills) ? entry.referenceIndex.skills : [],
          values: Array.isArray(entry.referenceIndex?.values) ? entry.referenceIndex.values : [],
          keyRules: Array.isArray(entry.referenceIndex?.keyRules)
            ? entry.referenceIndex.keyRules
            : [],
          summaryNote: entry.referenceIndex?.summaryNote || '',
        },
        analyzedByAi: Boolean(entry.analyzedByAi),
      };
    }

    return result;
  } catch {
    return {};
  }
}

export function savePdfCurricula(
  next: Partial<Record<ScoutStage, StoredPdfCurriculum>>
): void {
  localStorage.setItem(KEYS.PDF_REFS, JSON.stringify(next));
}

export function loadChatHistory(): Partial<Record<ScoutStage, ChatMessage[]>> {
  try {
    const raw = localStorage.getItem(KEYS.CHAT);
    if (!raw) return {};
    return (JSON.parse(raw) as Partial<Record<ScoutStage, ChatMessage[]>>) || {};
  } catch {
    return {};
  }
}

export function saveChatHistory(next: Partial<Record<ScoutStage, ChatMessage[]>>): void {
  localStorage.setItem(KEYS.CHAT, JSON.stringify(next));
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return { engineMode: 'live', theme: 'dark' };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      engineMode: parsed?.engineMode === 'local' ? 'local' : 'live',
      theme: parsed?.theme === 'light' ? 'light' : 'dark',
    };
  } catch {
    return { engineMode: 'live', theme: 'dark' };
  }
}

export function saveSettings(next: AppSettings): void {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(next));
}

export function clearAllWorkspaceData(): void {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}
