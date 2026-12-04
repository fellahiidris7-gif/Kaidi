import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { AnnualPlanItem, ScoutStage, SessionDetail } from './src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

const STAGE_CURRICULUM_RULES: Record<ScoutStage, string> = {
  أشبال:
    'مرحلة الأشبال (7-11 سنة): التركيز على التعلم باللعب، القصص الكشفية، حب الطبيعة، العقد البسيطة، الصدق والنظافة، والعمل في سداسيات صغيرة.',
  كشاف:
    'مرحلة الكشاف (11-14 سنة): التركيز على نظام الطلائع، المهارات الخلوية، البوصلة والاتجاهات، الريادة والربطات، الطبخ الخلوي، والالتزام بالوعد والقانون.',
  متقدم:
    'مرحلة المتقدم (14-17 سنة): التركيز على القيادة الذاتية، التخطيط للمشاريع، الرحلات الخلوية الطويلة، الإسعافات المتقدمة، والخدمة المجتمعية.',
  جوالة:
    'مرحلة الجوالة (17-21 سنة): التركيز على خدمة وتنمية المجتمع، القيادة الاستراتيجية، ريادة الأعمال الاجتماعية، وإدارة المبادرات والرهوط.',
};

const STAGE_PRESENTATION_STYLE: Record<ScoutStage, string> = {
  أشبال:
    'أسلوب العرض للأشبال (7-11 سنة): لغة قصصية مشوقة وبسيطة، أمثلة ممتعة من الغابة والطبيعة، جمل قصيرة محفزة.',
  كشاف:
    'أسلوب العرض للكشاف (11-14 سنة): تحديات عملية بين الطلائع، روح المغامرة والاستكشاف، خطوات واضحة للتنفيذ الميداني.',
  متقدم:
    'أسلوب العرض للمتقدم (14-17 سنة): أسلوب قيادي وحل مشكلات، تخطيط مشاريع، أسئلة نقاشية محفزة.',
  جوالة:
    'أسلوب العرض للجوالة (17-21 سنة): أسلوب استراتيجي وريادي، ربط المهارة بالأثر المجتمعي والقيادة التشاركية.',
};

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('مفتاح Gemini API غير مهيأ على الخادم. يرجى التحقق من إعدادات المفاتيح.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientAiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('high demand') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('429')
  );
}

