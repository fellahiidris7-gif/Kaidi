/**
 * UI_CONTRACT Store
 * Exposes decoupled state & semantic actions via `useKashaf()`.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  AnnualPlanConfig,
  AnnualPlanItem,
  AppSettings,
  AppView,
  ChatMessage,
  CurriculumReferenceIndex,
  CurriculumRule,
  KashafActions,
  KashafState,
  LeaderProfile,
  LoadingState,
  PdfSectionChunk,
  RowSuggestion,
  ScoutStage,
  SessionDetail,
  StoredPdfCurriculum,
} from '../types';
import { DEFAULT_CURRICULA } from './curricula';
import { resolveActivePdfReference } from './curriculumIndex';
import {
  apiAnalyzeCurriculumPdf,
  apiAutoCompletePlan,
  apiGenerateAnnualPlan,
  apiGenerateSessionPack,
  apiImportAnnualFromImage,
  apiImportAnnualFromPdfText,
  apiRefineSession,
  apiSendCurriculumChat,
  apiSuggestPlan,
} from './geminiService';
import {
  mockAnalyzeCurriculumPdf,
  mockAutoCompletePlan,
  mockGenerateAnnualPlan,
  mockImportAnnualFromText,
  mockSuggestPlan,
} from './mockEngine';
import { extractTextFromPdf, splitPastedTextIntoSections } from './pdfParser';
import {
  clearAllWorkspaceData,
  clearLeaderProfile,
  getSessionCacheKey,
  loadAnnualState,
  loadChatHistory,
  loadCurricula,
  loadLeaderProfile,
  loadPdfCurricula,
  loadSessionCache,
  loadSettings,
  saveAnnualState,
  saveChatHistory,
  saveCurricula,
  saveLeaderProfile,
  savePdfCurricula,
  saveSessionCache,
  saveSettings,
} from '../utils/storage';

const STRICT_OUT_OF_CURRICULUM_REPLY = 'هذه المعلومة غير واردة في المنهاج المرفق لهذه المرحلة.';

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
  const initialLeader = loadLeaderProfile();
  const initialAnnual = loadAnnualState();
  const baseConfig = initialAnnual?.config ?? DEFAULT_CONFIG;
  const lockedInitialConfig: AnnualPlanConfig = initialLeader
    ? { ...baseConfig, stage: initialLeader.stage }
    : baseConfig;
  const initialItems =
    initialAnnual?.items && initialAnnual.items.length > 0
      ? initialAnnual.items
      : createStarterRows(lockedInitialConfig.startDate, 4);

  const [leader, setLeader] = useState<LeaderProfile | null>(initialLeader);
  const [activeView, setActiveView] = useState<AppView>('annual');
  const [config, setConfig] = useState<AnnualPlanConfig>(lockedInitialConfig);
  const [planItems, setPlanItems] = useState<AnnualPlanItem[]>(initialItems);
  const [suggestions, setSuggestions] = useState<Record<number, RowSuggestion>>({});
  const [selectedSession, setSelectedSession] = useState<AnnualPlanItem | null>(null);
  const [sessionCache, setSessionCache] = useState<Record<string, SessionDetail>>(() =>
    loadSessionCache()
  );
  const [curricula, setCurricula] = useState<Record<ScoutStage, CurriculumRule>>(() =>
    loadCurricula()
  );
  const [pdfCurricula, setPdfCurricula] = useState<
    Partial<Record<ScoutStage, StoredPdfCurriculum>>
  >(() => loadPdfCurricula());
  const [chatHistory, setChatHistory] = useState<Partial<Record<ScoutStage, ChatMessage[]>>>(() =>
    loadChatHistory()
  );
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const settingsRef = useRef<AppSettings>(settings);
  settingsRef.current = settings;

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  }, [settings.theme]);
  const [loading, setLoading] = useState<LoadingState>({
    plan: false,
    autoComplete: false,
    suggest: false,
    import: false,
    session: false,
    refine: false,
    pdf: false,
    chat: false,
    chatPhase: null,
  });
  const [error, setError] = useState<string | null>(null);

  const activeStage: ScoutStage = leader?.stage ?? config.stage;

  const persistRows = useCallback((cfg: AnnualPlanConfig, items: AnnualPlanItem[]) => {
    saveAnnualState({
      config: cfg,
      items,
      updatedAt: new Date().toISOString(),
    });
  }, []);

  const login = useCallback(
    (firstName: string, lastName: string, stage: ScoutStage) => {
      const f = firstName.trim() || 'قائد';
      const l = lastName.trim();
      const profile: LeaderProfile = {
        firstName: f,
        lastName: l,
        name: `${f}${l ? ` ${l}` : ''}`.trim(),
        stage,
        unit: `وحدة ${stage}`,
      };
      saveLeaderProfile(profile);
      setLeader(profile);
      const nextCfg: AnnualPlanConfig = { ...config, stage };
      setConfig(nextCfg);
      persistRows(nextCfg, planItems);
      setSelectedSession(null);
      setSuggestions({});
      setActiveView('annual');
      setError(null);
    },
    [config, persistRows, planItems]
  );

  const updateLeaderProfile = useCallback(
    (firstName: string, lastName: string, unit: string) => {
      setLeader((prev) => {
        if (!prev) return prev;
        const f = firstName.trim() || prev.firstName;
        const l = lastName.trim();
        const next: LeaderProfile = {
          ...prev,
          firstName: f,
          lastName: l,
          name: `${f}${l ? ` ${l}` : ''}`.trim(),
          unit: unit.trim() || prev.unit,
        };
        saveLeaderProfile(next);
        return next;
      });
    },
    []
  );

  const switchStage = useCallback(
    (nextStage: ScoutStage) => {
      setLeader((prev) => {
        if (!prev) return prev;
        const wasDefaultUnit = prev.unit === `وحدة ${prev.stage}`;
        const next: LeaderProfile = {
          ...prev,
          stage: nextStage,
          unit: wasDefaultUnit ? `وحدة ${nextStage}` : prev.unit,
        };
        saveLeaderProfile(next);
        return next;
      });
      const nextCfg: AnnualPlanConfig = { ...config, stage: nextStage };
      setConfig(nextCfg);
      persistRows(nextCfg, planItems);
      setSelectedSession(null);
      setSuggestions({});
      setError(null);
    },
    [config, persistRows, planItems]
  );

  const logout = useCallback(() => {
    clearLeaderProfile();
    setLeader(null);
    setSelectedSession(null);
    setSuggestions({});
    setActiveView('annual');
  }, []);

  const setView = useCallback((view: AppView) => {
    setActiveView(view);
    setError(null);
  }, []);

  const updateConfig = useCallback(
    (next: AnnualPlanConfig) => {
      const lockedNext: AnnualPlanConfig = {
        ...next,
        stage: leader?.stage ?? next.stage,
      };
      setConfig(lockedNext);
      persistRows(lockedNext, planItems);
    },
    [leader?.stage, persistRows, planItems]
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
      setSuggestions({});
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
      setSuggestions({});
    },
    [config, persistRows]
  );

  const generateAnnualPlan = useCallback(async () => {
    setLoading((prev) => ({ ...prev, plan: true }));
    setError(null);
    try {
      const lockedConfig: AnnualPlanConfig = { ...config, stage: activeStage };
      const rule = curricula[activeStage];
      const pdfRef = resolveActivePdfReference(activeStage, pdfCurricula);
      const nextItems =
        settingsRef.current.engineMode === 'local'
          ? mockGenerateAnnualPlan(lockedConfig, rule, pdfRef)
          : await apiGenerateAnnualPlan(lockedConfig, rule, pdfRef);

      setPlanItems(nextItems);
      setSuggestions({});
      setSelectedSession(null);
      persistRows(lockedConfig, nextItems);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر توليد البرنامج السنوي.');
    } finally {
      setLoading((prev) => ({ ...prev, plan: false }));
    }
  }, [activeStage, config, curricula, pdfCurricula, persistRows]);

  const autoCompletePlan = useCallback(async () => {
    if (planItems.length === 0) return;
    setLoading((prev) => ({ ...prev, autoComplete: true }));
    setError(null);
    try {
      const lockedConfig: AnnualPlanConfig = { ...config, stage: activeStage };
      const rule = curricula[activeStage];
      const pdfRef = resolveActivePdfReference(activeStage, pdfCurricula);
      const aiRows =
        settingsRef.current.engineMode === 'local'
          ? mockAutoCompletePlan(lockedConfig, planItems, rule, pdfRef)
          : await apiAutoCompletePlan(lockedConfig, planItems, rule, pdfRef);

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
      setSuggestions({});
      persistRows(lockedConfig, merged);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر إكمال الفراغات.');
    } finally {
      setLoading((prev) => ({ ...prev, autoComplete: false }));
    }
  }, [activeStage, config, curricula, pdfCurricula, persistRows, planItems]);

  const suggestForPlan = useCallback(async () => {
    if (planItems.length === 0) return;
    setLoading((prev) => ({ ...prev, suggest: true }));
    setError(null);
    try {
      const lockedConfig: AnnualPlanConfig = { ...config, stage: activeStage };
      const rule = curricula[activeStage];
      const pdfRef = resolveActivePdfReference(activeStage, pdfCurricula);
      const list =
        settingsRef.current.engineMode === 'local'
          ? mockSuggestPlan(planItems, rule, pdfRef)
          : await apiSuggestPlan(lockedConfig, planItems, rule, pdfRef);

      const mapped: Record<number, RowSuggestion> = {};
      list.forEach((item, idx) => {
        const matchedRow =
          planItems.find((p) => p.week === item.week) ?? planItems[idx];
        if (!matchedRow) return;
        mapped[matchedRow.week] = {
          week: matchedRow.week,
          title: item.title,
          coreSkill: item.coreSkill,
        };
      });
      setSuggestions(mapped);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر جلب الاقتراحات الذكية.');
    } finally {
      setLoading((prev) => ({ ...prev, suggest: false }));
    }
  }, [activeStage, config, curricula, pdfCurricula, planItems]);

  const applySuggestion = useCallback(
    (index: number, mode: 'title' | 'coreSkill' | 'both' = 'both') => {
      const targetRow = planItems[index];
      if (!targetRow) return;
      const suggestion = suggestions[targetRow.week];
      if (!suggestion) return;

      setPlanItems((prev) => {
        const next = prev.map((row, idx) => {
          if (idx !== index) return row;
          return {
            ...row,
            title: mode === 'coreSkill' ? row.title : suggestion.title,
            coreSkill: mode === 'title' ? row.coreSkill : suggestion.coreSkill,
          };
        });
        persistRows(config, next);
        return next;
      });

      setSuggestions((prev) => {
        const next = { ...prev };
        delete next[targetRow.week];
        return next;
      });
    },
    [config, persistRows, planItems, suggestions]
  );

  const dismissSuggestion = useCallback((week: number) => {
    setSuggestions((prev) => {
      const next = { ...prev };
      delete next[week];
      return next;
    });
  }, []);

  const importAnnualFromPdf = useCallback(
    async (file: File) => {
      setLoading((prev) => ({ ...prev, import: true }));
      setError(null);
      try {
        const lockedConfig: AnnualPlanConfig = { ...config, stage: activeStage };
        const parsed = await extractTextFromPdf(file);
        const rule = curricula[activeStage];
        const imported =
          settings.engineMode === 'local'
            ? mockImportAnnualFromText(lockedConfig, parsed.text, rule)
            : await apiImportAnnualFromPdfText(lockedConfig, parsed.text);

        if (imported.length === 0) {
          throw new Error('لم يتم العثور على حصص واضحة داخل ملف PDF.');
        }

        const normalized = imported.map((item, idx) => ({
          ...item,
          week: idx + 1,
        }));
        setPlanItems(normalized);
        setSuggestions({});
        setSelectedSession(null);
        persistRows(lockedConfig, normalized);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر استيراد البرنامج من PDF.');
      } finally {
        setLoading((prev) => ({ ...prev, import: false }));
      }
    },
    [activeStage, config, curricula, persistRows, settings.engineMode]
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
        const lockedConfig: AnnualPlanConfig = { ...config, stage: activeStage };
        const imported = await apiImportAnnualFromImage(lockedConfig, file);
        if (imported.length === 0) {
          throw new Error('لم يتم التعرف على صفوف واضحة داخل الصورة.');
        }
        const normalized = imported.map((item, idx) => ({
          ...item,
          week: idx + 1,
        }));
        setPlanItems(normalized);
        setSuggestions({});
        setSelectedSession(null);
        persistRows(lockedConfig, normalized);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر استيراد البرنامج من الصورة.');
      } finally {
        setLoading((prev) => ({ ...prev, import: false }));
      }
    },
    [activeStage, config, persistRows, settings.engineMode]
  );

  const generateSessionPack = useCallback(
    async (item: AnnualPlanItem, forceRegenerate = false, customPrompt?: string) => {
      const key = getSessionCacheKey(activeStage, item);
      if (
        !forceRegenerate &&
        !customPrompt?.trim() &&
        sessionCache[key] &&
        sessionCache[key].generatedBy === 'gemini'
      ) {
        return;
      }

      setLoading((prev) => ({ ...prev, session: true }));
      setError(null);
      try {
        const rule = curricula[activeStage];
        const pdfRef = resolveActivePdfReference(activeStage, pdfCurricula);
        const leaderContext = leader ? `القائد ${leader.name} (${leader.unit})` : undefined;
        const detail = await apiGenerateSessionPack(
          activeStage,
          config.goals,
          item,
          rule,
          pdfRef,
          leaderContext,
          customPrompt?.trim() || undefined
        );

        setSessionCache((prev) => {
          const next = { ...prev, [key]: { ...detail, generatedBy: 'gemini' as const } };
          saveSessionCache(next);
          return next;
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر توليد العرض عبر Gemini.');
      } finally {
        setLoading((prev) => ({ ...prev, session: false }));
      }
    },
    [activeStage, config.goals, curricula, leader, pdfCurricula, sessionCache]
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
    async (instruction: string): Promise<boolean> => {
      const trimmed = instruction.trim();
      if (!trimmed || !selectedSession) return false;
      const key = getSessionCacheKey(activeStage, selectedSession);
      const currentDetail = sessionCache[key];
      if (!currentDetail) return false;

      setLoading((prev) => ({ ...prev, refine: true }));
      setError(null);
      try {
        const rule = curricula[activeStage];
        const pdfRef = resolveActivePdfReference(activeStage, pdfCurricula);
        const updatedDetail = await apiRefineSession(
          activeStage,
          selectedSession,
          currentDetail,
          trimmed,
          rule,
          pdfRef
        );

        setSessionCache((prev) => {
          const next = {
            ...prev,
            [key]: { ...updatedDetail, generatedBy: 'gemini' as const },
          };
          saveSessionCache(next);
          return next;
        });
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر تعديل الحصة عبر Gemini.');
        return false;
      } finally {
        setLoading((prev) => ({ ...prev, refine: false }));
      }
    },
    [activeStage, curricula, pdfCurricula, selectedSession, sessionCache]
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
      stage: ScoutStage,
      fileName: string,
      fileSize: number,
      pageCount: number,
      extractedText: string,
      sections: PdfSectionChunk[],
      base64Pdf?: string,
      forceGemini = false
    ) => {
      if (settingsRef.current.engineMode === 'local' && !forceGemini) {
        if (!extractedText.trim()) {
          throw new Error(
            'ملف PDF مصور بدون طبقة نصية؛ تحليله يتطلب الاتصال بـ Gemini AI أو لصق النص يدوياً.'
          );
        }
        const referenceIndex = mockAnalyzeCurriculumPdf(stage, fileName, extractedText);
        const record: StoredPdfCurriculum = {
          stage,
          fileName,
          fileSize,
          pageCount,
          uploadedAt: new Date().toISOString().slice(0, 10),
          extractedText,
          sections,
          referenceIndex,
          analyzedByAi: false,
        };
        setPdfCurricula((prev) => {
          const next = { ...prev, [stage]: record };
          savePdfCurricula(next);
          return next;
        });
        return;
      }

      const analyzed = await apiAnalyzeCurriculumPdf(stage, fileName, extractedText, base64Pdf);
      const finalSections =
        analyzed.sections && analyzed.sections.length > 0 ? analyzed.sections : sections;
      const finalExtractedText =
        analyzed.extractedText && analyzed.extractedText.trim().length > 0
          ? analyzed.extractedText
          : extractedText;

      const record: StoredPdfCurriculum = {
        stage,
        fileName,
        fileSize,
        pageCount,
        uploadedAt: new Date().toISOString().slice(0, 10),
        extractedText: finalExtractedText,
        sections: finalSections,
        referenceIndex: analyzed.referenceIndex,
        analyzedByAi: true,
      };

      setPdfCurricula((prev) => {
        const next = { ...prev, [stage]: record };
        savePdfCurricula(next);
        return next;
      });
    },
    []
  );

  const uploadCurriculumPdf = useCallback(
    async (file: File) => {
      setLoading((prev) => ({ ...prev, pdf: true }));
      setError(null);
      try {
        const parsed = await extractTextFromPdf(file);
        await runAnalysisAndStore(
          activeStage,
          file.name,
          parsed.fileSize,
          parsed.pageCount,
          parsed.text,
          parsed.sections,
          parsed.needsVisionAnalysis ? parsed.base64Pdf : undefined
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر قراءة ملف PDF.');
      } finally {
        setLoading((prev) => ({ ...prev, pdf: false }));
      }
    },
    [activeStage, runAnalysisAndStore]
  );

  const indexCurriculumText = useCallback(
    async (title: string, text: string): Promise<boolean> => {
      const clean = text.trim();
      if (clean.length < 20) {
        setError('يرجى إدخال نص كافٍ من المنهاج (20 حرفاً على الأقل) للتحليل.');
        return false;
      }
      setLoading((prev) => ({ ...prev, pdf: true }));
      setError(null);
      try {
        const safeName = title.trim() || `منهاج-${activeStage}.txt`;
        const bounded = clean.slice(0, 45000);
        const sections = splitPastedTextIntoSections(bounded);
        await runAnalysisAndStore(
          activeStage,
          safeName,
          clean.length,
          Math.max(1, sections.length),
          bounded,
          sections
        );
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'تعذّر تحليل نص المنهاج.');
        return false;
      } finally {
        setLoading((prev) => ({ ...prev, pdf: false }));
      }
    },
    [activeStage, runAnalysisAndStore]
  );

  const reanalyzeCurriculumPdf = useCallback(async () => {
    const existing = pdfCurricula[activeStage];
    if (!existing) return;
    setLoading((prev) => ({ ...prev, pdf: true }));
    setError(null);
    try {
      const sections =
        existing.sections && existing.sections.length > 0
          ? existing.sections
          : splitPastedTextIntoSections(existing.extractedText);
      await runAnalysisAndStore(
        activeStage,
        existing.fileName,
        existing.fileSize,
        existing.pageCount,
        existing.extractedText,
        sections,
        undefined,
        true
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر إعادة تحليل المرجع.');
    } finally {
      setLoading((prev) => ({ ...prev, pdf: false }));
    }
  }, [activeStage, pdfCurricula, runAnalysisAndStore]);

  const updateReferenceIndex = useCallback(
    (nextIndex: CurriculumReferenceIndex) => {
      setPdfCurricula((prev) => {
        const existing = prev[activeStage];
        if (!existing) return prev;
        const next = {
          ...prev,
          [activeStage]: {
            ...existing,
            referenceIndex: nextIndex,
          },
        };
        savePdfCurricula(next);
        return next;
      });
    },
    [activeStage]
  );

  const removeCurriculumPdf = useCallback(() => {
    setPdfCurricula((prev) => {
      const next = { ...prev };
      delete next[activeStage];
      savePdfCurricula(next);
      return next;
    });
  }, [activeStage]);

  const sendCurriculumChat = useCallback(
    async (question: string) => {
      const trimmed = question.trim();
      if (!trimmed || loading.chat) return;

      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: trimmed,
        createdAt: new Date().toISOString(),
      };

      const prevStageHistory = chatHistory[activeStage] ?? [];
      const withUser = [...prevStageHistory, userMsg];

      setChatHistory((prev) => {
        const next = { ...prev, [activeStage]: withUser };
        saveChatHistory(next);
        return next;
      });

      const pdfRef = resolveActivePdfReference(activeStage, pdfCurricula);
      if (!pdfRef) {
        const refusalMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: STRICT_OUT_OF_CURRICULUM_REPLY,
          grounded: false,
          sources: [],
          createdAt: new Date().toISOString(),
        };
        setChatHistory((prev) => {
          const next = { ...prev, [activeStage]: [...withUser, refusalMsg] };
          saveChatHistory(next);
          return next;
        });
        return;
      }

      setError(null);
      try {
        let effectivePdfRef = pdfRef;

        if (!pdfRef.analyzedByAi && pdfRef.extractedText.trim().length >= 20) {
          setLoading((prev) => ({ ...prev, chat: true, chatPhase: 'analyzing' }));
          const analyzed = await apiAnalyzeCurriculumPdf(
            activeStage,
            pdfRef.fileName,
            pdfRef.extractedText
          );
          effectivePdfRef = {
            ...pdfRef,
            referenceIndex: analyzed.referenceIndex,
            analyzedByAi: true,
          };
          setPdfCurricula((prev) => {
            const next = { ...prev, [activeStage]: effectivePdfRef };
            savePdfCurricula(next);
            return next;
          });
        }

        setLoading((prev) => ({ ...prev, chat: true, chatPhase: 'answering' }));
        const reply = await apiSendCurriculumChat(
          activeStage,
          effectivePdfRef,
          prevStageHistory,
          trimmed
        );

        const assistantMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: reply.grounded ? reply.answer : STRICT_OUT_OF_CURRICULUM_REPLY,
          grounded: Boolean(reply.grounded),
          sources: reply.grounded && Array.isArray(reply.sources) ? reply.sources : [],
          excerpts: reply.grounded && Array.isArray(reply.excerpts) ? reply.excerpts : [],
          createdAt: new Date().toISOString(),
        };

        setChatHistory((prev) => {
          const next = { ...prev, [activeStage]: [...withUser, assistantMsg] };
          saveChatHistory(next);
          return next;
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'تعذّر الحصول على رد من مساعد المنهاج عبر Gemini.'
        );
      } finally {
        setLoading((prev) => ({ ...prev, chat: false, chatPhase: null }));
      }
    },
    [activeStage, chatHistory, loading.chat, pdfCurricula]
  );

  const clearCurriculumChat = useCallback(() => {
    setChatHistory((prev) => {
      const next = { ...prev };
      delete next[activeStage];
      saveChatHistory(next);
      return next;
    });
  }, [activeStage]);

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      settingsRef.current = next;
      saveSettings(next);
      return next;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => {
      const next: AppSettings = {
        ...prev,
        theme: prev.theme === 'dark' ? 'light' : 'dark',
      };
      settingsRef.current = next;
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
      chatHistory,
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
  }, [chatHistory, config, curricula, leader, pdfCurricula, planItems, sessionCache, settings]);

  const resetWorkspace = useCallback(() => {
    clearAllWorkspaceData();
    setLeader(null);
    setConfig(DEFAULT_CONFIG);
    setPlanItems(createStarterRows(DEFAULT_CONFIG.startDate, 4));
    setSuggestions({});
    setSelectedSession(null);
    setSessionCache({});
    setCurricula(DEFAULT_CURRICULA);
    setPdfCurricula({});
    setChatHistory({});
    setSettings((prev) => {
      const next: AppSettings = { engineMode: 'live', theme: prev.theme };
      settingsRef.current = next;
      saveSettings(next);
      return next;
    });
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
      suggestions,
      selectedSession,
      sessionCache,
      curricula,
      pdfCurricula,
      chatHistory,
      settings,
      loading,
      error,
    }),
    [
      activeView,
      chatHistory,
      config,
      curricula,
      error,
      leader,
      loading,
      pdfCurricula,
      planItems,
      selectedSession,
      sessionCache,
      settings,
      suggestions,
    ]
  );

  const actions: KashafActions = useMemo(
    () => ({
      login,
      updateLeaderProfile,
      switchStage,
      logout,
      setView,
      updateConfig,
      addRow,
      updateRow,
      deleteRow,
      moveRow,
      generateAnnualPlan,
      autoCompletePlan,
      suggestForPlan,
      applySuggestion,
      dismissSuggestion,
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
      sendCurriculumChat,
      clearCurriculumChat,
      updateSettings,
      toggleTheme,
      exportData,
      resetWorkspace,
      clearError,
    }),
    [
      addRow,
      applySuggestion,
      autoCompletePlan,
      clearCurriculumChat,
      clearError,
      closeSession,
      deleteRow,
      dismissSuggestion,
      exportData,
      generateAnnualPlan,
      generateSessionPack,
      importAnnualFromImage,
      importAnnualFromPdf,
      indexCurriculumText,
      login,
      logout,
      moveRow,
      reanalyzeCurriculumPdf,
      refineSession,
      removeCurriculumPdf,
      resetWorkspace,
      saveCurriculum,
      selectSession,
      sendCurriculumChat,
      setView,
      suggestForPlan,
      switchStage,
      toggleTheme,
      updateConfig,
      updateLeaderProfile,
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
