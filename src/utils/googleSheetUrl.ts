export interface ParsedSheetTarget {
  spreadsheetId: string;
  gid: string;
  xlsxUrl: string;
  csvUrl: string;
  displayName: string;
}

const ALLOWED_GOOGLE_HOSTS = new Set(['docs.google.com']);

function extractGid(parsedUrl: URL): string {
  const queryGid = parsedUrl.searchParams.get('gid');
  if (queryGid && /^\d+$/.test(queryGid)) {
    return queryGid;
  }
  const hashMatch = parsedUrl.hash.match(/gid=(\d+)/);
  return hashMatch ? hashMatch[1] : '0';
}

/**
 * Parses and validates a Google Sheets URL into direct XLSX and CSV export endpoints.
 */
export function parseGoogleSheetUrl(rawUrl: string): ParsedSheetTarget {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Vui lòng nhập đường dẫn Google Sheets.');
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
  } catch {
    throw new Error(
      'Đường dẫn không hợp lệ. Vui lòng dán đầy đủ link bắt đầu bằng https://'
    );
  }

  if (parsedUrl.protocol !== 'https:' || !ALLOWED_GOOGLE_HOSTS.has(parsedUrl.hostname)) {
    throw new Error(
      'Hiện chỉ hỗ trợ đường dẫn Google Sheets (https://docs.google.com/...).'
    );
  }

  const pubMatch = parsedUrl.pathname.match(/\/spreadsheets\/d\/e\/([a-zA-Z0-9_-]+)/);
  if (pubMatch) {
    const pubId = pubMatch[1];
    const gid = extractGid(parsedUrl);
    return {
      spreadsheetId: pubId,
      gid,
      xlsxUrl: `https://docs.google.com/spreadsheets/d/e/${pubId}/pub?output=xlsx&gid=${gid}`,
      csvUrl: `https://docs.google.com/spreadsheets/d/e/${pubId}/pub?output=csv&gid=${gid}`,
      displayName: 'Google Sheets (Đã xuất bản)',
    };
  }

  const sheetMatch = parsedUrl.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (!sheetMatch) {
    throw new Error('Không tìm thấy ID bảng tính trong đường dẫn Google Sheets.');
  }

  const spreadsheetId = sheetMatch[1];
  const gid = extractGid(parsedUrl);
  return {
    spreadsheetId,
    gid,
    xlsxUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/export?format=xlsx&gid=${gid}`,
    csvUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&gid=${gid}`,
    displayName: 'Google Sheets',
  };
}