async function callGeminiWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: unknown;
    systemInstruction: string;
    responseSchema: Record<string, unknown>;
  }
) {
  const baseConfig = {
    systemInstruction: params.systemInstruction,
    responseMimeType: 'application/json',
    responseSchema: params.responseSchema,
  };

  try {
    return await ai.models.generateContent({
      model: MODEL_NAME,
      contents: params.contents as Parameters<typeof ai.models.generateContent>[0]['contents'],
      config: {
        ...baseConfig,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
  } catch (primaryErr) {
    console.error('[Gemini primaryErr]', primaryErr instanceof Error ? primaryErr.message : primaryErr);
    if (!isTransientAiError(primaryErr)) {
      throw primaryErr;
    }
    await new Promise((r) => setTimeout(r, 500));
    try {
      return await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: params.contents as Parameters<typeof ai.models.generateContent>[0]['contents'],
        config: baseConfig,
      });
    } catch (fallbackErr) {
      console.error('[Gemini fallbackErr]', fallbackErr instanceof Error ? fallbackErr.message : fallbackErr);
      if (!isTransientAiError(fallbackErr)) {
        throw primaryErr;
      }
      await new Promise((r) => setTimeout(r, 900));
      return await ai.models.generateContent({
        model: MODEL_NAME,
        contents: params.contents as Parameters<typeof ai.models.generateContent>[0]['contents'],
        config: {
          ...baseConfig,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
    }
  }
}

function getReadableError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      message: 'مفتاح API غير صالح أو لا يملك الصلاحية. يرجى مراجعة إعدادات Secrets.',
    };
  }
  if (msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('high demand')) {
    return {
      status: 503,
      message:
        'تشهد خدمة الذكاء الاصطناعي ضغطاً مؤقتاً حالياً. أعد المحاولة بعد ثوانٍ أو بدّل للمحرك المحلي.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'تم تجاوز حد الطلبات مؤقتاً. يرجى المحاولة بعد قليل أو استخدام المحرك المحلي.',
    };
  }
  return {
    status: 500,
    message: msg.length < 180 ? msg : 'حدث خطأ أثناء الاتصال بالنموذج الذكي.',
  };
}

function safeParseJson<T>(rawText: string | undefined, fallback: T): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return fallback;
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

const SLIDE_LAYOUT_ORDER: NonNullable<SessionDetail['slides'][number]['layout']>[] = [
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

function sanitizeSessionDetail(
  raw: Partial<SessionDetail>,
  safeTitle: string,
  safeSkill: string
): SessionDetail {
  const techCard = {
    objectives:
      Array.isArray(raw.techCard?.objectives) && raw.techCard.objectives.length > 0
        ? raw.techCard.objectives.map((s) => String(s)).filter(Boolean)
        : [`فهم وتطبيق ${safeSkill}`, `إتقان مهارات حصة ${safeTitle} عملياً`],
    duration:
      typeof raw.techCard?.duration === 'string' && raw.techCard.duration.trim()
        ? raw.techCard.duration.trim()
        : '90 دقيقة',
    tools:
      Array.isArray(raw.techCard?.tools) && raw.techCard.tools.length > 0
        ? raw.techCard.tools.map((s) => String(s)).filter(Boolean)
        : ['بطاقات نشاط', 'أدوات التطبيق الكشفي', 'دفتر الطليعة'],
    values:
      Array.isArray(raw.techCard?.values) && raw.techCard.values.length > 0
        ? raw.techCard.values.map((s) => String(s)).filter(Boolean)
        : ['التعاون والعمل الجماعي', 'المسؤولية والانضباط'],
  };

  const timeline =
    Array.isArray(raw.timeline) && raw.timeline.length > 0
      ? raw.timeline.map((row) => ({
          min: typeof row?.min === 'string' && row.min.trim() ? row.min.trim() : '15 د',
          activity:
            typeof row?.activity === 'string' && row.activity.trim()
              ? row.activity.trim()
              : safeTitle,
          role:
            typeof row?.role === 'string' && row.role.trim()
              ? row.role.trim()
              : 'القائد يوجه والعرفاء ينسقون الطلائع',
        }))
      : [
          { min: '0-15 د', activity: 'تجمع وافتتاح وكسر جليد', role: 'القائد يرحب ويهيئ المجموعة' },
          { min: '15-45 د', activity: `تطبيق ${safeSkill}`, role: 'شرح وتطبيق عملي مباشر' },
          { min: '45-80 د', activity: `تحدي ${safeTitle}`, role: 'منافسة وتقييم بين الطلائع' },
          { min: '80-90 د', activity: 'خلاصة وترديد الوعد', role: 'تثبيت القيم وصيحة الختام' },
        ];

  const rawSlides = Array.isArray(raw.slides) ? raw.slides : [];
  const slides = rawSlides
    .filter((s) => s && (typeof s.title === 'string' || Array.isArray(s.bullets)))
    .map((s, idx) => {
      const validLayout = SLIDE_LAYOUT_ORDER.includes(
        s.layout as NonNullable<SessionDetail['slides'][number]['layout']>
      )
        ? (s.layout as NonNullable<SessionDetail['slides'][number]['layout']>)
        : SLIDE_LAYOUT_ORDER[idx % SLIDE_LAYOUT_ORDER.length];
      return {
        layout: validLayout,
        title: typeof s.title === 'string' && s.title.trim() ? s.title.trim() : safeTitle,
        bullets:
          Array.isArray(s.bullets) && s.bullets.length > 0
            ? s.bullets.map((b) => String(b)).filter(Boolean)
            : [`محور تطبيقي في ${safeSkill}`],
        visualHint:
          typeof s.visualHint === 'string' && s.visualHint.trim()
            ? s.visualHint.trim()
            : 'عرض بصري مبسط يوضح خطوات النشاط',
        speakerNote: typeof s.speakerNote === 'string' ? s.speakerNote.trim() : '',
      };
    });

  const curriculumRefs = Array.isArray(raw.curriculumRefs)
    ? raw.curriculumRefs.map((r) => String(r).trim()).filter(Boolean)
    : [];

  return {
    techCard,
    timeline,
    slides:
      slides.length > 0
        ? slides
        : [
            {
              layout: 'cover',
              title: safeTitle,
              bullets: [safeSkill, 'حصة كشفية تفاعلية مبنية على المنهاج'],
              visualHint: 'شعار الوحدة الكشفية مع عنوان الحصة',
              speakerNote: 'افتتح الحصة بحماس وعرّف الكشافين بالهدف الرئيسي.',
            },
          ],
    curriculumRefs,
    generatedBy: 'gemini',
  };
}

const SESSION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    techCard: {
      type: Type.OBJECT,
      properties: {
        objectives: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2 إلى 3 أهداف تربوية عملية موجزة جداً.',
        },
        duration: {
          type: Type.STRING,
          description: 'المدة الإجمالية مثل: 90 دقيقة.',
        },
        tools: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'أدوات عملية محددة وموجزة للحصة.',
        },
        values: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2 إلى 3 قيم كشفية مستهدفة من الوعد والقانون.',
        },
      },
      required: ['objectives', 'duration', 'tools', 'values'],
    },
    timeline: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          min: {
            type: Type.STRING,
            description: 'النطاق الزمني مثل 0-10 د.',
          },
          activity: {
            type: Type.STRING,
            description: 'وصف موجز للنشاط الكشفي.',
          },
          role: {
            type: Type.STRING,
            description: 'دور القائد والعرفاء بإيجاز.',
          },
        },
        required: ['min', 'activity', 'role'],
      },
      description: 'تسلسل زمني من 5 فقرات يغطي مدة الحصة كاملة.',
    },
    slides: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          layout: {
            type: Type.STRING,
            description:
              'نوع التخطيط حسب الترتيب: cover ثم warmup ثم objectives ثم concept ثم steps ثم activity ثم challenge ثم values ثم closing.',
          },
          title: {
            type: Type.STRING,
            description: 'عنوان الشريحة الموجز والجذاب.',
          },
          bullets: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 إلى 4 نقاط قصيرة وممتعة مناسبة للفئة العمرية.',
          },
          visualHint: {
            type: Type.STRING,
            description: 'توجيه بصري مختصر للقائد.',
          },
          speakerNote: {
            type: Type.STRING,
            description: 'ملاحظة قصيرة ومفيدة للقائد أثناء تقديم الشريحة.',
          },
        },
        required: ['layout', 'title', 'bullets', 'visualHint', 'speakerNote'],
      },
      description:
        'من 8 إلى 9 شرائح عرض احترافية متكاملة بالترتيب: cover, warmup, objectives, concept, steps, activity, challenge, values, closing.',
    },
    curriculumRefs: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'عناوين المحاور أو الصفحات من المنهاج المرفق التي استُند إليها في إعداد العرض (2-4 عناصر).',
    },
  },
  required: ['techCard', 'timeline', 'slides'],
};

