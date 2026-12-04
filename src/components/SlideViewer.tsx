import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Maximize2,
  MessageSquare,
  Minimize2,
} from 'lucide-react';
import { exportSessionToPptx } from '../core/pptxExport';
import { useKashaf } from '../core/store';
import type { SessionDetail, SessionSlide, SlideLayout } from '../types';

interface SlideViewerProps {
  slides: SessionSlide[];
  sessionTitle: string;
  sessionDetail?: SessionDetail;
}

const LAYOUT_ORDER: SlideLayout[] = [
  'cover',
  'warmup',
  'objectives',
  'concept',
  'steps',
  'activity',
  'challenge',
  'values',
  'closing',
];

const LAYOUT_LABELS: Record<SlideLayout, string> = {
  cover: 'الغلاف الترحيبي',
  warmup: 'تنشيط وكسر جليد',
  objectives: 'الأهداف التربوية',
  concept: 'المفهوم الأساسي',
  steps: 'خطوات التطبيق',
  activity: 'الورشة الجماعية',
  challenge: 'التحدي الميداني',
  values: 'القيمة الكشفية',
  closing: 'الخلاصة والمهمة',
};

function getSlideLayout(slide: SessionSlide, index: number): SlideLayout {
  return slide.layout ?? LAYOUT_ORDER[index % LAYOUT_ORDER.length];
}

