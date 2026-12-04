import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpenCheck,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Layers,
  MessageSquareText,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useKashaf } from '../core/store';
import type { CurriculumRule } from '../types';

export const CurriculaView: React.FC = () => {
  const { state, actions } = useKashaf();
  const { leader, config, curricula, pdfCurricula, loading, error, settings } = state;

  const activeStage = leader?.stage ?? config.stage;
  const activePdf = pdfCurricula[activeStage] ?? null;

  const [showPasteFallback, setShowPasteFallback] = useState(false);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [showExtractedSections, setShowExtractedSections] = useState(false);

  const [draftRule, setDraftRule] = useState<CurriculumRule>(curricula[activeStage]);
  const [newSkill, setNewSkill] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraftRule(curricula[activeStage]);
    setSavedNotice(false);
    setShowExtractedSections(false);
  }, [activeStage, curricula]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await actions.uploadCurriculumPdf(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handlePasteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await actions.indexCurriculumText(pasteTitle, pasteText);
    if (ok) {
      setShowPasteFallback(false);
      setPasteTitle('');
      setPasteText('');
    }
  };

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (!trimmed) return;
    if (!draftRule.coreSkills.includes(trimmed)) {
      setDraftRule((prev) => ({
        ...prev,
        coreSkills: [...prev.coreSkills, trimmed],
      }));
    }
    setNewSkill('');
  };

  const handleRemoveSkill = (skill: string) => {
    setDraftRule((prev) => ({
      ...prev,
      coreSkills: prev.coreSkills.filter((s) => s !== skill),
    }));
  };

  const handleSaveStageRule = (e: React.FormEvent) => {
    e.preventDefault();
    actions.saveCurriculum(activeStage, draftRule);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleRemovePdfSkill = (skillToRemove: string) => {
    if (!activePdf) return;
    actions.updateReferenceIndex({
      ...activePdf.referenceIndex,
      skills: activePdf.referenceIndex.skills.filter((s) => s !== skillToRemove),
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111816] dark:text-[#F1F5F3]">
            منهاج مرحلة {activeStage} (PDF)
          </h1>
          <p className="text-xs text-[#54615D] dark:text-[#93A19D] mt-1.5">
            مرجع المرحلة المفهرس محلياً ({draftRule.ageRange}) — يغذي التخطيط السنوي وبناء الحصص ومساعد المنهاج تلقائياً.
          </p>
        </div>

        {activePdf && (
          <button
            type="button"
            onClick={() => actions.setView('chat')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <MessageSquareText className="w-3.5 h-3.5 text-[#E4CEA8]" />
            <span>اسأل مساعد المنهاج</span>
          </button>
        )}
      </div>

      {/* 3-Step Curriculum Workflow Diagram Strip */}
      <section
        aria-label="مخطط معالجة المنهاج"
        className="bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
          <div className="md:col-span-3 flex items-start gap-3 p-3 rounded-xl bg-[#F6F7F5] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.06]">
            <Upload className="w-4 h-4 text-[#0B5252] dark:text-[#E4CEA8] shrink-0 mt-0.5" />
            <div>
              <div className="text-[11px] font-semibold text-[#54615D] dark:text-[#93A19D]">
                ١. الإدخال والقراءة
              </div>
              <div className="text-xs font-bold text-[#111816] dark:text-[#F1F5F3]">
                PDF نصي أو مصور
              </div>
              <div className="text-[11px] text-[#54615D] dark:text-[#93A19D]">
                مع خيار اللصق المباشر للنص
              </div>
            </div>
          </div>

          <div className="hidden md:flex justify-center text-[#86928E] dark:text-[#5B6965]">
            <ArrowLeft className="w-4 h-4" />
          </div>

          <div className="md:col-span-3 flex items-start gap-3 p-3 rounded-xl bg-[#F6F7F5] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.06]">
            <Sparkles className="w-4 h-4 text-[#9E6B24] dark:text-[#E4CEA8] shrink-0 mt-0.5" />
            <div>
              <div className="text-[11px] font-semibold text-[#54615D] dark:text-[#93A19D]">
                ٢. التحليل والفهرسة
              </div>
              <div className="text-xs font-bold text-[#111816] dark:text-[#F1F5F3]">
                استخلاص المحاور والضوابط
              </div>
              <div className="text-[11px] text-[#54615D] dark:text-[#93A19D]">
                حفظ الصفحات للبحث الدقيق
              </div>
            </div>
          </div>

          <div className="hidden md:flex justify-center text-[#86928E] dark:text-[#5B6965]">
            <ArrowLeft className="w-4 h-4" />
          </div>

          <div
            className={`md:col-span-3 flex items-start gap-3 p-3 rounded-xl border ${
              activePdf
                ? 'bg-[#0B5252]/8 dark:bg-[#127A7A]/15 border-[#0B5252]/30 dark:border-[#169494]/40'
                : 'bg-[#F6F7F5] dark:bg-[#18212B] border-[#DDE2DD] dark:border-white/[0.06]'
            }`}
          >
            <BookOpenCheck className="w-4 h-4 text-[#0B5252] dark:text-[#E4CEA8] shrink-0 mt-0.5" />
            <div>
              <div className="text-[11px] font-semibold text-[#0B5252] dark:text-[#E4CEA8]">
                ٣. التفعيل والتقييد
              </div>
              <div className="text-xs font-bold text-[#111816] dark:text-[#F1F5F3]">
                {activePdf ? 'المرجع مفعل وجاهز' : 'بانتظار رفع الملف'}
              </div>
              <div className="text-[11px] text-[#54615D] dark:text-[#93A19D]">
                يغذي الحصص ومساعد المنهاج
              </div>
            </div>
          </div>
        </div>
      </section>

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
                التبديل للمحرك المحلي وإعادة الرفع
              </button>
            )}
            <button
              type="button"
              onClick={actions.clearError}
              aria-label="إغلاق"
              className="text-red-700 dark:text-red-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Rebalanced 2-Column Studio Grid: PDF Reference Studio (8 cols) + Pedagogy Rules (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* PDF Upload & 2x2 Index Matrix (8 cols) */}
        <section className="lg:col-span-8 bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DDE2DD] dark:border-white/[0.08]">
            <div>
              <h2 className="text-base font-bold text-[#111816] dark:text-[#F1F5F3]">
                ملف المنهاج المعتمد
              </h2>
              <p className="text-xs text-[#54615D] dark:text-[#93A19D] mt-0.5">
                يدعم ملفات PDF النصية والمصورة لمرحلة {activeStage} فقط
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={loading.pdf}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                {loading.pdf ? (
                  <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>{activePdf ? 'استبدال PDF' : 'رفع PDF'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPasteFallback((prev) => !prev)}
                className="px-3.5 py-2 border border-[#DDE2DD] dark:border-white/[0.1] bg-[#F6F7F5] dark:bg-[#18212B] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] text-xs font-medium text-[#111816] dark:text-[#CBD5E1] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                {showPasteFallback ? 'إغلاق اللصق' : 'أو لصق نص'}
              </button>
            </div>
          </div>

          {showPasteFallback && (
            <form
              onSubmit={handlePasteSubmit}
              className="p-4 bg-[#F6F7F5] dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.08] rounded-xl space-y-3"
            >
              <input
                type="text"
                value={pasteTitle}
                onChange={(e) => setPasteTitle(e.target.value)}
                placeholder={`اسم المرجع (مثال: دليل مرحلة ${activeStage})`}
                className="w-full h-10 px-3 text-sm bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.1] rounded-lg text-[#111816] dark:text-[#F1F5F3] placeholder:text-[#86928E] dark:placeholder:text-[#5B6965] focus:outline-none focus:border-[#0B5252] dark:focus:border-[#127A7A]"
              />
              <textarea
                rows={5}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="الصق هنا نصوص ومحاور وضوابط المنهاج..."
                className="w-full p-3 text-sm bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.1] rounded-lg text-[#111816] dark:text-[#F1F5F3] placeholder:text-[#86928E] dark:placeholder:text-[#5B6965] focus:outline-none focus:border-[#0B5252] dark:focus:border-[#127A7A]"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={loading.pdf || pasteText.trim().length < 20}
                  className="px-4 py-2 bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  تحليل وحفظ المرجع
                </button>
              </div>
            </form>
          )}

          {loading.pdf ? (
            <div className="py-12 text-center space-y-2.5">
              <RotateCcw className="w-5 h-5 text-[#0B5252] dark:text-[#169494] animate-spin mx-auto" />
              <p className="text-xs text-[#54615D] dark:text-[#93A19D]">
                جاري استخراج الصفحات وتحليل المنهاج بالذكاء الاصطناعي...
              </p>
            </div>
          ) : activePdf ? (
            <div className="space-y-5">
              {/* Saved File Metadata Strip */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#DDE2DD] dark:border-white/[0.08]">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="w-4 h-4 text-[#0B5252] dark:text-[#E4CEA8] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111816] dark:text-[#F1F5F3] truncate">
                      {activePdf.fileName}
                    </p>
                    <p className="text-xs text-[#54615D] dark:text-[#93A19D] tabular-nums">
                      {activePdf.pageCount} صفحة · {activePdf.sections?.length ?? 1} قسم مستخرج ·{' '}
                      {activePdf.analyzedByAi ? 'محلّل بـ Gemini' : 'فهرس محلي'} · {activePdf.uploadedAt}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void actions.reanalyzeCurriculumPdf()}
                    className="px-3 py-1.5 text-xs font-medium border border-[#DDE2DD] dark:border-white/[0.1] bg-[#F6F7F5] dark:bg-[#18212B] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] text-[#111816] dark:text-[#CBD5E1] rounded-lg cursor-pointer"
                  >
                    تحليل بـ Gemini
                  </button>
                  <button
                    type="button"
                    onClick={actions.removeCurriculumPdf}
                    aria-label="حذف المرجع"
                    className="p-1.5 text-[#54615D] dark:text-[#93A19D] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {activePdf.referenceIndex.summaryNote && (
                <p className="text-sm text-[#111816] dark:text-[#CBD5E1] leading-relaxed bg-[#F6F7F5] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.07] rounded-xl px-4 py-3">
                  {activePdf.referenceIndex.summaryNote}
                </p>
              )}

              {/* 2x2 Clean Matrix Distribution */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#F6F7F5] dark:bg-[#18212B]/60 border border-[#DDE2DD] dark:border-white/[0.07] space-y-2.5">
                  <h3 className="text-xs font-bold text-[#0B5252] dark:text-[#E4CEA8]">
                    المحاور الرئيسية
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#111816] dark:text-[#F1F5F3]">
                    {activePdf.referenceIndex.themes.map((t, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#0B5252] dark:bg-[#169494] shrink-0" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-[#F6F7F5] dark:bg-[#18212B]/60 border border-[#DDE2DD] dark:border-white/[0.07] space-y-2.5">
                  <h3 className="text-xs font-bold text-[#0B5252] dark:text-[#E4CEA8]">
                    المهارات المفهرسة
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#111816] dark:text-[#F1F5F3]">
                    {activePdf.referenceIndex.skills.map((s, i) => (
                      <li key={i} className="flex items-center justify-between gap-2 group">
                        <span className="truncate">{s}</span>
                        <button
                          type="button"
                          onClick={() => handleRemovePdfSkill(s)}
                          className="text-[11px] text-[#86928E] hover:text-red-600 dark:hover:text-red-400 opacity-70 md:opacity-0 group-hover:opacity-100 focus:opacity-100 cursor-pointer shrink-0"
                        >
                          حذف
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-[#F6F7F5] dark:bg-[#18212B]/60 border border-[#DDE2DD] dark:border-white/[0.07] space-y-2.5">
                  <h3 className="text-xs font-bold text-[#9E6B24] dark:text-[#E4CEA8]">
                    القيم التربوية المستهدفة
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#111816] dark:text-[#CBD5E1]">
                    {activePdf.referenceIndex.values.map((v, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#9E6B24] dark:bg-[#E4CEA8] shrink-0" />
                        <span>{v}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-[#F6F7F5] dark:bg-[#18212B]/60 border border-[#DDE2DD] dark:border-white/[0.07] space-y-2.5">
                  <h3 className="text-xs font-bold text-[#9E6B24] dark:text-[#E4CEA8]">
                    الضوابط والقواعد المرجعية
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#54615D] dark:text-[#CBD5E1] leading-relaxed">
                    {activePdf.referenceIndex.keyRules.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#9E6B24] dark:bg-[#E4CEA8] shrink-0" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Inspectable Extracted Text Sections */}
              {activePdf.sections && activePdf.sections.length > 0 && (
                <div className="pt-2 border-t border-[#DDE2DD] dark:border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setShowExtractedSections((prev) => !prev)}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B5252] dark:text-[#E4CEA8] hover:underline cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span className="tabular-nums">
                      معاينة النص المستخرج من الصفحات ({activePdf.sections.length})
                    </span>
                    {showExtractedSections ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {showExtractedSections && (
                    <div className="mt-3 max-h-64 overflow-y-auto space-y-2 pr-1">
                      {activePdf.sections.map((sec, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-xl bg-[#F6F7F5] dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.08] text-xs space-y-1"
                        >
                          <div className="font-bold text-[#0B5252] dark:text-[#E4CEA8]">
                            {sec.ref}
                          </div>
                          <p className="text-[#54615D] dark:text-[#CBD5E1] leading-relaxed line-clamp-4">
                            {sec.text}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm font-medium text-[#111816] dark:text-[#F1F5F3]">
                لا يوجد ملف PDF مرفوع لمرحلة {activeStage} بعد
              </p>
              <p className="text-xs text-[#54615D] dark:text-[#93A19D]">
                ارفع ملف PDF أو الصق نص المنهاج لاستخلاص الفهرس وتفعيل مساعد المنهاج.
              </p>
            </div>
          )}
        </section>

        {/* Active Stage Rules & Core Skills Editor (4 cols) */}
        <form
          onSubmit={handleSaveStageRule}
          className="lg:col-span-4 bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-4 border-b border-[#DDE2DD] dark:border-white/[0.08]">
            <h2 className="text-base font-bold text-[#111816] dark:text-[#F1F5F3]">
              قواعد مرحلة {activeStage}
            </h2>
            <span className="text-xs text-[#54615D] dark:text-[#93A19D] tabular-nums">
              {draftRule.ageRange}
            </span>
          </div>

          <div>
            <label
              htmlFor="pedagogy-rule"
              className="block text-xs font-semibold text-[#111816] dark:text-[#CBD5E1] mb-2"
            >
              التوجيه التربوي للمرحلة
            </label>
            <textarea
              id="pedagogy-rule"
              rows={3}
              value={draftRule.pedagogyRule}
              onChange={(e) => setDraftRule((prev) => ({ ...prev, pedagogyRule: e.target.value }))}
              className="w-full p-3 text-sm bg-[#F6F7F5] dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.1] rounded-xl text-[#111816] dark:text-[#F1F5F3] focus:outline-none focus:border-[#0B5252] dark:focus:border-[#127A7A]"
            />
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-[#111816] dark:text-[#CBD5E1]">
              المهارات الافتراضية
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="أضف مهارة..."
                className="flex-1 h-9 px-3 text-sm bg-[#F6F7F5] dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.1] rounded-xl text-[#111816] dark:text-[#F1F5F3] placeholder:text-[#86928E] dark:placeholder:text-[#5B6965] focus:outline-none focus:border-[#0B5252] dark:focus:border-[#127A7A]"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="h-9 px-3.5 border border-[#DDE2DD] dark:border-white/[0.1] bg-[#F6F7F5] dark:bg-[#18212B] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] text-xs font-semibold text-[#111816] dark:text-[#F1F5F3] rounded-xl inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5 text-[#0B5252] dark:text-[#E4CEA8]" />
                <span>إضافة</span>
              </button>
            </div>

            <div className="divide-y divide-[#DDE2DD] dark:divide-white/[0.06] border-t border-b border-[#DDE2DD] dark:border-white/[0.08]">
              {draftRule.coreSkills.map((skill) => (
                <div
                  key={skill}
                  className="py-2 flex items-center justify-between text-xs text-[#111816] dark:text-[#CBD5E1]"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="text-[#54615D] dark:text-[#93A19D] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                  >
                    إزالة
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-[#0B5252] dark:text-[#E4CEA8] flex items-center gap-1.5">
              {savedNotice && (
                <>
                  <Check className="w-4 h-4" />
                  <span>تم حفظ قواعد {activeStage}</span>
                </>
              )}
            </span>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] text-white text-xs font-semibold rounded-xl cursor-pointer transition-colors"
            >
              حفظ القواعد
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
