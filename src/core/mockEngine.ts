import type {
  AnnualPlanConfig,
  AnnualPlanItem,
  CurriculumReferenceIndex,
  CurriculumRule,
  RowSuggestion,
  ScoutStage,
  SessionDetail,
  SessionSlide,
  StoredPdfCurriculum,
} from '../types';
import {
  extractFocusedWindow,
  findRelevantCurriculumSections,
  normalizeArabicTokens,
  UBIQUITOUS_STAGE_WORDS,
} from './curriculumIndex';

function addDays(isoDate: string, days: number): string {
  const base = new Date(isoDate);
  if (Number.isNaN(base.getTime())) {
    return isoDate;
  }
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}

export function mockAnalyzeCurriculumPdf(
  stage: ScoutStage,
  fileName: string,
  rawText: string
): CurriculumReferenceIndex {
  const lines = rawText
    .split(/\n|[.،؛]/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 6 && l.length <= 80);

  const uniqueLines = Array.from(new Set(lines));
  const themes = uniqueLines.slice(0, 4);
  const skills = uniqueLines.slice(4, 10);

  return {
    themes:
      themes.length > 0
        ? themes
        : ['المهارات الكشفية الميدانية', 'القيادة والعمل الجماعي', 'خدمة المجتمع'],
    skills:
      skills.length > 0
        ? skills
        : ['البوصلة والملاحة', 'العقد والربطات', 'إدارة الطليعة', 'الإسعافات الأولية'],
    values: ['الصدق والأمانة', 'الاعتماد على النفس', 'التعاون', 'الانضباط'],
    keyRules: [
      `مراعاة خصائص مرحلة (${stage}) المستخرجة من ${fileName}.`,
      'الاعتماد على التعلم بالممارسة ونظام المجموعات الصغيرة.',
      'دمج القيم الكشفية ضمن كل نشاط تطبيقي.',
    ],
    summaryNote: `فهرس مرجعي مضغوط لمرحلة ${stage} مستخرج محلياً من ${fileName}.`,
  };
}

export function mockAnswerCurriculumChat(
  pdfRef: StoredPdfCurriculum | null,
  question: string
): {
  answer: string;
  grounded: boolean;
  sources: string[];
  excerpts: Array<{ ref: string; snippet: string }>;
} {
  const STRICT_REFUSAL = 'هذه المعلومة غير واردة في المنهاج المرفق لهذه المرحلة.';
  if (!pdfRef) {
    return { answer: STRICT_REFUSAL, grounded: false, sources: [], excerpts: [] };
  }

  const qNorm = question
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .toLowerCase();

  const isOverviewQuery =
    qNorm.includes('لخص') ||
    qNorm.includes('ملخص') ||
    qNorm.includes('محاور') ||
    qNorm.includes('ابرز الضوابط') ||
    qNorm.includes('أبرز الضوابط');

  const allTokens = normalizeArabicTokens(question);
  const specificTokens = allTokens.filter((t) => !UBIQUITOUS_STAGE_WORDS.has(t));
  const checkTokens = specificTokens.length > 0 ? specificTokens : allTokens;

  const hayTokens = normalizeArabicTokens(
    [
      pdfRef.referenceIndex.summaryNote,
      ...pdfRef.referenceIndex.themes,
      ...pdfRef.referenceIndex.skills,
      ...pdfRef.referenceIndex.values,
      ...pdfRef.referenceIndex.keyRules,
      pdfRef.extractedText,
    ].join(' ')
  );
  const hayJoined = hayTokens.join(' ');

  const matchedTokens = checkTokens.filter(
    (t) => hayTokens.includes(t) || hayJoined.includes(t)
  );

  if (!isOverviewQuery && matchedTokens.length === 0) {
    return { answer: STRICT_REFUSAL, grounded: false, sources: [], excerpts: [] };
  }

  const relevant = findRelevantCurriculumSections(pdfRef, question, 3);
  const excerpts = relevant.map((s) => ({
    ref: s.ref,
    snippet: extractFocusedWindow(s.text, question, 300),
  }));

  if (isOverviewQuery && specificTokens.length <= 1) {
    const idx = pdfRef.referenceIndex;
    const summaryParts = [
      idx.summaryNote,
      idx.themes.length ? `المحاور: ${idx.themes.join('، ')}` : '',
      idx.skills.length ? `المهارات: ${idx.skills.join('، ')}` : '',
      idx.keyRules.length ? `الضوابط: ${idx.keyRules.join('؛ ')}` : '',
    ].filter(Boolean);

    return {
      answer: `استناداً إلى المنهاج المرفق (${pdfRef.fileName}):\n${summaryParts.join('\n')}`,
      grounded: true,
      sources: relevant.length > 0 ? relevant.map((s) => s.ref) : ['فهرس المنهاج'],
      excerpts,
    };
  }

  const focusedAnswers = relevant
    .slice(0, 2)
    .map((s) => `[${s.ref}] ${extractFocusedWindow(s.text, question, 380)}`);

  return {
    answer: `بحسب المنهاج المرفق (${pdfRef.fileName}):\n${focusedAnswers.join('\n\n')}`,
    grounded: true,
    sources: relevant.slice(0, 2).map((s) => s.ref),
    excerpts,
  };
}

