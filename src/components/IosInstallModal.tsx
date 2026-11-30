import { useEffect } from 'react';

interface IosInstallModalProps {
  onClose: () => void;
}

/**
 * Concise two-step guide for adding the PWA to the Home Screen on iOS Safari.
 */
export function IosInstallModal({ onClose }: IosInstallModalProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-install-title"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="modal-panel">
        <h2 id="ios-install-title" className="modal-title">
          Cài ứng dụng lên iPhone / iPad
        </h2>
        <p className="modal-subtitle">
          Thực hiện 2 bước trên Safari để mở nhanh ngoài màn hình chính và dùng khi mất
          mạng:
        </p>
        <ol className="ios-guide-steps">
          <li>
            Nhấn biểu tượng <strong>Chia sẻ</strong> (ô vuông có mũi tên hướng lên) trên
            thanh công cụ Safari.
          </li>
          <li>
            Cuộn xuống và chọn{' '}
            <strong>Thêm vào Màn hình chính (Add to Home Screen)</strong>.
          </li>
        </ol>
        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Đã hiểu
          </button>
        </div>
      </div>
    </div>
  );
}
