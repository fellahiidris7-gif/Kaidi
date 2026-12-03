import React, { useState } from 'react';
import {
  BookOpen,
  Calendar,
  Compass,
  FolderOpen,
  LogOut,
  Menu,
  PanelRightClose,
  PanelRightOpen,
  Settings,
  X,
} from 'lucide-react';
import { KashafProvider, useKashaf } from './core/store';
import { AuthGate } from './components/AuthGate';
import { AnnualPlanView } from './components/AnnualPlanView';
import { CurriculaView } from './components/CurriculaView';
import { SavedLibraryView } from './components/SavedLibraryView';
import { SettingsView } from './components/SettingsView';
import { SessionDrawer } from './components/SessionDrawer';
import type { AppView } from './types';

const NAV_ITEMS: {
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'annual', label: 'البرنامج السنوي', icon: Calendar },
  { id: 'curricula', label: 'المناهج', icon: BookOpen },
  { id: 'library', label: 'المكتبة', icon: FolderOpen },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

const WorkspaceShell: React.FC = () => {
  const { state, actions } = useKashaf();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!state.leader) {
    return <AuthGate onLogin={actions.login} />;
  }

  const { leader, activeView, config } = state;

  return (
    <div dir="rtl" className="min-h-screen bg-[#FAF9F6] text-[#161B1B] flex flex-col">
      {/* Top Bar: Minimal 3-Zone Header */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur border-b border-[#E5E2DA] px-4 md:px-6 h-14 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-1.5 rounded-lg text-[#161B1B] hover:bg-[#EFECE4] cursor-pointer"
            aria-label="القائمة"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => actions.setView('annual')}
            className="text-base font-bold text-[#0A4A4A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            كشّاف AI
          </button>
        </div>

        <div className="hidden md:flex items-center gap-3 text-xs text-[#5A6464]">
          <span className="truncate max-w-[200px]">{leader.unit}</span>
          <span aria-hidden="true">·</span>
          <span>مرحلة {config.stage}</span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {activeView === 'annual' ? (
            <button
              type="button"
              onClick={actions.addRow}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0A4A4A] hover:bg-[#073838] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              + حصة جديدة
            </button>
          ) : (
            <button
              type="button"
              onClick={() => actions.setView('annual')}
              className="px-4 py-1.5 text-xs font-semibold text-white bg-[#0A4A4A] hover:bg-[#073838] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              البرنامج السنوي
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 flex relative">
        {/* Slim Collapsible Sidebar (4 Icons Max) */}
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-y-0 right-0 z-40 pt-16 flex' : 'hidden'
          } lg:static lg:flex lg:pt-0 shrink-0 bg-[#F4F1EA] border-l border-[#E5E2DA] flex-col justify-between transition-all duration-200 ${
            sidebarCollapsed ? 'lg:w-16 p-2.5' : 'w-56 p-3.5'
          }`}
        >
          <div className="space-y-4">
            {/* Collapse Toggle + Leader Compact Row */}
            <div
              className={`flex items-center ${
                sidebarCollapsed ? 'justify-center' : 'justify-between px-1.5'
              } pb-3 border-b border-[#E5E2DA]`}
            >
              {!sidebarCollapsed && (
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-[#0A4A4A] text-[#E4CEA8] flex items-center justify-center shrink-0">
                    <Compass className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-bold text-[#161B1B] truncate">{leader.name}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setSidebarCollapsed((prev) => !prev)}
                aria-label={sidebarCollapsed ? 'توسيع القائمة' : 'طي القائمة'}
                className="hidden lg:inline-flex p-1.5 rounded-lg text-[#5A6464] hover:text-[#161B1B] hover:bg-white/70 cursor-pointer"
              >
                {sidebarCollapsed ? (
                  <PanelRightOpen className="w-4 h-4" />
                ) : (
                  <PanelRightClose className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* 4 Clean Nav Items */}
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={sidebarCollapsed ? item.label : undefined}
                    onClick={() => {
                      actions.setView(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center ${
                      sidebarCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
                    } py-2.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-white text-[#0A4A4A] border border-[#E5E2DA]'
                        : 'text-[#5A6464] hover:text-[#161B1B] hover:bg-white/60'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-3 border-t border-[#E5E2DA]">
            <button
              type="button"
              onClick={actions.logout}
              title={sidebarCollapsed ? 'تسجيل الخروج' : undefined}
              className={`w-full flex items-center ${
                sidebarCollapsed ? 'justify-center px-0' : 'gap-2.5 px-3'
              } py-2 text-xs font-medium text-[#5A6464] hover:text-[#161B1B] hover:bg-white/70 rounded-xl transition-colors cursor-pointer whitespace-nowrap`}
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!sidebarCollapsed && <span>خروج</span>}
            </button>
          </div>
        </aside>

        {/* Mobile Backdrop */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-30 bg-black/25 lg:hidden"
          />
        )}

        {/* Spacious Off-White Main Canvas */}
        <main className="flex-1 min-w-0 px-4 md:px-10 py-6 md:py-8">
          <div className="max-w-5xl mx-auto">
            {activeView === 'annual' && <AnnualPlanView />}
            {activeView === 'curricula' && <CurriculaView />}
            {activeView === 'library' && <SavedLibraryView />}
            {activeView === 'settings' && <SettingsView />}
          </div>
        </main>
      </div>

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