const ANNUAL_PLAN_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      week: {
        type: Type.INTEGER,
        description: 'رقم الأسبوع التسلسلي بدءاً من 1.',
      },
      date: {
        type: Type.STRING,
        description: 'تاريخ الحصة بصيغة YYYY-MM-DD.',
      },
      title: {
        type: Type.STRING,
        description: 'عنوان حصة كشفية موجز (3-6 كلمات).',
      },
      coreSkill: {
        type: Type.STRING,
        description: 'المهارة الكشفية الأساسية للحصة (2-4 كلمات).',
      },
    },
    required: ['week', 'date', 'title', 'coreSkill'],
  },
};

const CURRICULUM_INDEX_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    themes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '4 إلى 6 محاور كشفية رئيسية مستخرجة من المنهج.',
    },
    skills: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '6 إلى 10 مهارات عملية محددة من المنهج.',
    },
    values: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 إلى 5 قيم تربوية وكشفية.',
    },
    keyRules: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 إلى 5 ضوابط أو قواعد تربوية موجزة من المرجع.',
    },
    summaryNote: {
      type: Type.STRING,
      description: 'ملخص تنفيذي من جملة واحدة للمرجع الكشفي.',
    },
  },
  required: ['themes', 'skills', 'values', 'keyRules', 'summaryNote'],
};

