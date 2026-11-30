/**
 * Represents a single normalized exam entry parsed from an Excel sheet.
 */
export interface ExamRecord {
  id: string;
  subjectCode: string;
  subjectName: string;
  examDateRaw: string;
  examDateISO: string | null;
  examTimeRaw: string;
  examTimeMinutes: number | null;
  examTimestamp: number | null;
  location: string;
  rooms: string;
  blockAndFormat: string;
  searchIndex: string;
}

/**
 * Personal note and reminder preferences attached to an exam record.
 */
export interface ExamNote {
  examId: string;
  isPinned: boolean;
  personalRoom: string;
  content: string;
  remindDaysBefore: number[];
  updatedAt: string;
}

/**
 * Visual urgency classification for an upcoming or past exam.
 */
export type CountdownUrgency = 'today' | 'soon' | 'upcoming' | 'past' | 'unknown';

/**
 * Computed calendar countdown result for an exam date.
 */
export interface CountdownStatus {
  daysLeft: number | null;
  label: string;
  urgency: CountdownUrgency;
}

/**
 * Result returned after parsing an uploaded Excel or CSV file.
 */
export interface ParseSummary {
  records: ExamRecord[];
  fileName: string;
  sheetName: string;
  importedAt: string;
  warnings: string[];
  sourceUrl?: string;
}

/**
 * Active view tab on the main schedule screen.
 */
export type FilterTab = 'all' | 'pinned';
