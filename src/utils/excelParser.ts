import * as XLSX from 'xlsx';
import type { ExamRecord, ParseSummary } from '../types/exam';
import { buildExamTimestamp, parseExamTime, parseVietnameseDate } from './dateTimeParser';
import { buildSearchIndex, compactToken, normalizeVietnamese } from './vietnameseText';

type ColumnKey =
  | 'subjectCode'
  | 'subjectName'
  | 'examDate'
  | 'examTime'
  | 'location'
  | 'rooms'
  | 'blockAndFormat';

type ColumnMap = Partial<Record<ColumnKey, number>>;

export interface RawExamInput {
  subjectCode: unknown;
  subjectName: unknown;
  examDate: unknown;
  examTime: unknown;
  location: unknown;
  rooms: unknown;
  blockAndFormat: unknown;
}

const HEADER_ALIASES: Record<ColumnKey, string[]> = {
  subjectCode: ['ma mon', 'ma hp', 'ma hoc phan', 'code'],
  subjectName: ['ten mon', 'ten hp', 'ten hoc phan', 'mon thi'],
  examDate: ['ngay thi', 'ngay'],
  examTime: ['gio thi', 'gio', 'ca thi', 'thoi gian'],
  location: ['dia diem', 'co so', 'dia chi'],
  rooms: ['phong thi', 'phong'],
  blockAndFormat: ['khoi thi', 'hinh thuc', 'khoi thi & hinh thuc', 'ghi chu'],
};

function matchHeaderKey(cellText: string): ColumnKey | null {
  const normalized = normalizeVietnamese(cellText);
  if (!normalized) {
    return null;
  }
  const keys = Object.keys(HEADER_ALIASES) as ColumnKey[];
  for (const key of keys) {
    if (HEADER_ALIASES[key].some((alias) => normalized.includes(alias))) {
      return key;
    }
  }
  return null;
}

function detectHeaderRow(
  rows: unknown[][]
): { headerIndex: number; colMap: ColumnMap } | null {
  const scanLimit = Math.min(rows.length, 20);
  for (let rowIdx = 0; rowIdx < scanLimit; rowIdx += 1) {
    const row = rows[rowIdx] ?? [];
    const colMap: ColumnMap = {};
    row.forEach((cell, colIdx) => {
      const matched = matchHeaderKey(String(cell ?? ''));
      if (matched && colMap[matched] === undefined) {
        colMap[matched] = colIdx;
      }
    });
    const matchedCount = Object.keys(colMap).length;
    if (
      matchedCount >= 3 &&
      (colMap.subjectCode !== undefined || colMap.subjectName !== undefined)
    ) {
      return { headerIndex: rowIdx, colMap };
    }
  }
  return null;
}

function expandMergedCells(sheet: XLSX.WorkSheet, rows: unknown[][]): unknown[][] {
  const merges = sheet['!merges'] ?? [];
  const cloned = rows.map((row) => [...row]);
  for (const merge of merges) {
    const masterValue = cloned[merge.s.r]?.[merge.s.c];
    if (masterValue === undefined || masterValue === '') {
      continue;
    }
    for (let r = merge.s.r; r <= merge.e.r; r += 1) {
      if (!cloned[r]) cloned[r] = [];
      for (let c = merge.s.c; c <= merge.e.c; c += 1) {
        if (cloned[r][c] === undefined || cloned[r][c] === '') {
          cloned[r][c] = masterValue;
        }
      }
    }
  }
  return cloned;
}

function buildStableId(
  subjectCode: string,
  subjectName: string,
  dateISO: string | null,
  minutes: number | null,
  blockAndFormat: string
): string {
  const rawKey = [
    compactToken(subjectCode || subjectName),
    dateISO ?? 'nodate',
    minutes ?? 'notime',
    compactToken(blockAndFormat).slice(0, 24),
  ].join('|');
  return rawKey;
}

/**
 * Normalizes a raw row object into a complete ExamRecord.
 */
