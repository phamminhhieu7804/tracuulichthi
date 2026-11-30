import type { CountdownStatus } from '../types/exam';

const MS_PER_DAY = 86_400_000;

/**
 * Computes exact calendar day difference between target ISO date and reference local date.
 */
export function getCalendarDayDiff(
  targetDateISO: string | null,
  referenceDate: Date = new Date()
): number | null {
  if (!targetDateISO) {
    return null;
  }
  const parts = targetDateISO.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return null;
  }

  const [year, month, day] = parts;
  const targetUtc = Date.UTC(year, month - 1, day);
  const todayUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  return Math.round((targetUtc - todayUtc) / MS_PER_DAY);
}

/**
 * Returns a human-readable Vietnamese countdown label and urgency level for an exam date.
 */
export function getCountdownStatus(
  dateISO: string | null,
  referenceDate: Date = new Date()
): CountdownStatus {
  const daysLeft = getCalendarDayDiff(dateISO, referenceDate);

  if (daysLeft === null) {
    return { daysLeft: null, label: 'Chưa rõ ngày', urgency: 'unknown' };
  }
  if (daysLeft === 0) {
    return { daysLeft: 0, label: 'Hôm nay', urgency: 'today' };
  }
  if (daysLeft === 1) {
    return { daysLeft: 1, label: 'Ngày mai', urgency: 'soon' };
  }
  if (daysLeft > 1 && daysLeft <= 3) {
    return { daysLeft, label: `Còn ${daysLeft} ngày`, urgency: 'soon' };
  }
  if (daysLeft > 3) {
    return { daysLeft, label: `Còn ${daysLeft} ngày`, urgency: 'upcoming' };
  }
  return { daysLeft, label: `Đã qua ${Math.abs(daysLeft)} ngày`, urgency: 'past' };
}
