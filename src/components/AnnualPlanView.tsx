import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar as CalendarIcon,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  FileUp,
  Lightbulb,
  Plus,
  RotateCcw,
  Sparkles,
  Table2,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { resolveActivePdfReference } from '../core/curriculumIndex';
import { useKashaf } from '../core/store';
import { getSessionCacheKey } from '../utils/storage';

const ARABIC_WEEKDAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

const ARABIC_MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
];

export const AnnualPlanView: React.FC = () => {
  const { state, actions } = useKashaf();
  const {
    leader,
    config,
    planItems,
    suggestions,
    sessionCache,
    pdfCurricula,
    loading,
    error,
    settings,
  } = state;

  const activeStage = leader?.stage ?? config.stage;
  const [displayMode, setDisplayMode] = useState<'table' | 'calendar'>('table');
  const [confirmFullGen, setConfirmFullGen] = useState(false);

  const initialCalDate = useMemo(() => {
    const firstValid = planItems.find((i) => /^\d{4}-\d{2}-\d{2}$/.test(i.date))?.date;
    return firstValid ? new Date(firstValid) : new Date();
  }, [planItems]);

  const [calMonth, setCalMonth] = useState<{ year: number; month: number }>(() => ({
    year: initialCalDate.getFullYear(),
    month: initialCalDate.getMonth(),
  }));

  useEffect(() => {
    setCalMonth({
      year: initialCalDate.getFullYear(),
      month: initialCalDate.getMonth(),
    });
  }, [initialCalDate]);

  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const activePdfRef = resolveActivePdfReference(activeStage, pdfCurricula);

  const hasLeaderContent = planItems.some(
    (item) => item.title.trim().length > 0 || item.coreSkill.trim().length > 0
  );
  const hasEmptyCells = planItems.some(
    (item) =>
      item.date.trim().length === 0 ||
      item.title.trim().length === 0 ||
      item.coreSkill.trim().length === 0
  );
  const hasSuggestions = Object.keys(suggestions).length > 0;

  const handleFullGenerateClick = () => {
    if (hasLeaderContent && !confirmFullGen) {
      setConfirmFullGen(true);
      return;
    }
    setConfirmFullGen(false);
    void actions.generateAnnualPlan();
  };

  const handleImportPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await actions.importAnnualFromPdf(file);
    if (pdfInputRef.current) pdfInputRef.current.value = '';
  };

  const handleImportImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await actions.importAnnualFromImage(file);
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const isBusy = loading.plan || loading.autoComplete || loading.suggest || loading.import;

  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(calMonth.year, calMonth.month, 1);
    const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
    const startOffset = (firstOfMonth.getDay() + 1) % 7;

    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(calMonth.month + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push({ day: d, iso: `${calMonth.year}-${mStr}-${dStr}` });
    }
    return cells;
  }, [calMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(calMonth.year, calMonth.month + delta, 1);
    setCalMonth({ year: next.getFullYear(), month: next.getMonth() });
  };

  return (
    <div className="space-y-6">
      {/* Editorial Title + Inline Goals & Curriculum Status */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#111816] dark:text-[#F1F5F3]">
              دفتر البرنامج السنوي — {activeStage}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#54615D] dark:text-[#93A19D]">
              <span>حرّر الحصص مباشرة أو استورد جدولك من PDF وصورة</span>
              <span aria-hidden="true">·</span>
              {activePdfRef ? (
                <button
                  type="button"
                  onClick={() => actions.setView('curricula')}
                  className="text-[#0B5252] dark:text-[#E4CEA8] font-semibold hover:underline cursor-pointer"
                >
                  مرجع المنهاج: {activePdfRef.fileName}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => actions.setView('curricula')}
                  className="text-[#0B5252] dark:text-[#169494] font-medium hover:underline cursor-pointer"
                >
                  + إرفاق منهاج PDF للمرحلة
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="inline-flex items-center p-1 bg-[#EEF1EE] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.08] rounded-xl">
              <button
                type="button"
                onClick={() => setDisplayMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  displayMode === 'table'
                    ? 'bg-white dark:bg-[#127A7A] text-[#0B5252] dark:text-white shadow-xs'
                    : 'text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-white'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>جدول</span>
              </button>
              <button
                type="button"
                onClick={() => setDisplayMode('calendar')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  displayMode === 'calendar'
                    ? 'bg-white dark:bg-[#127A7A] text-[#0B5252] dark:text-white shadow-xs'
                    : 'text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-white'
                }`}
              >
                <CalendarIcon className="w-3.5 h-3.5" />
                <span>تقويم</span>
              </button>
            </div>
          </div>
        </div>

        {/* Goals & Action Strip Card */}
        <div className="bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-9">
              <input
                type="text"
                value={config.goals}
                onChange={(e) => actions.updateConfig({ ...config, goals: e.target.value })}
                aria-label="الأهداف السنوية للوحدة"
                placeholder="اكتب الأهداف السنوية للوحدة الكشفية..."
                className="w-full h-10 px-3.5 text-sm bg-[#F6F7F5] dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.1] rounded-xl text-[#111816] dark:text-[#F1F5F3] placeholder:text-[#86928E] dark:placeholder:text-[#5B6965] focus:outline-none focus:border-[#0B5252] dark:focus:border-[#127A7A]"
              />
            </div>
            <div className="md:col-span-3">
              <select
                aria-label="عدد أسابيع التوليد"
                value={config.sessionCount}
                onChange={(e) =>
                  actions.updateConfig({ ...config, sessionCount: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-xs font-semibold tabular-nums bg-[#F6F7F5] dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.1] rounded-xl text-[#111816] dark:text-[#F1F5F3] focus:outline-none focus:border-[#0B5252] dark:focus:border-[#127A7A]"
              >
                {[6, 8, 10, 12, 16].map((n) => (
                  <option key={n} value={n}>
                    نطاق {n} أسابيع
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-3 border-t border-[#DDE2DD] dark:border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Manual + Import Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={actions.addRow}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#111816] dark:text-[#F1F5F3] bg-[#F6F7F5] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.09] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-[#0B5252] dark:text-[#E4CEA8]" />
                <span>إضافة صف</span>
              </button>

              <input
                ref={pdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleImportPdf}
                className="hidden"
              />
              <button
                type="button"
                disabled={isBusy}
                onClick={() => pdfInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111816] dark:text-[#CBD5E1] bg-[#F6F7F5] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.09] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] disabled:opacity-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileUp className="w-3.5 h-3.5 text-[#0B5252] dark:text-[#169494]" />
                <span>استيراد PDF</span>
              </button>

              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImportImage}
                className="hidden"
              />
              <button
                type="button"
                disabled={isBusy}
                onClick={() => imageInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111816] dark:text-[#CBD5E1] bg-[#F6F7F5] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.09] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] disabled:opacity-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <Camera className="w-3.5 h-3.5 text-[#0B5252] dark:text-[#169494]" />
                <span>استيراد صورة</span>
              </button>
            </div>

            {/* 3 AI Assistance Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void actions.autoCompletePlan()}
                disabled={isBusy || planItems.length === 0 || !hasEmptyCells}
                title="يملأ الخانات الفارغة فقط مع الحفاظ على ما كتبه القائد"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F3EAD7] dark:bg-[#E4CEA8]/12 border border-[#E4CEA8] dark:border-[#E4CEA8]/30 text-[#6F4A15] dark:text-[#E4CEA8] hover:bg-[#EAE0CA] dark:hover:bg-[#E4CEA8]/20 disabled:opacity-45 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                {loading.autoComplete ? (
                  <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Wand2 className="w-3.5 h-3.5" />
                )}
                <span>إكمال الفراغات</span>
              </button>

              <button
                type="button"
                onClick={() => void actions.suggestForPlan()}
                disabled={isBusy || planItems.length === 0}
                title="يقترح عناوين ومهارات لكل صف دون تعديل النص الحالي"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F6F7F5] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.1] text-[#111816] dark:text-[#F1F5F3] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] disabled:opacity-45 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                {loading.suggest ? (
                  <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Lightbulb className="w-3.5 h-3.5 text-[#9E6B24] dark:text-[#E4CEA8]" />
                )}
                <span>{hasSuggestions ? 'تحديث الاقتراحات' : 'اقتراحات ذكية'}</span>
              </button>

              {confirmFullGen ? (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#F6F7F5] dark:bg-[#0B0F13] border border-[#0B5252] dark:border-[#127A7A] rounded-xl text-xs">
                  <span className="text-[#111816] dark:text-[#F1F5F3] font-medium">
                    استبدال الجدول؟
                  </span>
                  <button
                    type="button"
                    onClick={handleFullGenerateClick}
                    className="px-2.5 py-1 bg-[#0B5252] dark:bg-[#127A7A] text-white font-semibold rounded-lg cursor-pointer"
                  >
                    نعم
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmFullGen(false)}
                    className="px-2 py-1 text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-white cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleFullGenerateClick}
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] disabled:opacity-60 text-white rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  {loading.plan || loading.import ? (
                    <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-[#E4CEA8]" />
                  )}
                  <span>{loading.import ? 'جاري الاستيراد...' : 'توليد شامل'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Error Banner */}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs text-red-900 dark:text-red-200 flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          <div className="flex items-center gap-3 shrink-0">
            {settings.engineMode === 'live' && (
              <button
                type="button"
                onClick={() => {
                  actions.updateSettings({ engineMode: 'local' });
                  actions.clearError();
                }}
                className="font-semibold text-[#0B5252] dark:text-[#E4CEA8] underline cursor-pointer"
              >
                التبديل للمحرك المحلي
              </button>
            )}
            <button
              type="button"
              onClick={actions.clearError}
              aria-label="إغلاق"
              className="text-red-700 dark:text-red-300 hover:text-red-950 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content: Editable Spreadsheet Ledger OR Monthly Calendar */}
      {displayMode === 'table' ? (
        <section className="bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl overflow-hidden">
          {loading.plan || loading.import ? (
            <div className="divide-y divide-[#DDE2DD] dark:divide-white/[0.06]">
              {Array.from({ length: config.sessionCount || 8 }).map((_, i) => (
                <div
                  key={i}
                  className="px-4 py-3.5 grid grid-cols-12 gap-3 items-center animate-pulse"
                >
                  <div className="col-span-2 h-4 bg-[#EEF1EE] dark:bg-white/[0.07] rounded" />
                  <div className="col-span-2 h-4 bg-[#EEF1EE] dark:bg-white/[0.07] rounded" />
                  <div className="col-span-4 h-4 bg-[#EEF1EE] dark:bg-white/[0.07] rounded" />
                  <div className="col-span-3 h-4 bg-[#EEF1EE] dark:bg-white/[0.07] rounded" />
                  <div className="col-span-1 h-4 bg-[#EEF1EE] dark:bg-white/[0.07] rounded" />
                </div>
              ))}
            </div>
          ) : planItems.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-3">
              <p className="text-sm font-semibold text-[#111816] dark:text-[#F1F5F3]">
                الجدول فارغ
              </p>
              <p className="text-xs text-[#54615D] dark:text-[#93A19D]">
                أضف صفاً يدوياً أو استورد جدولك من PDF أو صورة، أو اضغط "توليد شامل".
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-[#DDE2DD] dark:border-white/[0.08] bg-[#EEF1EE]/70 dark:bg-[#18212B]/60 text-[11px] font-semibold text-[#54615D] dark:text-[#93A19D]">
                    <th className="py-3 px-3 w-20">الأسبوع</th>
                    <th className="py-3 px-3 w-36">التاريخ</th>
                    <th className="py-3 px-3 min-w-[220px]">عنوان الحصة</th>
                    <th className="py-3 px-3 min-w-[180px]">المهارة / الهدف الأساسي</th>
                    <th className="py-3 px-3 w-44">الحالة والعرض</th>
                    <th className="py-3 px-2 w-10" aria-label="حذف" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DDE2DD] dark:divide-white/[0.06] text-sm">
                  {planItems.map((item, idx) => {
                    const cachedEntry = sessionCache[getSessionCacheKey(activeStage, item)];
                    const isCached = Boolean(cachedEntry && cachedEntry.generatedBy === 'gemini');
                    const rowSuggestion = suggestions[item.week];

                    return (
                      <React.Fragment key={`row-${idx}`}>
                        <tr className="group hover:bg-[#F6F7F5] dark:hover:bg-white/[0.03] transition-colors">
                          <td className="py-2 px-3 align-middle">
                            <div className="flex items-center gap-1.5">
                              <div className="flex flex-col opacity-70 md:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => actions.moveRow(idx, 'up')}
                                  disabled={idx === 0}
                                  aria-label="تحريك لأعلى"
                                  className="p-0.5 text-[#86928E] dark:text-[#6B7A76] hover:text-[#0B5252] dark:hover:text-[#E4CEA8] disabled:opacity-25 cursor-pointer"
                                >
                                  <ArrowUp className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => actions.moveRow(idx, 'down')}
                                  disabled={idx === planItems.length - 1}
                                  aria-label="تحريك لأسفل"
                                  className="p-0.5 text-[#86928E] dark:text-[#6B7A76] hover:text-[#0B5252] dark:hover:text-[#E4CEA8] disabled:opacity-25 cursor-pointer"
                                >
                                  <ArrowDown className="w-3 h-3" />
                                </button>
                              </div>
                              <span className="font-mono text-xs font-bold text-[#0B5252] dark:text-[#E4CEA8] tabular-nums">
                                {item.week}
                              </span>
                            </div>
                          </td>

                          <td className="py-2 px-2 align-middle">
                            <input
                              type="date"
                              value={item.date}
                              onChange={(e) => actions.updateRow(idx, { date: e.target.value })}
                              aria-label={`تاريخ الأسبوع ${item.week}`}
                              className="w-full h-9 px-2 text-xs font-mono tabular-nums bg-transparent border border-transparent hover:border-[#DDE2DD] dark:hover:border-white/[0.1] focus:border-[#0B5252] dark:focus:border-[#127A7A] focus:bg-[#F6F7F5] dark:focus:bg-[#0B0F13] rounded-lg text-[#54615D] dark:text-[#93A19D] focus:text-[#111816] dark:focus:text-[#F1F5F3] focus:outline-none"
                            />
                          </td>

                          <td className="py-2 px-2 align-middle">
                            <input
                              type="text"
                              value={item.title}
                              onChange={(e) => actions.updateRow(idx, { title: e.target.value })}
                              placeholder="اكتب عنوان الحصة..."
                              aria-label={`عنوان حصة الأسبوع ${item.week}`}
                              className="w-full h-9 px-2.5 text-sm font-medium bg-transparent border border-transparent hover:border-[#DDE2DD] dark:hover:border-white/[0.1] focus:border-[#0B5252] dark:focus:border-[#127A7A] focus:bg-[#F6F7F5] dark:focus:bg-[#0B0F13] rounded-lg text-[#111816] dark:text-[#F1F5F3] placeholder:text-[#9AA5A1] dark:placeholder:text-[#4D5B57] focus:outline-none"
                            />
                          </td>

                          <td className="py-2 px-2 align-middle">
                            <input
                              type="text"
                              value={item.coreSkill}
                              onChange={(e) => actions.updateRow(idx, { coreSkill: e.target.value })}
                              placeholder="المهارة أو الهدف..."
                              aria-label={`مهارة الأسبوع ${item.week}`}
                              className="w-full h-9 px-2.5 text-xs bg-transparent border border-transparent hover:border-[#DDE2DD] dark:hover:border-white/[0.1] focus:border-[#0B5252] dark:focus:border-[#127A7A] focus:bg-[#F6F7F5] dark:focus:bg-[#0B0F13] rounded-lg text-[#54615D] dark:text-[#CBD5E1] focus:text-[#111816] dark:focus:text-[#F1F5F3] placeholder:text-[#9AA5A1] dark:placeholder:text-[#4D5B57] focus:outline-none"
                            />
                          </td>

                          <td className="py-2 px-3 align-middle">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  actions.updateRow(idx, { completed: !item.completed })
                                }
                                aria-label={item.completed ? 'تم التنفيذ' : 'تحديد كمنفذة'}
                                className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                                  item.completed
                                    ? 'bg-[#0B5252] dark:bg-[#127A7A] border-[#0B5252] dark:border-[#169494] text-white'
                                    : 'border-[#C8D0C8] dark:border-white/[0.2] hover:border-[#0B5252] dark:hover:border-[#169494] text-transparent'
                                }`}
                              >
                                <Check className="w-3 h-3" />
                              </button>

                              <button
                                type="button"
                                onClick={() => actions.selectSession(item)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5252] dark:text-[#169494] hover:text-[#9E6B24] dark:hover:text-[#E4CEA8] transition-colors cursor-pointer whitespace-nowrap"
                              >
                                <span>{isCached ? 'عرض الحقيبة' : 'توليد العرض'}</span>
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>

                          <td className="py-2 px-2 align-middle text-center">
                            <button
                              type="button"
                              onClick={() => actions.deleteRow(idx)}
                              aria-label={`حذف الأسبوع ${item.week}`}
                              className="p-1.5 text-[#86928E] dark:text-[#6B7A76] hover:text-red-600 dark:hover:text-red-400 opacity-70 md:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>

                        {/* Non-Destructive Ghost Suggestion Strip */}
                        {rowSuggestion && (
                          <tr className="bg-[#F3EAD7]/50 dark:bg-[#127A7A]/12">
                            <td colSpan={6} className="px-4 py-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                                <div className="flex flex-wrap items-center gap-2 text-[#111816] dark:text-[#CBD5E1] min-w-0">
                                  <Lightbulb className="w-3.5 h-3.5 text-[#9E6B24] dark:text-[#E4CEA8] shrink-0" />
                                  <span className="text-[#9E6B24] dark:text-[#E4CEA8] font-semibold">
                                    اقتراح:
                                  </span>
                                  <span className="font-semibold truncate">
                                    {rowSuggestion.title}
                                  </span>
                                  <span className="opacity-30" aria-hidden="true">
                                    ·
                                  </span>
                                  <span className="text-[#54615D] dark:text-[#93A19D] truncate">
                                    {rowSuggestion.coreSkill}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {item.title.trim().length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => actions.applySuggestion(idx, 'coreSkill')}
                                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.1] text-[#0B5252] dark:text-[#E4CEA8] font-semibold cursor-pointer"
                                    >
                                      اعتماد المهارة
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => actions.applySuggestion(idx, 'both')}
                                    className="px-2.5 py-1 rounded-lg bg-[#0B5252] dark:bg-[#127A7A] text-white font-semibold cursor-pointer"
                                  >
                                    {item.title.trim().length > 0 ? 'اعتماد الكل' : 'اعتماد'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => actions.dismissSuggestion(item.week)}
                                    className="p-1 text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-white cursor-pointer"
                                    aria-label="تجاهل الاقتراح"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        /* Monthly Calendar View */
        <section className="bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DDE2DD] dark:border-white/[0.08] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#111816] dark:text-[#F1F5F3] tabular-nums">
              {ARABIC_MONTHS[calMonth.month]} {calMonth.year}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="الشهر السابق"
                className="p-1.5 border border-[#DDE2DD] dark:border-white/[0.1] rounded-lg text-[#111816] dark:text-[#CBD5E1] hover:bg-[#EEF1EE] dark:hover:bg-[#18212B] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="الشهر التالي"
                className="p-1.5 border border-[#DDE2DD] dark:border-white/[0.1] rounded-lg text-[#111816] dark:text-[#CBD5E1] hover:bg-[#EEF1EE] dark:hover:bg-[#18212B] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-[#DDE2DD] dark:border-white/[0.08] bg-[#EEF1EE]/60 dark:bg-[#18212B]/60 text-[11px] font-semibold text-[#54615D] dark:text-[#93A19D]">
            {ARABIC_WEEKDAYS.map((dayName) => (
              <div key={dayName} className="py-2.5 px-2 text-center">
                {dayName}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-x-reverse divide-y divide-[#DDE2DD] dark:divide-white/[0.06]">
            {calendarDays.map((cell, i) => {
              const daySessions = cell.iso
                ? planItems.filter((item) => item.date === cell.iso)
                : [];
              return (
                <div
                  key={i}
                  className={`min-h-[96px] p-2 ${
                    cell.day ? 'bg-transparent' : 'bg-[#F6F7F5]/80 dark:bg-[#0B0F13]/50'
                  }`}
                >
                  {cell.day && (
                    <span className="block text-[11px] font-mono tabular-nums text-[#86928E] dark:text-[#6B7A76] mb-1.5">
                      {cell.day}
                    </span>
                  )}
                  <div className="space-y-1">
                    {daySessions.map((session) => {
                      const entry = sessionCache[getSessionCacheKey(activeStage, session)];
                      const cached = Boolean(entry && entry.generatedBy === 'gemini');
                      return (
                        <button
                          key={session.week}
                          type="button"
                          onClick={() => actions.selectSession(session)}
                          className={`w-full text-right px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer truncate ${
                            cached
                              ? 'bg-[#0B5252] dark:bg-[#127A7A] text-white'
                              : 'bg-[#F3EAD7] dark:bg-[#E4CEA8]/15 text-[#6F4A15] dark:text-[#E4CEA8] hover:bg-[#E8DBC0] dark:hover:bg-[#E4CEA8]/25'
                          }`}
                          title={session.title || `الأسبوع ${session.week}`}
                        >
                          {session.title || `الأسبوع ${session.week}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
