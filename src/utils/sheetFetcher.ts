import { parseGoogleSheetUrl } from './googleSheetUrl';

export interface FetchedSheetData {
  buffer: ArrayBuffer;
  fileName: string;
}

async function fetchDirectCsvFallback(csvUrl: string): Promise<FetchedSheetData> {
  const response = await fetch(csvUrl);
  const contentType = response.headers.get('content-type') ?? '';
  if (!response.ok || contentType.includes('text/html')) {
    throw new Error(
      'Không thể đọc Google Sheets này. Hãy kiểm tra link đang bật chia sẻ công khai.'
    );
  }
  return {
    buffer: await response.arrayBuffer(),
    fileName: 'google-sheet.csv',
  };
}

/**
 * Fetches an Excel/CSV buffer from a Google Sheets URL via /api/sheet with direct CSV fallback.
 */
export async function fetchGoogleSheetBuffer(rawUrl: string): Promise<FetchedSheetData> {
  const target = parseGoogleSheetUrl(rawUrl);

  try {
    const proxyResponse = await fetch(
      `/api/sheet?url=${encodeURIComponent(rawUrl.trim())}`,
      { cache: 'no-store' }
    );
    const contentType = proxyResponse.headers.get('content-type') ?? '';

    if (proxyResponse.ok && !contentType.includes('text/html')) {
      const ext = contentType.includes('csv') ? 'csv' : 'xlsx';
      return {
        buffer: await proxyResponse.arrayBuffer(),
        fileName: `${target.displayName}.${ext}`,
      };
    }

    if (proxyResponse.status === 403 || proxyResponse.status === 400) {
      const errData = (await proxyResponse.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (errData?.error) {
        throw new Error(errData.error);
      }
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('Google Sheets')) {
      throw error;
    }
  }

  return fetchDirectCsvFallback(target.csvUrl);
}
