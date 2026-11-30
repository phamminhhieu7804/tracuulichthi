import type { UpcomingReminder } from '../hooks/useNotifications';

interface ReminderBannerProps {
  reminders: UpcomingReminder[];
  notifyEnabled: boolean;
  onEnableNotifications: () => Promise<boolean>;
}

/**
 * Displays an unobtrusive summary banner for pinned exams approaching within their reminder window.
 */
export function ReminderBanner({
  reminders,
  notifyEnabled,
  onEnableNotifications,
}: ReminderBannerProps) {
  if (reminders.length === 0) {
    return null;
  }

  const nearest = reminders[0];
  const isToday = nearest.daysLeft === 0;
  const bannerClass = isToday ? 'banner banner-today' : 'banner banner-warning';
  const extraCount = reminders.length - 1;

  return (
    <section className={bannerClass} aria-label="Thông báo ngày thi">
      <div>
        <p className="banner-title">
          Nhắc lịch thi ({nearest.label}): {nearest.record.subjectCode} —{' '}
          {nearest.record.subjectName}
        </p>
        <p className="banner-detail">
          {nearest.record.examDateRaw} • {nearest.record.examTimeRaw} •{' '}
          {nearest.record.location}
          {extraCount > 0 ? ` (cùng ${extraCount} môn đã note khác sắp thi)` : ''}
        </p>
      </div>

      {!notifyEnabled && typeof window !== 'undefined' && 'Notification' in window ? (
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => void onEnableNotifications()}
        >
          Bật thông báo trình duyệt
        </button>
      ) : null}
    </section>
  );
}
