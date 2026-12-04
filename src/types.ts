/**
 * UI_CONTRACT
 * -----------
 * Any UI implementation (Linear/Raycast glass, Notion, Claude, etc.) only needs to consume
 * `useKashaf()` from `src/core/store.tsx`, reading `state` and invoking `actions`:
 *
 * State:
 *   - leader: LeaderProfile | null (locked to leader.stage)
 *   - activeView: 'annual' | 'curricula' | 'chat' | 'settings'
 *   - config: AnnualPlanConfig (stage always synced with leader.stage)
 *   - planItems: AnnualPlanItem[]
 *   - suggestions: Record<number, RowSuggestion>
 *   - selectedSession: AnnualPlanItem | null
 *   - sessionCache: Record<string, SessionDetail>
 *   - curricula: Record<ScoutStage, CurriculumRule>
 *   - pdfCurricula: Partial<Record<ScoutStage, StoredPdfCurriculum>>
 *   - chatHistory: Partial<Record<ScoutStage, ChatMessage[]>>
 *   - settings: AppSettings
 *   - loading: { plan: boolean; autoComplete: boolean; suggest: boolean; import: boolean; session: boolean; refine: boolean; pdf: boolean; chat: boolean }
 *   - error: string | null
 *
 * Semantic Actions:
 *   - login(profile)
 *   - updateLeaderProfile(firstName, lastName, unit)
 *   - switchStage(nextStage)
 *   - logout()
 *   - setView(view)
 *   - updateConfig(next)
 *   - addRow()
 *   - updateRow(index, patch)
 *   - deleteRow(index)
 *   - moveRow(index, direction)
 *   - generateAnnualPlan()
 *   - autoCompletePlan()
 *   - suggestForPlan()
 *   - applySuggestion(index, mode)
 *   - dismissSuggestion(week)
 *   - importAnnualFromPdf(file)
 *   - importAnnualFromImage(file)
 *   - selectSession(item)
 *   - closeSession()
 *   - generateSessionPack(item, forceRegenerate?, customPrompt?)
 *   - refineSession(instruction)
 *   - saveCurriculum(stage, rule)
 *   - uploadCurriculumPdf(file)
 *   - indexCurriculumText(title, text)
 *   - reanalyzeCurriculumPdf()
 *   - updateReferenceIndex(nextIndex)
 *   - removeCurriculumPdf()
 *   - sendCurriculumChat(question)
 *   - clearCurriculumChat()
 *   - updateSettings(partial)
 *   - exportData()
 *   - resetWorkspace()
 */

export type ScoutStage = 'أشبال' | 'كشاف' | 'متقدم' | 'جوالة';

export type AppView = 'annual' | 'curricula' | 'chat' | 'settings';

export type EngineMode = 'live' | 'local';

export type ThemeMode = 'light' | 'dark';

export type SlideLayout =
  | 'cover'
  | 'warmup'
  | 'objectives'
  | 'concept'
  | 'steps'
  | 'activity'
  | 'challenge'
  | 'values'
  | 'closing';

export interface LeaderProfile {
  firstName: string;
  lastName: string;
  name: string;
  stage: ScoutStage;
  unit: string;
}

export interface CurriculumRule {
  stage: ScoutStage;
  ageRange: string;
  pedagogyRule: string;
  coreSkills: string[];
  values: string[];
}

export interface PdfSectionChunk {
  ref: string;
  text: string;
}

export interface CurriculumReferenceIndex {
  themes: string[];
  skills: string[];
  values: string[];
  keyRules: string[];
  summaryNote: string;
}

export interface StoredPdfCurriculum {
  stage: ScoutStage;
  fileName: string;
  fileSize: number;
  pageCount: number;
  uploadedAt: string;
  extractedText: string;
  sections: PdfSectionChunk[];
  referenceIndex: CurriculumReferenceIndex;
  analyzedByAi?: boolean;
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

export interface RowSuggestion {
  week: number;
  title: string;
  coreSkill: string;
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
  curriculumRefs?: string[];
  generatedBy?: 'gemini' | 'local';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  grounded?: boolean;
  sources?: string[];
  excerpts?: Array<{ ref: string; snippet: string }>;
  createdAt: string;
}

export interface AppSettings {
  engineMode: EngineMode;
  theme: ThemeMode;
}

export interface LoadingState {
  plan: boolean;
  autoComplete: boolean;
  suggest: boolean;
  import: boolean;
  session: boolean;
  refine: boolean;
  pdf: boolean;
  chat: boolean;
  chatPhase?: 'analyzing' | 'answering' | null;
}

export interface KashafState {
  leader: LeaderProfile | null;
  activeView: AppView;
  config: AnnualPlanConfig;
  planItems: AnnualPlanItem[];
  suggestions: Record<number, RowSuggestion>;
  selectedSession: AnnualPlanItem | null;
  sessionCache: Record<string, SessionDetail>;
  curricula: Record<ScoutStage, CurriculumRule>;
  pdfCurricula: Partial<Record<ScoutStage, StoredPdfCurriculum>>;
  chatHistory: Partial<Record<ScoutStage, ChatMessage[]>>;
  settings: AppSettings;
  loading: LoadingState;
  error: string | null;
}

export interface KashafActions {
  login: (firstName: string, lastName: string, stage: ScoutStage) => void;
  updateLeaderProfile: (firstName: string, lastName: string, unit: string) => void;
  switchStage: (nextStage: ScoutStage) => void;
  logout: () => void;
  setView: (view: AppView) => void;
  updateConfig: (next: AnnualPlanConfig) => void;
  addRow: () => void;
  updateRow: (index: number, patch: Partial<AnnualPlanItem>) => void;
  deleteRow: (index: number) => void;
  moveRow: (index: number, direction: 'up' | 'down') => void;
  generateAnnualPlan: () => Promise<void>;
  autoCompletePlan: () => Promise<void>;
  suggestForPlan: () => Promise<void>;
  applySuggestion: (index: number, mode?: 'title' | 'coreSkill' | 'both') => void;
  dismissSuggestion: (week: number) => void;
  importAnnualFromPdf: (file: File) => Promise<void>;
  importAnnualFromImage: (file: File) => Promise<void>;
  selectSession: (item: AnnualPlanItem) => void;
  closeSession: () => void;
  generateSessionPack: (
    item: AnnualPlanItem,
    forceRegenerate?: boolean,
    customPrompt?: string
  ) => Promise<void>;
  refineSession: (instruction: string) => Promise<boolean>;
  saveCurriculum: (stage: ScoutStage, rule: CurriculumRule) => void;
  uploadCurriculumPdf: (file: File) => Promise<void>;
  indexCurriculumText: (title: string, text: string) => Promise<boolean>;
  reanalyzeCurriculumPdf: () => Promise<void>;
  updateReferenceIndex: (nextIndex: CurriculumReferenceIndex) => void;
  removeCurriculumPdf: () => void;
  sendCurriculumChat: (question: string) => Promise<void>;
  clearCurriculumChat: () => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  toggleTheme: () => void;
  exportData: () => void;
  resetWorkspace: () => void;
  clearError: () => void;
}