const app = express();
app.use(express.json({ limit: '16mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/curriculum/analyze', async (req: Request, res: Response) => {
  try {
    const { scope, fileName, textExcerpt, pdfBase64 } = req.body as {
      scope?: string;
      fileName?: string;
      textExcerpt?: string;
      pdfBase64?: string;
    };

    const hasText = Boolean(textExcerpt && textExcerpt.trim().length >= 20);
    const hasBinary = Boolean(pdfBase64 && pdfBase64.length > 50);

    if (!hasText && !hasBinary) {
      res.status(400).json({ error: 'نص المنهج قصير جداً أو غير قابل للقراءة للتحليل.' });
      return;
    }

    const ai = getAiClient();

    if (hasBinary && !hasText) {
      const visionSchema = {
        type: Type.OBJECT,
        properties: {
          ...CURRICULUM_INDEX_SCHEMA.properties,
          extractedSummarySections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                ref: { type: Type.STRING, description: 'مرجع الصفحة أو القسم مثل: صفحة 1 أو محور 1' },
                text: { type: Type.STRING, description: 'النص المستخرج والمفرغ بدقة من هذا الجزء.' },
              },
              required: ['ref', 'text'],
            },
            description: 'أهم 6 إلى 12 قسماً مفصلاً من محتوى ملف PDF لتمكين البحث والإجابة الدقيقة لاحقاً.',
          },
        },
        required: [...CURRICULUM_INDEX_SCHEMA.required, 'extractedSummarySections'],
      };

      const response = await callGeminiWithFallback(ai, {
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'application/pdf',
                data: pdfBase64!,
              },
            },
            {
              text: `اقرأ ملف المنهاج الكشفي المرفق لمرحلة (${scope || 'عام'}) واسمه (${fileName || 'منهاج.pdf'}). استخرج الفهرس المرجعي الكامل (المحاور، المهارات، القيم، الضوابط، الملخص) بالإضافة إلى أهم الأقسام المفرغة نصياً بدقة في JSON.`,
            },
          ],
        },
        systemInstruction:
          'أنت خبير مناهج كشفية. اقرأ ملف PDF المرفق بدقة (حتى لو كان مصوراً) واستخلص فهرساً مرجعياً مضغوطاً وأقساماً نصية دقيقة من محتوى الملف فقط بصيغة JSON.',
        responseSchema: visionSchema,
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        themes?: string[];
        skills?: string[];
        values?: string[];
        keyRules?: string[];
        summaryNote?: string;
        extractedSummarySections?: Array<{ ref: string; text: string }>;
      };

      const sections = Array.isArray(parsed.extractedSummarySections)
        ? parsed.extractedSummarySections
        : [];
      const extractedText = sections.map((s) => `${s.ref}: ${s.text}`).join('\n\n');

      res.json({
        referenceIndex: {
          themes: parsed.themes || [],
          skills: parsed.skills || [],
          values: parsed.values || [],
          keyRules: parsed.keyRules || [],
          summaryNote: parsed.summaryNote || '',
        },
        sections,
        extractedText,
      });
      return;
    }

    const response = await callGeminiWithFallback(ai, {
      contents: `النطاق: ${scope || 'عام'} | اسم الملف: ${fileName || 'منهج.pdf'}\nمقتطف المنهج:\n${(textExcerpt || '').slice(0, 14000)}`,
      systemInstruction:
        'أنت خبير مناهج كشفية. استخلص فهرساً مرجعياً مضغوطاً ودقيقاً من النص المرفق بصيغة JSON فقط لاستخدامه كمرجع لاحق دون إطالة.',
      responseSchema: CURRICULUM_INDEX_SCHEMA,
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    res.json({ referenceIndex: parsed });
  } catch (err) {
    const { status, message } = getReadableError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/annual-plan', async (req: Request, res: Response) => {
  try {
    const { stage, goals, sessionCount, startDate, curriculumRule, preferredSkills, referenceGround } =
      req.body as {
        stage?: ScoutStage;
        goals?: string;
        sessionCount?: number;
        startDate?: string;
        curriculumRule?: string;
        preferredSkills?: string[];
        referenceGround?: string;
      };

    if (!stage || !STAGE_CURRICULUM_RULES[stage]) {
      res.status(400).json({ error: 'يرجى اختيار مرحلة كشفية صحيحة.' });
      return;
    }

    const count = Math.min(Math.max(Number(sessionCount) || 8, 4), 16);
    const safeStartDate =
      startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate)
        ? startDate
        : new Date().toISOString().slice(0, 10);
    const safeGoals = (goals || '').trim() || 'تنمية المهارات الكشفية الأساسية والعمل الجماعي.';
    const rule = (curriculumRule || '').trim() || STAGE_CURRICULUM_RULES[stage];
    const ground = (referenceGround || '').trim();
    const skillsHint =
      Array.isArray(preferredSkills) && preferredSkills.length > 0
        ? ` المهارات المقترحة: ${preferredSkills.join('، ')}.`
        : '';

    const ai = getAiClient();
    const response = await callGeminiWithFallback(ai, {
      contents: `أنشئ خطة برنامج سنوي من ${count} حصص أسبوعية تبدأ من تاريخ ${safeStartDate}. الأهداف السنوية: ${safeGoals}.${skillsHint}${ground ? `\nمرجع المنهج المعتمد: ${ground}` : ''}`,
      systemInstruction: `أنت خبير مناهج كشفية عربية. ${rule} التزم بالمرجع المعتمد إن وُجد، وبإيجاز شديد دون أي شروحات خارج JSON.`,
      responseSchema: ANNUAL_PLAN_SCHEMA,
    });

    const parsed = JSON.parse((response.text ?? '[]').trim()) as AnnualPlanItem[];
    res.json({ plan: parsed });
  } catch (err) {
    const { status, message } = getReadableError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/annual-plan/autocomplete', async (req: Request, res: Response) => {
  try {
    const { stage, goals, rows, curriculumRule, referenceGround } = req.body as {
      stage?: ScoutStage;
      goals?: string;
      rows?: AnnualPlanItem[];
      curriculumRule?: string;
      referenceGround?: string;
    };

    if (!stage || !STAGE_CURRICULUM_RULES[stage] || !Array.isArray(rows) || rows.length === 0) {
      res.status(400).json({ error: 'يرجى توفير صفوف الجدول والمرحلة لإكمال الفراغات.' });
      return;
    }

    const minimalRows = rows.map((r) => ({
      week: r.week,
      date: r.date,
      title: r.title || '',
      coreSkill: r.coreSkill || '',
    }));

    const rule = (curriculumRule || '').trim() || STAGE_CURRICULUM_RULES[stage];
    const ground = (referenceGround || '').trim();
    const ai = getAiClient();
    const response = await callGeminiWithFallback(ai, {
      contents: `الأهداف: ${goals || 'تكوين كشفي متوازن'}${ground ? `\nمرجع المنهج: ${ground}` : ''}\nالجدول الحالي JSON:\n${JSON.stringify(minimalRows)}`,
      systemInstruction: `أنت مساعد تخطيط كشفي. ${rule} أكمل الحقول الفارغة فقط ("") في الجدول استناداً إلى مرجع المنهج وبشكل متناسق مع ما كتبه القائد. لا تغيّر أي عنوان أو مهارة مكتوبة مسبقاً، وأعد المصفوفة كاملة بصيغة JSON موجزة.`,
      responseSchema: ANNUAL_PLAN_SCHEMA,
    });

    const parsed = JSON.parse((response.text ?? '[]').trim()) as AnnualPlanItem[];
    res.json({ plan: parsed });
  } catch (err) {
    const { status, message } = getReadableError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/annual-plan/suggest', async (req: Request, res: Response) => {
  try {
    const { stage, goals, rows, curriculumRule, referenceGround } = req.body as {
      stage?: ScoutStage;
      goals?: string;
      rows?: AnnualPlanItem[];
      curriculumRule?: string;
      referenceGround?: string;
    };

    if (!stage || !STAGE_CURRICULUM_RULES[stage] || !Array.isArray(rows) || rows.length === 0) {
      res.status(400).json({ error: 'يرجى توفير صفوف الجدول والمرحلة لتقديم اقتراحات.' });
      return;
    }

    const minimalRows = rows.map((r) => ({
      week: r.week,
      title: r.title || '',
      coreSkill: r.coreSkill || '',
    }));

    const rule = (curriculumRule || '').trim() || STAGE_CURRICULUM_RULES[stage];
    const ground = (referenceGround || '').trim();
    const ai = getAiClient();
    const response = await callGeminiWithFallback(ai, {
      contents: `الأهداف: ${goals || 'تكوين كشفي متوازن'}${ground ? `\nمرجع المنهاج: ${ground}` : ''}\nالصفوف الحالية JSON:\n${JSON.stringify(minimalRows)}`,
      systemInstruction: `أنت مستشار كشفي لمرحلة ${stage} فقط. ${rule} قدّم اقتراحاً موجزاً لكل أسبوع (عنوان حصة ومهارة أساسية) متناغماً مع مرجع المنهاج وسياق الجدول دون تكرار.`,
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            week: { type: Type.INTEGER },
            title: { type: Type.STRING },
            coreSkill: { type: Type.STRING },
          },
          required: ['week', 'title', 'coreSkill'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '[]').trim()) as Array<{
      week: number;
      title: string;
      coreSkill: string;
    }>;
    res.json({ suggestions: parsed });
  } catch (err) {
    const { status, message } = getReadableError(err);
    res.status(status).json({ error: message });
  }
});

const CURRICULUM_CHAT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    answer: {
      type: Type.STRING,
      description:
        'إجابة دقيقة وموجزة مستخرجة حصرياً من نصوص المنهاج المرفقة، أو عبارة الرفض الحرفية إذا لم ترد المعلومة.',
    },
    grounded: {
      type: Type.BOOLEAN,
      description: 'true فقط إذا كانت الإجابة موجودة صراحة في النصوص المرفقة، وfalse إذا كانت غير واردة.',
    },
    sources: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'مراجع الصفحات أو الأقسام التي استُخرجت منها الإجابة (مثل: صفحة 3). فارغة إذا grounded=false.',
    },
  },
  required: ['answer', 'grounded', 'sources'],
};