export function mockImportAnnualFromText(
  config: AnnualPlanConfig,
  rawText: string,
  curriculum: CurriculumRule
): AnnualPlanItem[] {
  const lines = rawText
    .split(/\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 4)
    .slice(0, 16);

  if (lines.length === 0) {
    return mockGenerateAnnualPlan(config, curriculum, null);
  }

  const skills = curriculum.coreSkills;
  return lines.map((line, idx) => ({
    week: idx + 1,
    date: addDays(config.startDate, idx * 7),
    title: line.slice(0, 60),
    coreSkill: skills[idx % skills.length] || 'مهارة كشفية',
  }));
}

function getEffectiveSkills(
  curriculum: CurriculumRule,
  pdfRef: StoredPdfCurriculum | null
): string[] {
  const pdfSkills = pdfRef?.referenceIndex?.skills ?? [];
  if (pdfSkills.length > 0) {
    return Array.from(new Set([...pdfSkills, ...curriculum.coreSkills]));
  }
  return curriculum.coreSkills.length > 0
    ? curriculum.coreSkills
    : ['المهارة الكشفية', 'العمل الجماعي'];
}

export function mockGenerateAnnualPlan(
  config: AnnualPlanConfig,
  curriculum: CurriculumRule,
  pdfRef: StoredPdfCurriculum | null = null
): AnnualPlanItem[] {
  const skills = getEffectiveSkills(curriculum, pdfRef);
  const count = Math.min(Math.max(config.sessionCount || 8, 4), 16);
  const items: AnnualPlanItem[] = [];

  for (let i = 0; i < count; i++) {
    const skill = skills[i % skills.length];
    const week = i + 1;
    const prefix =
      i === 0
        ? 'انطلاقة'
        : i === count - 1
        ? 'تحدي ختام'
        : i % 3 === 0
        ? 'ورشة عملية في'
        : i % 2 === 0
        ? 'مسار تطبيقي:'
        : 'مخيم مصغر:';

    items.push({
      week,
      date: addDays(config.startDate, i * 7),
      title: `${prefix} ${skill}`,
      coreSkill: skill,
    });
  }

  return items;
}

export function mockAutoCompletePlan(
  config: AnnualPlanConfig,
  rows: AnnualPlanItem[],
  curriculum: CurriculumRule,
  pdfRef: StoredPdfCurriculum | null = null
): AnnualPlanItem[] {
  const skills = getEffectiveSkills(curriculum, pdfRef);
  const usedSkills = new Set(rows.map((r) => r.coreSkill.trim()).filter(Boolean));

  return rows.map((row, idx) => {
    const fallbackSkill =
      skills.find((s) => !usedSkills.has(s)) ?? skills[idx % skills.length];
    const resolvedSkill = row.coreSkill.trim() || fallbackSkill;
    usedSkills.add(resolvedSkill);

    const resolvedTitle =
      row.title.trim() ||
      (idx === 0
        ? `لقاء افتتاحي: ${resolvedSkill}`
        : idx === rows.length - 1
        ? `تحدي ختامي في ${resolvedSkill}`
        : `تطبيق عملي: ${resolvedSkill}`);

    const resolvedDate = row.date.trim() || addDays(config.startDate, idx * 7);

    return {
      ...row,
      week: idx + 1,
      date: resolvedDate,
      title: resolvedTitle,
      coreSkill: resolvedSkill,
    };
  });
}

