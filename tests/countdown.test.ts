import { describe, expect, it } from 'vitest';
import { getCalendarDayDiff, getCountdownStatus } from '../src/utils/countdown';

describe('countdown utilities', () => {
  const ref = new Date(2026, 10, 30, 22, 45, 0); // 2026-11-30 22:45 local

  it('calculates calendar day difference independent of current hour', () => {
    expect(getCalendarDayDiff('2026-11-30', ref)).toBe(0);
    expect(getCalendarDayDiff('2026-12-01', ref)).toBe(1);
    expect(getCalendarDayDiff('2026-12-18', ref)).toBe(18);
    expect(getCalendarDayDiff('2026-11-28', ref)).toBe(-2);
  });

  it('returns correct labels and urgency buckets', () => {
    expect(getCountdownStatus('2026-11-30', ref)).toEqual({
      daysLeft: 0,
      label: 'Hôm nay',
      urgency: 'today',
    });
    expect(getCountdownStatus('2026-12-01', ref)).toEqual({
      daysLeft: 1,
      label: 'Ngày mai',
      urgency: 'soon',
    });
    expect(getCountdownStatus('2026-12-03', ref)).toEqual({
      daysLeft: 3,
      label: 'Còn 3 ngày',
      urgency: 'soon',
    });
    expect(getCountdownStatus('2026-12-18', ref)).toEqual({
      daysLeft: 18,
      label: 'Còn 18 ngày',
      urgency: 'upcoming',
    });
    expect(getCountdownStatus('2026-11-28', ref)).toEqual({
      daysLeft: -2,
      label: 'Đã qua 2 ngày',
      urgency: 'past',
    });
  });
});