app.post('/api/curriculum/chat', async (req: Request, res: Response) => {
  try {
    const { stage, fileName, compactIndex, matchedExcerpts, curriculumDigest, history, question } =
      req.body as {
        stage?: ScoutStage;
        fileName?: string;
        compactIndex?: string;
        matchedExcerpts?: Array<{ ref: string; text: string }>;
        curriculumDigest?: string;
        history?: Array<{ role: 'user' | 'assistant'; text: string }>;
        question?: string;
      };

    if (!stage || !STAGE_CURRICULUM_RULES[stage] || !question?.trim()) {
      res.status(400).json({ error: 'يرجى كتابة سؤال واضح.' });
      return;
    }

    if (
      !compactIndex &&
      !curriculumDigest &&
      (!Array.isArray(matchedExcerpts) || matchedExcerpts.length === 0)
    ) {
      res.json({
        reply: {
          answer: 'هذه المعلومة غير واردة في المنهاج المرفق لهذه المرحلة.',
          grounded: false,
          sources: [],
        },
      });
      return;
    }

    const excerptBlock = (matchedExcerpts || [])
      .map((ex) => `[${ex.ref}]: ${ex.text}`)
      .join('\n\n');

    const recentHistory = (history || [])
      .slice(-4)
      .map((m) => `${m.role === 'user' ? 'القائد' : 'المساعد'}: ${m.text}`)
      .join('\n');

    const ai = getAiClient();
    const response = await callGeminiWithFallback(ai, {
      contents: `المرحلة المقفلة: ${stage} | الملف: ${fileName || 'منهاج المرحلة'}\nالفهرس المرجعي المحلل:\n${compactIndex || ''}\n\nالمقتطفات المسترجعة ذات الصلة من صفحات الملف:\n${excerptBlock}${curriculumDigest ? `\n\nنظرة شاملة من نصوص المنهاج:\n${curriculumDigest}` : ''}${recentHistory ? `\n\nسياق المحادثة الأخير:\n${recentHistory}` : ''}\n\nسؤال القائد: ${question.trim()}`,
      systemInstruction: `أنت مساعد منهاج كشفي ذكي يعمل بـ Gemini لمرحلة (${stage}) فقط. مهمتك تحليل النصوص المرفقة أعلاه (الفهرس المرجعي + المقتطفات المسترجعة + نظرة المنهاج الشاملة) والإجابة بدقة ووضوح من محتواها فقط. إذا وردت المعلومة صراحة أو ضمنياً في هذه النصوص (أو كان السؤال يطلب تلخيصاً أو شرحاً لمحور أو مهارة أو ضابط من المنهاج)، قدّم إجابة عملية منظمة واذكر أرقام الصفحات أو الأقسام في sources مع grounded=true. يُمنع جلب معلومات خارجية غير موجودة في النصوص المرفقة؛ وإذا لم ترد المعلومة نهائياً في أي جزء مرفق، اجعل grounded=false وأعد حرفياً: "هذه المعلومة غير واردة في المنهاج المرفق لهذه المرحلة."`,
      responseSchema: CURRICULUM_CHAT_SCHEMA,
    });

    const parsed = safeParseJson<{
      answer?: string;
      grounded?: boolean;
      sources?: string[];
    }>(response.text, {
      answer: 'هذه المعلومة غير واردة في المنهاج المرفق لهذه المرحلة.',
      grounded: false,
      sources: [],
    });

    const finalReply = {
      answer:
        parsed.grounded && typeof parsed.answer === 'string' && parsed.answer.trim()
          ? parsed.answer.trim()
          : 'هذه المعلومة غير واردة في المنهاج المرفق لهذه المرحلة.',
      grounded: Boolean(parsed.grounded && parsed.answer?.trim()),
      sources:
        parsed.grounded && Array.isArray(parsed.sources) && parsed.sources.length > 0
          ? parsed.sources
          : parsed.grounded && matchedExcerpts?.length
          ? [matchedExcerpts[0].ref]
          : [],
    };
    res.json({ reply: finalReply });
  } catch (err) {
    const { status, message } = getReadableError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/annual-plan/import', async (req: Request, res: Response) => {
  try {
    const { stage, startDate, textExcerpt } = req.body as {
      stage?: ScoutStage;
      startDate?: string;
      textExcerpt?: string;
    };

    if (!textExcerpt || textExcerpt.trim().length < 15) {
      res.status(400).json({ error: 'محتوى ملف البرنامج السنوي غير كافٍ للاستيراد.' });
      return;
    }

    const safeStart =
      startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate)
        ? startDate
        : new Date().toISOString().slice(0, 10);

    const ai = getAiClient();
    const response = await callGeminiWithFallback(ai, {
      contents: `المرحلة: ${stage || 'كشاف'} | تاريخ مرجعي للانطلاق إذا غابت التواريخ: ${safeStart}\nنص البرنامج السنوي المستخرج:\n${textExcerpt.slice(0, 14000)}`,
      systemInstruction:
        'أنت محلل جداول كشفية. استخرج جميع الحصص الأسبوعية من النص المرفق بصيغة JSON [{week, date, title, coreSkill}] مع ترقيم الأسابيع بدءاً من 1 وتنسيق التاريخ YYYY-MM-DD.',
      responseSchema: ANNUAL_PLAN_SCHEMA,
    });

    const parsed = JSON.parse((response.text ?? '[]').trim()) as AnnualPlanItem[];
    res.json({ plan: parsed });
  } catch (err) {
    const { status, message } = getReadableError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/annual-plan/import-image', async (req: Request, res: Response) => {
  try {
    const { stage, startDate, mimeType, base64Data } = req.body as {
      stage?: ScoutStage;
      startDate?: string;
      mimeType?: string;
      base64Data?: string;
    };

    if (!mimeType || !base64Data) {
      res.status(400).json({ error: 'الصورة المرفقة غير صالحة.' });
      return;
    }

    const safeStart =
      startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate)
        ? startDate
        : new Date().toISOString().slice(0, 10);

    const ai = getAiClient();
    const response = await callGeminiWithFallback(ai, {
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          {
            text: `اقرأ جدول البرنامج السنوي الكشفي في هذه الصورة لمرحلة (${stage || 'كشاف'}). استخرج كل صف كحصة أسبوعية بصيغة JSON [{week, date, title, coreSkill}] مع استخدام ${safeStart} كتاريخ بداية متسلسل أسبوعياً إذا لم يكن التاريخ واضحاً.`,
          },
        ],
      },
      systemInstruction:
        'أنت خبير قراءة جداول كشفية عربية مصورة أو مكتوبة بخط اليد. استخرج الحصص بدقة وإيجاز في JSON فقط.',
      responseSchema: ANNUAL_PLAN_SCHEMA,
    });

    const parsed = JSON.parse((response.text ?? '[]').trim()) as AnnualPlanItem[];
    res.json({ plan: parsed });
  } catch (err) {
    const { status, message } = getReadableError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/session', async (req: Request, res: Response) => {
  try {
    const {
      stage,
      goals,
      session,
      curriculumRule,
      referenceGround,
      leaderContext,
      customPrompt,
    } = req.body as {
      stage?: ScoutStage;
      goals?: string;
      session?: AnnualPlanItem;
      curriculumRule?: string;
      referenceGround?: string;
      leaderContext?: string;
      customPrompt?: string;
    };

    if (!stage || !STAGE_CURRICULUM_RULES[stage] || !session) {
      res.status(400).json({ error: 'بيانات الحصة أو المرحلة غير مكتملة.' });
      return;
    }

    const safeTitle =
      (session.title || '').trim() ||
      (session.coreSkill?.trim()
        ? `ورشة ${session.coreSkill.trim()}`
        : `حصة الأسبوع ${session.week || 1}`);
    const safeSkill = (session.coreSkill || '').trim() || 'المهارات الكشفية الأساسية';
    const rule = (curriculumRule || '').trim() || STAGE_CURRICULUM_RULES[stage];
    const presentationStyle = STAGE_PRESENTATION_STYLE[stage];
    const ground = (referenceGround || '').trim();
    const directive = (customPrompt || '').trim();

    const ai = getAiClient();
    const response = await callGeminiWithFallback(ai, {
      contents: `${leaderContext ? `بيانات القائد والوحدة: ${leaderContext}\n` : ''}الأسبوع ${session.week} (${session.date}) | عنوان الحصة: ${safeTitle} | المهارة الأساسية: ${safeSkill} | أهداف البرنامج: ${goals || 'تكوين كشفي متوازن'}${directive ? `\nتوجيه خاص من القائد لـ Gemini: ${directive}` : ''}${ground ? `\nمرجع المنهاج والمقتطفات:\n${ground}` : ''}`,
      systemInstruction: `أنت مصمم عروض كشفية محترف مدعوم بـ Gemini. ${rule} ${presentationStyle} استند مباشرة إلى مرجع المنهاج المرفق واذكر المراجع المستخدمة في curriculumRefs. أنشئ بطاقة فنية موجزة، وتوزيعاً زمنياً واقعياً (90 دقيقة)، وعرضاً تقديمياً احترافياً ممتعاً ومتكاملاً من 9 شرائح بالترتيب: cover, warmup, objectives, concept, steps, activity, challenge, values, closing.${directive ? ` نفّذ توجيه القائد الخاص بدقة في تصميم الشرائح والأنشطة.` : ''}`,
      responseSchema: SESSION_SCHEMA,
    });

    const parsed = safeParseJson<Partial<SessionDetail>>(response.text, {});
    const detail = sanitizeSessionDetail(parsed, safeTitle, safeSkill);
    res.json({ detail });
  } catch (err) {
    const { status, message } = getReadableError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/session/refine', async (req: Request, res: Response) => {
  try {
    const { stage, session, currentDetail, instruction, curriculumRule, referenceGround } =
      req.body as {
        stage?: ScoutStage;
        session?: AnnualPlanItem;
        currentDetail?: SessionDetail;
        instruction?: string;
        curriculumRule?: string;
        referenceGround?: string;
      };

    if (!stage || !STAGE_CURRICULUM_RULES[stage] || !currentDetail || !instruction?.trim()) {
      res.status(400).json({ error: 'يرجى كتابة تعديل واضح لتحديث الحصة.' });
      return;
    }

    const safeTitle = (session?.title || '').trim() || `حصة الأسبوع ${session?.week || 1}`;
    const safeSkill = (session?.coreSkill || '').trim() || 'المهارات الكشفية الأساسية';
    const rule = (curriculumRule || '').trim() || STAGE_CURRICULUM_RULES[stage];
    const presentationStyle = STAGE_PRESENTATION_STYLE[stage];
    const ground = (referenceGround || '').trim();
    const ai = getAiClient();
    const response = await callGeminiWithFallback(ai, {
      contents: `الحصة: ${safeTitle} (${safeSkill})${ground ? `\nمرجع المنهاج والمقتطفات:\n${ground}` : ''}\nالتعديل المطلوب من القائد لـ Gemini: ${instruction.trim()}\nالحصة الحالية JSON:\n${JSON.stringify(currentDetail)}`,
      systemInstruction: `أنت مصمم حصص وعروض كشفية تعمل بـ Gemini. ${rule} ${presentationStyle} طبّق التعديل المطلوب بدقة على البطاقة الفنية والتوزيع الزمني والشرائح مع الحفاظ على بنية عرض شاملة من 9 شرائح بالترتيب cover, warmup, objectives, concept, steps, activity, challenge, values, closing وتحديث curriculumRefs.`,
      responseSchema: SESSION_SCHEMA,
    });

    const parsed = safeParseJson<Partial<SessionDetail>>(response.text, currentDetail);
    const detail = sanitizeSessionDetail(parsed, safeTitle, safeSkill);
    res.json({ detail });
  } catch (err) {
    const { status, message } = getReadableError(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    app.use('/{*path}', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) {
        next();
        return;
      }
      try {
        const indexPath = path.resolve(__dirname, 'index.html');
        const template = fs.readFileSync(indexPath, 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KashafAI server listening on http://localhost:${PORT}`);
  });
}

startServer();
