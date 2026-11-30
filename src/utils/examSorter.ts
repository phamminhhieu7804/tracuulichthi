import type { ExamRecord } from '../types/exam';
import { getCalendarDayDiff } from './countdown';

function getBucketRank(record: ExamRecord, referenceDate: Date): number {
  const diff = getCalendarDayDiff(record.examDateISO, referenceDate);
  if (diff === null) {
    return 1;
  }
  return diff >= 0 ? 0 : 2;
}

function compareWithinBucket(a: ExamRecord, b: ExamRecord, rank: number): number {
  if (a.examTimestamp !== null && b.examTimestamp !== null) {
    if (a.examTimestamp !== b.examTimestamp) {
      // Upcoming exams sort earliest-first; past exams sort most-recent-first.
      return rank === 2
        ? b.examTimestamp - a.examTimestamp
        : a.examTimestamp - b.examTimestamp;
    }
  } else if (a.examTimestamp !== null) {
    return -1;
  } else if (b.examTimestamp !== null) {
    return 1;
  }

  return a.subjectCode.localeCompare(b.subjectCode, 'vi');
}

/**
 * Sorts exams so the earliest upcoming exam appears first, unknown dates follow, and past exams appear last.
 */
export function sortExamsChronologically(
  records: ExamRecord[],
  referenceDate: Date = new Date()
): ExamRecord[] {
  return [...records].sort((a, b) => {
    const rankA = getBucketRank(a, referenceDate);
    const rankB = getBucketRank(b, referenceDate);
    if (rankA !== rankB) {
      return rankA - rankB;
    }
    return compareWithinBucket(a, b, rankA);
  });
}
