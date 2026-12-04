import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  Lock,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { DEFAULT_CURRICULA, SCOUT_STAGES } from '../core/curricula';
import { useKashaf } from '../core/store';
import type { ScoutStage } from '../types';

export const SettingsView: React.FC = () => {
  const { state, actions } = useKashaf();
  const activeStage = state.leader?.stage ?? state.config.stage;

  const [firstName, setFirstName] = useState(state.leader?.firstName ?? '');
  const [lastName, setLastName] = useState(state.leader?.lastName ?? '');
  const [unit, setUnit] = useState(state.leader?.unit ?? '');
  const [savedNotice, setSavedNotice] = useState(false);

  const [pendingStage, setPendingStage] = useState<ScoutStage | null>(null);
  const [stageSwitchedNotice, setStageSwitchedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setFirstName(state.leader?.firstName ?? '');
    setLastName(state.leader?.lastName ?? '');
    setUnit(state.leader?.unit ?? '');
  }, [state.leader?.firstName, state.leader?.lastName, state.leader?.unit]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    actions.updateLeaderProfile(firstName, lastName, unit);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleConfirmStageSwitch = () => {
    if (!pendingStage || pendingStage === activeStage) {
      setPendingStage(null);
      return;
    }
    actions.switchStage(pendingStage);
    if (unit === `وحدة ${activeStage}`) {
      setUnit(`وحدة ${pendingStage}`);
    }
    setPendingStage(null);
    setStageSwitchedNotice(true);
    setTimeout(() => setStageSwitchedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-4 border-b border-[#DDE2DD] dark:border-white/[0.08]">
        <h1 className="text-2xl font-bold text-[#111816] dark:text-[#F1F5F3]">
          الإعدادات وملف القائد
        </h1>
        <p className="text-xs text-[#54615D] dark:text-[#93A19D] mt-1.5">
          تخصيص المظهر (الفاتح / الداكن)، بيانات القائد، إدارة المرحلة المغلقة، وضع التوليد، والنسخ الاحتياطي
        </p>
      </div>

      {/* 2-Column Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Left Column (7 cols): Leader Profile + Stage Lock */}
        <div className="lg:col-span-7 space-y-6">
          {/* Leader Profile */}
          <form
            onSubmit={handleSaveProfile}
            className="bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-6 space-y-5"
          >
            <h2 className="text-base font-bold text-[#111816] dark:text-[#F1F5F3] pb-3 border-b border-[#DDE2DD] dark:border-white/[0.08]">
              بيانات القائد والوحدة
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="set-first-name"
                  className="block text-xs font-semibold text-[#111816] dark:text-[#CBD5E1] mb-1.5"
                >
                  الاسم
                </label>
                <input
                  id="set-first-name"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-[#F6F7F5] dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.1] rounded-xl text-[#111816] dark:text-[#F1F5F3] focus:outline-none focus:border-[#0B5252] dark:focus:border-[#127A7A]"
                />
              </div>

              <div>
                <label
                  htmlFor="set-last-name"
                  className="block text-xs font-semibold text-[#111816] dark:text-[#CBD5E1] mb-1.5"
                >
                  اللقب
                </label>
                <input
                  id="set-last-name"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-[#F6F7F5] dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.1] rounded-xl text-[#111816] dark:text-[#F1F5F3] focus:outline-none focus:border-[#0B5252] dark:focus:border-[#127A7A]"
                />
              </div>

              <div>
                <label
                  htmlFor="set-unit"
                  className="block text-xs font-semibold text-[#111816] dark:text-[#CBD5E1] mb-1.5"
                >
                  الوحدة / الفوج الكشفي
                </label>
                <input
                  id="set-unit"
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-[#F6F7F5] dark:bg-[#0B0F13] border border-[#DDE2DD] dark:border-white/[0.1] rounded-xl text-[#111816] dark:text-[#F1F5F3] focus:outline-none focus:border-[#0B5252] dark:focus:border-[#127A7A]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-[#0B5252] dark:text-[#E4CEA8] flex items-center gap-1.5">
                {savedNotice && (
                  <>
                    <Check className="w-4 h-4" />
                    <span>تم تحديث بيانات القائد</span>
                  </>
                )}
              </span>
              <button
                type="submit"
                className="px-5 py-2 bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                حفظ البيانات
              </button>
            </div>
          </form>

          {/* Explicit Stage Lock & Switcher with Warning */}
          <section className="bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#DDE2DD] dark:border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#9E6B24] dark:text-[#E4CEA8]" />
                <h2 className="text-base font-bold text-[#111816] dark:text-[#F1F5F3]">
                  المرحلة الكشفية النشطة: {activeStage}
                </h2>
              </div>
              {stageSwitchedNotice && (
                <span className="text-xs text-[#0B5252] dark:text-[#E4CEA8] inline-flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>تم التبديل إلى مرحلة {activeStage}</span>
                </span>
              )}
            </div>

            <p className="text-xs text-[#54615D] dark:text-[#93A19D] leading-relaxed">
              المساحة مقفلة حالياً على مرحلة ({activeStage}) لعزل المناهج ومساعد المنهاج عن بقية
              المراحل. اختر مرحلة أخرى أدناه عند الرغبة في التحويل.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {SCOUT_STAGES.map((stage) => {
                const isCurrent = stage === activeStage;
                const isPending = stage === pendingStage;
                return (
                  <button
                    key={stage}
                    type="button"
                    disabled={isCurrent}
                    onClick={() => setPendingStage(stage)}
                    className={`px-3.5 py-2.5 rounded-xl border text-right transition-colors ${
                      isCurrent
                        ? 'bg-[#0B5252]/10 dark:bg-[#127A7A]/25 border-[#0B5252] dark:border-[#169494] text-[#0B5252] dark:text-[#F1F5F3] cursor-default'
                        : isPending
                        ? 'bg-[#F3EAD7] dark:bg-[#E4CEA8]/15 border-[#9E6B24] dark:border-[#E4CEA8] text-[#9E6B24] dark:text-[#E4CEA8] cursor-pointer'
                        : 'bg-[#F6F7F5] dark:bg-[#18212B] border-[#DDE2DD] dark:border-white/[0.08] text-[#54615D] dark:text-[#93A19D] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] hover:text-[#111816] dark:hover:text-white cursor-pointer'
                    }`}
                  >
                    <div className="text-xs font-bold flex items-center justify-between">
                      <span>{stage}</span>
                      {isCurrent && (
                        <Check className="w-3.5 h-3.5 text-[#0B5252] dark:text-[#E4CEA8]" />
                      )}
                    </div>
                    <div className="text-[11px] text-[#54615D] dark:text-[#93A19D] mt-0.5 tabular-nums">
                      {DEFAULT_CURRICULA[stage].ageRange}
                    </div>
                  </button>
                );
              })}
            </div>

            {pendingStage && pendingStage !== activeStage && (
              <div className="p-4 rounded-xl bg-[#F3EAD7]/70 dark:bg-[#E4CEA8]/10 border border-[#9E6B24]/35 dark:border-[#E4CEA8]/35 space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-[#111816] dark:text-[#F1F5F3]">
                  <AlertTriangle className="w-4 h-4 text-[#9E6B24] dark:text-[#E4CEA8] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    تنبيه: الانتقال من مرحلة <strong>{activeStage}</strong> إلى{' '}
                    <strong>{pendingStage}</strong> سيبدّل مرجع المنهاج ومساعد المنهاج ويغلق أي
                    جلسة عرض مفتوحة حالياً.
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleConfirmStageSwitch}
                    className="px-4 py-1.5 bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] text-white text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    تأكيد التحويل إلى {pendingStage}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingStage(null)}
                    className="px-3 py-1.5 text-xs text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-white cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right Column (5 cols): Theme Switcher + Engine Mode + Backup & Reset */}
        <div className="lg:col-span-5 space-y-6">
          {/* Theme Mode Selector */}
          <section className="bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-6 space-y-4">
            <div className="pb-3 border-b border-[#DDE2DD] dark:border-white/[0.08]">
              <h2 className="text-base font-bold text-[#111816] dark:text-[#F1F5F3]">
                المظهر والواجهة
              </h2>
              <p className="text-xs text-[#54615D] dark:text-[#93A19D] mt-0.5">
                التبديل الفوري بين الوضع الفاتح والوضع الداكن
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => actions.updateSettings({ theme: 'light' })}
                className={`p-3.5 rounded-xl border text-right transition-colors cursor-pointer space-y-2 ${
                  state.settings.theme === 'light'
                    ? 'bg-[#0B5252]/10 border-[#0B5252] text-[#0B5252]'
                    : 'bg-[#F6F7F5] dark:bg-[#18212B] border-[#DDE2DD] dark:border-white/[0.08] text-[#54615D] dark:text-[#93A19D] hover:border-[#0B5252]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Sun className="w-4 h-4 text-[#9E6B24]" />
                  {state.settings.theme === 'light' && <Check className="w-3.5 h-3.5" />}
                </div>
                <div className="text-xs font-bold text-[#111816] dark:text-[#F1F5F3]">
                  الوضع الفاتح
                </div>
                <div className="text-[11px] text-[#54615D] dark:text-[#93A19D]">
                  خلفية ورقية مريحة للنهار
                </div>
              </button>

              <button
                type="button"
                onClick={() => actions.updateSettings({ theme: 'dark' })}
                className={`p-3.5 rounded-xl border text-right transition-colors cursor-pointer space-y-2 ${
                  state.settings.theme === 'dark'
                    ? 'bg-[#127A7A]/20 border-[#169494] text-[#F1F5F3]'
                    : 'bg-[#F6F7F5] dark:bg-[#18212B] border-[#DDE2DD] dark:border-white/[0.08] text-[#54615D] dark:text-[#93A19D] hover:border-[#127A7A]/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Moon className="w-4 h-4 text-[#E4CEA8]" />
                  {state.settings.theme === 'dark' && (
                    <Check className="w-3.5 h-3.5 text-[#E4CEA8]" />
                  )}
                </div>
                <div className="text-xs font-bold text-[#111816] dark:text-[#F1F5F3]">
                  الوضع الداكن
                </div>
                <div className="text-[11px] text-[#54615D] dark:text-[#93A19D]">
                  تباين ليلي هادئ للتركيز
                </div>
              </button>
            </div>
          </section>

          {/* Engine Mode */}
          <section className="bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#111816] dark:text-[#F1F5F3] pb-3 border-b border-[#DDE2DD] dark:border-white/[0.08]">
              محرك التوليد والربط
            </h2>

            <p className="text-xs text-[#54615D] dark:text-[#93A19D] leading-relaxed">
              اتصال مباشر بالذكاء الاصطناعي عبر الخادم أو استخدام المحرك المحلي بدون إنترنت.
            </p>

            <div className="grid grid-cols-2 gap-1 p-1 bg-[#EEF1EE] dark:bg-[#18212B] border border-[#DDE2DD] dark:border-white/[0.08] rounded-xl">
              <button
                type="button"
                onClick={() => actions.updateSettings({ engineMode: 'live' })}
                className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  state.settings.engineMode === 'live'
                    ? 'bg-[#0B5252] dark:bg-[#127A7A] text-white'
                    : 'text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-white'
                }`}
              >
                الذكاء الاصطناعي
              </button>
              <button
                type="button"
                onClick={() => actions.updateSettings({ engineMode: 'local' })}
                className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  state.settings.engineMode === 'local'
                    ? 'bg-[#0B5252] dark:bg-[#127A7A] text-white'
                    : 'text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-white'
                }`}
              >
                المحرك المحلي
              </button>
            </div>
          </section>

          {/* Export & Reset */}
          <section className="bg-white dark:bg-[#121820] border border-[#DDE2DD] dark:border-white/[0.09] rounded-2xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#111816] dark:text-[#F1F5F3]">
                النسخ الاحتياطي وإعادة الضبط
              </h2>
              <p className="text-xs text-[#54615D] dark:text-[#93A19D] mt-1 leading-relaxed">
                تصدير جميع الخطط والمراجع بصيغة JSON أو مسح الذاكرة المحلية بالكامل
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={actions.exportData}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#DDE2DD] dark:border-white/[0.1] bg-[#F6F7F5] dark:bg-[#18212B] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] text-xs font-semibold text-[#111816] dark:text-[#F1F5F3] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#9E6B24] dark:text-[#E4CEA8]" />
                <span>تصدير JSON</span>
              </button>

              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={actions.resetWorkspace}
                    className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    تأكيد المسح
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 text-xs text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-white cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border border-red-300 dark:border-red-500/30 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/15 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>إعادة ضبط</span>
                </button>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
