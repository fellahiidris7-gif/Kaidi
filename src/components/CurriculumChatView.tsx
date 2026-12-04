import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  FileUp,
  Layers,
  Lock,
  MessageSquareText,
  RotateCcw,
  SearchCheck,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { resolveActivePdfReference } from '../core/curriculumIndex';
import { useKashaf } from '../core/store';

export const CurriculumChatView: React.FC = () => {
  const { state, actions } = useKashaf();
  const { leader, config, pdfCurricula, chatHistory, loading, error } = state;

  const activeStage = leader?.stage ?? config.stage;
  const activePdf = resolveActivePdfReference(activeStage, pdfCurricula);
  const messages = chatHistory[activeStage] ?? [];

  const [question, setQuestion] = useState('');
  const [expandedExcerptId, setExpandedExcerptId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading.chat]);

  const quickPrompts = useMemo(() => {
    if (!activePdf) return [];
    const prompts: string[] = [];
    const firstTheme = activePdf.referenceIndex.themes[0];
    const firstSkill = activePdf.referenceIndex.skills[0];
    const firstRule = activePdf.referenceIndex.keyRules[0];

    prompts.push(`لخّص أهم محاور وأهداف المنهاج المرفق لمرحلة ${activeStage}`);
    if (firstTheme) prompts.push(`ما تفاصيل محور ${firstTheme} في المنهاج؟`);
    if (firstSkill) prompts.push(`كيف تُطبَّق مهارة ${firstSkill} وفق المنهاج؟`);
    if (firstRule) prompts.push('ما أبرز الضوابط التربوية المذكورة في الملف؟');
    return prompts.slice(0, 4);
  }, [activePdf, activeStage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || loading.chat) return;
    setQuestion('');
    await actions.sendCurriculumChat(trimmed);
  };

  const handleQuickPrompt = async (promptText: string) => {
    if (loading.chat) return;
    await actions.sendCurriculumChat(promptText);
  };

  const handleRetryGemini = async () => {
    actions.clearError();
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser?.text) {
      await actions.sendCurriculumChat(lastUser.text);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#111816] dark:text-[#F1F5F3]">
            مساعد المنهاج بـ Gemini — مرحلة {activeStage}
          </h1>
          <p className="text-xs text-[#54615D] dark:text-[#93A19D] mt-1.5">
            يحلل المنهاج المرفق عبر Gemini API ثم يجيبك حصراً من صفحاته ومحتواه المعتمد.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activePdf && (
            <button
              type="button"
              disabled={loading.pdf || loading.chat}
              onClick={() => void actions.reanalyzeCurriculumPdf()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] disabled:opacity-50 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              {loading.pdf ? (
                <RotateCcw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[#E4CEA8]" />
              )}
              <span>{loading.pdf ? 'جاري التحليل...' : 'تحليل المنهاج بـ Gemini'}</span>
            </button>
          )}
          {activePdf && (
            <button
              type="button"
              onClick={() => actions.setView('curricula')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0B5252] dark:text-[#E4CEA8] border border-[#DDE2DD] dark:border-white/[0.1] bg-white dark:bg-[#121820] hover:bg-[#EEF1EE] dark:hover:bg-[#18212B] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>إدارة ملف PDF</span>
            </button>
          )}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={actions.clearCurriculumChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#54615D] dark:text-[#93A19D] hover:text-red-600 dark:hover:text-red-400 border border-[#DDE2DD] dark:border-white/[0.1] bg-white dark:bg-[#121820] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>مسح المحادثة</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs text-red-900 dark:text-red-200 flex flex-wrap items-center justify-between gap-3">
          <span>{error}</span>
          <div className="flex items-center gap-3 shrink-0">
            {messages.some((m) => m.role === 'user') && (
              <button
                type="button"
                onClick={() => void handleRetryGemini()}
                className="font-semibold text-[#0B5252] dark:text-[#E4CEA8] underline cursor-pointer"
              >
                إعادة المحاولة عبر Gemini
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

      {!activePdf ? (
        <section className="bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-10 flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EEF1EE] dark:bg-[#127A7A]/20 border border-[#DDE2DD] dark:border-[#169494]/35 text-[#0B5252] dark:text-[#E4CEA8] flex items-center justify-center">
            <FileUp className="w-5 h-5" />
          </div>
          <div className="max-w-md space-y-1.5">
            <h2 className="text-base font-bold text-[#111816] dark:text-[#F1F5F3]">
              لم يُرفع منهاج مرحلة {activeStage} بعد
            </h2>
            <p className="text-xs text-[#54615D] dark:text-[#93A19D] leading-relaxed">
              لضمان إجابات دقيقة مبنية حصراً على مرجعك المعتمد، ارفع ملف PDF الخاص بمرحلة{' '}
              {activeStage} أو الصق نصه من قسم المنهاج أولاً.
            </p>
          </div>
          <button
            type="button"
            onClick={() => actions.setView('curricula')}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <FileUp className="w-4 h-4" />
            <span>الانتقال لرفع المنهاج PDF</span>
          </button>
        </section>
      ) : (
        <div className="space-y-5">
          {/* 3-Node Architectural Grounding Diagram */}
          <section
            aria-label="مخطط ربط المنهاج"
            className="bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
              <div className="md:col-span-3 flex items-start gap-3 p-3 rounded-xl bg-[#F6F7F5] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.06]">
                <FileText className="w-4 h-4 text-[#0B5252] dark:text-[#E4CEA8] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#54615D] dark:text-[#93A19D]">
                    ١. الملف المرفوع
                  </div>
                  <div className="text-xs font-bold text-[#111816] dark:text-[#F1F5F3] truncate">
                    {activePdf.fileName}
                  </div>
                  <div className="text-[11px] text-[#54615D] dark:text-[#93A19D] tabular-nums">
                    {activePdf.pageCount} صفحة · {activePdf.sections?.length ?? 1} قسم نصي
                  </div>
                </div>
              </div>

              <div className="hidden md:flex justify-center text-[#86928E] dark:text-[#5B6965]">
                <ArrowLeft className="w-4 h-4" />
              </div>

              <div className="md:col-span-3 flex items-start gap-3 p-3 rounded-xl bg-[#F6F7F5] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.06]">
                <Layers className="w-4 h-4 text-[#9E6B24] dark:text-[#E4CEA8] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#54615D] dark:text-[#93A19D]">
                    ٢. التحليل بـ Gemini
                  </div>
                  <div className="text-xs font-bold text-[#111816] dark:text-[#F1F5F3] tabular-nums">
                    {activePdf.referenceIndex.themes.length} محاور ·{' '}
                    {activePdf.referenceIndex.skills.length} مهارات
                  </div>
                  <div className="text-[11px] text-[#54615D] dark:text-[#93A19D] tabular-nums">
                    {activePdf.analyzedByAi ? 'محلّل عبر Gemini AI' : 'سيُحلّل تلقائياً بـ Gemini'}
                  </div>
                </div>
              </div>

              <div className="hidden md:flex justify-center text-[#86928E] dark:text-[#5B6965]">
                <ArrowLeft className="w-4 h-4" />
              </div>

              <div className="md:col-span-3 flex items-start gap-3 p-3 rounded-xl bg-[#0B5252]/8 dark:bg-[#127A7A]/15 border border-[#0B5252]/25 dark:border-[#169494]/35">
                <SearchCheck className="w-4 h-4 text-[#0B5252] dark:text-[#E4CEA8] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#0B5252] dark:text-[#E4CEA8]">
                    ٣. التوثيق والإجابة
                  </div>
                  <div className="text-xs font-bold text-[#111816] dark:text-[#F1F5F3]">
                    إجابة مباشرة من Gemini
                  </div>
                  <div className="text-[11px] text-[#54615D] dark:text-[#93A19D]">
                    مقيّدة بمرحلة {activeStage} فقط
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Main Workspace Grid: Conversation (8 cols) + Knowledge Map Sidebar (4 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Primary Conversation Canvas (8 cols) */}
            <section className="lg:col-span-8 bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl flex flex-col min-h-[520px] max-h-[660px] overflow-hidden">
              <div className="px-5 py-3 border-b border-[#DDE2DD] dark:border-white/[0.08] bg-[#EEF1EE]/50 dark:bg-[#18212B]/60 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#111816] dark:text-[#F1F5F3]">
                  <Sparkles className="w-4 h-4 text-[#0B5252] dark:text-[#E4CEA8]" />
                  <span>Gemini AI · حوار مرجعي مع {activePdf.fileName}</span>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#0B5252] dark:text-[#E4CEA8]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>تحليل + إجابة مقيّدة بالملف</span>
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
                {messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-10 space-y-4">
                    <div className="w-11 h-11 rounded-xl bg-[#EEF1EE] dark:bg-[#127A7A]/20 text-[#0B5252] dark:text-[#E4CEA8] flex items-center justify-center">
                      <MessageSquareText className="w-5 h-5" />
                    </div>
                    <div className="space-y-1.5 max-w-md">
                      <h2 className="text-sm font-bold text-[#111816] dark:text-[#F1F5F3]">
                        اسأل عن أي محور أو مهارة أو قاعدة داخل ملف المنهاج
                      </h2>
                      <p className="text-xs text-[#54615D] dark:text-[#93A19D] leading-relaxed">
                        يتم استرجاع الصفحات المطابقة تلقائياً من ملفك وتوثيق رقم الصفحة والمقتطف أسفل كل إجابة.
                      </p>
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    const hasExcerpts = !isUser && msg.grounded && msg.excerpts && msg.excerpts.length > 0;
                    const isExpanded = expandedExcerptId === msg.id;

                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}
                      >
                        <div
                          className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                            isUser
                              ? 'bg-[#0B5252] dark:bg-[#127A7A]/35 border border-[#0B5252] dark:border-[#169494]/45 text-white dark:text-[#F1F5F3]'
                              : msg.grounded === false
                              ? 'bg-[#F3EAD7] dark:bg-[#E4CEA8]/12 border border-[#E4CEA8] dark:border-[#E4CEA8]/30 text-[#6F4A15] dark:text-[#E4CEA8]'
                              : 'bg-[#F6F7F5] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.08] text-[#111816] dark:text-[#F1F5F3]'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.text}</p>

                          {!isUser && msg.grounded && (msg.sources?.length || hasExcerpts) && (
                            <div className="mt-3 pt-2.5 border-t border-[#DDE2DD] dark:border-white/[0.08] space-y-2 text-[11px]">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-[#54615D] dark:text-[#93A19D]">
                                <span className="tabular-nums">
                                  المصدر:{' '}
                                  <strong className="text-[#0B5252] dark:text-[#E4CEA8]">
                                    {(msg.sources && msg.sources.length > 0
                                      ? msg.sources
                                      : msg.excerpts?.map((e) => e.ref) || []
                                    ).join(' · ')}
                                  </strong>
                                </span>

                                {hasExcerpts && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedExcerptId(isExpanded ? null : msg.id)
                                    }
                                    className="inline-flex items-center gap-1 text-[#0B5252] dark:text-[#E4CEA8] hover:underline font-medium cursor-pointer"
                                  >
                                    <span>{isExpanded ? 'إخفاء المقتطف' : 'عرض المقتطف المصدري'}</span>
                                    {isExpanded ? (
                                      <ChevronUp className="w-3 h-3" />
                                    ) : (
                                      <ChevronDown className="w-3 h-3" />
                                    )}
                                  </button>
                                )}
                              </div>

                              {hasExcerpts && isExpanded && (
                                <div className="space-y-1.5 pt-1">
                                  {msg.excerpts!.map((ex, idx) => (
                                    <div
                                      key={idx}
                                      className="p-2.5 rounded-xl bg-white dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.08] text-[#54615D] dark:text-[#CBD5E1] leading-relaxed"
                                    >
                                      <span className="font-semibold text-[#0B5252] dark:text-[#E4CEA8]">
                                        [{ex.ref}]{' '}
                                      </span>
                                      <span>{ex.snippet}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}

                {loading.chat && (
                  <div className="flex justify-end">
                    <div className="rounded-2xl px-4 py-3 bg-[#F6F7F5] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.08] text-xs text-[#54615D] dark:text-[#93A19D] inline-flex items-center gap-2">
                      <RotateCcw className="w-3.5 h-3.5 animate-spin text-[#0B5252] dark:text-[#169494]" />
                      <span>
                        {loading.chatPhase === 'analyzing'
                          ? 'الخطوة ١/٢: جاري تحليل المنهاج عبر Gemini API...'
                          : 'الخطوة ٢/٢: جاري استخراج الإجابة الموثقة من Gemini...'}
                      </span>
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSubmit}
                className="p-4 border-t border-[#DDE2DD] dark:border-white/[0.08] bg-[#EEF1EE]/40 dark:bg-[#0B0F13]/50 flex gap-2.5 shrink-0"
              >
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  disabled={loading.chat}
                  placeholder={`اكتب سؤالك حول محتوى ${activePdf.fileName}...`}
                  className="flex-1 h-11 px-4 text-sm bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.1] rounded-xl text-[#111816] dark:text-[#F1F5F3] placeholder:text-[#86928E] dark:placeholder:text-[#5B6965] focus:outline-none focus:border-[#0B5252] dark:focus:border-[#127A7A]"
                />
                <button
                  type="submit"
                  disabled={loading.chat || !question.trim()}
                  className="h-11 px-4 bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] disabled:opacity-45 text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>إرسال</span>
                </button>
              </form>
            </section>

            {/* Curriculum Knowledge Map & Quick Prompts Sidebar (4 cols) */}
            <aside className="lg:col-span-4 space-y-4">
              <div className="bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#DDE2DD] dark:border-white/[0.08]">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B5252] dark:text-[#E4CEA8]">
                    <Lock className="w-3.5 h-3.5" />
                    <span>مخطط محتوى المنهاج</span>
                  </span>
                  <span className="text-[11px] text-[#54615D] dark:text-[#93A19D] tabular-nums">
                    {activePdf.uploadedAt}
                  </span>
                </div>

                {activePdf.referenceIndex.summaryNote && (
                  <p className="text-xs text-[#111816] dark:text-[#CBD5E1] leading-relaxed">
                    {activePdf.referenceIndex.summaryNote}
                  </p>
                )}

                {activePdf.referenceIndex.themes.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-[11px] font-semibold text-[#54615D] dark:text-[#93A19D]">
                      المحاور المستخرجة
                    </h3>
                    <ul className="space-y-1.5 pr-3 border-r-2 border-[#0B5252]/30 dark:border-[#169494]/40 text-xs text-[#111816] dark:text-[#F1F5F3]">
                      {activePdf.referenceIndex.themes.slice(0, 5).map((theme, idx) => (
                        <li key={idx} className="leading-snug">
                          {theme}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {activePdf.referenceIndex.skills.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#DDE2DD] dark:border-white/[0.08]">
                    <h3 className="text-[11px] font-semibold text-[#54615D] dark:text-[#93A19D]">
                      أبرز المهارات المرجعية
                    </h3>
                    <div className="grid grid-cols-1 gap-1 text-xs text-[#54615D] dark:text-[#CBD5E1]">
                      {activePdf.referenceIndex.skills.slice(0, 5).map((skill, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#9E6B24] dark:bg-[#E4CEA8] shrink-0" />
                          <span className="truncate">{skill}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {quickPrompts.length > 0 && (
                <div className="bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-5 space-y-3">
                  <h3 className="text-xs font-bold text-[#111816] dark:text-[#F1F5F3]">
                    أسئلة فورية من الفهرس
                  </h3>
                  <div className="space-y-2">
                    {quickPrompts.map((p, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={loading.chat}
                        onClick={() => void handleQuickPrompt(p)}
                        className="w-full px-3 py-2.5 text-xs text-[#111816] dark:text-[#CBD5E1] hover:text-[#0B5252] dark:hover:text-white bg-[#F6F7F5] dark:bg-[#18212B] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] border border-[#DDE2DD] dark:border-white/[0.08] rounded-xl transition-colors text-right cursor-pointer disabled:opacity-50"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}
    </div>
  );
};
