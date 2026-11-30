import { describe, expect, it } from 'vitest';
import {
  buildSearchIndex,
  compactToken,
  matchesSearchQuery,
  normalizeVietnamese,
} from '../src/utils/vietnameseText';

describe('vietnameseText utilities', () => {
  it('normalizes Vietnamese diacritics and đ/Đ accurately', () => {
    expect(normalizeVietnamese('  Tiếng   Nhật Đọc Hiểu  ')).toBe('tieng nhat doc hieu');
    expect(normalizeVietnamese('Hòa Khánh Nam')).toBe('hoa khanh nam');
  });

  it('compacts subject codes to allow spaceless matching', () => {
    expect(compactToken('CS 303')).toBe('cs303');
    expect(compactToken('JAP-282')).toBe('jap282');
  });

  it('matches multi-token queries across fields regardless of accents or spacing', () => {
    const index = buildSearchIndex([
      'CS 303',
      'Phân Tích & Thiết Kế Hệ Thống',
      'Hòa Khánh Nam',
      'Tòa Nhà G: 414, 501',
    ]);

    expect(matchesSearchQuery(index, 'cs303')).toBe(true);
    expect(matchesSearchQuery(index, 'CS 303')).toBe(true);
    expect(matchesSearchQuery(index, 'phan tich hoa khanh 414')).toBe(true);
    expect(matchesSearchQuery(index, 'cs303 999')).toBe(false);
    expect(matchesSearchQuery(index, '   ')).toBe(true);
  });

  it('does not falsely match course codes across unrelated room and block columns', () => {
    const engIndex = buildSearchIndex([
      'ENG 168',
      'Listening - Level 2',
      'Hòa Khánh Nam',
      'Tòa Nhà G (208-209-302-303-304)',
      'Nghe, Trắc nghiệm — ENG 168 (AC-AK-AM-CS-CU)',
    ]);

    expect(matchesSearchQuery(engIndex, 'CS 303')).toBe(false);
    expect(matchesSearchQuery(engIndex, 'cs303')).toBe(false);
    expect(matchesSearchQuery(engIndex, 'ENG 168 303')).toBe(true);
  });
});
