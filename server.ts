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

function getReadableError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      message: 'مفتاح API غير صالح أو لا يملك الصلاحية. يرجى مراجعة إعدادات Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return {
      status: 429,
      message: 'تم تجاوز حد الطلبات مؤقتاً. يرجى المحاولة بعد قليل.',
    };
  }
  return {
    status: 500,
    message: msg || 'حدث خطأ أثناء الاتصال بالنموذج الذكي.',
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
            description: 'نوع التخطيط بالضبط حسب الترتيب: cover ثم objectives ثم steps ثم challenge ثم closing.',
          },
          title: {
            type: Type.STRING,
            description: 'عنوان الشريحة الموجز والجذاب.',
          },
          bullets: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3 نقاط قصيرة وممتعة مناسبة للفئة العمرية.',
          },
          visualHint: {
            type: Type.STRING,
            description: 'توجيه بصري مختصر للقائد.',
          },
          speakerNote: {
            type: Type.STRING,
            description: 'ملاحظة قصيرة جداً للقائد أثناء تقديم الشريحة.',
          },
        },
        required: ['layout', 'title', 'bullets', 'visualHint', 'speakerNote'],
      },
      description: 'بالضبط 5 شرائح عرض احترافية مرتبة: cover, objectives, steps, challenge, closing.',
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
app.use(express.json({ limit: '8mb' }));

app.post('/api/curriculum/analyze', async (req: Request, res: Response) => {
  try {
    const { scope, fileName, textExcerpt } = req.body as {
      scope?: string;
      fileName?: string;
      textExcerpt?: string;
    };

    if (!textExcerpt || textExcerpt.trim().length < 20) {
      res.status(400).json({ error: 'نص المنهج قصير جداً للتحليل.' });
      return;
    }

    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `النطاق: ${scope || 'عام'} | اسم الملف: ${fileName || 'منهج.pdf'}\nمقتطف المنهج:\n${textExcerpt.slice(0, 12000)}`,
      config: {
        systemInstruction:
          'أنت خبير مناهج كشفية. استخلص فهرساً مرجعياً مضغوطاً وموجزاً جداً من النص المرفق بصيغة JSON فقط لاستخدامه كمرجع لاحق دون إطالة.',
        responseMimeType: 'application/json',
        responseSchema: CURRICULUM_INDEX_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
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
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `أنشئ خطة برنامج سنوي من ${count} حصص أسبوعية تبدأ من تاريخ ${safeStartDate}. الأهداف السنوية: ${safeGoals}.${skillsHint}${ground ? `\nمرجع المنهج المعتمد: ${ground}` : ''}`,
      config: {
        systemInstruction: `أنت خبير مناهج كشفية عربية. ${rule} التزم بالمرجع المعتمد إن وُجد، وبإيجاز شديد دون أي شروحات خارج JSON.`,
        responseMimeType: 'application/json',
        responseSchema: ANNUAL_PLAN_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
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
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `الأهداف: ${goals || 'تكوين كشفي متوازن'}${ground ? `\nمرجع المنهج: ${ground}` : ''}\nالجدول الحالي JSON:\n${JSON.stringify(minimalRows)}`,
      config: {
        systemInstruction: `أنت مساعد تخطيط كشفي. ${rule} أكمل الحقول الفارغة فقط ("") في الجدول استناداً إلى مرجع المنهج وبشكل متناسق مع ما كتبه القائد. لا تغيّر أي عنوان أو مهارة مكتوبة مسبقاً، وأعد المصفوفة كاملة بصيغة JSON موجزة.`,
        responseMimeType: 'application/json',
        responseSchema: ANNUAL_PLAN_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const parsed = JSON.parse((response.text ?? '[]').trim()) as AnnualPlanItem[];
    res.json({ plan: parsed });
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
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `المرحلة: ${stage || 'كشاف'} | تاريخ مرجعي للانطلاق إذا غابت التواريخ: ${safeStart}\nنص البرنامج السنوي المستخرج:\n${textExcerpt.slice(0, 14000)}`,
      config: {
        systemInstruction:
          'أنت محلل جداول كشفية. استخرج جميع الحصص الأسبوعية من النص المرفق بصيغة JSON [{week, date, title, coreSkill}] مع ترقيم الأسابيع بدءاً من 1 وتنسيق التاريخ YYYY-MM-DD.',
        responseMimeType: 'application/json',
        responseSchema: ANNUAL_PLAN_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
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
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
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
      config: {
        systemInstruction:
          'أنت خبير قراءة جداول كشفية عربية مصورة أو مكتوبة بخط اليد. استخرج الحصص بدقة وإيجاز في JSON فقط.',
        responseMimeType: 'application/json',
        responseSchema: ANNUAL_PLAN_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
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
    const { stage, goals, session, curriculumRule, referenceGround, leaderContext } = req.body as {
      stage?: ScoutStage;
      goals?: string;
      session?: AnnualPlanItem;
      curriculumRule?: string;
      referenceGround?: string;
      leaderContext?: string;
    };

    if (!stage || !STAGE_CURRICULUM_RULES[stage] || !session?.title) {
      res.status(400).json({ error: 'بيانات الحصة أو المرحلة غير مكتملة.' });
      return;
    }

    const rule = (curriculumRule || '').trim() || STAGE_CURRICULUM_RULES[stage];
    const presentationStyle = STAGE_PRESENTATION_STYLE[stage];
    const ground = (referenceGround || '').trim();
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `${leaderContext ? `بيانات القائد والوحدة: ${leaderContext}\n` : ''}الأسبوع ${session.week} (${session.date}) | عنوان الحصة: ${session.title} | المهارة الأساسية: ${session.coreSkill} | أهداف البرنامج: ${goals || 'تكوين كشفي متوازن'}${ground ? `\nمرجع المنهج: ${ground}` : ''}`,
      config: {
        systemInstruction: `أنت محلل ومصمم عروض كشفية محترف. ${rule} ${presentationStyle} التزم بمرجع المنهج إن وُجد. أنشئ بطاقة تقنية موجزة، وتوزيعاً زمنياً واقعياً (90 دقيقة)، وعرضاً تقديمياً احترافياً ممتعاً من 5 شرائح بالضبط بالترتيب: cover, objectives, steps, challenge, closing.`,
        responseMimeType: 'application/json',
        responseSchema: SESSION_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as SessionDetail;
    res.json({ detail: parsed });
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

    const rule = (curriculumRule || '').trim() || STAGE_CURRICULUM_RULES[stage];
    const presentationStyle = STAGE_PRESENTATION_STYLE[stage];
    const ground = (referenceGround || '').trim();
    const ai = getAiClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `الحصة: ${session?.title || ''} (${session?.coreSkill || ''})${ground ? `\nمرجع المنهج: ${ground}` : ''}\nالتعديل المطلوب: ${instruction.trim()}\nالحصة الحالية JSON:\n${JSON.stringify(currentDetail)}`,
      config: {
        systemInstruction: `أنت مصمم حصص وعروض كشفية. ${rule} ${presentationStyle} طبّق التعديل المطلوب بدقة مع الحفاظ على 5 شرائح بالترتيب cover, objectives, steps, challenge, closing.`,
        responseMimeType: 'application/json',
        responseSchema: SESSION_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as SessionDetail;
    res.json({ detail: parsed });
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
