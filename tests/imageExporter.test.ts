import { describe, expect, it } from 'vitest';
import { wrapTextLines } from '../src/utils/imageExporter';

describe('imageExporter helpers', () => {
  it('wraps long room lists cleanly without dropping tokens', () => {
    const text = 'Tòa Nhà G: 311, 314, 316, 401, 402, 403, 404 (7 phòng)';
    const lines = wrapTextLines(text, 20, (candidate) => candidate.length);

    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((line) => line.length <= 20)).toBe(true);
    expect(lines.join(' ')).toBe(text);
  });

  it('returns an em-dash placeholder for empty strings', () => {
    expect(wrapTextLines('   ', 40, (s) => s.length)).toEqual(['—']);
  });
});
