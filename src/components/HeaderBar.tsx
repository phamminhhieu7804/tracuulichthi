import { useRef } from 'react';

interface HeaderBarProps {
  fileName: string | null;
  totalCount: number;
  hasSourceUrl: boolean;
  isParsing: boolean;
  canInstall: boolean;
  onInstallApp: () => void;
  onRefreshUrl: () => void;
  onReplaceFile: (file: File) => void;
  onResetToUpload: () => void;
}

/**
 * Displays the application title, active source info, and minimal file/link/install actions.
 */
export function HeaderBar({
  fileName,
  totalCount,
  hasSourceUrl,
  isParsing,
  canInstall,
  onInstallApp,
  onRefreshUrl,
  onReplaceFile,
  onResetToUpload,
}: HeaderBarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <header className="header-bar">
      <div>
        <h1 className="header-title">Tra Cứu Lịch Thi</h1>
        {fileName ? (
          <p className="header-meta">
            Đang đọc: <strong>{fileName}</strong> ({totalCount} môn)
          </p>
        ) : null}
      </div>

      <div className="header-actions">
        {canInstall ? (
          <button type="button" className="btn btn-secondary" onClick={onInstallApp}>
            Cài app
          </button>
        ) : null}

        {fileName ? (
          <>
            {hasSourceUrl ? (
              <button
                type="button"
                className="btn btn-secondary"
                disabled={isParsing}
                onClick={onRefreshUrl}
              >
                {isParsing ? 'Đang tải...' : 'Cập nhật link'}
              </button>
            ) : null}
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onReplaceFile(file);
                event.target.value = '';
              }}
            />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => inputRef.current?.click()}
            >
              Đổi file Excel
            </button>
            <button type="button" className="btn btn-ghost" onClick={onResetToUpload}>
              Đổi nguồn
            </button>
          </>
        ) : null}
      </div>
    </header>
  );
}
