import { normalizeVietnamese } from './vietnameseText';

export type ColumnKey =
  | 'subjectCode'
  | 'subjectName'
  | 'examDate'
  | 'examTime'
  | 'location'
  | 'rooms'
  | 'roomCount'
  | 'blockAndFormat';

export type ColumnMap = Partial<Record<ColumnKey, number[]>>;

const ORDERED_ALIASES: Array<[ColumnKey, string[]]> = [
  ['roomCount', ['so phong', 'so luong phong', 'sl phong', 'tong phong']],
  ['subjectCode', ['ma mon', 'ma hp', 'ma hoc phan']],
  ['subjectName', ['ten mon', 'ten hp', 'ten hoc phan', 'mon thi']],
  ['examDate', ['ngay thi', 'ngay']],
  ['examTime', ['gio thi', 'ca thi', 'thoi gian thi', 'gio']],
  ['location', ['dia diem', 'co so', 'dia chi']],
  [
    'rooms',
    ['chi tiet phong', 'danh sach phong', 'ds phong', 'phong thi', 'toa nha', 'phong'],
  ],
  ['blockAndFormat', ['khoi thi & hinh thuc', 'khoi thi', 'hinh thuc', 'ghi chu']],
];

const SUB_HEADER_HINTS = ['so luong', 'chi tiet', 'danh sach', 'so phong', 'sl'];

export function matchHeaderKey(cellText: string): ColumnKey | null {
  const normalized = normalizeVietnamese(cellText);
  if (!normalized) {
    return null;
  }
  for (const [key, aliases] of ORDERED_ALIASES) {
    if (aliases.some((alias) => normalized.includes(alias))) {
      return key;
    }
  }
  return null;
}

function addColumnIndex(colMap: ColumnMap, key: ColumnKey, colIdx: number): void {
  const existing = colMap[key] ?? [];
  if (!existing.includes(colIdx)) {
    colMap[key] = [...existing, colIdx];
  }
}

function isLikelySubHeaderRow(row: unknown[], mainRow: unknown[]): boolean {
  const hasCodeOrDate = row.some((cell) => {
    const key = matchHeaderKey(String(cell ?? ''));
    return key === 'subjectCode' || key === 'subjectName' || key === 'examDate';
  });
  if (hasCodeOrDate) {
    return false;
  }
  return row.some((cell, idx) => {
    const text = normalizeVietnamese(String(cell ?? ''));
    const parentText = normalizeVietnamese(String(mainRow[idx] ?? ''));
    return (
      text.length > 0 &&
      text !== parentText &&
      SUB_HEADER_HINTS.some((h) => text.includes(h))
    );
  });
}

function applySubHeaderOverrides(colMap: ColumnMap, subRow: unknown[]): ColumnMap {
  const next: ColumnMap = { ...colMap };
  const roomCols = next.rooms ?? [];
  if (roomCols.length === 0) {
    return next;
  }

  const keptRooms: number[] = [];
  for (const colIdx of roomCols) {
    const subText = normalizeVietnamese(String(subRow[colIdx] ?? ''));
    if (subText === 'so luong' || subText === 'sl' || subText.includes('so phong')) {
      addColumnIndex(next, 'roomCount', colIdx);
    } else {
      keptRooms.push(colIdx);
    }
  }
  next.rooms = keptRooms;
  return next;
}

function isNumericOnlyColumn(
  rows: unknown[][],
  startRow: number,
  colIdx: number
): boolean {
  const sample = rows.slice(startRow, startRow + 15);
  const values = sample.map((r) => String(r?.[colIdx] ?? '').trim()).filter(Boolean);
  return values.length > 0 && values.every((val) => /^\d{1,3}$/.test(val));
}

function hasDescriptiveRoomColumn(
  rows: unknown[][],
  startRow: number,
  colIdx: number
): boolean {
  const sample = rows.slice(startRow, startRow + 15);
  const values = sample.map((r) => String(r?.[colIdx] ?? '').trim()).filter(Boolean);
  return values.some((val) => /[a-zA-ZÀ-ỹ]/.test(val) || val.length >= 5);
}

function getAssignedOtherColumns(colMap: ColumnMap): Set<number> {
  const used = new Set<number>();
  (Object.keys(colMap) as ColumnKey[]).forEach((key) => {
    if (key !== 'rooms' && key !== 'roomCount') {
      (colMap[key] ?? []).forEach((idx) => used.add(idx));
    }
  });
  return used;
}

function isSafeAdjacentRoomHeader(headerCell: string): boolean {
  const norm = normalizeVietnamese(headerCell);
  if (!norm) {
    return true;
  }
  const key = matchHeaderKey(headerCell);
  return key === null || key === 'rooms';
}

function refineRoomColumns(
  rows: unknown[][],
  dataStartIndex: number,
  colMap: ColumnMap
): ColumnMap {
  const roomCols = colMap.rooms ?? [];
  if (roomCols.length !== 1) {
    return colMap;
  }

  const currentCol = roomCols[0];
  const nextCol = currentCol + 1;
  const usedByOthers = getAssignedOtherColumns(colMap);
  const headerCell = String(rows[dataStartIndex - 1]?.[nextCol] ?? '').trim();

  if (
    !usedByOthers.has(nextCol) &&
    isSafeAdjacentRoomHeader(headerCell) &&
    isNumericOnlyColumn(rows, dataStartIndex, currentCol) &&
    hasDescriptiveRoomColumn(rows, dataStartIndex, nextCol)
  ) {
    const updated: ColumnMap = { ...colMap };
    addColumnIndex(updated, 'roomCount', currentCol);
    updated.rooms = [nextCol];
    return updated;
  }
  return colMap;
}

/**
 * Scans top rows of a worksheet to locate header columns and sub-headers.
 */
export function detectHeaderStructure(
  rows: unknown[][]
): { dataStartIndex: number; colMap: ColumnMap } | null {
  const scanLimit = Math.min(rows.length, 20);
  for (let rowIdx = 0; rowIdx < scanLimit; rowIdx += 1) {
    const row = rows[rowIdx] ?? [];
    const colMap: ColumnMap = {};
    row.forEach((cell, colIdx) => {
      const matched = matchHeaderKey(String(cell ?? ''));
      if (matched) {
        addColumnIndex(colMap, matched, colIdx);
      }
    });

    const hasSubject =
      (colMap.subjectCode?.length ?? 0) > 0 || (colMap.subjectName?.length ?? 0) > 0;
    if (Object.keys(colMap).length >= 3 && hasSubject) {
      const subRow = rows[rowIdx + 1] ?? [];
      const hasSubHeader = isLikelySubHeaderRow(subRow, row);
      const dataStartIndex = hasSubHeader ? rowIdx + 2 : rowIdx + 1;
      const mergedMap = hasSubHeader ? applySubHeaderOverrides(colMap, subRow) : colMap;
      return {
        dataStartIndex,
        colMap: refineRoomColumns(rows, dataStartIndex, mergedMap),
      };
    }
  }
  return null;
}
