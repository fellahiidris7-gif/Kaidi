/**
 * UI_CONTRACT Store
 * Exposes decoupled state & semantic actions via `useKashaf()`.
 */
import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type {
  AnnualPlanConfig,
  AnnualPlanItem,
  AppSettings,
  AppView,
  CurriculumReferenceIndex,
  CurriculumRule,
  CurriculumScope,
  KashafActions,
  KashafState,
  LeaderProfile,
  LoadingState,
  SavedActivity,
  ScoutStage,
  SessionDetail,
  StoredPdfCurriculum,
} from '../types';
import { DEFAULT_CURRICULA, DEFAULT_SAVED_ACTIVITIES } from './curricula';
import { resolveActivePdfReference } from './curriculumIndex';
import {
  apiAnalyzeCurriculumPdf,
  apiAutoCompletePlan,
  apiGenerateAnnualPlan,
  apiGenerateSessionPack,
  apiImportAnnualFromImage,
  apiImportAnnualFromPdfText,
  apiRefineSession,
} from './geminiService';
import {
  mockAnalyzeCurriculumPdf,
  mockAutoCompletePlan,
  mockGenerateAnnualPlan,
  mockGenerateSessionPack,
  mockImportAnnualFromText,
  mockRefineSession,
} from './mockEngine';
import { extractTextFromPdf } from './pdfParser';
import {
  clearAllWorkspaceData,
  clearLeaderProfile,
  getSessionCacheKey,
  loadAnnualState,
  loadCurricula,
  loadLeaderProfile,
  loadPdfCurricula,
  loadSavedActivities,
  loadSessionCache,
  loadSettings,
  saveAnnualState,
  saveCurricula,
  saveLeaderProfile,
  savePdfCurricula,
  saveSavedActivities,
  saveSessionCache,
  saveSettings,
} from '../utils/storage';

function getUpcomingSaturday(): string {
  const now = new Date();
  const day = now.getDay();
  const diff = (6 - day + 7) % 7 || 7;
  const next = new Date(now);
  next.setDate(now.getDate() + diff);
  return next.toISOString().slice(0, 10);
}

function addDays(isoDate: string, days: number): string {
  const base = new Date(isoDate);
  if (Number.isNaN(base.getTime())) return isoDate;
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}

function createStarterRows(startDate: string, count = 4): AnnualPlanItem[] {
  return Array.from({ length: count }).map((_, i) => ({
    week: i + 1,
    date: addDays(startDate, i * 7),
    title: '',
    coreSkill: '',
  }));
}

const DEFAULT_START = getUpcomingSaturday();

const DEFAULT_CONFIG: AnnualPlanConfig = {
  stage: 'كشاف',
  goals: 'تنمية المهارات الخلوية والتخييم والعمل بنظام الطلائع',
  sessionCount: 8,
  startDate: DEFAULT_START,
};

interface KashafContextValue {
  state: KashafState;
  actions: KashafActions;
}

const KashafContext = createContext<KashafContextValue | null>(null);

