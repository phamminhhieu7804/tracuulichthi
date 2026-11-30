import { describe, expect, it } from 'vitest';
import { createExamRecord } from '../src/utils/excelParser';
import { sortExamsChronologically } from '../src/utils/examSorter';
import type { ExamRecord } from '../src/types/exam';

function makeRecord(code: string, date: string, time: string): ExamRecord {
  const record = createExamRecord({
    subjectCode: code,
    subjectName: `Môn ${code}`,
    examDate: date,
    examTime: time,
    location: 'Hòa Khánh Nam',
    rooms: 'G414',
    blockAndFormat: 'Tự luận',
  });
  if (!record) throw new Error('Invalid test record');
  return record;
}

describe('examSorter', () => {
  it('places earliest upcoming exams first, same-day earlier times first, and past exams last', () => {
    const ref = new Date(2026, 11, 18, 10, 0, 0); // 2026-12-18
    const unsorted = [
      makeRecord('CS 462', 'Thứ 4, 23/12/2026', '09h30'),
      makeRecord('OLD 101', 'Thứ 2, 14/12/2026', '07h30'),
      makeRecord('JAP 282', 'Thứ 6, 18/12/2026', '13h30'),
      makeRecord('ENG 101', 'Thứ 6, 18/12/2026', '09h30'),
      makeRecord('CS 303', 'Thứ 2, 21/12/2026', '13h30'),
    ];

    const sorted = sortExamsChronologically(unsorted, ref);
    expect(sorted.map((item) => item.subjectCode)).toEqual([
      'ENG 101',
      'JAP 282',
      'CS 303',
      'CS 462',
      'OLD 101',
    ]);
  });
});
