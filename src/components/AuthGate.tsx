import React, { useState } from 'react';
import { Compass, ArrowLeft } from 'lucide-react';
import type { LeaderProfile } from '../types';

interface AuthGateProps {
  onLogin: (profile: LeaderProfile) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onLogin }) => {
  const [identifier, setIdentifier] = useState('');
  const [unit, setUnit] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = identifier.trim();
    const isEmail = trimmed.includes('@');
    const derivedName = trimmed
      ? isEmail
        ? trimmed.split('@')[0]
        : trimmed
      : 'قائد كشفي';

    onLogin({
      name: derivedName,
      unit: unit.trim() || 'الوحدة الكشفية الأولى',
      email: isEmail ? trimmed : `${derivedName.replace(/\s+/g, '.')}@kashaf.local`,
    });
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col justify-center items-center px-6 py-12">
      <div className="w-full max-w-md bg-white border border-[#E5E2DA] rounded-2xl p-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-[#0A4A4A] text-[#E4CEA8] flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#161B1B] leading-tight">كشّاف AI</h1>
            <p className="text-xs text-[#5A6464]">مساعد القائد الكشفي لتخطيط البرامج والحصص</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="leader-id" className="block text-sm font-medium text-[#161B1B] mb-1.5">
              اسم القائد أو البريد الإلكتروني
            </label>
            <input
              id="leader-id"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="مثال: طارق المنصور أو leader@scout.org"
              className="w-full h-11 px-3.5 text-sm bg-[#FAF9F6] border border-[#E5E2DA] rounded-xl text-[#161B1B] placeholder:text-[#8B9494] focus:outline-none focus:border-[#0A4A4A] transition-colors"
            />
          </div>

          <div>
            <label htmlFor="leader-unit" className="block text-sm font-medium text-[#161B1B] mb-1.5">
              اسم الوحدة أو الفوج الكشفي
            </label>
            <input
              id="leader-unit"
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="مثال: فوج النصر الكشفي"
              className="w-full h-11 px-3.5 text-sm bg-[#FAF9F6] border border-[#E5E2DA] rounded-xl text-[#161B1B] placeholder:text-[#8B9494] focus:outline-none focus:border-[#0A4A4A] transition-colors"
            />
          </div>

          <div>
            <label htmlFor="leader-pass" className="block text-sm font-medium text-[#161B1B] mb-1.5">
              كلمة المرور
            </label>
            <input
              id="leader-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-11 px-3.5 text-sm bg-[#FAF9F6] border border-[#E5E2DA] rounded-xl text-[#161B1B] placeholder:text-[#8B9494] focus:outline-none focus:border-[#0A4A4A] transition-colors"
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 bg-[#0A4A4A] hover:bg-[#073838] text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>دخول إلى مساحة القائد</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#EFECE4] text-xs text-[#5A6464] flex items-center justify-between">
          <span>حفظ تلقائي على الجهاز</span>
          <span aria-hidden="true">·</span>
          <span>برامج معتمدة للمراحل الأربع</span>
        </div>
      </div>
    </div>
  );
};