export const KashafProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialAnnual = loadAnnualState();
  const initialConfig = initialAnnual?.config ?? DEFAULT_CONFIG;
  const initialItems =
    initialAnnual?.items && initialAnnual.items.length > 0
      ? initialAnnual.items
      : createStarterRows(initialConfig.startDate, 4);

  const [leader, setLeader] = useState<LeaderProfile | null>(() => loadLeaderProfile());
  const [activeView, setActiveView] = useState<AppView>('annual');
  const [config, setConfig] = useState<AnnualPlanConfig>(initialConfig);
  const [planItems, setPlanItems] = useState<AnnualPlanItem[]>(initialItems);
  const [selectedSession, setSelectedSession] = useState<AnnualPlanItem | null>(null);
  const [sessionCache, setSessionCache] = useState<Record<string, SessionDetail>>(() =>
    loadSessionCache()
  );
  const [curricula, setCurricula] = useState<Record<ScoutStage, CurriculumRule>>(() =>
    loadCurricula()
  );
  const [pdfCurricula, setPdfCurricula] = useState<
    Partial<Record<CurriculumScope, StoredPdfCurriculum>>
  >(() => loadPdfCurricula());
  const [savedActivities, setSavedActivities] = useState<SavedActivity[]>(() =>
    loadSavedActivities()
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [loading, setLoading] = useState<LoadingState>({
    plan: false,
    autoComplete: false,
    import: false,
    session: false,
    refine: false,
    pdf: false,
  });
  const [error, setError] = useState<string | null>(null);

  const persistRows = useCallback((cfg: AnnualPlanConfig, items: AnnualPlanItem[]) => {
    saveAnnualState({
      config: cfg,
      items,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  const login = useCallback((profile: LeaderProfile) => {
    saveLeaderProfile(profile);
    setLeader(profile);
    setActiveView('annual');
    setError(null);
  }, []);

  const logout = useCallback(() => {
    clearLeaderProfile();
    setLeader(null);
    setSelectedSession(null);
    setActiveView('annual');
  }, []);

  const setView = useCallback((view: AppView) => {
    setActiveView(view);
    setError(null);
  }, []);

  const updateConfig = useCallback(
    (next: AnnualPlanConfig) => {
      setConfig(next);
      persistRows(next, planItems);
    },
    [persistRows, planItems]
  );

  const addRow = useCallback(() => {
    setPlanItems((prev) => {
      const lastDate = prev[prev.length - 1]?.date || config.startDate;
      const nextWeek = prev.length + 1;
      const next: AnnualPlanItem[] = [
        ...prev,
        {
          week: nextWeek,
          date: prev.length > 0 ? addDays(lastDate, 7) : config.startDate,
          title: '',
          coreSkill: '',
        },
      ];
      persistRows(config, next);
      return next;
    });
  }, [config, persistRows]);

  const updateRow = useCallback(
    (index: number, patch: Partial<AnnualPlanItem>) => {
      setPlanItems((prev) => {
        const next = prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row));
        persistRows(config, next);
        return next;
      });
    },
    [config, persistRows]
  );

  const deleteRow = useCallback(
    (index: number) => {
      setPlanItems((prev) => {
        const filtered = prev
          .filter((_, idx) => idx !== index)
          .map((row, idx) => ({ ...row, week: idx + 1 }));
        persistRows(config, filtered);
        return filtered;
      });
    },
    [config, persistRows]
  );

  const moveRow = useCallback(
    (index: number, direction: 'up' | 'down') => {
      setPlanItems((prev) => {
        const target = direction === 'up' ? index - 1 : index + 1;
        if (target < 0 || target >= prev.length) return prev;
        const copy = [...prev];
        const [moved] = copy.splice(index, 1);
        copy.splice(target, 0, moved);
        const renumbered = copy.map((row, idx) => ({ ...row, week: idx + 1 }));
        persistRows(config, renumbered);
        return renumbered;
      });
    },
    [config, persistRows]
  );

  const generateAnnualPlan = useCallback(async () => {
    setLoading((prev) => ({ ...prev, plan: true }));
    setError(null);
    try {
      const rule = curricula[config.stage];
      const pdfRef = resolveActivePdfReference(config.stage, pdfCurricula);
      const nextItems =
        settings.engineMode === 'local'
          ? mockGenerateAnnualPlan(config, rule, pdfRef)
          : await apiGenerateAnnualPlan(config, rule, pdfRef);

      setPlanItems(nextItems);
      setSelectedSession(null);
      persistRows(config, nextItems);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر توليد البرنامج السنوي.');
    } finally {
      setLoading((prev) => ({ ...prev, plan: false }));
    }
  }, [config, curricula, pdfCurricula, persistRows, settings.engineMode]);

  const autoCompletePlan = useCallback(async () => {
    if (planItems.length === 0) return;
    setLoading((prev) => ({ ...prev, autoComplete: true }));
    setError(null);
    try {
      const rule = curricula[config.stage];
      const pdfRef = resolveActivePdfReference(config.stage, pdfCurricula);
      const aiRows =
        settings.engineMode === 'local'
          ? mockAutoCompletePlan(config, planItems, rule, pdfRef)
          : await apiAutoCompletePlan(config, planItems, rule, pdfRef);

      const merged = planItems.map((orig, idx) => {
        const candidate = aiRows.find((r) => r.week === orig.week) ?? aiRows[idx];
        return {
          ...orig,
          week: idx + 1,
          date: orig.date.trim() ? orig.date : candidate?.date || orig.date,
          title: orig.title.trim() ? orig.title : candidate?.title || '',
          coreSkill: orig.coreSkill.trim() ? orig.coreSkill : candidate?.coreSkill || '',
        };
      });

      setPlanItems(merged);
      persistRows(config, merged);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر إكمال الفراغات.');
    } finally {
      setLoading((prev) => ({ ...prev, autoComplete: false }));
    }
  }, [config, curricula, pdfCurricula, persistRows, planItems, settings.engineMode]);

  const importAnnualFromPdf = useCallback(
    async (file: File) => {
      setLoading((prev) => ({ ...prev, import: true }));
      setError(null);
      try {
        const parsed = await extractTextFromPdf(file);
        const rule = curricula[config.stage];
        const imported =
          settings.engineMode === 'local'
            ? mockImportAnnualFromText(config, parsed.text, rule)
            : await apiImportAnnualFromPdfText(config, parsed.text);

        if (imported.length === 0) {
          throw new Error('لم يتم العثور على حصص واضحة داخل ملف PDF.');
        }

        const normalized = imported.map((item, idx) => ({
          ...item,
          week: idx + 1,
        }));
        setPlanItems(normalized);
        setSelectedSession(null);
        persistRows(config, normalized);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر استيراد البرنامج من PDF.');
      } finally {
        setLoading((prev) => ({ ...prev, import: false }));
      }
    },
    [config, curricula, persistRows, settings.engineMode]
  );

  const importAnnualFromImage = useCallback(
    async (file: File) => {
      setLoading((prev) => ({ ...prev, import: true }));
      setError(null);
      try {
        if (settings.engineMode === 'local') {
          throw new Error(
            'استخراج الجدول من الصورة يتطلب الوضع المباشر (Live AI). فعّله من الإعدادات أو أدخل الجدول يدوياً.'
          );
        }
        const imported = await apiImportAnnualFromImage(config, file);
        if (imported.length === 0) {
          throw new Error('لم يتم التعرف على صفوف واضحة داخل الصورة.');
        }
        const normalized = imported.map((item, idx) => ({
          ...item,
          week: idx + 1,
        }));
        setPlanItems(normalized);
        setSelectedSession(null);
        persistRows(config, normalized);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر استيراد البرنامج من الصورة.');
      } finally {
        setLoading((prev) => ({ ...prev, import: false }));
      }
    },
    [config, persistRows, settings.engineMode]
  );

  const generateSessionPack = useCallback(
    async (item: AnnualPlanItem, forceRegenerate = false) => {
      const key = getSessionCacheKey(config.stage, item);
      if (!forceRegenerate && sessionCache[key]) {
        return;
      }

      setLoading((prev) => ({ ...prev, session: true }));
      setError(null);
      try {
        const rule = curricula[config.stage];
        const pdfRef = resolveActivePdfReference(config.stage, pdfCurricula);
        const leaderContext = leader ? `القائد ${leader.name} (${leader.unit})` : undefined;
        const detail =
          settings.engineMode === 'local'
            ? mockGenerateSessionPack(config.stage, item, rule, pdfRef)
            : await apiGenerateSessionPack(
                config.stage,
                config.goals,
                item,
                rule,
                pdfRef,
                leaderContext
              );

        setSessionCache((prev) => {
          const next = { ...prev, [key]: detail };
          saveSessionCache(next);
          return next;
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر تحميل تفاصيل الحصة.');
      } finally {
        setLoading((prev) => ({ ...prev, session: false }));
      }
    },
    [config.goals, config.stage, curricula, leader, pdfCurricula, sessionCache, settings.engineMode]
  );

  const selectSession = useCallback((item: AnnualPlanItem) => {
    setSelectedSession(item);
    setError(null);
  }, []);

  const closeSession = useCallback(() => {
    setSelectedSession(null);
    setError(null);
  }, []);

  const refineSession = useCallback(
    async (instruction: string) => {
      const trimmed = instruction.trim();
      if (!trimmed || !selectedSession) return;
      const key = getSessionCacheKey(config.stage, selectedSession);
      const currentDetail = sessionCache[key];
      if (!currentDetail) return;

      setLoading((prev) => ({ ...prev, refine: true }));
      setError(null);
      try {
        const rule = curricula[config.stage];
        const pdfRef = resolveActivePdfReference(config.stage, pdfCurricula);
        const updatedDetail =
          settings.engineMode === 'local'
            ? mockRefineSession(currentDetail, trimmed)
            : await apiRefineSession(
                config.stage,
                selectedSession,
                currentDetail,
                trimmed,
                rule,
                pdfRef
              );

        setSessionCache((prev) => {
          const next = { ...prev, [key]: updatedDetail };
          saveSessionCache(next);
          return next;
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر تعديل الحصة.');
      } finally {
        setLoading((prev) => ({ ...prev, refine: false }));
      }
    },
    [config.stage, curricula, pdfCurricula, selectedSession, sessionCache, settings.engineMode]
  );

  const saveCurriculum = useCallback((stage: ScoutStage, rule: CurriculumRule) => {
    setCurricula((prev) => {
      const next = { ...prev, [stage]: rule };
      saveCurricula(next);
      return next;
    });
  }, []);

  const runAnalysisAndStore = useCallback(
    async (
      scope: CurriculumScope,
      fileName: string,
      fileSize: number,
      pageCount: number,
      extractedText: string
    ) => {
      const referenceIndex =
        settings.engineMode === 'local'
          ? mockAnalyzeCurriculumPdf(scope, fileName, extractedText)
          : await apiAnalyzeCurriculumPdf(scope, fileName, extractedText);

      const record: StoredPdfCurriculum = {
        scope,
        fileName,
        fileSize,
        pageCount,
        uploadedAt: new Date().toISOString().slice(0, 10),
        extractedText,
        referenceIndex,
      };

      setPdfCurricula((prev) => {
        const next = { ...prev, [scope]: record };
        savePdfCurricula(next);
        return next;
      });
    },
    [settings.engineMode]
  );

  const uploadCurriculumPdf = useCallback(
    async (scope: CurriculumScope, file: File) => {
      setLoading((prev) => ({ ...prev, pdf: true }));
      setError(null);
      try {
        const parsed = await extractTextFromPdf(file);
        await runAnalysisAndStore(
          scope,
          file.name,
          parsed.fileSize,
          parsed.pageCount,
          parsed.text
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر قراءة ملف PDF.');
      } finally {
        setLoading((prev) => ({ ...prev, pdf: false }));
      }
    },
    [runAnalysisAndStore]
  );

  const indexCurriculumText = useCallback(
    async (scope: CurriculumScope, title: string, text: string) => {
      const clean = text.trim();
      if (clean.length < 20) {
        setError('يرجى إدخال نص كافٍ من المنهج (20 حرفاً على الأقل) للتحليل.');
        return;
      }
      setLoading((prev) => ({ ...prev, pdf: true }));
      setError(null);
      try {
        const safeName = title.trim() || `منهج-${scope}.txt`;
        await runAnalysisAndStore(scope, safeName, clean.length, 1, clean.slice(0, 45000));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر تحليل نص المنهج.');
      } finally {
        setLoading((prev) => ({ ...prev, pdf: false }));
      }
    },
    [runAnalysisAndStore]
  );

  const reanalyzeCurriculumPdf = useCallback(
    async (scope: CurriculumScope) => {
      const existing = pdfCurricula[scope];
      if (!existing) return;
      setLoading((prev) => ({ ...prev, pdf: true }));
      setError(null);
      try {
        await runAnalysisAndStore(
          scope,
          existing.fileName,
          existing.fileSize,
          existing.pageCount,
          existing.extractedText
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر إعادة تحليل المرجع.');
      } finally {
        setLoading((prev) => ({ ...prev, pdf: false }));
      }
    },
    [pdfCurricula, runAnalysisAndStore]
  );

  const updateReferenceIndex = useCallback(
    (scope: CurriculumScope, nextIndex: CurriculumReferenceIndex) => {
      setPdfCurricula((prev) => {
        const existing = prev[scope];
        if (!existing) return prev;
        const next = {
          ...prev,
          [scope]: {
            ...existing,
            referenceIndex: nextIndex,
          },
        };
        savePdfCurricula(next);
        return next;
      });
    },
    []
  );

  const removeCurriculumPdf = useCallback((scope: CurriculumScope) => {
    setPdfCurricula((prev) => {
      const next = { ...prev };
      delete next[scope];
      savePdfCurricula(next);
      return next;
    });
  }, []);

  const saveActivity = useCallback(
    (session: AnnualPlanItem, detail: SessionDetail) => {
      const entry: SavedActivity = {
        id: `${Date.now()}`,
        stage: config.stage,
        title: session.title || `حصة الأسبوع ${session.week}`,
        coreSkill: session.coreSkill || 'مهارة كشفية',
        savedAt: new Date().toISOString().slice(0, 10),
        detail,
      };
      setSavedActivities((prev) => {
        const filtered = prev.filter(
          (a) => !(a.title === entry.title && a.stage === entry.stage)
        );
        const next = [entry, ...filtered];
        saveSavedActivities(next);
        return next;
      });
    },
    [config.stage]
  );

  const loadSavedActivity = useCallback(
    (activity: SavedActivity) => {
      const syntheticItem: AnnualPlanItem = {
        week: 1,
        date: config.startDate,
        title: activity.title,
        coreSkill: activity.coreSkill,
      };
      const key = getSessionCacheKey(config.stage, syntheticItem);
      setSessionCache((prev) => {
        const next = { ...prev, [key]: activity.detail };
        saveSessionCache(next);
        return next;
      });
      setSelectedSession(syntheticItem);
      setActiveView('annual');
    },
    [config.stage, config.startDate]
  );

  const deleteSavedActivity = useCallback((id: string) => {
    setSavedActivities((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveSavedActivities(next);
      return next;
    });
  }, []);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      saveSettings(next);
      return next;
    });
  }, []);

  const exportData = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      leader,
      config,
      planItems,
      sessionCache,
      curricula,
      pdfCurricula,
      savedActivities,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kashafai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [config, curricula, leader, pdfCurricula, planItems, savedActivities, sessionCache, settings]);

  const resetWorkspace = useCallback(() => {
    clearAllWorkspaceData();
    setLeader(null);
    setConfig(DEFAULT_CONFIG);
    setPlanItems(createStarterRows(DEFAULT_CONFIG.startDate, 4));
    setSelectedSession(null);
    setSessionCache({});
    setCurricula(DEFAULT_CURRICULA);
    setPdfCurricula({});
    setSavedActivities(DEFAULT_SAVED_ACTIVITIES);
    setSettings({ engineMode: 'live' });
    setActiveView('annual');
    setError(null);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const state: KashafState = useMemo(
    () => ({
      leader,
      activeView,
      config,
      planItems,
      selectedSession,
      sessionCache,
      curricula,
      pdfCurricula,
      savedActivities,
      settings,
      loading,
      error,
    }),
    [
      activeView,
      config,
      curricula,
      error,
      leader,
      loading,
      pdfCurricula,
      planItems,
      savedActivities,
      selectedSession,
      sessionCache,
      settings,
    ]
  );

  const actions: KashafActions = useMemo(
    () => ({
      login,
      logout,
      setView,
      updateConfig,
      addRow,
      updateRow,
      deleteRow,
      moveRow,
      generateAnnualPlan,
      autoCompletePlan,
      importAnnualFromPdf,
      importAnnualFromImage,
      selectSession,
      closeSession,
      generateSessionPack,
      refineSession,
      saveCurriculum,
      uploadCurriculumPdf,
      indexCurriculumText,
      reanalyzeCurriculumPdf,
      updateReferenceIndex,
      removeCurriculumPdf,
      saveActivity,
      loadSavedActivity,
      deleteSavedActivity,
      updateSettings,
      exportData,
      resetWorkspace,
      clearError,
    }),
    [
      addRow,
      autoCompletePlan,
      clearError,
      closeSession,
      deleteRow,
      deleteSavedActivity,
      exportData,
      generateAnnualPlan,
      generateSessionPack,
      importAnnualFromImage,
      importAnnualFromPdf,
      indexCurriculumText,
      loadSavedActivity,
      login,
      logout,
      moveRow,
      reanalyzeCurriculumPdf,
      refineSession,
      removeCurriculumPdf,
      resetWorkspace,
      saveActivity,
      saveCurriculum,
      selectSession,
      setView,
      updateConfig,
      updateReferenceIndex,
      updateRow,
      updateSettings,
      uploadCurriculumPdf,
    ]
  );

  return <KashafContext.Provider value={{ state, actions }}>{children}</KashafContext.Provider>;
};

export function useKashaf(): KashafContextValue {
  const ctx = useContext(KashafContext);
  if (!ctx) {
    throw new Error('useKashaf must be used inside KashafProvider');
  }
  return ctx;
}
