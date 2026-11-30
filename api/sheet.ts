import { parseGoogleSheetUrl } from '../src/utils/googleSheetUrl';

function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

async function tryFetchEndpoint(
  endpointUrl: string,
  contentTypeFallback: string
): Promise<Response | null> {
  const upstream = await fetch(endpointUrl, { redirect: 'follow' });
  const contentType = upstream.headers.get('content-type') ?? '';
  if (!upstream.ok || contentType.includes('text/html')) {
    return null;
  }
  const data = await upstream.arrayBuffer();
  return new Response(data, {
    status: 200,
    headers: {
      'content-type': contentType || contentTypeFallback,
      'cache-control': 'no-store',
    },
  });
}

/**
 * Vercel Serverless GET handler that safely proxies public Google Sheets exports without CORS blocks.
 */
export async function GET(request: Request): Promise<Response> {
  const reqUrl = new URL(request.url);
  const sheetUrl = reqUrl.searchParams.get('url') ?? '';

  let target;
  try {
    target = parseGoogleSheetUrl(sheetUrl);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Đường dẫn không hợp lệ.';
    return jsonError(message, 400);
  }

  try {
    const xlsxRes = await tryFetchEndpoint(
      target.xlsxUrl,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    if (xlsxRes) return xlsxRes;

    const csvRes = await tryFetchEndpoint(target.csvUrl, 'text/csv; charset=utf-8');
    if (csvRes) return csvRes;

    return jsonError(
      'Không thể tải dữ liệu từ Google Sheets này. Hãy kiểm tra quyền Chia sẻ: Bất kỳ ai có đường liên kết đều xem được.',
      403
    );
  } catch {
    return jsonError('Không thể kết nối tới Google Sheets. Vui lòng thử lại.', 502);
  }
}
