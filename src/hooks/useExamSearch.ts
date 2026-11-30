import { useMemo } from 'react';
import type { ExamNote, ExamRecord, FilterTab } from '../types/exam';
import { sortExamsChronologically } from '../utils/examSorter';
import {
  matchesSearchQuery,
  matchesSingleFieldPhrase,
  normalizeVietnamese,
} from '../utils/vietnameseText';

export interface UseExamSearchResult {
  visibleRecords: ExamRecord[];
  pinnedRecords: ExamRecord[];
  pinnedCount: number;
}

function buildCombinedIndex(record: ExamRecord, note: ExamNote | undefined): string {
  const noteText = normalizeVietnamese(note?.content ?? '');
  const personalRoom = normalizeVietnamese(note?.personalRoom ?? '');
  return [record.searchIndex, noteText, personalRoom].filter(Boolean).join('\n');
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

    const phraseMatches = baseList.filter((item) =>
      matchesSingleFieldPhrase(buildCombinedIndex(item, notes[item.id]), query)
    );
    if (phraseMatches.length > 0) {
      return phraseMatches;
    }

    return baseList.filter((item) =>
      matchesSearchQuery(buildCombinedIndex(item, notes[item.id]), query)
    );
  }, [activeTab, pinnedRecords, sortedRecords, query, notes]);

  return {
    visibleRecords,
    pinnedRecords,
    pinnedCount: pinnedRecords.length,
  };
}