export function mockSuggestPlan(
  rows: AnnualPlanItem[],
  curriculum: CurriculumRule,
  pdfRef: StoredPdfCurriculum | null = null
): RowSuggestion[] {
  const skills = getEffectiveSkills(curriculum, pdfRef);

  return rows.map((row, idx) => {
    const skill = skills[(idx + 1) % skills.length];
    return {
      week: row.week,
      title: row.title.trim()
        ? `تطوير: ${row.title.trim()} بالتحدي الميداني`
        : `ورشة ${skill} التفاعلية`,
      coreSkill: row.coreSkill.trim() ? row.coreSkill.trim() : skill,
    };
  });
}

export function mockGenerateSessionPack(
  stage: ScoutStage,
  session: AnnualPlanItem,
  curriculum: CurriculumRule,
  pdfRef: StoredPdfCurriculum | null = null
): SessionDetail {
  const pdfValues = pdfRef?.referenceIndex?.values ?? [];
  const values = (pdfValues.length > 0 ? pdfValues : curriculum.values).slice(0, 3);
  const groupUnit = stage === 'أشبال' ? 'السداسيات' : stage === 'جوالة' ? 'الرهوط' : 'الطلائع';
  const leaderRole = stage === 'أشبال' ? 'السادس' : stage === 'جوالة' ? 'الرائد' : 'العريف';
  const safeSkill = session.coreSkill.trim() || 'المهارات الكشفية';
  const safeTitle = session.title.trim() || `حصة ${safeSkill}`;
  const refNote = pdfRef?.referenceIndex?.keyRules?.[0]
    ? `مراعاة ضابط المنهاج: ${pdfRef.referenceIndex.keyRules[0]}`
    : `تعزيز روح المسؤولية والعمل داخل ${groupUnit}.`;

  const stageToneNote =
    stage === 'أشبال'
      ? 'ابدأ بقصة قصيرة مشوقة واجعل النبرة مرحة وبسيطة.'
      : stage === 'كشاف'
      ? 'أشعل روح التحدي الإيجابي بين الطلائع.'
      : stage === 'متقدم'
      ? 'امنح العرفاء مساحة قيادة والنقاش في الحلول.'
      : 'اربط التحدي بأثر مجتمعي ملموس.';

  const warmupTitle =
    stage === 'أشبال'
      ? 'تمهيد بقصة الغابة ولعبة التنشيط'
      : stage === 'جوالة'
      ? 'محاكاة سريعة وكسر الجليد'
      : 'لعبة تنشيطية لكسر الجليد';

  const slides: SessionSlide[] = [
    {
      layout: 'cover',
      title: safeTitle,
      bullets: [
        `مرحلة ${stage} · المدة: 90 دقيقة`,
        `المهارة المحورية: ${safeSkill}`,
        pdfRef ? `مرجع المنهاج: ${pdfRef.fileName}` : `تطبيق عملي بنظام ${groupUnit}`,
      ],
      visualHint: 'شعار الوحدة الكشفي مع عنوان واضح وخلفية كشفية',
      speakerNote: stageToneNote,
    },
    {
      layout: 'warmup',
      title: warmupTitle,
      bullets: [
        `نشاط حركي قصير (10 دقائق) لتمهيد موضوع ${safeSkill}`,
        `توزيع سريع للمجموعات وتحفيز التفاعل داخل ${groupUnit}`,
        'سؤال افتتاحي يربط النشاط بتجربة المشاركين اليومية',
      ],
      visualHint: 'بطاقات ترحيبية ومؤقت زمني مرئي على الشاشة',
      speakerNote: 'حافظ على وتيرة سريعة ومرحة لرفع طاقة الجميع من الدقيقة الأولى.',
    },
    {
      layout: 'objectives',
      title: 'ماذا سنتقن اليوم؟',
      bullets: [
        `استيعاب القواعد الأساسية لمهارة ${safeSkill}`,
        'إتمام تمرين تطبيقي متقن بروح الفريق',
        `ممارسة قيمة ${values[0] || 'التعاون'} في الميدان`,
      ],
      visualHint: 'ثلاث بطاقات مرقمة للأهداف التربوية والمهارية',
      speakerNote: 'اطلب من أحد المشاركين قراءة الهدف الثالث ومناقشة معناه.',
    },
    {
      layout: 'concept',
      title: `المفهوم الأساسي: ${safeSkill}`,
      bullets: [
        `لماذا نحتاج مهارة ${safeSkill} في الحياة الكشفية واليومية؟`,
        'القاعدة الذهبية: الوضوح، الدقة، ومراعاة السلامة أولاً',
        'أبرز خطأ شائع وكيف نتجنبه بذكاء أثناء التنفيذ',
      ],
      visualHint: 'رسم توضيحي مبسط لمكونات المهارة الأساسية',
      speakerNote: 'اعرض مثالاً ملموساً بيدك قبل الانتقال للشرح التفصيلي.',
    },
    {
      layout: 'steps',
      title: 'خطوات التطبيق العملي',
      bullets: [
        `استلام الأدوات وتقسيم الأدوار بإشراف ${leaderRole}`,
        'تنفيذ التجربة الأولى خطوة بخطوة مع تصحيح الأخطاء',
        'مراجعة النتيجة والتأكد من معايير السلامة والجودة',
      ],
      visualHint: 'مسار مرقم من 3 خطوات متتابعة واضحة',
      speakerNote: 'قدّم نموذجاً عملياً سريعاً أمامهم لمدة دقيقتين.',
    },
    {
      layout: 'activity',
      title: `ورشة العمل الجماعي (${groupUnit})`,
      bullets: [
        `توزيع المهام داخل كل مجموعة: منسق، منفذ، ومراجع`,
        'تخصيص 20 دقيقة للتدريب العملي وتبادل الخبرات',
        'دعم الأقران وتشجيع المبادرة الفردية داخل المجموعة',
      ],
      visualHint: 'مخطط توزيع المحطات والأدوار لكل مجموعة',
      speakerNote: 'تنقل بين المجموعات لتشجيعها وتقديم تلميحات خفيفة عند الحاجة.',
    },
    {
      layout: 'challenge',
      title: `التحدي الكبير بين ${groupUnit}`,
      bullets: [
        'منافسة تطبيقية ممتعة لمدة 25 دقيقة في محطات متتالية',
        'معايير التقييم: الدقة، التعاون، سرعة الاستجابة، والانضباط',
        'إعلان النتائج مع تكريم الروح الرياضية لكل المجموعات',
      ],
      visualHint: 'لوحة نقاط تفاعلية ومؤقت التحدي',
      speakerNote: 'أعلن التوقيت المتبقي كل 10 دقائق لزيادة التركيز والحماس.',
    },
    {
      layout: 'values',
      title: 'القيمة الكشفية والوعد والقانون',
      bullets: [
        `كيف تجسّدت قيمة (${values[0] || 'التعاون'}) أثناء التحدي؟`,
        `ربط المهارة بمبدأ: ${values[1] || 'الاعتماد على النفس'}`,
        'تأمل سريع: موقف واحد إيجابي نطبقه خارج الوحدة',
      ],
      visualHint: 'اقتباس كشفي ملهم حول القيم والعمل الجماعي',
      speakerNote: 'افتح مساحة قصيرة ليشارك كشافان انطباعهما الشخصي.',
    },
    {
      layout: 'closing',
      title: 'خلاصة اللقاء ومهمة الأسبوع',
      bullets: [
        `أهم قاعدة نحتفظ بها من حصة ${safeTitle}`,
        `مهمة الأسبوع: تطبيق مهارة ${safeSkill} في المنزل أو الحي`,
        'موعدنا القادم وصيحة الختام وترديد الوعد الكشفي',
      ],
      visualHint: 'بطاقة المهمة الأسبوعية مع شعار الوحدة',
      speakerNote: 'اختتم بصيحة الوحدة وترديد الوعد الكشفي بحماس.',
    },
  ];

  return {
    techCard: {
      objectives: [
        `إتقان أساسيات ${safeSkill} بصورة عملية جماعية.`,
        refNote,
      ],
      duration: '90 دقيقة',
      tools: ['دفتر كشفي وأقلام', 'حبال وأدوات تدريب عملية', 'صافرة القائد', 'بطاقات تقييم'],
      values: values.length > 0 ? values : ['الاعتماد على النفس', 'التعاون'],
    },
    timeline: [
      {
        min: '0-10 د',
        activity: `تجمع الافتتاح، تحية العلم، وصيحة ${groupUnit}`,
        role: 'القائد يفتتح اللقاء وعرفاء الطلائع يضبطون الاصطفاف',
      },
      {
        min: '10-25 د',
        activity: `لعبة تنشيطية تمهد لموضوع ${safeSkill}`,
        role: 'إدارة التوقيت وتحفيز روح المبادرة واللعب الآمن',
      },
      {
        min: '25-55 د',
        activity: `ورشة تطبيقية: ${safeTitle}`,
        role: 'شرح موجز ثم إشراف مباشر على التطبيق العملي',
      },
      {
        min: '55-80 د',
        activity: `تحدي ميداني بين ${groupUnit} لتثبيت المهارة`,
        role: 'متابعة المعايير وتوثيق نقاط القوة لكل مجموعة',
      },
      {
        min: '80-90 د',
        activity: 'حلقة تقييم ختامية، استخلاص القيمة الكشفية، والانصراف',
        role: 'تقديم تغذية راجعة إيجابية وترديد الوعد الكشفي',
      },
    ],
    slides,
  };
}

