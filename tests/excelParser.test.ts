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
  return XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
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
    const summary = parseExamWorkbook(buildWorkbookBuffer(rows, merges), 'lich-thi.xlsx');

    expect(summary.records).toHaveLength(2);
    expect(summary.records[0].subjectCode).toBe('JAP 282');
    expect(summary.records[1].examDateISO).toBe('2026-12-18');
    expect(summary.records[1].examTimeMinutes).toBe(930);
  });

  it('keeps full room names when a room count column precedes the room list column', () => {
    const rows = [
      ['Mã môn', 'Tên môn', 'Ngày thi', 'Giờ thi', 'Địa điểm', 'Số phòng', 'Phòng thi'],
      [
        'CS 303',
        'Phân Tích & Thiết Kế Hệ Thống',
        '21/12/2026',
        '13h30',
        'Hòa Khánh Nam',
        4,
        'Tòa Nhà E (401-402-404)',
      ],
    ];

    const summary = parseExamWorkbook(buildWorkbookBuffer(rows), 'rooms.xlsx');
    expect(summary.records[0].rooms).toBe('Tòa Nhà E (401-402-404) (4 phòng)');
  });

  it('handles merged Phòng thi header spanning count and room detail columns', () => {
    const rows = [
      [
        'Mã môn',
        'Tên môn',
        'Ngày thi',
        'Giờ thi',
        'Địa điểm',
        'Phòng thi',
        '',
        'Hình thức',
      ],
      [
        'JAP 282',
        'Tiếng Nhật Nâng Cao 2',
        '18/12/2026',
        '13h30',
        'Hòa Khánh Nam',
        4,
        'Tòa Nhà E (401-402-404)',
        'Tự luận',
      ],
    ];
    const merges: XLSX.Range[] = [{ s: { r: 0, c: 5 }, e: { r: 0, c: 6 } }];
    const summary = parseExamWorkbook(
      buildWorkbookBuffer(rows, merges),
      'merged-room.xlsx'
    );
    expect(summary.records[0].rooms).toBe('Tòa Nhà E (401-402-404) (4 phòng)');
  });

  it('falls back to adjacent detail column when Phòng thi column only has numeric counts', () => {
    const rows = [
      ['Mã môn', 'Tên môn', 'Ngày thi', 'Giờ thi', 'Địa điểm', 'Phòng thi', 'Chi tiết'],
      [
        'CS 462',
        'Kiểm Thử Phần Mềm',
        '23/12/2026',
        '09h30',
        '254 Nguyễn Văn Linh',
        4,
        'Tòa Nhà E (401-402-404)',
      ],
    ];
    const summary = parseExamWorkbook(buildWorkbookBuffer(rows), 'adjacent-room.xlsx');
    expect(summary.records[0].rooms).toBe('Tòa Nhà E (401-402-404) (4 phòng)');
  });

  it('parses UTF-8 CSV buffers such as Google Sheets CSV fallback without mojibake', () => {
    const csv = [
      '"STT","Thứ","Ngày thi","Giờ \nthi","Mã môn","Môn thi","SL \nPhòng","Phòng thi","Địa điểm","Khối thi"',
      '1,2,"14/12/26","07h30","HIS 213","Lịch Sử Nhà Nước",3,"Tòa Nhà E (401-402-404)","Hòa Khánh Nam","HIS 213 (A)"',
    ].join('\n');
    const buffer = new TextEncoder().encode(csv).buffer;
    const summary = parseExamWorkbook(buffer, 'google-sheet.csv');

    expect(summary.records).toHaveLength(1);
    expect(summary.records[0].subjectCode).toBe('HIS 213');
    expect(summary.records[0].examDateISO).toBe('2026-12-14');
    expect(summary.records[0].rooms).toBe('Tòa Nhà E (401-402-404) (3 phòng)');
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
