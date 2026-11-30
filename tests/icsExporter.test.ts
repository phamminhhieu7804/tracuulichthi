import { describe, expect, it } from 'vitest';
import { createSampleSummary } from '../src/utils/sampleData';
import { buildIcsContent, formatIcsDateTime } from '../src/utils/icsExporter';

describe('icsExporter', () => {
  it('formats local iCalendar timestamps accurately with duration offset', () => {
    expect(formatIcsDateTime('2026-12-18', 810, 0)).toBe('20261218T133000');
    expect(formatIcsDateTime('2026-12-18', 810, 90)).toBe('20261218T150000');
  });

  it('builds valid VCALENDAR events including personal room and VALARM reminders', () => {
    const sample = createSampleSummary();
    const jap = sample.records[0];
    const ics = buildIcsContent([jap], {
      [jap.id]: {
        examId: jap.id,
        isPinned: true,
        personalRoom: 'Phòng G-414',
        content: 'Mang bút chì 2B',
        remindDaysBefore: [1, 0],
        updatedAt: '2026-11-30T09:00:00.000Z',
      },
    });

    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('SUMMARY:Thi JAP 282 - Tiếng Nhật Nâng Cao 2');
    expect(ics).toContain('LOCATION:Phòng G-414 — Hòa Khánh Nam');
    expect(ics).toContain('TRIGGER:-P1D');
    expect(ics).toContain('TRIGGER:-PT2H');
    expect(ics).toContain('END:VCALENDAR');
  });
});
