import type { ExamRecord, ParseSummary } from '../types/exam';
import { createExamRecord } from './excelParser';

const SAMPLE_ROWS = [
  {
    subjectCode: 'JAP 282',
    subjectName: 'Tiếng Nhật Nâng Cao 2',
    examDate: 'Thứ 6, 18/12/2026',
    examTime: '13h30',
    location: 'Hòa Khánh Nam',
    rooms: 'Tòa Nhà G: 414, 501, 502, 503 (4 phòng)',
    blockAndFormat: 'JAP 282 (A-C-E) — Nghe, Trắc nghiệm + Tự luận, Phòng LT',
  },
  {
    subjectCode: 'CS 303',
    subjectName: 'Phân Tích & Thiết Kế Hệ Thống',
    examDate: 'Thứ 2, 21/12/2026',
    examTime: '13h30',
    location: 'Hòa Khánh Nam',
    rooms:
      'Tòa Nhà G: 311, 314, 316, 401, 402, 403, 404, 405, 408, 409, 411, 414, 416, 501, 502, 503, 504, 508, 509, 511, 514 (24 phòng)',
    blockAndFormat: 'CS 303 (A-AA-AC-AE-C-E-G-I-K-M-Q-U-W) — Tự luận, Phòng LT',
  },
  {
    subjectCode: 'CS 462',
    subjectName: 'Kiểm Thử & Đảm Bảo Chất Lượng Phần Mềm',
    examDate: 'Thứ 4, 23/12/2026',
    examTime: '09h30',
    location: '254 Nguyễn Văn Linh',
    rooms: 'Phòng: 407, 408, 414, 503, 703, 801A, 801B, 802, 803 (12 phòng)',
    blockAndFormat: 'CS 462 (A-C-E-G-I) — Tự luận, Phòng LT',
  },
];

/**
 * Generates sample exam data matching the user's reference schedule for quick testing.
 */
export function createSampleSummary(): ParseSummary {
  const records = SAMPLE_ROWS.map((row) => createExamRecord(row)).filter(
    (item): item is ExamRecord => item !== null
  );

  return {
    records,
    fileName: 'lich-thi-mau.xlsx',
    sheetName: 'Lịch thi mẫu',
    importedAt: new Date().toISOString(),
    warnings: [],
  };
}
