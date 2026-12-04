import PptxGenJS from 'pptxgenjs';
import type { ScoutStage, SessionDetail } from '../types';

export async function exportSessionToPptx(
  sessionTitle: string,
  stage: ScoutStage,
  unitName: string,
  detail: SessionDetail
): Promise<void> {
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.rtlMode = true;
  pptx.title = sessionTitle;
  pptx.subject = `حصة كشفية - مرحلة ${stage}`;

  const TEAL = '0B5252';
  const BEIGE = 'E4CEA8';
  const SAND_DARK = '9E6B24';
  const CANVAS = 'F6F7F5';
  const WARM_BG = 'FAF7F0';
  const INK = '111816';
  const MUTED = '54615D';

  const totalPadded = String(detail.slides.length).padStart(2, '0');

  detail.slides.forEach((slideData, idx) => {
    const slide = pptx.addSlide();
    const isCover = idx === 0 || slideData.layout === 'cover';
    const isChallenge = slideData.layout === 'challenge' || slideData.layout === 'warmup';

    slide.background = { color: isCover ? TEAL : isChallenge ? WARM_BG : CANVAS };

    // Top subtle header bar
    slide.addText(`${unitName} · مرحلة ${stage}`, {
      x: 0.6,
      y: 0.35,
      w: 6.5,
      h: 0.35,
      fontSize: 11,
      color: isCover ? BEIGE : MUTED,
      align: 'right',
      fontFace: 'Cairo',
      rtlMode: true,
    });

    const currentPadded = String(idx + 1).padStart(2, '0');
    slide.addText(`${currentPadded} / ${totalPadded}`, {
      x: 8.2,
      y: 0.35,
      w: 1.2,
      h: 0.35,
      fontSize: 11,
      color: isCover ? BEIGE : MUTED,
      align: 'left',
      fontFace: 'Cairo',
    });

    // Slide Title
    slide.addText(slideData.title, {
      x: 0.6,
      y: isCover ? 1.35 : 0.95,
      w: 8.8,
      h: 0.85,
      fontSize: isCover ? 28 : 22,
      bold: true,
      color: isCover ? 'FFFFFF' : isChallenge ? SAND_DARK : TEAL,
      align: 'right',
      fontFace: 'Cairo',
      rtlMode: true,
    });

    // Accent divider bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 7.6,
      y: isCover ? 2.25 : 1.85,
      w: 1.8,
      h: 0.06,
      fill: { color: isCover ? BEIGE : isChallenge ? SAND_DARK : TEAL },
    });

    // Bullets
    const bulletItems = slideData.bullets.map((b) => ({
      text: b,
      options: {
        bullet: { code: '2022' },
        color: isCover ? 'F4F1EA' : INK,
        fontSize: isCover ? 16 : 15,
        breakLine: true,
        paraSpaceAfter: 10,
      },
    }));

    slide.addText(bulletItems, {
      x: 0.8,
      y: isCover ? 2.55 : 2.15,
      w: 8.6,
      h: 2.35,
      align: 'right',
      fontFace: 'Cairo',
      rtlMode: true,
      valign: 'top',
    });

    // Footer visual hint
    slide.addText(`توجيه العرض: ${slideData.visualHint}`, {
      x: 0.6,
      y: 4.95,
      w: 8.8,
      h: 0.35,
      fontSize: 10,
      color: isCover ? BEIGE : MUTED,
      align: 'right',
      fontFace: 'Cairo',
      rtlMode: true,
    });

    if (slideData.speakerNote) {
      slide.addNotes(slideData.speakerNote);
    }
  });

  const safeFile = sessionTitle.replace(/[\\/:*?"<>|]/g, '-').slice(0, 48) || 'scout-session';
  await pptx.writeFile({ fileName: `${safeFile}.pptx` });
}
