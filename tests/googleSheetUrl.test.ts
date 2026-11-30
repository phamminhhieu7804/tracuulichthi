import { describe, expect, it } from 'vitest';
import { parseGoogleSheetUrl } from '../src/utils/googleSheetUrl';

describe('googleSheetUrl', () => {
  it('extracts spreadsheetId and gid from standard Google Sheets edit URLs', () => {
    const parsed = parseGoogleSheetUrl(
      'https://docs.google.com/spreadsheets/d/1VA2g9eRLnFDLP_W6MhKx3Upm3XTmbk78uvhwfCkDmc0/edit?gid=12#gid=12'
    );

    expect(parsed.spreadsheetId).toBe('1VA2g9eRLnFDLP_W6MhKx3Upm3XTmbk78uvhwfCkDmc0');
    expect(parsed.gid).toBe('12');
    expect(parsed.xlsxUrl).toBe(
      'https://docs.google.com/spreadsheets/d/1VA2g9eRLnFDLP_W6MhKx3Upm3XTmbk78uvhwfCkDmc0/export?format=xlsx&gid=12'
    );
    expect(parsed.csvUrl).toBe(
      'https://docs.google.com/spreadsheets/d/1VA2g9eRLnFDLP_W6MhKx3Upm3XTmbk78uvhwfCkDmc0/gviz/tq?tqx=out:csv&gid=12'
    );
  });

  it('supports hash-only gid and published Google Sheets URLs', () => {
    const hashOnly = parseGoogleSheetUrl(
      'https://docs.google.com/spreadsheets/d/abc123_XYZ/edit#gid=456'
    );
    expect(hashOnly.gid).toBe('456');

    const pub = parseGoogleSheetUrl(
      'https://docs.google.com/spreadsheets/d/e/2PACX-1vTest/pubhtml?gid=9'
    );
    expect(pub.xlsxUrl).toContain('/pub?output=xlsx&gid=9');
    expect(pub.csvUrl).toContain('/pub?output=csv&gid=9');
  });

  it('rejects non-Google-Sheets or malformed URLs with clear Vietnamese errors', () => {
    expect(() => parseGoogleSheetUrl('')).toThrow(/Vui lòng nhập đường dẫn/);
    expect(() => parseGoogleSheetUrl('not-a-url')).toThrow(/Đường dẫn không hợp lệ/);
    expect(() => parseGoogleSheetUrl('https://evil.example.com/sheet')).toThrow(
      /Hiện chỉ hỗ trợ đường dẫn Google Sheets/
    );
  });
});
