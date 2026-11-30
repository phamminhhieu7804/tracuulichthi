import { useCallback, useState } from 'react';
import type { ExamNote, ParseSummary } from '../types/exam';
import { parseExamWorkbook } from '../utils/excelParser';
import { fetchGoogleSheetBuffer } from '../utils/sheetFetcher';
import {
  loadStoredNotes,
  loadStoredSummary,
  saveStoredNotes,
  saveStoredSummary,
} from '../utils/storage';

export interface UseExamScheduleResult {
  summary: ParseSummary | null;
  notes: Record<string, ExamNote>;
  uploadError: string | null;
  isParsing: boolean;
  importFile: (file: File) => Promise<void>;
  importFromUrl: (url: string) => Promise<void>;
  refreshFromUrl: () => Promise<void>;
  clearSchedule: () => void;
  saveNote: (note: ExamNote) => void;
  removeNote: (examId: string) => void;
}

/**
 * Manages imported exam schedule state (local file or Google Sheets URL), persistence, and notes.
 */
export function useExamSchedule(): UseExamScheduleResult {
  const [summary, setSummary] = useState<ParseSummary | null>(() => loadStoredSummary());
  const [notes, setNotes] = useState<Record<string, ExamNote>>(() => loadStoredNotes());
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);

  const importFile = useCallback(async (file: File) => {
    setIsParsing(true);
    setUploadError(null);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseExamWorkbook(buffer, file.name);
      setSummary(parsed);
      saveStoredSummary(parsed);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Không thể đọc file Excel này.';
      setUploadError(msg);
    } finally {
      setIsParsing(false);
    }
  }, []);

  const importFromUrl = useCallback(async (url: string) => {
    setIsParsing(true);
    setUploadError(null);
    try {
      const { buffer, fileName } = await fetchGoogleSheetBuffer(url);
      const parsed = { ...parseExamWorkbook(buffer, fileName), sourceUrl: url.trim() };
      setSummary(parsed);
      saveStoredSummary(parsed);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Không thể đọc link Google Sheets này.';
      setUploadError(msg);
    } finally {
      setIsParsing(false);
    }
  }, []);

  const refreshFromUrl = useCallback(async () => {
    if (summary?.sourceUrl) {
      await importFromUrl(summary.sourceUrl);
    }
  }, [summary?.sourceUrl, importFromUrl]);

  const clearSchedule = useCallback(() => {
    setSummary(null);
    setUploadError(null);
    saveStoredSummary(null);
  }, []);

  const saveNote = useCallback((note: ExamNote) => {
    setNotes((prev) => {
      const next = { ...prev, [note.examId]: note };
      saveStoredNotes(next);
      return next;
    });
  }, []);

  const removeNote = useCallback((examId: string) => {
    setNotes((prev) => {
      const next = { ...prev };
      delete next[examId];
      saveStoredNotes(next);
      return next;
    });
  }, []);

  return {
    summary,
    notes,
    uploadError,
    isParsing,
    importFile,
    importFromUrl,
    refreshFromUrl,
    clearSchedule,
    saveNote,
    removeNote,
  };
}
