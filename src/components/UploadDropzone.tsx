import { useRef, useState } from 'react';

interface UploadDropzoneProps {
  isParsing: boolean;
  error: string | null;
  onSelectFile: (file: File) => void;
  onUseSample: () => void;
}

/**
 * Clean single-focus upload view for importing an Excel or CSV exam schedule.
 */
export function UploadDropzone({
  isParsing,
  error,
  onSelectFile,
  onUseSample,
}: UploadDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <section className="upload-wrapper" aria-label="Tải lên file lịch thi">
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
            {isParsing ? 'Đang đọc file...' : 'Chọn file Excel từ máy'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onUseSample}>
            Dùng dữ liệu mẫu để thử
          </button>
        </div>
        {error ? (
          <p className="error-text" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
