import type {
  AnnualPlanConfig,
  AnnualPlanItem,
  AppSettings,
  CurriculumRule,
  CurriculumScope,
  LeaderProfile,
  SavedActivity,
  ScoutStage,
  SessionDetail,
  StoredPdfCurriculum,
} from '../types';
import { DEFAULT_CURRICULA, DEFAULT_SAVED_ACTIVITIES } from '../core/curricula';

const KEYS = {
  LEADER: 'kashafai_leader_v1',
  ANNUAL: 'kashafai_annual_v1',
  SESSIONS: 'kashafai_sessions_v1',
  CURRICULA: 'kashafai_curricula_v1',
  PDF_REFS: 'kashafai_pdf_refs_v1',
  ACTIVITIES: 'kashafai_activities_v1',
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
    const parsed = JSON.parse(raw) as LeaderProfile;
    return parsed?.name ? parsed : null;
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
    return Array.isArray(parsed?.items) ? parsed : null;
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

export function loadPdfCurricula(): Partial<Record<CurriculumScope, StoredPdfCurriculum>> {
  try {
    const raw = localStorage.getItem(KEYS.PDF_REFS);
    if (!raw) return {};
    return (JSON.parse(raw) as Partial<Record<CurriculumScope, StoredPdfCurriculum>>) || {};
  } catch {
    return {};
  }
}

export function savePdfCurricula(
  next: Partial<Record<CurriculumScope, StoredPdfCurriculum>>
): void {
  localStorage.setItem(KEYS.PDF_REFS, JSON.stringify(next));
}

export function loadSavedActivities(): SavedActivity[] {
  try {
    const raw = localStorage.getItem(KEYS.ACTIVITIES);
    if (!raw) return DEFAULT_SAVED_ACTIVITIES;
    const parsed = JSON.parse(raw) as SavedActivity[];
    return Array.isArray(parsed) ? parsed : DEFAULT_SAVED_ACTIVITIES;
  } catch {
    return DEFAULT_SAVED_ACTIVITIES;
  }
}

export function saveSavedActivities(next: SavedActivity[]): void {
  localStorage.setItem(KEYS.ACTIVITIES, JSON.stringify(next));
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return { engineMode: 'live' };
    const parsed = JSON.parse(raw) as AppSettings;
    return {
      engineMode: parsed?.engineMode === 'local' ? 'local' : 'live',
    };
  } catch {
    return { engineMode: 'live' };
  }
}

export function saveSettings(next: AppSettings): void {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(next));
}

export function clearAllWorkspaceData(): void {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}
