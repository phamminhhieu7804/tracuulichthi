import { useMemo } from 'react';
import type { ExamNote, ExamRecord, FilterTab } from '../types/exam';
import { sortExamsChronologically } from '../utils/examSorter';
import { matchesSearchQuery, normalizeVietnamese } from '../utils/vietnameseText';

export interface UseExamSearchResult {
  visibleRecords: ExamRecord[];
  pinnedRecords: ExamRecord[];
  pinnedCount: number;
}

/**
 * Filters exams by query and active tab while always keeping earliest upcoming exams first.
 */
export function useExamSearch(
  records: ExamRecord[],
  notes: Record<string, ExamNote>,
  query: string,
  activeTab: FilterTab
): UseExamSearchResult {
  const sortedRecords = useMemo(() => sortExamsChronologically(records), [records]);

  const pinnedRecords = useMemo(
    () => sortedRecords.filter((item) => Boolean(notes[item.id]?.isPinned)),
    [sortedRecords, notes]
  );

  const visibleRecords = useMemo(() => {
    const baseList = activeTab === 'pinned' ? pinnedRecords : sortedRecords;
    if (!query.trim()) {
      return baseList;
    }
    return baseList.filter((item) => {
      const noteText = normalizeVietnamese(notes[item.id]?.content ?? '');
      const personalRoom = normalizeVietnamese(notes[item.id]?.personalRoom ?? '');
      const combined = `${item.searchIndex} ${noteText} ${personalRoom}`;
      return matchesSearchQuery(combined, query);
    });
  }, [activeTab, pinnedRecords, sortedRecords, query, notes]);

  return {
    visibleRecords,
    pinnedRecords,
    pinnedCount: pinnedRecords.length,
  };
}
