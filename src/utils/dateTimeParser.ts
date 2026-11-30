export interface ParsedDateResult {
  dateISO: string | null;
  displayRaw: string;
}

export interface ParsedTimeResult {
  minutes: number | null;
  displayRaw: string;
}

const EXCEL_EPOCH_UTC_MS = Date.UTC(1899, 11, 30);

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function toValidDateISO(year: number, month: number, day: number): string | null {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const candidate = new Date(year, month - 1, day);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

function formatVietnameseWeekday(dateISO: string): string {
  const [year, month, day] = dateISO.split('-').map(Number);
  const weekday = new Date(year, month - 1, day).getDay();
  const labels = ['CN', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return `${labels[weekday]}, ${pad2(day)}/${pad2(month)}/${year}`;
}

function parseExcelSerialDate(serial: number): ParsedDateResult {
  if (!Number.isFinite(serial) || serial < 20000 || serial > 100000) {
    return { dateISO: null, displayRaw: String(serial) };
  }
  const utcMs = EXCEL_EPOCH_UTC_MS + Math.floor(serial) * 86_400_000;
  const date = new Date(utcMs);
  const dateISO = toValidDateISO(
    date.getUTCFullYear(),
    date.getUTCMonth() + 1,
    date.getUTCDate()
  );
  return {
    dateISO,
    displayRaw: dateISO ? formatVietnameseWeekday(dateISO) : String(serial),
  };
}

/**
 * Parses Vietnamese exam date strings (e.g. "Thứ 6, 18/12/2026"), ISO strings, or Excel serials.
 */
export function parseVietnameseDate(raw: unknown): ParsedDateResult {
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const dateISO = toValidDateISO(raw.getFullYear(), raw.getMonth() + 1, raw.getDate());
    return { dateISO, displayRaw: dateISO ? formatVietnameseWeekday(dateISO) : '' };
  }
  if (typeof raw === 'number') {
    return parseExcelSerialDate(raw);
  }
  const text = String(raw ?? '').trim();
  if (!text) {
    return { dateISO: null, displayRaw: '' };
  }

  const dmyMatch = text.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  if (dmyMatch) {
    const rawYear = Number(dmyMatch[3]);
    const year = dmyMatch[3].length === 2 ? 2000 + rawYear : rawYear;
    const dateISO = toValidDateISO(year, Number(dmyMatch[2]), Number(dmyMatch[1]));
    return {
      dateISO,
      displayRaw:
        dmyMatch[3].length === 2 && dateISO ? formatVietnameseWeekday(dateISO) : text,
    };
  }

  const isoMatch = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const dateISO = toValidDateISO(
      Number(isoMatch[1]),
      Number(isoMatch[2]),
      Number(isoMatch[3])
    );
    return { dateISO, displayRaw: dateISO ? formatVietnameseWeekday(dateISO) : text };
  }
  return { dateISO: null, displayRaw: text };
}

function toValidMinutes(hour: number, minute: number): number | null {
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }
  return hour * 60 + minute;
}

/**
 * Parses Vietnamese time strings (e.g. "13h30", "09h30", "7h", "13:30") or Excel day fractions.
 */
export function parseExamTime(raw: unknown): ParsedTimeResult {
  if (typeof raw === 'number' && raw >= 0 && raw < 1) {
    const totalMinutes = Math.round(raw * 1440) % 1440;
    const hour = Math.floor(totalMinutes / 60);
    const minute = totalMinutes % 60;
    return { minutes: totalMinutes, displayRaw: `${pad2(hour)}h${pad2(minute)}` };
  }

  const text = String(raw ?? '').trim();
  if (!text) {
    return { minutes: null, displayRaw: '' };
  }

  const timeMatch = text.match(/(\d{1,2})\s*[hg:]\s*(\d{1,2})?/i);
  if (!timeMatch) {
    return { minutes: null, displayRaw: text };
  }

  const hour = Number(timeMatch[1]);
  const minute = timeMatch[2] ? Number(timeMatch[2]) : 0;
  return { minutes: toValidMinutes(hour, minute), displayRaw: text };
}

/**
 * Builds a local epoch timestamp from an ISO date and minute offset for chronological sorting.
 */
export function buildExamTimestamp(
  dateISO: string | null,
  minutes: number | null
): number | null {
  if (!dateISO) {
    return null;
  }
  const [year, month, day] = dateISO.split('-').map(Number);
  const effectiveMinutes = minutes ?? 1439;
  const hour = Math.floor(effectiveMinutes / 60);
  const minute = effectiveMinutes % 60;
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}
