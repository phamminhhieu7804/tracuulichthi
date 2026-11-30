import { describe, expect, it } from 'vitest';
import {
  buildExamTimestamp,
  parseExamTime,
  parseVietnameseDate,
} from '../src/utils/dateTimeParser';

describe('dateTimeParser utilities', () => {
  it('parses Vietnamese weekday + dd/mm/yyyy and short dd/mm/yy formats', () => {
    const result = parseVietnameseDate('Thứ 6, 18/12/2026');
    expect(result.dateISO).toBe('2026-12-18');
    expect(result.displayRaw).toBe('Thứ 6, 18/12/2026');

    const shortYear = parseVietnameseDate('14/12/26');
    expect(shortYear.dateISO).toBe('2026-12-14');
    expect(shortYear.displayRaw).toContain('14/12/2026');
  });

  it('rejects impossible calendar dates such as 31/02/2026', () => {
    const result = parseVietnameseDate('31/02/2026');
    expect(result.dateISO).toBeNull();
  });

  it('parses Excel numeric serial dates', () => {
    // 46374 corresponds to 2026-12-18 in Excel 1900 date system.
    const result = parseVietnameseDate(46374);
    expect(result.dateISO).toBe('2026-12-18');
  });

  it('parses Vietnamese time formats and Excel fractional day values', () => {
    expect(parseExamTime('13h30').minutes).toBe(810);
    expect(parseExamTime('09h30').minutes).toBe(570);
    expect(parseExamTime('7h').minutes).toBe(420);
    expect(parseExamTime('14:45').minutes).toBe(885);
    expect(parseExamTime(0.5625)).toEqual({ minutes: 810, displayRaw: '13h30' });
  });

  it('builds chronological timestamps that order morning before afternoon', () => {
    const morning = buildExamTimestamp('2026-12-18', 570);
    const afternoon = buildExamTimestamp('2026-12-18', 810);
    expect(morning).not.toBeNull();
    expect(afternoon).not.toBeNull();
    expect(morning!).toBeLessThan(afternoon!);
  });
});
