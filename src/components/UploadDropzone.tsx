import { useRef, useState } from 'react';

interface UploadDropzoneProps {
  isParsing: boolean;
  error: string | null;
  onSelectFile: (file: File) => void;
  onImportUrl: (url: string) => Promise<void>;
}

/**
 * Single-focus entry screen supporting both local Excel file upload and Google Sheets URL import.
 */
export function UploadDropzone({
  isParsing,
  error,
  onSelectFile,
  onImportUrl,
}: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [sheetUrl, setSheetUrl] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleUrlSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void onImportUrl(sheetUrl);
  };

  return (
    <section className="upload-wrapper" aria-label="Tải lên lịch thi">
      <div
        className={`upload-zone ${isDragging ? 'is-dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file) onSelectFile(file);
        }}
      >
        <h2 className="upload-heading">Tải lên file Excel lịch thi</h2>
        <p className="upload-subtext">
          Kéo thả hoặc chọn file .xlsx, .xls, .csv. Dữ liệu được đọc trên trình duyệt và
          tự động sắp xếp môn thi trước lên đầu.
        </p>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onSelectFile(file);
            e.target.value = '';
          }}
        />
        <div className="upload-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={isParsing}
            onClick={() => inputRef.current?.click()}
          >
            {isParsing ? 'Đang đọc dữ liệu...' : 'Chọn file Excel từ máy'}
          </button>
        </div>

        <div className="url-divider" aria-hidden="true">
          <span>hoặc</span>
        </div>

        <form className="url-form" onSubmit={handleUrlSubmit}>
          <label htmlFor="sheet-url-input" className="url-label">
            Nhập link Google Sheets công khai (nếu không xuất được file Excel)
          </label>
          <div className="url-input-row">
            <input
              id="sheet-url-input"
              type="url"
              className="field-input"
              value={sheetUrl}
              disabled={isParsing}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              onChange={(e) => setSheetUrl(e.target.value)}
            />
            <button
              type="submit"
              className="btn btn-secondary"
              disabled={isParsing || !sheetUrl.trim()}
            >
              Đọc từ link
            </button>
          </div>
        </form>

        {error ? (
          <p className="error-text" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
