import type { ExamNote, ExamRecord } from '../types/exam';
import { getCountdownStatus } from './countdown';

export interface CardDetailLine {
  label: string;
  lines: string[];
}

export interface MeasuredCard {
  record: ExamRecord;
  countdownLabel: string;
  urgency: string;
  titleLines: string[];
  details: CardDetailLine[];
  noteLines: string[];
  height: number;
}

const CANVAS_WIDTH = 880;
const OUTER_PAD = 32;
const CARD_PAD = 22;
const CARD_GAP = 16;
const LABEL_WIDTH = 164;
const LINE_HEIGHT = 22;

/**
 * Splits text into wrapped lines that fit within maxWidth using the given measurement callback.
 */
export function wrapTextLines(
  text: string,
  maxWidth: number,
  measureWidth: (candidate: string) => number
): string[] {
  const clean = text.trim();
  if (!clean) {
    return ['—'];
  }
  const words = clean.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (measureWidth(next) <= maxWidth || !current) {
      current = next;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

function buildDetailLines(
  record: ExamRecord,
  valueWidth: number,
  measure: (s: string) => number
): CardDetailLine[] {
  return [
    { label: 'Địa điểm', lines: wrapTextLines(record.location, valueWidth, measure) },
    { label: 'Phòng thi', lines: wrapTextLines(record.rooms, valueWidth, measure) },
    {
      label: 'Khối thi & Hình thức',
      lines: wrapTextLines(record.blockAndFormat, valueWidth, measure),
    },
  ];
}

function measureCard(
  ctx: CanvasRenderingContext2D,
  record: ExamRecord,
  note: ExamNote | undefined
): MeasuredCard {
  const cardInnerWidth = CANVAS_WIDTH - OUTER_PAD * 2 - CARD_PAD * 2;
  const status = getCountdownStatus(record.examDateISO);

  ctx.font = '700 17px Inter, system-ui, sans-serif';
  const titleText = record.subjectCode
    ? `${record.subjectCode}  ${record.subjectName}`
    : record.subjectName;
  const titleLines = wrapTextLines(
    titleText,
    cardInnerWidth,
    (s) => ctx.measureText(s).width
  );

  ctx.font = '400 15px Inter, system-ui, sans-serif';
  const measure = (s: string) => ctx.measureText(s).width;
  const details = buildDetailLines(record, cardInnerWidth - LABEL_WIDTH, measure);
  const noteItems = [
    note?.personalRoom ? `Phòng của tôi: ${note.personalRoom}` : '',
    note?.content ? `Ghi chú: ${note.content}` : '',
  ].filter(Boolean);
  const noteLines = noteItems.flatMap((item) =>
    wrapTextLines(item, cardInnerWidth - 24, measure)
  );

  const detailRowCount = details.reduce((sum, d) => sum + d.lines.length, 0);
  const noteHeight = noteLines.length > 0 ? noteLines.length * 20 + 24 : 0;
  const height =
    CARD_PAD * 2 +
    44 +
    titleLines.length * 24 +
    detailRowCount * LINE_HEIGHT +
    12 +
    noteHeight;

  return {
    record,
    countdownLabel: status.label,
    urgency: status.urgency,
    titleLines,
    details,
    noteLines,
    height,
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.closePath();
}

function getBadgeColors(urgency: string): { bg: string; text: string } {
  if (urgency === 'today') return { bg: '#FEE2E2', text: '#B91C1C' };
  if (urgency === 'soon') return { bg: '#FEF3C7', text: '#B45309' };
  if (urgency === 'past') return { bg: '#F1F5F9', text: '#475569' };
  return { bg: '#EFF6FF', text: '#2563EB' };
}

function drawCardHeader(
  ctx: CanvasRenderingContext2D,
  card: MeasuredCard,
  x: number,
  y: number
): number {
  ctx.font = '600 13px Inter, system-ui, sans-serif';
  const badgeW = ctx.measureText(card.countdownLabel).width + 20;
  const badgeColors = getBadgeColors(card.urgency);
  ctx.fillStyle = badgeColors.bg;
  drawRoundedRect(ctx, x, y, badgeW, 24, 12);
  ctx.fill();
  ctx.fillStyle = badgeColors.text;
  ctx.fillText(card.countdownLabel, x + 10, y + 16);

  ctx.fillStyle = '#0F172A';
  ctx.font = '500 14px "JetBrains Mono", ui-monospace, monospace';
  const dateText = `${card.record.examDateRaw || 'Chưa rõ ngày'}${
    card.record.examTimeRaw ? ` • ${card.record.examTimeRaw}` : ''
  }`;
  ctx.fillText(dateText, x + badgeW + 12, y + 16);

  let nextY = y + 36;
  ctx.font = '700 17px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#0F172A';
  card.titleLines.forEach((line) => {
    ctx.fillText(line, x, nextY + 14);
    nextY += 24;
  });
  return nextY + 10;
}

function drawCard(
  ctx: CanvasRenderingContext2D,
  card: MeasuredCard,
  startY: number
): void {
  const cardX = OUTER_PAD;
  const cardW = CANVAS_WIDTH - OUTER_PAD * 2;
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, cardX, startY, cardW, card.height, 12);
  ctx.fill();
  ctx.stroke();

  const x = cardX + CARD_PAD;
  let y = drawCardHeader(ctx, card, x, startY + CARD_PAD);

  card.details.forEach((detail) => {
    ctx.font = '700 14px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.fillText(detail.label, x, y + 14);

    ctx.font = '400 15px Inter, system-ui, sans-serif';
    detail.lines.forEach((line) => {
      ctx.fillText(line, x + LABEL_WIDTH, y + 14);
      y += LINE_HEIGHT;
    });
    y += 6;
  });

  if (card.noteLines.length > 0) {
    const boxH = card.noteLines.length * 20 + 16;
    ctx.fillStyle = '#F1F5F9';
    drawRoundedRect(ctx, x, y + 4, cardW - CARD_PAD * 2, boxH, 8);
    ctx.fill();
    ctx.font = '500 14px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#0F172A';
    let ny = y + 22;
    card.noteLines.forEach((line) => {
      ctx.fillText(line, x + 12, ny);
      ny += 20;
    });
  }
}

/**
 * Renders the provided exam cards into a high-resolution PNG image and triggers download.
 */
export async function exportScheduleAsImage(
  records: ExamRecord[],
  notes: Record<string, ExamNote>,
  fileName = 'lich-thi-cua-toi.png'
): Promise<void> {
  if ('fonts' in document) {
    await document.fonts.ready;
  }
  const measureCtx = document.createElement('canvas').getContext('2d');
  if (!measureCtx) {
    throw new Error('Trình duyệt không hỗ trợ xuất hình ảnh.');
  }

  const cards = records.map((record) =>
    measureCard(measureCtx, record, notes[record.id])
  );
  const headerHeight = 68;
  const cardsTotalHeight = cards.reduce((sum, c) => sum + c.height + CARD_GAP, 0);
  const totalHeight =
    OUTER_PAD * 2 + headerHeight + Math.max(0, cardsTotalHeight - CARD_GAP);

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH * 2;
  canvas.height = totalHeight * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không thể khởi tạo khung vẽ hình ảnh.');
  }

  ctx.scale(2, 2);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, CANVAS_WIDTH, totalHeight);
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 24px Inter, system-ui, sans-serif';
  ctx.fillText('Lịch Thi Của Tôi', OUTER_PAD, OUTER_PAD + 24);
  ctx.fillStyle = '#475569';
  ctx.font = '400 14px Inter, system-ui, sans-serif';
  ctx.fillText(
    `${records.length} môn thi • Sắp xếp ngày thi trước lên đầu`,
    OUTER_PAD,
    OUTER_PAD + 48
  );

  let y = OUTER_PAD + headerHeight;
  cards.forEach((card) => {
    drawCard(ctx, card, y);
    y += card.height + CARD_GAP;
  });

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png')
  );
  if (!blob) throw new Error('Không thể tạo file hình ảnh.');
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}
