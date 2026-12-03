import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  FileText,
  ListChecks,
  Presentation,
  RotateCcw,
  Send,
  Wrench,
  X,
} from 'lucide-react';
import { resolveActivePdfReference } from '../core/curriculumIndex';
import { useKashaf } from '../core/store';
import { getSessionCacheKey } from '../utils/storage';
import { SlideViewer } from './SlideViewer';

const REFINE_SHORTCUTS = [
  'اجعل الأنشطة داخل القاعة',
  'أضف لعبة تنشيطية قصيرة',
  'بسّط الأدوات المطلوبة',
];

export const SessionDrawer: React.FC = () => {
  const { state, actions } = useKashaf();
  const { config, selectedSession, sessionCache, pdfCurricula, loading, error, settings } = state;

  const [activeTab, setActiveTab] = useState<'tech' | 'timeline' | 'slides'>('tech');
  const [refineInput, setRefineInput] = useState('');
  const [savedFlag, setSavedFlag] = useState(false);

  const activePdfRef = resolveActivePdfReference(config.stage, pdfCurricula);
  const cacheKey = selectedSession ? getSessionCacheKey(config.stage, selectedSession) : undefined;
  const detail = cacheKey ? sessionCache[cacheKey] : undefined;

  useEffect(() => {
    if (selectedSession && !detail && !loading.session) {
      void actions.generateSessionPack(selectedSession, false);
    }
  }, [actions, detail, loading.session, selectedSession]);

  useEffect(() => {
    setSavedFlag(false);
    setActiveTab('tech');
  }, [selectedSession?.week, selectedSession?.title]);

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

  const handleRefine = async (preset?: string) => {
    const prompt = (preset ?? refineInput).trim();
    if (!prompt || loading.refine) return;
    await actions.refineSession(prompt);
    if (!preset) setRefineInput('');
  };

  const handleSaveToLibrary = () => {
    if (!detail) return;
    actions.saveActivity(selectedSession, detail);
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 2000);
  };

  const displayTitle = selectedSession.title.trim() || `حصة الأسبوع ${selectedSession.week}`;
  const displaySkill = selectedSession.coreSkill.trim() || 'مهارة كشفية';

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={actions.closeSession}
        className="fixed inset-0 bg-black/25 backdrop-blur-[1px]"
      />

      {/* Focused Slide-Over Drawer (left edge in RTL) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={displayTitle}
        className="relative z-50 w-full max-w-3xl bg-[#FAF9F6] border-r border-[#E5E2DA] h-full flex flex-col"
      >
        {/* Drawer Header */}
        <div className="bg-white border-b border-[#E5E2DA] px-6 py-4 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A6464]">
              <span className="tabular-nums">الأسبوع {selectedSession.week}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{selectedSession.date}</span>
              <span aria-hidden="true">·</span>
              <span>{displaySkill}</span>
              {activePdfRef && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#0A4A4A]">مرجع: {activePdfRef.fileName}</span>
                </>
              )}
            </div>
            <h2 className="text-lg font-bold text-[#161B1B] truncate">{displayTitle}</h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {detail && (
              <button
                type="button"
                onClick={handleSaveToLibrary}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E2DA] bg-white hover:bg-[#FAF9F6] text-[#161B1B] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {savedFlag ? (
                  <Check className="w-3.5 h-3.5 text-[#0A4A4A]" />
                ) : (
                  <Bookmark className="w-3.5 h-3.5" />
                )}
                <span>{savedFlag ? 'تم الحفظ' : 'حفظ بالمكتبة'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => void actions.generateSessionPack(selectedSession, true)}
              disabled={loading.session || loading.refine}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#E5E2DA] bg-white hover:bg-[#FAF9F6] text-[#161B1B] rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${loading.session ? 'animate-spin' : ''}`} />
              <span>إعادة التوليد</span>
            </button>

            <button
              type="button"
              onClick={actions.closeSession}
              aria-label="إغلاق النافذة"
              className="p-1.5 rounded-lg text-[#5A6464] hover:text-[#161B1B] hover:bg-[#F3F0E9] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Drawer Tabs */}
        <div className="bg-white border-b border-[#E5E2DA] px-6 py-2.5 shrink-0">
          <div className="inline-flex items-center p-1 bg-[#F3F0E9] rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('tech')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'tech' ? 'bg-white text-[#0A4A4A]' : 'text-[#5A6464] hover:text-[#161B1B]'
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
                  ? 'bg-white text-[#0A4A4A]'
                  : 'text-[#5A6464] hover:text-[#161B1B]'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>التوزيع</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('slides')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'slides'
                  ? 'bg-white text-[#0A4A4A]'
                  : 'text-[#5A6464] hover:text-[#161B1B]'
              }`}
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>الشرائح (٥)</span>
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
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
                    استخدام المحرك المحلي
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void actions.generateSessionPack(selectedSession, true)}
                  className="font-semibold underline cursor-pointer"
                >
                  إعادة المحاولة
                </button>
              </div>
            </div>
          )}

          {loading.session ? (
            <div className="bg-white border border-[#E5E2DA] rounded-2xl p-6 space-y-5 animate-pulse">
              <div className="h-20 bg-[#F3F0E9] rounded-xl" />
              <div className="h-20 bg-[#F3F0E9] rounded-xl" />
              <div className="h-20 bg-[#F3F0E9] rounded-xl" />
            </div>
          ) : detail ? (
            <>
              {activeTab === 'tech' && (
                <section className="bg-white border border-[#E5E2DA] rounded-2xl p-6 space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-[#EFECE4]">
                    <h3 className="text-sm font-bold text-[#161B1B]">البطاقة الفنية للحصة</h3>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0A4A4A] tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {detail.techCard.duration}
                    </span>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <h4 className="text-xs font-semibold text-[#5A6464] mb-2.5">الأهداف التربوية</h4>
                      <ul className="space-y-2 text-sm text-[#161B1B]">
                        {detail.techCard.objectives.map((obj, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                            <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#0A4A4A] shrink-0" />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-5 border-t border-[#EFECE4] grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <h4 className="text-xs font-semibold text-[#5A6464] mb-2.5 flex items-center gap-1.5">
                          <Wrench className="w-3.5 h-3.5" />
                          <span>الأدوات المطلوبة</span>
                        </h4>
                        <ul className="space-y-1.5 text-sm text-[#161B1B]">
                          {detail.techCard.tools.map((tool, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#E4CEA8] shrink-0" />
                              <span>{tool}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h4 className="text-xs font-semibold text-[#5A6464] mb-2.5">القيم الكشفية</h4>
                        <ul className="space-y-1.5 text-sm text-[#161B1B]">
                          {detail.techCard.values.map((val, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#0A4A4A] shrink-0" />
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
                <section className="bg-white border border-[#E5E2DA] rounded-2xl overflow-hidden">
                  <table className="w-full text-right border-collapse">
                    <thead>
                      <tr className="border-b border-[#EFECE4] bg-[#FAF9F6] text-[11px] font-semibold text-[#5A6464]">
                        <th className="py-3 px-4 w-24">التوقيت</th>
                        <th className="py-3 px-4">النشاط الكشفي</th>
                        <th className="py-3 px-4 w-52">دور القائد</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4] text-sm">
                      {detail.timeline.map((row, idx) => (
                        <tr key={idx}>
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-[#0A4A4A] tabular-nums whitespace-nowrap">
                            {row.min}
                          </td>
                          <td className="py-3 px-4 text-[#161B1B] leading-relaxed">
                            {row.activity}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#5A6464] leading-relaxed">
                            {row.role}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              )}

              {activeTab === 'slides' && (
                <section className="bg-white border border-[#E5E2DA] rounded-2xl p-5">
                  <SlideViewer
                    slides={detail.slides}
                    sessionTitle={displayTitle}
                    sessionDetail={detail}
                  />
                </section>
              )}
            </>
          ) : null}
        </div>

        {/* Sticky 1-Line Quick Refine Footer */}
        {detail && (
          <div className="bg-white border-t border-[#E5E2DA] px-6 py-4 shrink-0 space-y-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleRefine();
              }}
              className="flex gap-2.5"
            >
              <input
                type="text"
                value={refineInput}
                onChange={(e) => setRefineInput(e.target.value)}
                disabled={loading.refine}
                placeholder="تعديل سريع للحصة بسطر واحد..."
                className="flex-1 h-10 px-3.5 text-sm bg-[#FAF9F6] border border-[#E5E2DA] rounded-xl text-[#161B1B] placeholder:text-[#8B9494] focus:outline-none focus:border-[#0A4A4A]"
              />
              <button
                type="submit"
                disabled={loading.refine || !refineInput.trim()}
                className="h-10 px-4 bg-[#0A4A4A] hover:bg-[#073838] disabled:opacity-50 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {loading.refine ? (
                  <RotateCcw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>تحديث</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <span className="text-[#5A6464]">اختصارات:</span>
              {REFINE_SHORTCUTS.map((s, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={loading.refine}
                  onClick={() => void handleRefine(s)}
                  className="text-[#0A4A4A] hover:underline disabled:opacity-50 cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
