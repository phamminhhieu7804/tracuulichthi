import type { ExamNote, ExamRecord, ParseSummary } from '../types/exam';
import { buildSearchIndex } from './vietnameseText';

const SUMMARY_KEY = 'exam-schedule-finder:summary:v2';
const NOTES_KEY = 'exam-schedule-finder:notes:v1';
const NOTIFY_KEY = 'exam-schedule-finder:notify-enabled:v1';

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) {
    return fallback;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function migrateRecordSearchIndex(record: ExamRecord): ExamRecord {
  if (record.searchIndex.includes('\n')) {
    return record;
  }
  return {
    ...record,
    searchIndex: buildSearchIndex([
      record.subjectCode,
      record.subjectName,
      record.examDateRaw,
      record.examTimeRaw,
      record.location,
      record.rooms,
      record.blockAndFormat,
    ]),
  };
}

/**
 * Loads the previously imported exam summary from localStorage.
 */
export function loadStoredSummary(): ParseSummary | null {
  try {
    const parsed = safeParseJson<ParseSummary | null>(
      localStorage.getItem(SUMMARY_KEY),
      null
    );
    if (!parsed) {
      return null;
    }
    return { ...parsed, records: parsed.records.map(migrateRecordSearchIndex) };
  } catch {
    return null;
  }
}

/**
 * Persists the current exam summary to localStorage.
 */
export function saveStoredSummary(summary: ParseSummary | null): void {
  try {
    if (!summary) {
      localStorage.removeItem(SUMMARY_KEY);
      return;
    }
    localStorage.setItem(SUMMARY_KEY, JSON.stringify(summary));
  } catch {
    // Ignore storage quota or private-mode restrictions safely.
  }
}

/**
 * Loads all saved personal exam notes keyed by examId.
 */
export function loadStoredNotes(): Record<string, ExamNote> {
  try {
    return safeParseJson<Record<string, ExamNote>>(localStorage.getItem(NOTES_KEY), {});
  } catch {
    return {};
  }
}

/**
 * Persists personal exam notes to localStorage.
 */
export function saveStoredNotes(notes: Record<string, ExamNote>): void {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  } catch {
    // Ignore storage restrictions safely.
  }
}

/**
 * Reads whether browser day reminders are enabled by the user.
 */
export function loadNotifyEnabled(): boolean {
  try {
    return localStorage.getItem(NOTIFY_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Persists browser day reminder preference.
 */
export function saveNotifyEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(NOTIFY_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage restrictions safely.
  }
}
