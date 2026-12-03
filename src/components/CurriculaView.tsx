import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  FileText,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CURRICULUM_SCOPES } from '../core/curriculumIndex';
import { useKashaf } from '../core/store';
import type { CurriculumRule, CurriculumScope, ScoutStage } from '../types';

export const CurriculaView: React.FC = () => {
  const { state, actions } = useKashaf();
  const { config, curricula, pdfCurricula, loading, error, settings } = state;

  const [selectedScope, setSelectedScope] = useState<CurriculumScope>(config.stage);
  const [showPasteFallback, setShowPasteFallback] = useState(false);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');

  // Editable stage rule state (when scope is a ScoutStage)
  const isStageScope = selectedScope !== 'عام';
  const [draftRule, setDraftRule] = useState<CurriculumRule>(curricula[config.stage]);
  const [newSkill, setNewSkill] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (selectedScope !== 'عام') {
      setDraftRule(curricula[selectedScope as ScoutStage]);
    }
    setSavedNotice(false);
  }, [selectedScope, curricula]);

  const activePdf = pdfCurricula[selectedScope] ?? null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await actions.uploadCurriculumPdf(selectedScope, file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handlePasteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await actions.indexCurriculumText(selectedScope, pasteTitle, pasteText);
    if (!error) {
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
    if (!isStageScope) return;
    actions.saveCurriculum(selectedScope as ScoutStage, draftRule);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleRemovePdfSkill = (skillToRemove: string) => {
    if (!activePdf) return;
    actions.updateReferenceIndex(selectedScope, {
      ...activePdf.referenceIndex,
      skills: activePdf.referenceIndex.skills.filter((s) => s !== skillToRemove),
    });
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="pb-4 border-b border-[#E5E2DA] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#161B1B]">المناهج ومراجع PDF</h1>
          <p className="text-xs text-[#5A6464] mt-1">
            ارفع ملف المنهج مرة واحدة ليُفهرس محلياً ويُعتمد في التخطيط دون إعادة إرسال النص الكامل
          </p>
        </div>
      </div>

      {/* Scope Selector */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFECE4] rounded-xl w-fit">
        {CURRICULUM_SCOPES.map((scope) => {
          const active = selectedScope === scope.value;
          const hasPdf = Boolean(pdfCurricula[scope.value]);
          return (
            <button
              key={scope.value}
              type="button"
              onClick={() => setSelectedScope(scope.value)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                active ? 'bg-[#0A4A4A] text-white' : 'text-[#5A6464] hover:text-[#161B1B]'
              }`}
            >
              <span>{scope.label}</span>
              {hasPdf && (
                <span className={`text-[10px] ${active ? 'text-[#E4CEA8]' : 'text-[#0A4A4A]'}`}>
                  · PDF
                </span>
              )}
            </button>
          );
        })}
      </div>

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
                التحليل بالمحرك المحلي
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

      {/* PDF Upload & Compact Reference Index Section */}
      <section className="bg-white border border-[#E5E2DA] rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EFECE4]">
          <div>
            <h2 className="text-base font-bold text-[#161B1B]">
              مرجع PDF لنطاق: {selectedScope}
            </h2>
            <p className="text-xs text-[#5A6464] mt-0.5">
              يُحفظ النص والفهرس المضغوط في جهازك ويُستخدم لترسيخ الخطة السنوية والحصص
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
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0A4A4A] hover:bg-[#073838] disabled:opacity-60 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              {loading.pdf ? (
                <RotateCcw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{activePdf ? 'استبدال ملف PDF' : 'رفع ملف منهج PDF'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPasteFallback((prev) => !prev)}
              className="px-3.5 py-2 border border-[#E5E2DA] bg-white hover:bg-[#FAF9F6] text-xs font-medium text-[#161B1B] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              {showPasteFallback ? 'إغلاق اللصق اليدوي' : 'أو لصق نص'}
            </button>
          </div>
        </div>

        {/* Fallback Paste Text Form */}
        {showPasteFallback && (
          <form
            onSubmit={handlePasteSubmit}
            className="p-5 bg-[#FAF9F6] border border-[#E5E2DA] rounded-xl space-y-3"
          >
            <input
              type="text"
              value={pasteTitle}
              onChange={(e) => setPasteTitle(e.target.value)}
              placeholder="اسم المرجع (مثال: دليل مرحلة الكشاف 2026)"
              className="w-full h-10 px-3 text-sm bg-white border border-[#E5E2DA] rounded-lg focus:outline-none focus:border-[#0A4A4A]"
            />
            <textarea
              rows={5}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="الصق هنا محاور ومهارات وضوابط المنهج من ملفك..."
              className="w-full p-3 text-sm bg-white border border-[#E5E2DA] rounded-lg focus:outline-none focus:border-[#0A4A4A]"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={loading.pdf || pasteText.trim().length < 20}
                className="px-4 py-2 bg-[#0A4A4A] hover:bg-[#073838] disabled:opacity-50 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                تحليل وحفظ المرجع
              </button>
            </div>
          </form>
        )}

        {loading.pdf ? (
          <div className="py-10 text-center space-y-2">
            <RotateCcw className="w-5 h-5 text-[#0A4A4A] animate-spin mx-auto" />
            <p className="text-xs text-[#5A6464]">جاري استخراج النص وفهرسة المنهج مرة واحدة...</p>
          </div>
        ) : activePdf ? (
          <div className="space-y-6">
            {/* Saved File Metadata Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-[#FAF9F6] border border-[#EFECE4] rounded-xl">
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="w-4 h-4 text-[#0A4A4A] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#161B1B] truncate">{activePdf.fileName}</p>
                  <p className="text-xs text-[#5A6464] tabular-nums">
                    {activePdf.pageCount} صفحة · حُفظ في {activePdf.uploadedAt}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void actions.reanalyzeCurriculumPdf(selectedScope)}
                  className="px-3 py-1.5 text-xs font-medium border border-[#E5E2DA] bg-white hover:bg-[#F3F0E9] rounded-lg cursor-pointer"
                >
                  إعادة الفهرسة
                </button>
                <button
                  type="button"
                  onClick={() => actions.removeCurriculumPdf(selectedScope)}
                  aria-label="حذف المرجع"
                  className="p-1.5 text-[#5A6464] hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Compact Indexed Summary */}
            <div className="space-y-4">
              {activePdf.referenceIndex.summaryNote && (
                <p className="text-sm text-[#161B1B] leading-relaxed">
                  {activePdf.referenceIndex.summaryNote}
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 border-t border-[#EFECE4]">
                <div>
                  <h3 className="text-xs font-semibold text-[#5A6464] mb-2.5">المحاور الرئيسية</h3>
                  <ul className="space-y-1.5 text-sm text-[#161B1B]">
                    {activePdf.referenceIndex.themes.map((t, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#0A4A4A] shrink-0" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="md:border-r md:border-[#EFECE4] md:pr-6">
                  <h3 className="text-xs font-semibold text-[#5A6464] mb-2.5">المهارات المفهرسة</h3>
                  <ul className="space-y-1.5 text-sm text-[#161B1B]">
                    {activePdf.referenceIndex.skills.map((s, i) => (
                      <li key={i} className="flex items-center justify-between gap-2 group">
                        <span className="truncate">{s}</span>
                        <button
                          type="button"
                          onClick={() => handleRemovePdfSkill(s)}
                          className="text-[11px] text-[#8B9494] hover:text-red-700 opacity-0 group-hover:opacity-100 cursor-pointer"
                        >
                          حذف
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="md:border-r md:border-[#EFECE4] md:pr-6">
                  <h3 className="text-xs font-semibold text-[#5A6464] mb-2.5">الضوابط والقيم</h3>
                  <ul className="space-y-1.5 text-xs text-[#2B3333] leading-relaxed">
                    {activePdf.referenceIndex.keyRules.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#E4CEA8] shrink-0" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-[#5A6464]">
            لا يوجد ملف PDF مرفوع لهذا النطاق بعد. ارفع ملف PDF أو الصق نص المنهج لاستخلاص الفهرس المرجعي.
          </div>
        )}
      </section>

      {/* Stage Rules & Core Skills Editor (for Stage Scopes) */}
      {isStageScope && (
        <form
          onSubmit={handleSaveStageRule}
          className="bg-white border border-[#E5E2DA] rounded-2xl p-6 md:p-8 space-y-5"
        >
          <div className="flex items-center justify-between pb-4 border-b border-[#EFECE4]">
            <h2 className="text-base font-bold text-[#161B1B]">
              قواعد مرحلة {selectedScope} الأساسية
            </h2>
            <span className="text-xs text-[#5A6464]">الفئة العمرية: {draftRule.ageRange}</span>
          </div>

          <div>
            <label htmlFor="pedagogy-rule" className="block text-xs font-semibold text-[#161B1B] mb-2">
              التوجيه التربوي للمرحلة
            </label>
            <textarea
              id="pedagogy-rule"
              rows={2}
              value={draftRule.pedagogyRule}
              onChange={(e) => setDraftRule((prev) => ({ ...prev, pedagogyRule: e.target.value }))}
              className="w-full p-3 text-sm bg-[#FAF9F6] border border-[#E5E2DA] rounded-xl text-[#161B1B] focus:outline-none focus:border-[#0A4A4A]"
            />
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-[#161B1B]">المهارات الافتراضية</label>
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
                className="flex-1 h-9 px-3 text-sm bg-[#FAF9F6] border border-[#E5E2DA] rounded-xl focus:outline-none focus:border-[#0A4A4A]"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="h-9 px-3.5 border border-[#E5E2DA] bg-white hover:bg-[#FAF9F6] text-xs font-semibold rounded-xl inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة</span>
              </button>
            </div>

            <div className="divide-y divide-[#EFECE4] border border-[#EFECE4] rounded-xl">
              {draftRule.coreSkills.map((skill) => (
                <div
                  key={skill}
                  className="px-4 py-2 flex items-center justify-between text-xs text-[#161B1B]"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="text-[#5A6464] hover:text-red-700 cursor-pointer"
                  >
                    إزالة
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-[#EFECE4]">
            <span className="text-xs text-[#0A4A4A] flex items-center gap-1.5">
              {savedNotice && (
                <>
                  <Check className="w-4 h-4" />
                  <span>تم حفظ قواعد {selectedScope}</span>
                </>
              )}
            </span>
            <button
              type="submit"
              className="px-4 py-2 bg-[#0A4A4A] hover:bg-[#073838] text-white text-xs font-semibold rounded-xl cursor-pointer"
            >
              حفظ قواعد المرحلة
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