export function createExamRecord(input: RawExamInput): ExamRecord | null {
  const subjectCode = String(input.subjectCode ?? '').trim();
  const subjectName = String(input.subjectName ?? '').trim();
  if (!subjectCode && !subjectName) {
    return null;
  }

  const parsedDate = parseVietnameseDate(input.examDate);
  const parsedTime = parseExamTime(input.examTime);
  const location = String(input.location ?? '').trim();
  const rooms = String(input.rooms ?? '').trim();
  const blockAndFormat = String(input.blockAndFormat ?? '').trim();
  const id = buildStableId(
    subjectCode,
    subjectName,
    parsedDate.dateISO,
    parsedTime.minutes,
    blockAndFormat
  );

  return {
    id,
    subjectCode,
    subjectName,
    examDateRaw: parsedDate.displayRaw,
    examDateISO: parsedDate.dateISO,
    examTimeRaw: parsedTime.displayRaw,
    examTimeMinutes: parsedTime.minutes,
    examTimestamp: buildExamTimestamp(parsedDate.dateISO, parsedTime.minutes),
    location,
    rooms,
    blockAndFormat,
    searchIndex: buildSearchIndex([
      subjectCode,
      subjectName,
      parsedDate.displayRaw,
      parsedTime.displayRaw,
      location,
      rooms,
      blockAndFormat,
    ]),
  };
}

function isRepeatedHeaderRow(record: ExamRecord): boolean {
  const codeNorm = normalizeVietnamese(record.subjectCode);
  const nameNorm = normalizeVietnamese(record.subjectName);
  return codeNorm === 'ma mon' || nameNorm === 'ten mon';
}

function parseSheetRows(sheet: XLSX.WorkSheet): ExamRecord[] {
  const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: true,
  });
  const rows = expandMergedCells(sheet, rawRows);
  const detected = detectHeaderRow(rows);
  if (!detected) {
    return [];
  }

  const { headerIndex, colMap } = detected;
  const records: ExamRecord[] = [];
  for (let i = headerIndex + 1; i < rows.length; i += 1) {
    const row = rows[i] ?? [];
    const readCol = (key: ColumnKey) =>
      colMap[key] !== undefined ? row[colMap[key]!] : '';
    const record = createExamRecord({
      subjectCode: readCol('subjectCode'),
      subjectName: readCol('subjectName'),
      examDate: readCol('examDate'),
      examTime: readCol('examTime'),
      location: readCol('location'),
      rooms: readCol('rooms'),
      blockAndFormat: readCol('blockAndFormat'),
    });
    if (record && !isRepeatedHeaderRow(record)) {
      records.push(record);
    }
  }
  return records;
}

function deduplicateRecords(records: ExamRecord[]): ExamRecord[] {
  const seen = new Map<string, number>();
  return records.map((record) => {
    const count = seen.get(record.id) ?? 0;
    seen.set(record.id, count + 1);
    return count === 0 ? record : { ...record, id: `${record.id}#${count}` };
  });
}

/**
 * Parses an Excel (.xlsx/.xls) or CSV binary buffer into normalized exam records.
 */
export function parseExamWorkbook(buffer: ArrayBuffer, fileName: string): ParseSummary {
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const warnings: string[] = [];
  let allRecords: ExamRecord[] = [];
  const matchedSheets: string[] = [];

  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    if (!sheet) continue;
    const sheetRecords = parseSheetRows(sheet);
    if (sheetRecords.length > 0) {
      matchedSheets.push(name);
      allRecords = allRecords.concat(sheetRecords);
    }
  }

  if (allRecords.length === 0) {
    throw new Error(
      'Không tìm thấy bảng lịch thi hợp lệ (cần có cột Mã môn/Tên môn và Ngày thi).'
    );
  }

  const invalidDateCount = allRecords.filter((item) => item.examDateISO === null).length;
  if (invalidDateCount > 0) {
    warnings.push(`Có ${invalidDateCount} dòng chưa nhận diện được ngày thi hợp lệ.`);
  }

  return {
    records: deduplicateRecords(allRecords),
    fileName,
    sheetName: matchedSheets.join(', '),
    importedAt: new Date().toISOString(),
    warnings,
  };
}
