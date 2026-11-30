interface VercelRequestLike {
  query?: Record<string, string | string[] | undefined>;
  url?: string;
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
  send: (body: Buffer) => void;
}

function extractTarget(rawUrl: string): { xlsxUrl: string; csvUrl: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error('Vui lòng nhập đường dẫn Google Sheets.');
  }
  const parsedUrl = new URL(trimmed);
  if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== 'docs.google.com') {
    throw new Error(
      'Hiện chỉ hỗ trợ đường dẫn Google Sheets (https://docs.google.com/...).'
    );
  }
  const gid =
    parsedUrl.searchParams.get('gid') ?? parsedUrl.hash.match(/gid=(\d+)/)?.[1] ?? '0';
  const pubMatch = parsedUrl.pathname.match(/\/spreadsheets\/d\/e\/([a-zA-Z0-9_-]+)/);
  if (pubMatch) {
    const id = pubMatch[1];
    return {
      xlsxUrl: `https://docs.google.com/spreadsheets/d/e/${id}/pub?output=xlsx&gid=${gid}`,
      csvUrl: `https://docs.google.com/spreadsheets/d/e/${id}/pub?output=csv&gid=${gid}`,
    };
  }
  const sheetMatch = parsedUrl.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (!sheetMatch) {
    throw new Error('Không tìm thấy ID bảng tính trong đường dẫn Google Sheets.');
  }
  const id = sheetMatch[1];
  return {
    xlsxUrl: `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx&gid=${gid}`,
    csvUrl: `https://docs.google.com/spreadsheets/d/${id}/gviz/tq?tqx=out:csv&gid=${gid}`,
  };
}

async function fetchUpstream(
  endpointUrl: string,
  fallbackType: string
): Promise<{ data: Buffer; contentType: string } | null> {
  const upstream = await fetch(endpointUrl, { redirect: 'follow' });
  const contentType = upstream.headers.get('content-type') ?? '';
  if (!upstream.ok || contentType.includes('text/html')) {
    return null;
  }
  return {
    data: Buffer.from(await upstream.arrayBuffer()),
    contentType: contentType || fallbackType,
  };
}

function readSheetUrlParam(req: VercelRequestLike): string {
  const param = req.query?.url;
  if (typeof param === 'string') {
    return param;
  }
  if (Array.isArray(param) && param[0]) {
    return param[0];
  }
  if (req.url) {
    return new URL(req.url, 'http://localhost').searchParams.get('url') ?? '';
  }
  return '';
}

/**
 * Self-contained Vercel Node.js Serverless handler for proxying public Google Sheets exports.
 */
export default async function handler(
  req: VercelRequestLike,
  res: VercelResponseLike
): Promise<void> {
  let target: { xlsxUrl: string; csvUrl: string };
  try {
    target = extractTarget(readSheetUrlParam(req));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Đường dẫn không hợp lệ.';
    res.status(400).json({ error: message });
    return;
  }

  try {
    const xlsx = await fetchUpstream(
      target.xlsxUrl,
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    if (xlsx) {
      res.setHeader('Content-Type', xlsx.contentType);
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).send(xlsx.data);
      return;
    }

    const csv = await fetchUpstream(target.csvUrl, 'text/csv; charset=utf-8');
    if (csv) {
      res.setHeader('Content-Type', csv.contentType);
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).send(csv.data);
      return;
    }

    res.status(403).json({
      error:
        'Không thể tải dữ liệu từ Google Sheets này. Hãy kiểm tra quyền Chia sẻ: Bất kỳ ai có đường liên kết đều xem được.',
    });
  } catch {
    res
      .status(502)
      .json({ error: 'Không thể kết nối tới Google Sheets. Vui lòng thử lại.' });
  }
}
