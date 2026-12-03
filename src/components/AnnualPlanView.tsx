import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar as CalendarIcon,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  FileUp,
  Plus,
  RotateCcw,
  Sparkles,
  Table2,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import { SCOUT_STAGES } from '../core/curricula';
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
  const { config, planItems, sessionCache, pdfCurricula, loading, error, settings } = state;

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

  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const activePdfRef = resolveActivePdfReference(config.stage, pdfCurricula);

  const hasLeaderContent = planItems.some(
    (item) => item.title.trim().length > 0 || item.coreSkill.trim().length > 0
  );
  const hasEmptyCells = planItems.some(
    (item) => item.title.trim().length === 0 || item.coreSkill.trim().length === 0
  );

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

  const isBusy = loading.plan || loading.autoComplete || loading.import;

  // Calendar Grid Builder (Saturday = 0 .. Friday = 6)
  const calendarDays = useMemo(() => {
    const firstOfMonth = new Date(calMonth.year, calMonth.month, 1);
    const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
    // JS getDay(): Sun=0..Sat=6 -> map Sat=0, Sun=1..Fri=6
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
      {/* Clean Header & Stage Controls */}
      <section className="space-y-4 pb-6 border-b border-[#E5E2DA]">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#161B1B]">البرنامج السنوي للوحدة</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#5A6464]">
              <span>أدخِل برنامجك يدوياً أو استورده من ملف PDF أو صورة، ثم حضّر عروض الحصص</span>
              <span aria-hidden="true">·</span>
              {activePdfRef ? (
                <button
                  type="button"
                  onClick={() => actions.setView('curricula')}
                  className="text-[#0A4A4A] font-medium hover:underline cursor-pointer"
                >
                  مرجع المنهج: {activePdfRef.fileName}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => actions.setView('curricula')}
                  className="text-[#0A4A4A] hover:underline cursor-pointer"
                >
                  + ربط منهج PDF
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 p-1 bg-[#EFECE4] rounded-xl w-full md:w-72 shrink-0">
            {SCOUT_STAGES.map((stage) => {
              const active = config.stage === stage;
              return (
                <button
                  key={stage}
                  type="button"
                  onClick={() => actions.updateConfig({ ...config, stage })}
                  className={`py-1.5 px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    active ? 'bg-[#0A4A4A] text-white' : 'text-[#5A6464] hover:text-[#161B1B]'
                  }`}
                >
                  {stage}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-9">
            <input
              type="text"
              value={config.goals}
              onChange={(e) => actions.updateConfig({ ...config, goals: e.target.value })}
              aria-label="الأهداف السنوية للوحدة"
              placeholder="الأهداف السنوية للوحدة..."
              className="w-full h-10 px-3.5 text-sm bg-white border border-[#E5E2DA] rounded-xl text-[#161B1B] placeholder:text-[#8B9494] focus:outline-none focus:border-[#0A4A4A]"
            />
          </div>
          <div className="md:col-span-3">
            <select
              aria-label="عدد أسابيع التوليد"
              value={config.sessionCount}
              onChange={(e) =>
                actions.updateConfig({ ...config, sessionCount: Number(e.target.value) })
              }
              className="w-full h-10 px-3 text-xs font-medium tabular-nums bg-white border border-[#E5E2DA] rounded-xl text-[#161B1B] focus:outline-none focus:border-[#0A4A4A]"
            >
              {[6, 8, 10, 12, 16].map((n) => (
                <option key={n} value={n}>
                  توليد {n} أسابيع
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Error Banner */}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          <div className="flex items-center gap-3 shrink-0">
            {settings.engineMode === 'live' && (
              <button
                type="button"
                onClick={() => {
                  actions.updateSettings({ engineMode: 'local' });
                  actions.clearError();
                }}
                className="font-semibold underline cursor-pointer"
              >
                التبديل للمحرك المحلي
              </button>
            )}
            <button
              type="button"
              onClick={actions.clearError}
              aria-label="إغلاق"
              className="text-red-600 hover:text-red-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Unified Toolbar: View Switch + Import (PDF/Photo) + AI Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* View Toggle: Table vs Calendar */}
          <div className="inline-flex items-center p-1 bg-[#EFECE4] rounded-xl">
            <button
              type="button"
              onClick={() => setDisplayMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                displayMode === 'table'
                  ? 'bg-white text-[#0A4A4A]'
                  : 'text-[#5A6464] hover:text-[#161B1B]'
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
                  ? 'bg-white text-[#0A4A4A]'
                  : 'text-[#5A6464] hover:text-[#161B1B]'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>تقويم</span>
            </button>
          </div>

          <button
            type="button"
            onClick={actions.addRow}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#161B1B] bg-white border border-[#E5E2DA] hover:bg-[#F4F1EA] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة صف</span>
          </button>

          {/* Import Annual Plan from PDF */}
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
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#161B1B] bg-white border border-[#E5E2DA] hover:bg-[#F4F1EA] disabled:opacity-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileUp className="w-3.5 h-3.5 text-[#0A4A4A]" />
            <span>استيراد PDF</span>
          </button>

          {/* Import Annual Plan from Photo/Image */}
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
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#161B1B] bg-white border border-[#E5E2DA] hover:bg-[#F4F1EA] disabled:opacity-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-3.5 h-3.5 text-[#0A4A4A]" />
            <span>استيراد صورة</span>
          </button>
        </div>

        {/* Focused AI Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void actions.autoCompletePlan()}
            disabled={isBusy || planItems.length === 0 || !hasEmptyCells}
            title="يملأ الخانات الفارغة فقط مع الحفاظ على ما كتبه القائد"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#F5EEDD] text-[#0A4A4A] hover:bg-[#E4CEA8]/60 disabled:opacity-45 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            {loading.autoComplete ? (
              <RotateCcw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Wand2 className="w-3.5 h-3.5" />
            )}
            <span>إكمال الفراغات</span>
          </button>

          {confirmFullGen ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-[#0A4A4A] rounded-xl text-xs">
              <span className="text-[#161B1B] font-medium">استبدال الجدول؟</span>
              <button
                type="button"
                onClick={handleFullGenerateClick}
                className="px-2.5 py-1 bg-[#0A4A4A] text-white font-semibold rounded-lg cursor-pointer"
              >
                نعم
              </button>
              <button
                type="button"
                onClick={() => setConfirmFullGen(false)}
                className="px-2 py-1 text-[#5A6464] hover:text-[#161B1B] cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleFullGenerateClick}
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0A4A4A] hover:bg-[#073838] disabled:opacity-60 text-white rounded-xl transition-colors cursor-pointer whitespace-nowrap"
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

      {/* Main Content: Table OR Calendar */}
      {displayMode === 'table' ? (
        <section className="bg-white border border-[#E5E2DA] rounded-2xl overflow-hidden">
          {loading.plan || loading.import ? (
            <div className="divide-y divide-[#EFECE4]">
              {Array.from({ length: config.sessionCount || 8 }).map((_, i) => (
                <div
                  key={i}
                  className="px-4 py-3.5 grid grid-cols-12 gap-3 items-center animate-pulse"
                >
                  <div className="col-span-2 h-4 bg-[#F3F0E9] rounded" />
                  <div className="col-span-2 h-4 bg-[#F3F0E9] rounded" />
                  <div className="col-span-4 h-4 bg-[#F3F0E9] rounded" />
                  <div className="col-span-3 h-4 bg-[#F3F0E9] rounded" />
                  <div className="col-span-1 h-4 bg-[#F3F0E9] rounded" />
                </div>
              ))}
            </div>
          ) : planItems.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-3">
              <p className="text-sm font-semibold text-[#161B1B]">الجدول فارغ</p>
              <p className="text-xs text-[#5A6464]">
                أضف صفاً يدوياً أو استورد جدولك من PDF أو صورة، أو اضغط "توليد شامل".
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E2DA] bg-[#FAF9F6] text-[11px] font-semibold text-[#5A6464]">
                    <th className="py-2.5 px-3 w-24">الأسبوع</th>
                    <th className="py-2.5 px-3 w-36">التاريخ</th>
                    <th className="py-2.5 px-3 min-w-[210px]">عنوان الحصة</th>
                    <th className="py-2.5 px-3 min-w-[170px]">المهارة / الهدف الأساسي</th>
                    <th className="py-2.5 px-3 w-44">الحالة والعرض</th>
                    <th className="py-2.5 px-2 w-10" aria-label="حذف" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] text-sm">
                  {planItems.map((item, idx) => {
                    const isCached = Boolean(
                      sessionCache[getSessionCacheKey(config.stage, item)]
                    );

                    return (
                      <tr key={`row-${idx}`} className="group hover:bg-[#FAF9F6]/80 transition-colors">
                        <td className="py-2 px-3 align-middle">
                          <div className="flex items-center gap-1.5">
                            <div className="flex flex-col opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() => actions.moveRow(idx, 'up')}
                                disabled={idx === 0}
                                aria-label="تحريك لأعلى"
                                className="p-0.5 text-[#8B9494] hover:text-[#0A4A4A] disabled:opacity-25 cursor-pointer"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => actions.moveRow(idx, 'down')}
                                disabled={idx === planItems.length - 1}
                                aria-label="تحريك لأسفل"
                                className="p-0.5 text-[#8B9494] hover:text-[#0A4A4A] disabled:opacity-25 cursor-pointer"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="font-mono text-xs font-semibold text-[#0A4A4A] tabular-nums">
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
                            className="w-full h-9 px-2 text-xs font-mono tabular-nums bg-transparent border border-transparent hover:border-[#E5E2DA] focus:border-[#0A4A4A] focus:bg-white rounded-lg text-[#5A6464] focus:text-[#161B1B] focus:outline-none"
                          />
                        </td>

                        <td className="py-2 px-2 align-middle">
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => actions.updateRow(idx, { title: e.target.value })}
                            placeholder="اكتب عنوان الحصة..."
                            aria-label={`عنوان حصة الأسبوع ${item.week}`}
                            className="w-full h-9 px-2.5 text-sm font-medium bg-transparent border border-transparent hover:border-[#E5E2DA] focus:border-[#0A4A4A] focus:bg-white rounded-lg text-[#161B1B] placeholder:text-[#A3AAAA] focus:outline-none"
                          />
                        </td>

                        <td className="py-2 px-2 align-middle">
                          <input
                            type="text"
                            value={item.coreSkill}
                            onChange={(e) => actions.updateRow(idx, { coreSkill: e.target.value })}
                            placeholder="المهارة أو الهدف..."
                            aria-label={`مهارة الأسبوع ${item.week}`}
                            className="w-full h-9 px-2.5 text-xs bg-transparent border border-transparent hover:border-[#E5E2DA] focus:border-[#0A4A4A] focus:bg-white rounded-lg text-[#5A6464] focus:text-[#161B1B] placeholder:text-[#A3AAAA] focus:outline-none"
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
                                  ? 'bg-[#0A4A4A] border-[#0A4A4A] text-white'
                                  : 'border-[#D6D2C8] hover:border-[#0A4A4A] text-transparent'
                              }`}
                            >
                              <Check className="w-3 h-3" />
                            </button>

                            <button
                              type="button"
                              onClick={() => actions.selectSession(item)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#0A4A4A] hover:underline cursor-pointer whitespace-nowrap"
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
                            className="p-1.5 text-[#A3AAAA] hover:text-red-700 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        /* Monthly Calendar View */
        <section className="bg-white border border-[#E5E2DA] rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFECE4] flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#161B1B] tabular-nums">
              {ARABIC_MONTHS[calMonth.month]} {calMonth.year}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="الشهر السابق"
                className="p-1.5 border border-[#E5E2DA] rounded-lg hover:bg-[#FAF9F6] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="الشهر التالي"
                className="p-1.5 border border-[#E5E2DA] rounded-lg hover:bg-[#FAF9F6] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-[#EFECE4] bg-[#FAF9F6] text-[11px] font-semibold text-[#5A6464]">
            {ARABIC_WEEKDAYS.map((dayName) => (
              <div key={dayName} className="py-2.5 px-2 text-center">
                {dayName}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-x-reverse divide-y divide-[#EFECE4]">
            {calendarDays.map((cell, i) => {
              const daySessions = cell.iso
                ? planItems.filter((item) => item.date === cell.iso)
                : [];
              return (
                <div
                  key={i}
                  className={`min-h-[96px] p-2 ${
                    cell.day ? 'bg-white' : 'bg-[#FAF9F6]/60'
                  }`}
                >
                  {cell.day && (
                    <span className="block text-[11px] font-mono tabular-nums text-[#8B9494] mb-1.5">
                      {cell.day}
                    </span>
                  )}
                  <div className="space-y-1">
                    {daySessions.map((session) => {
                      const cached = Boolean(
                        sessionCache[getSessionCacheKey(config.stage, session)]
                      );
                      return (
                        <button
                          key={session.week}
                          type="button"
                          onClick={() => actions.selectSession(session)}
                          className={`w-full text-right px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer truncate ${
                            cached
                              ? 'bg-[#0A4A4A] text-white'
                              : 'bg-[#F5EEDD] text-[#0A4A4A] hover:bg-[#E4CEA8]'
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