const SlideGraphic: React.FC<{ layout: SlideLayout; isCover: boolean; isDark: boolean }> = ({
  layout,
  isCover,
  isDark,
}) => {
  const stroke = isCover ? '#E4CEA8' : isDark ? '#169494' : '#0B5252';
  const accentStroke = isDark ? '#E4CEA8' : '#9E6B24';
  const fillSoft = isCover
    ? 'rgba(228,206,168,0.16)'
    : isDark
    ? 'rgba(22,148,148,0.16)'
    : 'rgba(11,82,82,0.1)';
  const accentFillSoft = isDark ? 'rgba(228,206,168,0.14)' : 'rgba(158,107,36,0.12)';

  if (layout === 'cover') {
    return (
      <svg viewBox="0 0 80 80" className="w-16 h-16 shrink-0" aria-hidden="true">
        <circle cx="40" cy="40" r="34" fill={fillSoft} stroke={stroke} strokeWidth="2" />
        <polygon points="40,14 48,38 40,44 32,38" fill={stroke} />
        <polygon
          points="40,66 48,42 40,36 32,42"
          fill="none"
          stroke={stroke}
          strokeWidth="1.8"
        />
      </svg>
    );
  }
  if (layout === 'warmup') {
    return (
      <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
        <circle cx="40" cy="40" r="30" fill={accentFillSoft} stroke={accentStroke} strokeWidth="2" />
        <path
          d="M44 18 L28 42 H40 L36 62 L52 38 H40 Z"
          fill={accentStroke}
          opacity="0.85"
        />
      </svg>
    );
  }
  if (layout === 'objectives') {
    return (
      <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
        <circle cx="40" cy="40" r="30" fill={fillSoft} stroke={stroke} strokeWidth="2" />
        <circle cx="40" cy="40" r="18" fill="none" stroke={stroke} strokeWidth="1.8" />
        <circle cx="40" cy="40" r="6" fill={stroke} />
      </svg>
    );
  }
  if (layout === 'concept') {
    return (
      <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
        <rect x="14" y="14" width="52" height="52" rx="14" fill={fillSoft} stroke={stroke} strokeWidth="2" />
        <circle cx="40" cy="34" r="10" fill="none" stroke={stroke} strokeWidth="2" />
        <path d="M34 48 H46 M36 54 H44" stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (layout === 'steps') {
    return (
      <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
        <rect x="10" y="14" width="60" height="52" rx="12" fill={fillSoft} />
        <path
          d="M22 52 L36 38 L46 46 L58 26"
          fill="none"
          stroke={stroke}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="58" cy="26" r="4" fill={stroke} />
      </svg>
    );
  }
  if (layout === 'activity') {
    return (
      <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
        <circle cx="28" cy="34" r="11" fill={fillSoft} stroke={stroke} strokeWidth="2" />
        <circle cx="52" cy="34" r="11" fill={fillSoft} stroke={stroke} strokeWidth="2" />
        <circle cx="40" cy="52" r="12" fill={accentFillSoft} stroke={accentStroke} strokeWidth="2" />
      </svg>
    );
  }
  if (layout === 'challenge') {
    return (
      <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
        <path
          d="M40 12 L68 62 H12 Z"
          fill={accentFillSoft}
          stroke={accentStroke}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M40 34 L50 62 H30 Z" fill={accentStroke} opacity="0.28" />
      </svg>
    );
  }
  if (layout === 'values') {
    return (
      <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
        <circle cx="40" cy="40" r="30" fill={fillSoft} stroke={stroke} strokeWidth="2" />
        <path
          d="M26 42 L36 52 L56 28"
          fill="none"
          stroke={stroke}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 80" className="w-14 h-14 shrink-0" aria-hidden="true">
      <circle cx="40" cy="40" r="30" fill={fillSoft} />
      <path
        d="M40 18 L46 33 L62 35 L50 46 L53 62 L40 54 L27 62 L30 46 L18 35 L34 33 Z"
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const SlideViewer: React.FC<SlideViewerProps> = ({
  slides,
  sessionTitle,
  sessionDetail,
}) => {
  const { state } = useKashaf();
  const activeStage = state.leader?.stage ?? state.config.stage;
  const isDark = state.settings.theme === 'dark';
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const safeSlides = slides.length > 0 ? slides : [];
  const total = safeSlides.length;
  const clampedIndex = Math.min(currentIndex, Math.max(total - 1, 0));
  const activeSlide = safeSlides[clampedIndex] || safeSlides[0];

  useEffect(() => {
    setCurrentIndex(0);
  }, [sessionTitle]);

  useEffect(() => {
    if (currentIndex >= total && total > 0) {
      setCurrentIndex(total - 1);
    }
  }, [currentIndex, total]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (total === 0) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'ArrowLeft') {
        setCurrentIndex((prev) => Math.min(prev + 1, total - 1));
      } else if (e.key === 'ArrowRight') {
        setCurrentIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [total, isFullscreen]);

  if (!activeSlide) {
    return null;
  }

  const layout = getSlideLayout(activeSlide, clampedIndex);
  const isCoverSlide = layout === 'cover';
  const isWarmHighlight = layout === 'challenge' || layout === 'warmup';
  const paddedNumber = String(clampedIndex + 1).padStart(2, '0');

  const handleDownloadPptx = async () => {
    if (!sessionDetail || isExporting) return;
    setIsExporting(true);
    try {
      await exportSessionToPptx(
        sessionTitle,
        activeStage,
        state.leader?.unit || 'الوحدة الكشفية',
        sessionDetail
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#F6F7F5] dark:bg-[#0B0F13] flex flex-col justify-between p-6 md:p-10'
          : 'flex flex-col gap-4'
      }
    >
      {/* Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs font-medium">
          <span className="text-[#54615D] dark:text-[#93A19D]">
            العرض التقديمي · مرحلة {activeStage}
          </span>
          <span className="text-[#DDE2DD] dark:text-white/25" aria-hidden="true">
            ·
          </span>
          <span className="tabular-nums font-semibold text-[#9E6B24] dark:text-[#E4CEA8]">
            {clampedIndex + 1} / {total}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {sessionDetail && (
            <button
              type="button"
              onClick={() => void handleDownloadPptx()}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#0B5252] hover:bg-[#083F3F] dark:bg-[#127A7A] dark:hover:bg-[#169494] text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? 'جاري التجهيز...' : 'تحميل PowerPoint'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#DDE2DD] dark:border-white/[0.1] bg-[#F6F7F5] dark:bg-[#121820] text-[#111816] dark:text-[#F1F5F3] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span>{isFullscreen ? 'إنهاء العرض' : 'ملء الشاشة'}</span>
          </button>
        </div>
      </div>

      {/* 16:9 Slide Canvas */}
      <div
        className={`relative w-full aspect-[16/9] rounded-2xl border overflow-hidden flex flex-col justify-between p-6 md:p-9 transition-colors ${
          isCoverSlide
            ? 'bg-gradient-to-br from-[#0B5252] via-[#094042] to-[#072B2E] dark:from-[#0A4A4A] dark:via-[#0C363A] dark:to-[#091B20] text-white border-[#0B5252] dark:border-[#148A8A]/45'
            : isWarmHighlight
            ? 'bg-[#FAF7F0] dark:bg-[#18212B] text-[#111816] dark:text-[#F1F5F3] border-[#9E6B24]/35 dark:border-[#E4CEA8]/35'
            : 'bg-[#F6F7F5] dark:bg-[#121820] text-[#111816] dark:text-[#F1F5F3] border-[#DDE2DD] dark:border-white/[0.1]'
        } ${isFullscreen ? 'max-w-5xl mx-auto my-auto shadow-2xl shadow-black/20 dark:shadow-black/70' : ''}`}
      >
        {/* Top Meta */}
        <div className="flex items-center justify-between gap-4 text-xs">
          <span
            className={`font-medium truncate ${
              isCoverSlide ? 'text-[#E4CEA8]' : 'text-[#9E6B24] dark:text-[#E4CEA8]'
            }`}
          >
            {state.leader?.unit || 'الوحدة الكشفية'} · {LAYOUT_LABELS[layout]}
          </span>
          <span
            className={`tabular-nums font-mono shrink-0 ${
              isCoverSlide ? 'text-white/65' : 'text-[#54615D] dark:text-white/50'
            }`}
          >
            {paddedNumber}
          </span>
        </div>

        {/* Body */}
        <div className="my-auto py-3 flex items-center justify-between gap-6">
          <div className="flex-1 min-w-0">
            <h3
              className={`text-lg md:text-2xl font-bold leading-snug mb-4 ${
                isCoverSlide
                  ? 'text-white'
                  : isWarmHighlight
                  ? 'text-[#9E6B24] dark:text-[#E4CEA8]'
                  : 'text-[#0B5252] dark:text-[#E4CEA8]'
              }`}
            >
              {activeSlide.title}
            </h3>

            {layout === 'steps' || layout === 'objectives' || layout === 'activity' ? (
              <div className="space-y-2.5">
                {(Array.isArray(activeSlide.bullets) ? activeSlide.bullets : []).map((bullet, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 text-sm md:text-base text-[#111816] dark:text-[#F1F5F3] bg-white dark:bg-[#0B0F13]/55 border border-[#DDE2DD] dark:border-white/[0.08] rounded-xl px-3.5 py-2"
                  >
                    <span className="font-mono text-xs font-bold text-[#0B5252] dark:text-[#169494] mt-0.5 tabular-nums shrink-0">
                      0{idx + 1}
                    </span>
                    <span className="leading-snug">{bullet}</span>
                  </div>
                ))}
              </div>
            ) : (
              <ul className="space-y-2.5">
                {(Array.isArray(activeSlide.bullets) ? activeSlide.bullets : []).map((bullet, idx) => (
                  <li
                    key={idx}
                    className={`flex items-start gap-3 text-sm md:text-base leading-relaxed ${
                      isCoverSlide ? 'text-white/95' : 'text-[#111816] dark:text-[#E2E8F0]'
                    }`}
                  >
                    <span
                      className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${
                        isCoverSlide
                          ? 'bg-[#E4CEA8]'
                          : isWarmHighlight
                          ? 'bg-[#9E6B24] dark:bg-[#E4CEA8]'
                          : 'bg-[#0B5252] dark:bg-[#169494]'
                      }`}
                    />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="hidden sm:block">
            <SlideGraphic layout={layout} isCover={isCoverSlide} isDark={isDark} />
          </div>
        </div>

        {/* Footer Visual Hint */}
        <div
          className={`pt-3 border-t flex items-center gap-2 text-xs ${
            isCoverSlide
              ? 'border-white/15 text-white/80'
              : 'border-[#DDE2DD] dark:border-white/[0.09] text-[#54615D] dark:text-[#93A19D]'
          }`}
        >
          <Eye
            className={`w-3.5 h-3.5 shrink-0 ${
              isCoverSlide ? 'text-[#E4CEA8]' : 'text-[#9E6B24] dark:text-[#E4CEA8]'
            }`}
          />
          <span className="truncate">توجيه بصري: {activeSlide.visualHint}</span>
        </div>
      </div>

      {/* Leader Speaker Note */}
      {activeSlide.speakerNote && !isFullscreen && (
        <div className="px-4 py-2.5 rounded-xl bg-[#F3EAD7]/60 dark:bg-[#E4CEA8]/[0.08] border border-[#9E6B24]/30 dark:border-[#E4CEA8]/25 flex items-center gap-2 text-xs text-[#9E6B24] dark:text-[#E4CEA8]">
          <MessageSquare className="w-3.5 h-3.5 shrink-0" />
          <span>
            <strong className="font-semibold">توجيه التقديم للقائد:</strong>{' '}
            <span className="text-[#111816] dark:text-[#F1F5F3]">{activeSlide.speakerNote}</span>
          </span>
        </div>
      )}

      {/* Navigation Controls */}
      <div
        className={`flex items-center justify-between gap-3 ${
          isFullscreen ? 'max-w-5xl w-full mx-auto' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => setCurrentIndex((prev) => Math.max(prev - 1, 0))}
          disabled={clampedIndex === 0}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
            clampedIndex === 0
              ? 'opacity-35 cursor-not-allowed border-[#DDE2DD] dark:border-white/[0.08] text-[#86928E] dark:text-[#5B6965]'
              : 'border-[#DDE2DD] dark:border-white/[0.1] bg-[#F6F7F5] dark:bg-[#121820] text-[#111816] dark:text-[#F1F5F3] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] cursor-pointer'
          }`}
        >
          <ChevronRight className="w-4 h-4" />
          <span>السابق</span>
        </button>

        <div className="flex flex-wrap items-center justify-center gap-1">
          {safeSlides.map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              title={s.title}
              aria-label={`الشريحة ${idx + 1}`}
              className={`h-7 min-w-7 px-2 text-xs font-medium rounded-lg tabular-nums transition-colors cursor-pointer ${
                idx === clampedIndex
                  ? 'bg-[#0B5252] dark:bg-[#127A7A] text-white'
                  : 'text-[#54615D] dark:text-[#93A19D] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] hover:text-[#111816] dark:hover:text-white'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setCurrentIndex((prev) => Math.min(prev + 1, total - 1))}
          disabled={clampedIndex === total - 1}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
            clampedIndex === total - 1
              ? 'opacity-35 cursor-not-allowed border-[#DDE2DD] dark:border-white/[0.08] text-[#86928E] dark:text-[#5B6965]'
              : 'border-[#DDE2DD] dark:border-white/[0.1] bg-[#F6F7F5] dark:bg-[#121820] text-[#111816] dark:text-[#F1F5F3] hover:bg-[#EEF1EE] dark:hover:bg-white/[0.08] cursor-pointer'
          }`}
        >
          <span>التالي</span>
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
