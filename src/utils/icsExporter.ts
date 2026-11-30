import type { ExamNote, ExamRecord } from '../types/exam';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

/**
 * Formats an ISO date and minute offset into an iCalendar local datetime string.
 */
export function formatIcsDateTime(
  dateISO: string,
  timeMinutes: number | null,
  durationOffsetMinutes = 0
): string {
  const [year, month, day] = dateISO.split('-').map(Number);
  const startMinutes = timeMinutes ?? 480;
  const date = new Date(year, month - 1, day, 0, startMinutes + durationOffsetMinutes, 0);
  return (
    `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}${pad2(date.getMinutes())}00`
  );
}

function formatUtcStamp(date: Date = new Date()): string {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  );
}

function buildEventLines(
  record: ExamRecord,
  note: ExamNote | undefined,
  dtStamp: string
): string[] {
  if (!record.examDateISO) {
    return [];
  }

  const dtStart = formatIcsDateTime(record.examDateISO, record.examTimeMinutes, 0);
  const dtEnd = formatIcsDateTime(record.examDateISO, record.examTimeMinutes, 90);
  const roomPart = note?.personalRoom ? `${note.personalRoom} — ` : `${record.rooms} — `;
  const locationText = `${roomPart}${record.location}`.trim();
  const descriptionParts = [
    record.blockAndFormat,
    `Phòng: ${record.rooms}`,
    note?.content ? `Ghi chú: ${note.content}` : '',
  ].filter(Boolean);

  return [
    'BEGIN:VEVENT',
    `UID:${escapeIcsText(record.id)}@exam-schedule-finder`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(`Thi ${record.subjectCode} - ${record.subjectName}`)}`,
    `LOCATION:${escapeIcsText(locationText)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Nhắc lịch thi ${record.subjectCode} ngày mai`)}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Sắp đến giờ thi ${record.subjectCode}`)}`,
    'TRIGGER:-PT2H',
    'END:VALARM',
    'END:VEVENT',
  ];
}

/**
 * Generates an RFC 5545 iCalendar string for the provided exams with 1-day and 2-hour reminders.
 */
export function buildIcsContent(
  records: ExamRecord[],
  notes: Record<string, ExamNote>
): string {
  const dtStamp = formatUtcStamp();
  const events = records.flatMap((record) =>
    buildEventLines(record, notes[record.id], dtStamp)
  );

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Exam Schedule Finder//VI',
    'CALSCALE:GREGORIAN',
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');
}

/**
 * Triggers a browser download for a generated .ics calendar file.
 */
export function downloadIcsFile(
  content: string,
  fileName = 'lich-thi-cua-toi.ics'
): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}
