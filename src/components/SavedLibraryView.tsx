import React from 'react';
import { Trash2 } from 'lucide-react';
import { useKashaf } from '../core/store';

export const SavedLibraryView: React.FC = () => {
  const { state, actions } = useKashaf();

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-[#E5E2DA]">
        <h1 className="text-2xl font-bold text-[#161B1B]">مكتبة الحصص المحفوظة</h1>
        <p className="text-xs text-[#5A6464] mt-1">
          حصص جاهزة يمكنك فتحها مباشرة وتعديلها حسب حاجة وحدتك
        </p>
      </div>

      <section className="bg-white border border-[#E5E2DA] rounded-2xl overflow-hidden">
        {state.savedActivities.length === 0 ? (
          <div className="p-12 text-center text-xs text-[#5A6464]">
            لا توجد حصص محفوظة بعد. افتح أي حصة من البرنامج السنوي واضغط "حفظ بالمكتبة".
          </div>
        ) : (
          <div className="divide-y divide-[#EFECE4]">
            {state.savedActivities.map((activity) => (
              <div
                key={activity.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F6]/70 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-[#5A6464]">
                    <span>مرحلة {activity.stage}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activity.coreSkill}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{activity.savedAt}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#161B1B]">{activity.title}</h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => actions.loadSavedActivity(activity)}
                    className="px-3.5 py-2 bg-[#0A4A4A] hover:bg-[#073838] text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                  >
                    فتح الحصة
                  </button>
                  <button
                    type="button"
                    onClick={() => actions.deleteSavedActivity(activity.id)}
                    aria-label="حذف النشاط"
                    className="p-2 border border-[#E5E2DA] hover:border-red-200 hover:text-red-700 text-[#5A6464] rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
