import * as XLSX from 'xlsx';
import { describe, expect, it } from 'vitest';
import { parseExamWorkbook } from '../src/utils/excelParser';

function buildWorkbookBuffer(rows: unknown[][], merges: XLSX.Range[] = []): ArrayBuffer {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  if (merges.length > 0) {
    sheet['!merges'] = merges;
  }
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'LichThi');
  const data = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return data;
}

describe('excelParser', () => {
  it('detects offset header rows and parses all 7 columns including merged dates', () => {
    const rows = [
      ['TRƯỜNG ĐẠI HỌC', '', '', '', '', '', ''],
      ['LỊCH THI HỌC KỲ 1', '', '', '', '', '', ''],
      [
        'Mã môn',
        'Tên môn',
        'Ngày thi',
        'Giờ thi',
        'Địa điểm',
        'Phòng thi',
        'Khối thi & Hình thức',
      ],
      [
        'JAP 282',
        'Tiếng Nhật Nâng Cao 2',
        'Thứ 6, 18/12/2026',
        '13h30',
        'Hòa Khánh Nam',
        'Tòa Nhà G: 414, 501, 502, 503 (4 phòng)',
        'JAP 282 (A-C-E) — Nghe, Trắc nghiệm + Tự luận, Phòng LT',
      ],
      [
        'CS 303',
        'Phân Tích & Thiết Kế Hệ Thống',
        '',
        '15h30',
        'Hòa Khánh Nam',
        'Tòa Nhà G: 311, 314 (24 phòng)',
        'CS 303 (A-AA) — Tự luận, Phòng LT',
      ],
    ];

    const merges: XLSX.Range[] = [{ s: { r: 3, c: 2 }, e: { r: 4, c: 2 } }];
    const buffer = buildWorkbookBuffer(rows, merges);
    const summary = parseExamWorkbook(buffer, 'lich-thi.xlsx');

    expect(summary.records).toHaveLength(2);
    expect(summary.records[0].subjectCode).toBe('JAP 282');
    expect(summary.records[1].examDateISO).toBe('2026-12-18');
    expect(summary.records[1].examTimeMinutes).toBe(930);
  });

  it('throws a clear Vietnamese error when no valid schedule header exists', () => {
    const buffer = buildWorkbookBuffer([
      ['Cot A', 'Cot B'],
      ['1', '2'],
    ]);
    expect(() => parseExamWorkbook(buffer, 'invalid.xlsx')).toThrow(
      /Không tìm thấy bảng lịch thi hợp lệ/
    );
  });
});
