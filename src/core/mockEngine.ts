import type {
  AnnualPlanConfig,
  AnnualPlanItem,
  CurriculumReferenceIndex,
  CurriculumRule,
  CurriculumScope,
  ScoutStage,
  SessionDetail,
  StoredPdfCurriculum,
} from '../types';

function addDays(isoDate: string, days: number): string {
  const base = new Date(isoDate);
  if (Number.isNaN(base.getTime())) {
    return isoDate;
  }
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}

export function mockAnalyzeCurriculumPdf(
  scope: CurriculumScope,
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
      `مراعاة خصائص نطاق (${scope}) المستخرجة من ${fileName}.`,
      'الاعتماد على التعلم بالممارسة ونظام المجموعات الصغيرة.',
      'دمج القيم الكشفية ضمن كل نشاط تطبيقي.',
    ],
    summaryNote: `فهرس مرجعي مضغوط مستخرج محلياً من ${fileName}.`,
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

export function mockGenerateSessionPack(
  stage: ScoutStage,
  session: AnnualPlanItem,
  curriculum: CurriculumRule,
  pdfRef: StoredPdfCurriculum | null = null
): SessionDetail {
  const pdfValues = pdfRef?.referenceIndex?.values ?? [];
  const values = (pdfValues.length > 0 ? pdfValues : curriculum.values).slice(0, 3);
  const groupUnit = stage === 'أشبال' ? 'السداسيات' : stage === 'جوالة' ? 'الرهوط' : 'الطلائع';
  const safeSkill = session.coreSkill.trim() || 'المهارات الكشفية';
  const safeTitle = session.title.trim() || `حصة ${safeSkill}`;
  const refNote = pdfRef?.referenceIndex?.keyRules?.[0]
    ? `مراعاة ضابط المنهج: ${pdfRef.referenceIndex.keyRules[0]}`
    : `تعزيز روح المسؤولية والعمل داخل ${groupUnit}.`;

  const stageToneNote =
    stage === 'أشبال'
      ? 'ابدأ بقصة قصيرة مشوقة واجعل النبرة مرحة وبسيطة.'
      : stage === 'كشاف'
      ? 'أشعل روح التحدي الإيجابي بين الطلائع.'
      : stage === 'متقدم'
      ? 'امنح العرفاء مساحة قيادة والنقاش في الحلول.'
      : 'اربط التحدي بأثر مجتمعي ملموس.';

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
    slides: [
      {
        layout: 'cover',
        title: safeTitle,
        bullets: [
          `مرحلة ${stage} · المدة: 90 دقيقة`,
          `المهارة المحورية: ${safeSkill}`,
          pdfRef ? `مرجع المنهج: ${pdfRef.fileName}` : `تطبيق عملي بنظام ${groupUnit}`,
        ],
        visualHint: 'شعار الوحدة الكشفي مع عنوان واضح',
        speakerNote: stageToneNote,
      },
      {
        layout: 'objectives',
        title: 'ماذا سنتقن اليوم؟',
        bullets: [
          `فهم القواعد الأساسية لمهارة ${safeSkill}`,
          'تنفيذ تمرين تطبيقي متقن خلال الورشة',
          `تطبيق قيمة ${values[0] || 'التعاون'} عملياً`,
        ],
        visualHint: 'بطاقات مرقمة للأهداف الثلاثة',
        speakerNote: 'اسأل المشاركين عن توقعاتهم قبل عرض الهدف الثالث.',
      },
      {
        layout: 'steps',
        title: 'خطوات التطبيق العملي',
        bullets: [
          'استلام الأدوات وتوزيع الأدوار داخل المجموعة',
          'التجربة الأولى بإشراف العريف وتصحيح الأخطاء',
          'التحقق من السلامة وجودة النتيجة النهائية',
        ],
        visualHint: 'مسار مرقم من 3 خطوات متتابعة',
        speakerNote: 'اعرض نموذجاً عملياً سريعاً أمامهم لمدة دقيقتين.',
      },
      {
        layout: 'challenge',
        title: `تحدي ${groupUnit}`,
        bullets: [
          'منافسة تعاونية ممتعة لمدة 25 دقيقة',
          'معايير التقييم: الدقة، التعاون، والانضباط',
          'عرض النتائج وتشجيع كل المشاركين',
        ],
        visualHint: 'لوحة تحدي الطلائع مع توقيت التحدي',
        speakerNote: 'أعلن عن المؤقت الزمني لزيادة الحماس والتركيز.',
      },
      {
        layout: 'closing',
        title: 'خلاصة اللقاء ومهمة الأسبوع',
        bullets: [
          `القيمة المكتسبة: ${values[1] || 'الاعتماد على النفس'}`,
          'أهم قاعدة تبقى معنا في المخيمات القادمة',
          'مهمة الأسبوع: تطبيق المهارة في الحياة اليومية',
        ],
        visualHint: 'رسالة ختامية ملهمة مع شعار الكشافة',
        speakerNote: 'اختتم بصيحة الوحدة وترديد الوعد الكشفي.',
      },
    ],
  };
}

export function mockRefineSession(
  currentDetail: SessionDetail,
  instruction: string
): SessionDetail {
  const lower = instruction.trim();
  const isIndoor = lower.includes('قاعة') || lower.includes('داخلي') || lower.includes('مطر');
  const addGame = lower.includes('لعبة') || lower.includes('تنشيط');
  const simplifyTools = lower.includes('أدوات') || lower.includes('بسّط') || lower.includes('قلّص');

  const nextTools = simplifyTools
    ? ['ورق وأقلام فقط', 'صافرة القائد']
    : isIndoor
    ? [...currentDetail.techCard.tools.slice(0, 2), 'أقماع داخلية / شريط لاصق']
    : currentDetail.techCard.tools;

  const nextTimeline = currentDetail.timeline.map((row, idx) => {
    if (isIndoor && idx === 3) {
      return {
        ...row,
        activity: `${row.activity} (مكيّف داخل القاعة بنظام المحطات)`,
      };
    }
    if (addGame && idx === 1) {
      return {
        ...row,
        activity: `لعبة كشفية حركية مكثفة: ${lower}`,
      };
    }
    return row;
  });

  const nextSlides = currentDetail.slides.map((slide, idx) =>
    idx === 3
      ? {
          ...slide,
          bullets: [...slide.bullets.slice(0, 2), `تحديث: ${lower}`],
        }
      : slide
  );

  return {
    techCard: {
      ...currentDetail.techCard,
      tools: nextTools,
    },
    timeline: nextTimeline,
    slides: nextSlides,
  };
}
