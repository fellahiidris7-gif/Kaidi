import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Clock,
  FileText,
  ListChecks,
  Presentation,
  RotateCcw,
  Send,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { resolveActivePdfReference } from '../core/curriculumIndex';
import { useKashaf } from '../core/store';
import { getSessionCacheKey } from '../utils/storage';
import { SlideViewer } from './SlideViewer';

const GEMINI_SHORTCUTS = [
  'جعل الأنشطة داخل القاعة',
  'أضف لعبة تنشيطية قصيرة',
  'بسّط الأدوات المطلوبة',
  'اجعل الشرائح قصصية وتفاعلية',
];

export const SessionDrawer: React.FC = () => {
  const { state, actions } = useKashaf();
  const { leader, config, selectedSession, sessionCache, pdfCurricula, loading, error } = state;

  const activeStage = leader?.stage ?? config.stage;
  const [activeTab, setActiveTab] = useState<'slides' | 'tech' | 'timeline'>('slides');
  const [geminiInput, setGeminiInput] = useState('');
  const [pendingFailedRefine, setPendingFailedRefine] = useState<string | null>(null);
  const [refineNotice, setRefineNotice] = useState<string | null>(null);

  const activePdfRef = resolveActivePdfReference(activeStage, pdfCurricula);
  const cacheKey = selectedSession ? getSessionCacheKey(activeStage, selectedSession) : undefined;
  const detail = cacheKey ? sessionCache[cacheKey] : undefined;
  const lastAutoTriggerRef = useRef<string | null>(null);
  const prevSessionIdentityRef = useRef<string | null>(null);

  useEffect(() => {
    if (!selectedSession || !cacheKey) {
      lastAutoTriggerRef.current = null;
      prevSessionIdentityRef.current = null;
      return;
    }

    if (prevSessionIdentityRef.current !== cacheKey) {
      prevSessionIdentityRef.current = cacheKey;
      setActiveTab('slides');
      setPendingFailedRefine(null);
      setRefineNotice(null);
    }

    const needsGeminiBuild = !detail || detail.generatedBy !== 'gemini';
    if (needsGeminiBuild && !loading.session && lastAutoTriggerRef.current !== cacheKey) {
      lastAutoTriggerRef.current = cacheKey;
      void actions.generateSessionPack(selectedSession, false);
    }
  }, [actions, cacheKey, detail, loading.session, selectedSession]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedSession) {
        actions.closeSession();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [actions, selectedSession]);

  if (!selectedSession) return null;

  const handleGeminiCommand = async (preset?: string) => {
    const prompt = (preset ?? geminiInput).trim();
    if (!prompt || loading.refine || loading.session) return;

    setRefineNotice(null);

    if (!detail) {
      await actions.generateSessionPack(selectedSession, true, prompt);
      if (!preset) setGeminiInput('');
      return;
    }

    const ok = await actions.refineSession(prompt);
    if (ok) {
      setPendingFailedRefine(null);
      if (!preset) setGeminiInput('');
      setRefineNotice(`تم تحديث العرض والحصة عبر Gemini: «${prompt}»`);
      setTimeout(() => {
        setRefineNotice((prev) =>
          prev === `تم تحديث العرض والحصة عبر Gemini: «${prompt}»` ? null : prev
        );
      }, 3500);
    } else {
      setPendingFailedRefine(prompt);
    }
  };

  const handleRegenerateGemini = async () => {
    if (loading.session || loading.refine) return;
    setRefineNotice(null);
    setPendingFailedRefine(null);
    const customDirective = geminiInput.trim() || undefined;
    await actions.generateSessionPack(selectedSession, true, customDirective);
    if (customDirective) setGeminiInput('');
  };

  const displayTitle = selectedSession.title.trim() || `حصة الأسبوع ${selectedSession.week}`;
  const displaySkill = selectedSession.coreSkill.trim() || 'مهارة كشفية';
  const safeSlides = Array.isArray(detail?.slides) ? detail.slides : [];
  const slideCount = safeSlides.length || 9;
  const safeObjectives = Array.isArray(detail?.techCard?.objectives)
    ? detail.techCard.objectives
    : [];
  const safeTools = Array.isArray(detail?.techCard?.tools) ? detail.techCard.tools : [];
  const safeValues = Array.isArray(detail?.techCard?.values) ? detail.techCard.values : [];
  const safeTimeline = Array.isArray(detail?.timeline) ? detail.timeline : [];
  const safeRefs = Array.isArray(detail?.curriculumRefs) ? detail.curriculumRefs : [];

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={actions.closeSession}
        className="fixed inset-0 bg-black/40 dark:bg-black/65 backdrop-blur-sm"
      />

      {/* Focused Gemini Presentation Studio Slide-Over Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={displayTitle}
        className="relative z-50 w-full max-w-4xl bg-[#F6F7F5] dark:bg-[#121820] border-r border-[#DDE2DD] dark:border-white/[0.1] h-full flex flex-col shadow-2xl shadow-black/25 dark:shadow-black/70"
      >
        {/* Drawer Header */}
        <div className="bg-white dark:bg-[#121820] border-b border-[#DDE2DD] dark:border-white/[0.08] px-6 py-4 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#54615D] dark:text-[#93A19D]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#0B5252] dark:text-[#E4CEA8]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>استوديو Gemini للعروض</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-semibold text-[#9E6B24] dark:text-[#E4CEA8]">
                الأسبوع {selectedSession.week}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{selectedSession.date}</span>
              <span aria-hidden="true">·</span>
              <span>{displaySkill}</span>
            </div>
            <h2 className="text-lg font-bold text-[#111816] dark:text-[#F1F5F3] truncate">
              {displayTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleRegenerateGemini()}
              disabled={loading.session || loading.refine}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] text-white rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${loading.session ? 'animate-spin' : ''}`} />
              <span>إعادة الإعداد بـ Gemini</span>
            </button>

            <button
              type="button"
              onClick={actions.closeSession}
              aria-label="إغلاق النافذة"
              className="p-1.5 rounded-lg text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-white hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Drawer Tabs + Curriculum Grounding Strip */}
        <div className="bg-white/80 dark:bg-[#18212B]/70 border-b border-[#DDE2DD] dark:border-white/[0.08] px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="inline-flex items-center p-1 bg-[#EEF1EE] dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.08] rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('slides')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'slides'
                  ? 'bg-[#0B5252] dark:bg-[#127A7A] text-white'
                  : 'text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-[#F1F5F3]'
              }`}
            >
              <Presentation className="w-3.5 h-3.5" />
              <span className="tabular-nums">العرض التقديمي ({slideCount})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tech')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'tech'
                  ? 'bg-[#0B5252] dark:bg-[#127A7A] text-white'
                  : 'text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-[#F1F5F3]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>البطاقة الفنية</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('timeline')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'timeline'
                  ? 'bg-[#0B5252] dark:bg-[#127A7A] text-white'
                  : 'text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-[#F1F5F3]'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>التوزيع الزمني</span>
            </button>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <BookOpen className="w-3.5 h-3.5 text-[#9E6B24] dark:text-[#E4CEA8] shrink-0" />
            {activePdfRef ? (
              <span className="text-[#54615D] dark:text-[#CBD5E1] truncate max-w-[240px]">
                مرجع Gemini: <strong className="text-[#0B5252] dark:text-[#E4CEA8]">{activePdfRef.fileName}</strong>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  actions.closeSession();
                  actions.setView('curricula');
                }}
                className="text-[#9E6B24] dark:text-[#E4CEA8] hover:underline font-medium cursor-pointer"
              >
                يعتمد على قواعد {activeStage} (أرفق PDF للمزيد)
              </button>
            )}
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs text-red-900 dark:text-red-200 flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (pendingFailedRefine && detail) {
                      void handleGeminiCommand(pendingFailedRefine);
                    } else {
                      void handleRegenerateGemini();
                    }
                  }}
                  className="font-semibold text-[#0B5252] dark:text-[#E4CEA8] underline cursor-pointer"
                >
                  إعادة المحاولة بـ Gemini
                </button>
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

          {loading.session ? (
            <div className="bg-white dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.08] rounded-2xl p-8 space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#0B5252]/10 dark:bg-[#127A7A]/20 text-[#0B5252] dark:text-[#E4CEA8] flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#111816] dark:text-[#F1F5F3]">
                    يعمل Gemini الآن على إعداد العرض والحصة...
                  </h3>
                  <p className="text-xs text-[#54615D] dark:text-[#93A19D] mt-0.5">
                    تُصمَّم الشرائح والألعاب التربوية استناداً إلى منهاج مرحلة {activeStage}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs text-[#54615D] dark:text-[#CBD5E1] pr-2">
                <div className="flex items-center gap-2.5">
                  <RotateCcw className="w-3.5 h-3.5 text-[#0B5252] dark:text-[#169494] animate-spin shrink-0" />
                  <span>
                    ١. مطابقة موضوع «{displayTitle}» مع{' '}
                    {activePdfRef ? activePdfRef.fileName : `قواعد مرحلة ${activeStage}`}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#9E6B24] dark:bg-[#E4CEA8] mx-1 shrink-0" />
                  <span>٢. تكييف اللغة والأنشطة للفئة العمرية لمرحلة {activeStage}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#0B5252] dark:bg-[#169494] mx-1 shrink-0" />
                  <span>٣. بناء 9 شرائح عرض احترافية + البطاقة الفنية والتوزيع الزمني</span>
                </div>
              </div>
            </div>
          ) : detail ? (
            <>
              {safeRefs.length > 0 && (
                <div className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.08] flex flex-wrap items-center gap-2 text-[11px] text-[#54615D] dark:text-[#93A19D]">
                  <span className="font-semibold text-[#0B5252] dark:text-[#E4CEA8]">
                    مستند إلى المنهاج:
                  </span>
                  <span>{safeRefs.join(' · ')}</span>
                </div>
              )}

              {activeTab === 'slides' && (
                <section className="bg-white dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-5">
                  <SlideViewer
                    slides={safeSlides}
                    sessionTitle={displayTitle}
                    sessionDetail={detail}
                  />
                </section>
              )}

              {activeTab === 'tech' && (
                <section className="bg-white dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-6 space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-[#DDE2DD] dark:border-white/[0.08]">
                    <h3 className="text-sm font-bold text-[#111816] dark:text-[#F1F5F3]">
                      البطاقة الفنية للحصة
                    </h3>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9E6B24] dark:text-[#E4CEA8] tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {detail.techCard?.duration || '90 دقيقة'}
                    </span>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <h4 className="text-xs font-semibold text-[#54615D] dark:text-[#93A19D] mb-2.5">
                        الأهداف التربوية
                      </h4>
                      <ul className="space-y-2 text-sm text-[#111816] dark:text-[#F1F5F3]">
                        {safeObjectives.map((obj, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#0B5252] dark:bg-[#169494] shrink-0" />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-5 border-t border-[#DDE2DD] dark:border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <h4 className="text-xs font-semibold text-[#54615D] dark:text-[#93A19D] mb-2.5 flex items-center gap-1.5">
                          <Wrench className="w-3.5 h-3.5 text-[#9E6B24] dark:text-[#E4CEA8]" />
                          <span>الأدوات المطلوبة</span>
                        </h4>
                        <ul className="space-y-1.5 text-sm text-[#111816] dark:text-[#CBD5E1]">
                          {safeTools.map((tool, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#9E6B24] dark:bg-[#E4CEA8] shrink-0" />
                              <span>{tool}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="text-xs font-semibold text-[#54615D] dark:text-[#93A19D] mb-2.5">
                          القيم الكشفية
                        </h4>
                        <ul className="space-y-1.5 text-sm text-[#111816] dark:text-[#CBD5E1]">
                          {safeValues.map((val, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#0B5252] dark:bg-[#169494] shrink-0" />
                              <span>{val}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {activeTab === 'timeline' && (
                <section className="bg-white dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl overflow-hidden">
                  <table className="w-full text-right border-collapse">
                    <thead>
                      <tr className="border-b border-[#DDE2DD] dark:border-white/[0.08] bg-[#EEF1EE]/60 dark:bg-[#121820]/70 text-[11px] font-semibold text-[#54615D] dark:text-[#93A19D]">
                        <th className="py-3 px-4 w-24">التوقيت</th>
                        <th className="py-3 px-4">النشاط الكشفي</th>
                        <th className="py-3 px-4 w-52">دور القائد</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DDE2DD] dark:divide-white/[0.06] text-sm">
                      {safeTimeline.map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-[#9E6B24] dark:text-[#E4CEA8] tabular-nums whitespace-nowrap">
                            {row.min}
                          </td>
                          <td className="py-3 px-4 text-[#111816] dark:text-[#F1F5F3] leading-relaxed">
                            {row.activity}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#54615D] dark:text-[#93A19D] leading-relaxed">
                            {row.role}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              )}
            </>
          ) : (
            <div className="bg-white dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-10 text-center space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#EEF1EE] dark:bg-[#127A7A]/20 text-[#0B5252] dark:text-[#E4CEA8] flex items-center justify-center mx-auto">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <h3 className="text-sm font-bold text-[#111816] dark:text-[#F1F5F3]">
                  العرض جاهز للإعداد عبر Gemini
                </h3>
                <p className="text-xs text-[#54615D] dark:text-[#93A19D] leading-relaxed">
                  اضغط على الزر أدناه أو اكتب توجيهاً خاصاً في شريط Gemini بالأسفل لإعداد الشرائح التسع والبطاقة الفنية من المنهاج.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleRegenerateGemini()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[#E4CEA8]" />
                <span>إعداد العرض الآن بـ Gemini</span>
              </button>
            </div>
          )}
        </div>

        {/* Sticky Gemini Presentation Prompt & Quick Refine Footer */}
        <div className="bg-white dark:bg-[#121820] border-t border-[#DDE2DD] dark:border-white/[0.08] px-6 py-4 shrink-0 space-y-2.5">
          {refineNotice && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B5252] dark:text-[#E4CEA8]">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{refineNotice}</span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleGeminiCommand();
            }}
            className="flex gap-2.5"
          >
            <input
              type="text"
              value={geminiInput}
              onChange={(e) => setGeminiInput(e.target.value)}
              disabled={loading.refine || loading.session}
              placeholder={
                detail
                  ? 'وجّه Gemini لتعديل العرض أو الشرائح (مثال: أضف قصة تفاعلية أو غيّر التحدي)...'
                  : 'اكتب توجيهاً لـ Gemini قبل إعداد العرض (اختياري)...'
              }
              className="flex-1 h-10 px-3.5 text-sm bg-[#F6F7F5] dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.1] rounded-xl text-[#111816] dark:text-[#F1F5F3] placeholder:text-[#86928E] dark:placeholder:text-[#5B6965] focus:outline-none focus:border-[#0B5252] dark:focus:border-[#127A7A]"
            />
            <button
              type="submit"
              disabled={loading.refine || loading.session || !geminiInput.trim()}
              className="h-10 px-4 bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] disabled:opacity-50 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {loading.refine || loading.session ? (
                <RotateCcw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>
                {loading.refine
                  ? 'جاري التعديل...'
                  : detail
                  ? 'تحديث بـ Gemini'
                  : 'إعداد بـ Gemini'}
              </span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-[#54615D] dark:text-[#93A19D]">أوامر سريعة لـ Gemini:</span>
            {GEMINI_SHORTCUTS.map((s, idx) => (
              <button
                key={idx}
                type="button"
                disabled={loading.refine || loading.session}
                onClick={() => void handleGeminiCommand(s)}
                className="px-2.5 py-1 rounded-lg bg-[#F6F7F5] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.08] text-[#0B5252] dark:text-[#E4CEA8] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] font-medium disabled:opacity-50 cursor-pointer transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
