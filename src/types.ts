/**
 * UI_CONTRACT
 * -----------
 * Any UI implementation (Notion/Apple, Claude, OpenCode, etc.) only needs to consume
 * `useKashaf()` from `src/core/store.tsx`, reading `state` and invoking `actions`:
 *
 * State:
 *   - leader: LeaderProfile | null
 *   - activeView: 'annual' | 'curricula' | 'library' | 'settings'
 *   - config: AnnualPlanConfig
 *   - planItems: AnnualPlanItem[]
 *   - selectedSession: AnnualPlanItem | null
 *   - sessionCache: Record<string, SessionDetail>
 *   - curricula: Record<ScoutStage, CurriculumRule>
 *   - pdfCurricula: Partial<Record<CurriculumScope, StoredPdfCurriculum>>
 *   - savedActivities: SavedActivity[]
 *   - settings: AppSettings
 *   - loading: { plan: boolean; autoComplete: boolean; import: boolean; session: boolean; refine: boolean; pdf: boolean }
 *   - error: string | null
 *
 * Semantic Actions:
 *   - login(profile)
 *   - logout()
 *   - setView(view)
 *   - updateConfig(next)
 *   - addRow()
 *   - updateRow(index, patch)
 *   - deleteRow(index)
 *   - moveRow(index, direction)
 *   - generateAnnualPlan()
 *   - autoCompletePlan()
 *   - importAnnualFromPdf(file)
 *   - importAnnualFromImage(file)
 *   - selectSession(item)
 *   - closeSession()
 *   - generateSessionPack(item, forceRegenerate?)
 *   - refineSession(instruction)
 *   - saveCurriculum(stage, rule)
 *   - uploadCurriculumPdf(scope, file)
 *   - indexCurriculumText(scope, title, text)
 *   - reanalyzeCurriculumPdf(scope)
 *   - updateReferenceIndex(scope, nextIndex)
 *   - removeCurriculumPdf(scope)
 *   - saveActivity(session, detail)
 *   - loadSavedActivity(activity)
 *   - deleteSavedActivity(id)
 *   - updateSettings(partial)
 *   - exportData()
 *   - resetWorkspace()
 */

export type ScoutStage = 'أشبال' | 'كشاف' | 'متقدم' | 'جوالة';

export type CurriculumScope = ScoutStage | 'عام';

export type AppView = 'annual' | 'curricula' | 'library' | 'settings';

export type EngineMode = 'live' | 'local';

export type SlideLayout = 'cover' | 'objectives' | 'steps' | 'challenge' | 'closing';

export interface LeaderProfile {
  name: string;
  unit: string;
  email: string;
}

export interface CurriculumRule {
  stage: ScoutStage;
  ageRange: string;
  pedagogyRule: string;
  coreSkills: string[];
  values: string[];
}

export interface CurriculumReferenceIndex {
  themes: string[];
  skills: string[];
  values: string[];
  keyRules: string[];
  summaryNote: string;
}

export interface StoredPdfCurriculum {
  scope: CurriculumScope;
  fileName: string;
  fileSize: number;
  pageCount: number;
  uploadedAt: string;
  extractedText: string;
  referenceIndex: CurriculumReferenceIndex;
}

export interface AnnualPlanConfig {
  stage: ScoutStage;
  goals: string;
  sessionCount: number;
  startDate: string;
}

export interface AnnualPlanItem {
  week: number;
  date: string;
  title: string;
  coreSkill: string;
  completed?: boolean;
}

export interface SessionTechCard {
  objectives: string[];
  duration: string;
  tools: string[];
  values: string[];
}

export interface SessionTimelineItem {
  min: string;
  activity: string;
  role: string;
}

export interface SessionSlide {
  layout?: SlideLayout;
  title: string;
  bullets: string[];
  visualHint: string;
  speakerNote?: string;
}

export interface SessionDetail {
  techCard: SessionTechCard;
  timeline: SessionTimelineItem[];
  slides: SessionSlide[];
}

export interface SavedActivity {
  id: string;
  stage: ScoutStage;
  title: string;
  coreSkill: string;
  savedAt: string;
  detail: SessionDetail;
}

export interface AppSettings {
  engineMode: EngineMode;
}

export interface LoadingState {
  plan: boolean;
  autoComplete: boolean;
  import: boolean;
  session: boolean;
  refine: boolean;
  pdf: boolean;
}

export interface KashafState {
  leader: LeaderProfile | null;
  activeView: AppView;
  config: AnnualPlanConfig;
  planItems: AnnualPlanItem[];
  selectedSession: AnnualPlanItem | null;
  sessionCache: Record<string, SessionDetail>;
  curricula: Record<ScoutStage, CurriculumRule>;
  pdfCurricula: Partial<Record<CurriculumScope, StoredPdfCurriculum>>;
  savedActivities: SavedActivity[];
  settings: AppSettings;
  loading: LoadingState;
  error: string | null;
}

export interface KashafActions {
  login: (profile: LeaderProfile) => void;
  logout: () => void;
  setView: (view: AppView) => void;
  updateConfig: (next: AnnualPlanConfig) => void;
  addRow: () => void;
  updateRow: (index: number, patch: Partial<AnnualPlanItem>) => void;
  deleteRow: (index: number) => void;
  moveRow: (index: number, direction: 'up' | 'down') => void;
  generateAnnualPlan: () => Promise<void>;
  autoCompletePlan: () => Promise<void>;
  importAnnualFromPdf: (file: File) => Promise<void>;
  importAnnualFromImage: (file: File) => Promise<void>;
  selectSession: (item: AnnualPlanItem) => void;
  closeSession: () => void;
  generateSessionPack: (item: AnnualPlanItem, forceRegenerate?: boolean) => Promise<void>;
  refineSession: (instruction: string) => Promise<void>;
  saveCurriculum: (stage: ScoutStage, rule: CurriculumRule) => void;
  uploadCurriculumPdf: (scope: CurriculumScope, file: File) => Promise<void>;
  indexCurriculumText: (scope: CurriculumScope, title: string, text: string) => Promise<void>;
  reanalyzeCurriculumPdf: (scope: CurriculumScope) => Promise<void>;
  updateReferenceIndex: (scope: CurriculumScope, nextIndex: CurriculumReferenceIndex) => void;
  removeCurriculumPdf: (scope: CurriculumScope) => void;
  saveActivity: (session: AnnualPlanItem, detail: SessionDetail) => void;
  loadSavedActivity: (activity: SavedActivity) => void;
  deleteSavedActivity: (id: string) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  exportData: () => void;
  resetWorkspace: () => void;
  clearError: () => void;
}
