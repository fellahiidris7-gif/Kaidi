import React, { useState } from 'react';
import { ArrowLeft, Compass, Lock, Moon, Sun } from 'lucide-react';
import { DEFAULT_CURRICULA, SCOUT_STAGES } from '../core/curricula';
import type { ScoutStage, ThemeMode } from '../types';

interface AuthGateProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onLogin: (firstName: string, lastName: string, stage: ScoutStage) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ theme, onToggleTheme, onLogin }) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [stage, setStage] = useState<ScoutStage>('كشاف');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLogin(firstName, lastName, stage);
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F6F7F5] dark:bg-[#0B0F13] text-[#111816] dark:text-[#F1F5F3] flex flex-col justify-between px-4 sm:px-8 py-6 transition-colors duration-200"
    >
      {/* Top Bar */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-base font-bold text-[#0B5252] dark:text-[#F1F5F3] whitespace-nowrap">
          <Compass className="w-5 h-5 text-[#0B5252] dark:text-[#E4CEA8]" />
          <span>كشّاف AI</span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-[#DDE2DD] dark:border-white/[0.1] bg-white dark:bg-[#121820] text-[#111816] dark:text-[#F1F5F3] hover:bg-[#EEF1EE] dark:hover:bg-[#18212B] transition-colors cursor-pointer whitespace-nowrap"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-[#E4CEA8]" />
              <span>الوضع الفاتح</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-[#0B5252]" />
              <span>الوضع الداكن</span>
            </>
          )}
        </button>
      </header>

      {/* Split Editorial Studio Gate */}
      <main className="max-w-5xl w-full mx-auto my-auto py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Right Column: Leader & Stage Entry Form */}
          <section className="lg:col-span-7 bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#0B5252] dark:text-[#E4CEA8]">
                  بوابة القائد الكشفي
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#111816] dark:text-[#F1F5F3] mt-1.5 leading-snug">
                  مساحة عمل ذكية لبناء البرنامج السنوي والحصص
                </h1>
                <p className="text-xs sm:text-sm text-[#54615D] dark:text-[#93A19D] mt-2 leading-relaxed">
                  أدخل اسمك ولقبك واختر مرحلتك الكشفية لتخصيص المناهج والأهداف والعروض التقديمية لهذه المرحلة وحدها.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="leader-first-name"
                      className="block text-xs font-semibold text-[#111816] dark:text-[#CBD5E1] mb-1.5"
                    >
                      الاسم
                    </label>
                    <input
                      id="leader-first-name"
                      type="text"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="مثال: طارق"
                      className="w-full h-11 px-3.5 text-sm bg-[#F6F7F5] dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.1] rounded-xl text-[#111816] dark:text-[#F1F5F3] placeholder:text-[#86928E] dark:placeholder:text-[#5B6965] focus:outline-none focus:border-[#0B5252] dark:focus:border-[#127A7A]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="leader-last-name"
                      className="block text-xs font-semibold text-[#111816] dark:text-[#CBD5E1] mb-1.5"
                    >
                      اللقب
                    </label>
                    <input
                      id="leader-last-name"
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="مثال: المنصور"
                      className="w-full h-11 px-3.5 text-sm bg-[#F6F7F5] dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.1] rounded-xl text-[#111816] dark:text-[#F1F5F3] placeholder:text-[#86928E] dark:placeholder:text-[#5B6965] focus:outline-none focus:border-[#0B5252] dark:focus:border-[#127A7A]"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-[#111816] dark:text-[#CBD5E1] mb-2">
                    المرحلة الكشفية
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {SCOUT_STAGES.map((item) => {
                      const selected = stage === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setStage(item)}
                          className={`px-3 py-3 rounded-xl border text-right transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#0B5252] dark:bg-[#127A7A]/25 border-[#0B5252] dark:border-[#169494] text-white dark:text-[#F1F5F3]'
                              : 'bg-[#F6F7F5] dark:bg-[#0B0F13]/70 border-[#DDE2DD] dark:border-white/[0.08] text-[#111816] dark:text-[#93A19D] hover:bg-[#EEF1EE] dark:hover:bg-[#18212B]'
                          }`}
                        >
                          <div className="text-sm font-bold">{item}</div>
                          <div
                            className={`text-[11px] mt-0.5 tabular-nums ${
                              selected
                                ? 'text-white/80 dark:text-[#E4CEA8]'
                                : 'text-[#54615D] dark:text-[#6B7A76]'
                            }`}
                          >
                            {DEFAULT_CURRICULA[item].ageRange}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>الدخول إلى مساحة مرحلة {stage}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              </form>
            </div>

            <div className="mt-6 pt-4 border-t border-[#DDE2DD] dark:border-white/[0.08] flex items-center gap-2 text-xs text-[#54615D] dark:text-[#93A19D]">
              <Lock className="w-3.5 h-3.5 text-[#9E6B24] dark:text-[#E4CEA8] shrink-0" />
              <span>
                يُعزل البرنامج والمنهاج لمرحلة ({stage}) فقط، مع إمكانية التبديل لاحقاً من الإعدادات.
              </span>
            </div>
          </section>

          {/* Left Column: Architectural Workflow Preview */}
          <aside className="lg:col-span-5 bg-[#0B5252] dark:bg-[#121820] border border-[#0B5252] dark:border-white/[0.09] text-white dark:text-[#F1F5F3] rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="text-xs font-medium text-[#E4CEA8]">منهجية العمل</span>
                <h2 className="text-lg font-bold leading-snug">
                  من الجدول السنوي إلى عرض الحصة الجاهز
                </h2>
              </div>

              <svg
                viewBox="0 0 64 64"
                className="w-12 h-12 shrink-0 text-[#E4CEA8]"
                aria-hidden="true"
              >
                <circle
                  cx="32"
                  cy="32"
                  r="27"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.3"
                  strokeWidth="1.5"
                />
                <polygon points="32,10 38,30 32,35 26,30" fill="currentColor" />
                <polygon
                  points="32,54 38,34 32,29 26,34"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>
            </div>

            <div className="my-6 space-y-5">
              <div className="pt-4 border-t border-white/15 dark:border-white/[0.08]">
                <div className="text-xs font-mono text-[#E4CEA8] tabular-nums">٠١</div>
                <div className="text-sm font-bold mt-1">جدول وتقويم سنوي مرن</div>
                <p className="text-xs text-white/75 dark:text-[#93A19D] mt-1 leading-relaxed">
                  حرّر الحصص يدوياً أو استوردها من PDF وصورة، واستفد من الإكمال والاقتراحات الذكية دون مسح نصك.
                </p>
              </div>

              <div className="pt-4 border-t border-white/15 dark:border-white/[0.08]">
                <div className="text-xs font-mono text-[#E4CEA8] tabular-nums">٠٢</div>
                <div className="text-sm font-bold mt-1">فهرسة منهاج المرحلة ومساعده</div>
                <p className="text-xs text-white/75 dark:text-[#93A19D] mt-1 leading-relaxed">
                  ارفع منهاج PDF لمرحلتك مرة واحدة، واسأل المساعد فيجيب حصراً من صفحات المرجع.
                </p>
              </div>

              <div className="pt-4 border-t border-white/15 dark:border-white/[0.08]">
                <div className="text-xs font-mono text-[#E4CEA8] tabular-nums">٠٣</div>
                <div className="text-sm font-bold mt-1">حقيبة الحصة وعرض PowerPoint</div>
                <p className="text-xs text-white/75 dark:text-[#93A19D] mt-1 leading-relaxed">
                  بطاقة فنية وتوزيع 90 دقيقة و5 شرائح متكاملة مع تصدير فوري بصيغة .pptx.
                </p>
              </div>
            </div>

            <div className="text-[11px] text-white/70 dark:text-[#93A19D] flex items-center justify-between pt-4 border-t border-white/15 dark:border-white/[0.08]">
              <span>حفظ تلقائي محلي</span>
              <span aria-hidden="true">·</span>
              <span>يدعم الوضعين الفاتح والداكن</span>
            </div>
          </aside>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-center text-[11px] text-[#54615D] dark:text-[#6B7A76]">
        مساعد القائد الكشفي · مساحة عمل عربية متكاملة
      </footer>
    </div>
  );
};
