import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  Compass,
  Lock,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { KashafProvider, useKashaf } from './core/store';
import { AuthGate } from './components/AuthGate';
import { AnnualPlanView } from './components/AnnualPlanView';
import { CurriculaView } from './components/CurriculaView';
import { CurriculumChatView } from './components/CurriculumChatView';
import { SettingsView } from './components/SettingsView';
import { SessionDrawer } from './components/SessionDrawer';
import type { AppView } from './types';

const NAV_ITEMS: {
  id: AppView;
  stepNum: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'annual', stepNum: '١', label: 'البرنامج السنوي', icon: Calendar },
  { id: 'curricula', stepNum: '٢', label: 'المنهاج PDF', icon: BookOpen },
  { id: 'chat', stepNum: '٣', label: 'مساعد المنهاج', icon: MessageSquareText },
  { id: 'settings', stepNum: '٤', label: 'الإعدادات', icon: Settings },
];

const WorkspaceShell: React.FC = () => {
  const { state, actions } = useKashaf();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!state.leader) {
    return (
      <AuthGate
        theme={state.settings.theme}
        onToggleTheme={actions.toggleTheme}
        onLogin={actions.login}
      />
    );
  }

  const { leader, activeView, config, planItems, settings } = state;
  const activeStage = leader.stage ?? config.stage;
  const completedCount = planItems.filter((item) => item.completed).length;

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F6F7F5] dark:bg-[#0B0F13] text-[#111816] dark:text-[#F1F5F3] flex flex-col transition-colors duration-200"
    >
      {/* Top Navigation Bar: Strict 3-Zone Horizontal Command Header */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#121820]/90 backdrop-blur-xl border-b border-[#DDE2DD] dark:border-white/[0.08]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden p-1.5 rounded-lg text-[#54615D] dark:text-[#93A19D] hover:bg-[#EEF1EE] dark:hover:bg-[#18212B] cursor-pointer"
              aria-label="فتح القائمة"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => actions.setView('annual')}
              className="inline-flex items-center gap-2 text-base font-bold text-[#0B5252] dark:text-[#F1F5F3] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-4 h-4 text-[#0B5252] dark:text-[#E4CEA8]" />
              <span>كشّاف AI</span>
            </button>
          </div>

          {/* Zone 2: Horizontal 4-Step Sequential Nav Links */}
          <nav className="hidden md:flex items-center gap-6 h-full" aria-label="التنقل الرئيسي">
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => actions.setView(item.id)}
                  className={`h-full inline-flex items-center gap-1.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-[#0B5252] dark:border-[#E4CEA8] text-[#0B5252] dark:text-[#F1F5F3]'
                      : 'border-transparent text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-[#F1F5F3]'
                  }`}
                >
                  <span className="font-mono text-[11px] text-[#9E6B24] dark:text-[#E4CEA8] tabular-nums">
                    {item.stepNum}.
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme Toggle + Single Contextual CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={actions.toggleTheme}
              aria-label={
                settings.theme === 'dark' ? 'التبديل للوضع الفاتح' : 'التبديل للوضع الداكن'
              }
              title={settings.theme === 'dark' ? 'الوضع الفاتح' : 'الوضع الداكن'}
              className="p-2 rounded-lg border border-[#DDE2DD] dark:border-white/[0.1] bg-[#F6F7F5] dark:bg-[#18212B] text-[#111816] dark:text-[#E4CEA8] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
            >
              {settings.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4 text-[#0B5252]" />
              )}
            </button>

            {activeView === 'annual' ? (
              <button
                type="button"
                onClick={actions.addRow}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                + حصة جديدة
              </button>
            ) : (
              <button
                type="button"
                onClick={() => actions.setView('annual')}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                البرنامج السنوي
              </button>
            )}
          </div>
        </div>

        {/* Mobile Dropdown Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#DDE2DD] dark:border-white/[0.08] bg-white dark:bg-[#121820] px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    actions.setView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    active
                      ? 'bg-[#0B5252] dark:bg-[#127A7A]/25 text-white dark:text-[#F1F5F3]'
                      : 'text-[#54615D] dark:text-[#93A19D] hover:bg-[#EEF1EE] dark:hover:bg-[#18212B]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>
                    {item.stepNum}. {item.label}
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                actions.logout();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-[#54615D] dark:text-[#93A19D] hover:bg-[#EEF1EE] dark:hover:bg-[#18212B] cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        )}
      </header>

      {/* Clean Context Ribbon (Zero Pills, Unboxed Metadata) */}
      <div className="border-b border-[#DDE2DD] dark:border-white/[0.07] bg-[#EEF1EE]/60 dark:bg-[#121820]/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs text-[#54615D] dark:text-[#93A19D]">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 font-semibold text-[#0B5252] dark:text-[#E4CEA8]">
              <Lock className="w-3 h-3" />
              <span>مرحلة {activeStage}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[180px]">{leader.unit}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate max-w-[160px]">القائد {leader.name}</span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="tabular-nums">
              المنجز: <strong className="text-[#111816] dark:text-[#F1F5F3]">{completedCount}</strong> /{' '}
              {planItems.length}
            </span>
            <button
              type="button"
              onClick={actions.logout}
              className="hidden sm:inline-flex items-center gap-1 text-[#54615D] dark:text-[#93A19D] hover:text-[#111816] dark:hover:text-[#F1F5F3] transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>خروج</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 md:py-8">
        {activeView === 'annual' && <AnnualPlanView />}
        {activeView === 'curricula' && <CurriculaView />}
        {activeView === 'chat' && <CurriculumChatView />}
        {activeView === 'settings' && <SettingsView />}
      </main>

      {/* Focused Session Pack Slide-Over Drawer */}
      <SessionDrawer />
    </div>
  );
};

export default function App() {
  return (
    <KashafProvider>
      <WorkspaceShell />
    </KashafProvider>
  );
}