export function mockRefineSession(
  currentDetail: SessionDetail,
  instruction: string
): SessionDetail {
  const lower = instruction.trim();
  const isIndoor = lower.includes('قاعة') || lower.includes('داخلي') || lower.includes('مطر');
  const addGame = lower.includes('لعبة') || lower.includes('تنشيط');
  const simplifyTools =
    lower.includes('أدوات') ||
    lower.includes('الادوات') ||
    lower.includes('بسّط') ||
    lower.includes('بسط') ||
    lower.includes('قلّص');

  let nextObjectives = [...currentDetail.techCard.objectives];
  let nextTools = [...currentDetail.techCard.tools];
  let nextTimeline = [...currentDetail.timeline];
  let nextSlides = [...currentDetail.slides];

  if (isIndoor) {
    const indoorObj = 'تنفيذ جميع محطات التدريب والتحديات داخل القاعة بأسلوب آمن ومنظم.';
    if (!nextObjectives.some((o) => o.includes('القاعة'))) {
      nextObjectives = [...nextObjectives.slice(0, 2), indoorObj];
    }
    nextTools = [
      'أقماع تدريب داخلية',
      'شريط لاصق ملون لتحديد المحطات على الأرضية',
      'بطاقات عمل ورقية وأقلام',
      'صافرة القائد',
    ];
    nextTimeline = nextTimeline.map((row, idx) => {
      if (idx === 2) {
        return {
          ...row,
          activity: `${row.activity.replace(/\s*\(داخل القاعة.*\)$/, '')} (مكيّفة داخل القاعة بنظام الطاولات)`,
        };
      }
      if (idx === 3) {
        return {
          ...row,
          activity: `${row.activity.replace(/\s*\(داخل القاعة.*\)$/, '')} (داخل القاعة بنظام المحطات المغلقة)`,
          role: 'تنظيم دوران المجموعات بين زوايا القاعة بأمان وهدوء',
        };
      }
      return row;
    });
    nextSlides = nextSlides.map((slide, idx) => {
      if (slide.layout === 'activity' || slide.layout === 'challenge' || idx === 3) {
        return {
          ...slide,
          title: slide.title.includes('القاعة') ? slide.title : `${slide.title} (داخل القاعة)`,
          bullets: [
            'توزيع محطات العمل في أركان القاعة بمسافات آمنة',
            'تحديد مسارات الحركة بالشريط اللاصق الملون دون ضوضاء',
            'الالتزام بقواعد السلامة والنظام داخل المساحة المغلقة',
          ],
          visualHint: 'مخطط محطات مرقمة داخل قاعة مغلقة',
        };
      }
      return slide;
    });
  } else if (addGame) {
    const gameObj = 'تنشيط التركيز وروح الفريق عبر لعبة كشفية قصيرة وممتعة في بداية اللقاء.';
    if (!nextObjectives.some((o) => o.includes('لعبة'))) {
      nextObjectives = [...nextObjectives.slice(0, 2), gameObj];
    }
    if (!nextTools.some((t) => t.includes('مؤقت') || t.includes('بطاقات'))) {
      nextTools = [...nextTools, 'مؤقت زمني وبطاقات تحدي سريعة'];
    }
    nextTimeline = nextTimeline.map((row, idx) =>
      idx === 1
        ? {
            min: row.min || '10-20 د',
            activity: 'لعبة تنشيطية قصيرة (10 د): تحدي الملاحظة السريعة وتمرير الإشارة بين المجموعات',
            role: 'ضبط المؤقت وإشعال الحماس مع التأكد من مشاركة جميع الكشافين',
          }
        : row
    );
    nextSlides = nextSlides.map((slide, idx) => {
      if (slide.layout === 'warmup' || idx === 1) {
        return {
          ...slide,
          title: 'لعبة تنشيطية قصيرة: تحدي الإشارة والملاحظة',
          bullets: [
            'المدة: 8 إلى 10 دقائق فقط قبل بدء الشرح النظري',
            'القواعد: تنفيذ إشارة القائد بالتتابع الأسرع والأدق داخل المجموعة',
            'الفائز: المجموعة الأكثر تركيزاً وتعاوناً دون أخطاء',
          ],
          visualHint: 'ساعة توقيت واضحة مع رمز تفاعلي للعبة',
          speakerNote: 'اختتم اللعبة بتصفيق تشجيعي واربطها مباشرة بهدف الحصة.',
        };
      }
      return slide;
    });
  } else if (simplifyTools) {
    const simpleObj = 'الاعتماد على أدوات مبسطة ومتوفرة في كل بيئة لضمان سهولة التطبيق.';
    if (!nextObjectives.some((o) => o.includes('مبسطة'))) {
      nextObjectives = [...nextObjectives.slice(0, 2), simpleObj];
    }
    nextTools = ['ورق وأقلام متوفرة', 'حبل واحد للتدريب', 'صافرة القائد'];
    nextTimeline = nextTimeline.map((row, idx) =>
      idx === 2
        ? {
            ...row,
            activity: `${row.activity} (باستخدام أدوات مبسطة ومتوفرة فقط)`,
            role: 'تقديم بدائل عملية بسيطة لا تتطلب تجهيزات مكلفة',
          }
        : row
    );
    nextSlides = nextSlides.map((slide, idx) => {
      if (slide.layout === 'steps' || slide.layout === 'activity' || idx === 2) {
        return {
          ...slide,
          bullets: [
            'الاكتفاء بورقة وقلم وحبل واحد متوفر لكل مجموعة',
            'تطبيق المهارة بخطوات عملية لا تعتمد على معدات معقدة',
            'تدوين الملاحظات السريعة في الدفتر الكشفي',
          ],
          visualHint: 'أيقونات أدوات بسيطة (ورقة، قلم، حبل)',
        };
      }
      return slide;
    });
  } else {
    nextObjectives = [...nextObjectives.slice(0, 2), `تخصيص مضاف: ${lower}`];
    nextTimeline = nextTimeline.map((row, idx) =>
      idx === 2 ? { ...row, activity: `${row.activity} (${lower})` } : row
    );
    nextSlides = nextSlides.map((slide, idx) =>
      slide.layout === 'activity' || slide.layout === 'challenge' || idx === nextSlides.length - 2
        ? {
            ...slide,
            bullets: [...slide.bullets.slice(0, 2), `تعديل القائد: ${lower}`],
          }
        : slide
    );
  }

  return {
    techCard: {
      ...currentDetail.techCard,
      objectives: nextObjectives,
      tools: nextTools,
    },
    timeline: nextTimeline,
    slides: nextSlides,
  };
}
