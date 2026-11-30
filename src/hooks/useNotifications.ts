import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ExamNote, ExamRecord } from '../types/exam';
import { getCountdownStatus } from '../utils/countdown';
import { loadNotifyEnabled, saveNotifyEnabled } from '../utils/storage';

export interface UpcomingReminder {
  record: ExamRecord;
  daysLeft: number;
  label: string;
}

function shouldRemindForExam(
  daysLeft: number | null,
  note: ExamNote | undefined
): daysLeft is number {
  if (daysLeft === null || daysLeft < 0 || !note?.isPinned) {
    return false;
  }
  const offsets = note.remindDaysBefore.length > 0 ? note.remindDaysBefore : [3, 1, 0];
  const maxOffset = Math.max(...offsets);
  return daysLeft <= maxOffset;
}

/**
 * Computes in-app day reminders for pinned exams and triggers optional Browser Notifications.
 */
export function useNotifications(records: ExamRecord[], notes: Record<string, ExamNote>) {
  const [notifyEnabled, setNotifyEnabled] = useState<boolean>(() => loadNotifyEnabled());
  const notifiedIdsRef = useRef<Set<string>>(new Set());

  const upcomingReminders = useMemo<UpcomingReminder[]>(() => {
    return records
      .map((record) => {
        const status = getCountdownStatus(record.examDateISO);
        if (!shouldRemindForExam(status.daysLeft, notes[record.id])) {
          return null;
        }
        return { record, daysLeft: status.daysLeft, label: status.label };
      })
      .filter((item): item is UpcomingReminder => item !== null)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [records, notes]);

  const enableBrowserNotifications = useCallback(async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return false;
    }
    const permission =
      Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission();
    const granted = permission === 'granted';
    setNotifyEnabled(granted);
    saveNotifyEnabled(granted);
    return granted;
  }, []);

  const disableBrowserNotifications = useCallback(() => {
    setNotifyEnabled(false);
    saveNotifyEnabled(false);
  }, []);

  useEffect(() => {
    if (!notifyEnabled || typeof window === 'undefined' || !('Notification' in window)) {
      return;
    }
    if (Notification.permission !== 'granted') {
      return;
    }

    for (const item of upcomingReminders) {
      if (item.daysLeft <= 1 && !notifiedIdsRef.current.has(item.record.id)) {
        notifiedIdsRef.current.add(item.record.id);
        new Notification(`${item.label}: Thi ${item.record.subjectCode}`, {
          body: `${item.record.subjectName} — ${item.record.examTimeRaw} tại ${item.record.location}`,
        });
      }
    }
  }, [notifyEnabled, upcomingReminders]);

  return {
    upcomingReminders,
    notifyEnabled,
    enableBrowserNotifications,
    disableBrowserNotifications,
  };
}
