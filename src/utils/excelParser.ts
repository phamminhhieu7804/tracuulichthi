import * as XLSX from 'xlsx';
import type { ExamRecord, ParseSummary } from '../types/exam';
import { buildExamTimestamp, parseExamTime, parseVietnameseDate } from './dateTimeParser';
import { detectHeaderStructure, type ColumnMap } from './excelColumns';
import { buildSearchIndex, compactToken, normalizeVietnamese } from './vietnameseText';

export interface RawExamInput {
  subjectCode: unknown;
  subjectName: unknown;
  examDate: unknown;
  examTime: unknown;
  location: unknown;
  rooms: unknown;
  blockAndFormat: unknown;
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
  return [
    compactToken(subjectCode || subjectName),
    dateISO ?? 'nodate',
    minutes ?? 'notime',
    compactToken(blockAndFormat).slice(0, 24),
  ].join('|');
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

function readUniqueValues(row: unknown[], indices: number[] | undefined): string[] {
  if (!indices || indices.length === 0) {
    return [];
  }
  const seen = new Set<string>();
  const values: string[] = [];
  for (const idx of indices) {
    const val = String(row[idx] ?? '').trim();
    if (val && !seen.has(val)) {
      seen.add(val);
      values.push(val);
    }
  }
  return values;
}

function formatRoomsValue(row: unknown[], colMap: ColumnMap): string {
  const rawRoomParts = readUniqueValues(row, colMap.rooms);
  const explicitCounts = readUniqueValues(row, colMap.roomCount);
  const descriptiveParts: string[] = [];
  const countParts = [...explicitCounts];

  for (const part of rawRoomParts) {
    if (/^\d{1,3}$/.test(part)) {
      countParts.push(part);
    } else {
      descriptiveParts.push(part);
    }
  }

  if (descriptiveParts.length === 0) {
    return countParts[0] ?? '';
  }

  const roomText = descriptiveParts.join('; ');
  const count = countParts.find((c) => /^\d{1,3}$/.test(c));
  if (count && !/phong/i.test(normalizeVietnamese(roomText))) {
    return `${roomText} (${count} phòng)`;
  }
  return roomText;
}

function isRepeatedHeaderRow(record: ExamRecord): boolean {
  const codeNorm = normalizeVietnamese(record.subjectCode);
  const nameNorm = normalizeVietnamese(record.subjectName);
  return codeNorm === 'ma mon' || nameNorm === 'ten mon';
}

function appendContinuationRooms(previous: ExamRecord, extraRooms: string): ExamRecord {
  const combinedRooms = previous.rooms ? `${previous.rooms}; ${extraRooms}` : extraRooms;
  return {
    ...previous,
    rooms: combinedRooms,
    searchIndex: buildSearchIndex([
      previous.subjectCode,
      previous.subjectName,
      previous.examDateRaw,
      previous.examTimeRaw,
      previous.location,
      combinedRooms,
      previous.blockAndFormat,
    ]),
  };
}

function parseSheetRows(sheet: XLSX.WorkSheet): ExamRecord[] {
  const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: true,
  });
  const rows = expandMergedCells(sheet, rawRows);
  const detected = detectHeaderStructure(rows);
  if (!detected) {
    return [];
  }

  const { dataStartIndex, colMap } = detected;
  const records: ExamRecord[] = [];
  for (let i = dataStartIndex; i < rows.length; i += 1) {
    const row = rows[i] ?? [];
    const roomsValue = formatRoomsValue(row, colMap);
    const record = createExamRecord({
      subjectCode: readUniqueValues(row, colMap.subjectCode).join(' '),
      subjectName: readUniqueValues(row, colMap.subjectName).join(' '),
      examDate: row[colMap.examDate?.[0] ?? -1] ?? '',
      examTime: row[colMap.examTime?.[0] ?? -1] ?? '',
      location: readUniqueValues(row, colMap.location).join(' — '),
      rooms: roomsValue,
      blockAndFormat: readUniqueValues(row, colMap.blockAndFormat).join(' — '),
    });

    if (record && !isRepeatedHeaderRow(record)) {
      records.push(record);
    } else if (!record && roomsValue && records.length > 0) {
      const lastIdx = records.length - 1;
      records[lastIdx] = appendContinuationRooms(records[lastIdx], roomsValue);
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

function isBinaryExcelBuffer(buffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buffer.slice(0, 4));
  if (bytes.length < 2) {
    return false;
  }
  const isZipXlsx = bytes[0] === 0x50 && bytes[1] === 0x4b;
  const isOleXls = bytes[0] === 0xd0 && bytes[1] === 0xcf;
  return isZipXlsx || isOleXls;
}

function readWorkbookFromBuffer(buffer: ArrayBuffer, fileName: string): XLSX.WorkBook {
  if (isBinaryExcelBuffer(buffer) && !fileName.toLowerCase().endsWith('.csv')) {
    return XLSX.read(buffer, { type: 'array', cellDates: false });
  }
  // Decode CSV as UTF-8 string with raw:true to preserve Vietnamese headers and DD/MM/YY dates.
  const csvText = new TextDecoder('utf-8').decode(buffer).replace(/^\uFEFF/, '');
  return XLSX.read(csvText, { type: 'string', raw: true });
}

/**
 * Parses an Excel (.xlsx/.xls) or CSV binary buffer into normalized exam records.
 */
export function parseExamWorkbook(buffer: ArrayBuffer, fileName: string): ParseSummary {
  const workbook = readWorkbookFromBuffer(buffer, fileName);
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
