import { useCallback, useState } from 'react';
import type { ExamNote, ParseSummary } from '../types/exam';
import { parseExamWorkbook } from '../utils/excelParser';
import { createSampleSummary } from '../utils/sampleData';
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
  loadSampleData: () => void;
  clearSchedule: () => void;
  saveNote: (note: ExamNote) => void;
  removeNote: (examId: string) => void;
}

/**
 * Manages imported exam schedule state, local persistence, and personal exam notes.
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
      const message =
        error instanceof Error ? error.message : 'Không thể đọc file Excel này.';
      setUploadError(message);
    } finally {
      setIsParsing(false);
    }
  }, []);

  const loadSampleData = useCallback(() => {
    const sample = createSampleSummary();
    setUploadError(null);
    setSummary(sample);
    saveStoredSummary(sample);
  }, []);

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
    loadSampleData,
    clearSchedule,
    saveNote,
    removeNote,
  };
}
