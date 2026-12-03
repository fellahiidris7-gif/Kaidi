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

  const TEAL = '0A4A4A';
  const BEIGE = 'E4CEA8';
  const CANVAS = 'FAF9F6';
  const INK = '161B1B';
  const MUTED = '5A6464';

  detail.slides.forEach((slideData, idx) => {
    const slide = pptx.addSlide();
    const isCover = idx === 0 || slideData.layout === 'cover';

    slide.background = { color: isCover ? TEAL : CANVAS };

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

    slide.addText(`0${idx + 1} / 0${detail.slides.length}`, {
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
      color: isCover ? 'FFFFFF' : TEAL,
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
      fill: { color: isCover ? BEIGE : TEAL },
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
      h: 2.3,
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
