import React, { useState } from 'react';
import { Check, Download, RotateCcw } from 'lucide-react';
import { useKashaf } from '../core/store';

export const SettingsView: React.FC = () => {
  const { state, actions } = useKashaf();
  const [name, setName] = useState(state.leader?.name ?? '');
  const [unit, setUnit] = useState(state.leader?.unit ?? '');
  const [email, setEmail] = useState(state.leader?.email ?? '');
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    actions.login({
      name: name.trim() || 'قائد كشفي',
      unit: unit.trim() || 'الوحدة الكشفية الأولى',
      email: email.trim() || 'leader@kashaf.local',
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E5E2DA] rounded-2xl p-6">
        <h2 className="text-lg font-bold text-[#161B1B]">الإعدادات وملف القائد</h2>
        <p className="text-xs text-[#5A6464] mt-1">
          تحديث بيانات الوحدة الكشفية، اختيار محرك التوليد، وتصدير بياناتك المحلية
        </p>
      </div>

      {/* Leader Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-[#E5E2DA] rounded-2xl p-6 md:p-8 space-y-5"
      >
        <h3 className="text-sm font-bold text-[#161B1B] pb-3 border-b border-[#EFECE4]">
          بيانات القائد والوحدة
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="set-name" className="block text-xs font-semibold text-[#161B1B] mb-1.5">
              اسم القائد
            </label>
            <input
              id="set-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#E5E2DA] rounded-xl focus:outline-none focus:border-[#0A4A4A]"
            />
          </div>

          <div>
            <label htmlFor="set-unit" className="block text-xs font-semibold text-[#161B1B] mb-1.5">
              الوحدة / الفوج الكشفي
            </label>
            <input
              id="set-unit"
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#E5E2DA] rounded-xl focus:outline-none focus:border-[#0A4A4A]"
            />
          </div>

          <div>
            <label htmlFor="set-email" className="block text-xs font-semibold text-[#161B1B] mb-1.5">
              البريد الإلكتروني
            </label>
            <input
              id="set-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-[#FAF9F6] border border-[#E5E2DA] rounded-xl focus:outline-none focus:border-[#0A4A4A]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-[#0A4A4A] flex items-center gap-1.5">
            {savedNotice && (
              <>
                <Check className="w-4 h-4" />
                <span>تم تحديث بيانات القائد</span>
              </>
            )}
          </span>
          <button
            type="submit"
            className="px-5 py-2 bg-[#0A4A4A] hover:bg-[#073838] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            حفظ البيانات
          </button>
        </div>
      </form>

      {/* Engine Mode */}
      <section className="bg-white border border-[#E5E2DA] rounded-2xl p-6 md:p-8 space-y-4">
        <h3 className="text-sm font-bold text-[#161B1B] pb-3 border-b border-[#EFECE4]">
          محرك التوليد والربط
        </h3>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#161B1B]">وضع التوليد النشط</p>
            <p className="text-xs text-[#5A6464]">
              يتم الاتصال بـ Gemini عبر الخادم بشكل آمن أو استخدام المحرك المحلي عند العمل دون اتصال.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F3F0E9] rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => actions.updateSettings({ engineMode: 'live' })}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                state.settings.engineMode === 'live'
                  ? 'bg-[#0A4A4A] text-white'
                  : 'text-[#5A6464] hover:text-[#161B1B]'
              }`}
            >
              الذكاء الاصطناعي (Live)
            </button>
            <button
              type="button"
              onClick={() => actions.updateSettings({ engineMode: 'local' })}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                state.settings.engineMode === 'local'
                  ? 'bg-[#0A4A4A] text-white'
                  : 'text-[#5A6464] hover:text-[#161B1B]'
              }`}
            >
              المحرك المحلي (Local)
            </button>
          </div>
        </div>
      </section>

      {/* Export & Reset */}
      <section className="bg-white border border-[#E5E2DA] rounded-2xl p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-[#161B1B]">النسخ الاحتياطي وإعادة الضبط</h3>
          <p className="text-xs text-[#5A6464] mt-1">
            تصدير جميع الخطط والحصص بصيغة JSON أو مسح الذاكرة المحلية بالكامل
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={actions.exportData}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#E5E2DA] bg-white hover:bg-[#FAF9F6] text-xs font-semibold text-[#161B1B] rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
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
                className="px-3 py-2 text-xs text-[#5A6464] hover:text-[#161B1B] cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة ضبط</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
