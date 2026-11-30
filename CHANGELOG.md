# Changelog

## [0.3.0] - 2026-11-30

### Added
- Hỗ trợ dán đường dẫn Google Sheets công khai ngay bên dưới khung tải file Excel (`UploadDropzone`), tự động tải dữ liệu qua endpoint `/api/sheet` (`api/sheet.ts` trên Vercel và dev middleware trên Vite) kèm fallback CSV.
- Nút **Cập nhật link** trên thanh tiêu đề để làm mới dữ liệu khi bảng Google Sheets thay đổi mà vẫn giữ nguyên Note cá nhân.

## [0.2.0] - 2026-11-30

### Added
- Tích hợp PWA (`vite-plugin-pwa` + Workbox) hỗ trợ cài đặt lên màn hình chính Android/iOS và hoạt động ngoại tuyến (offline-first).
- Tạo bộ icon PWA (`favicon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`).
- Nút cài app trên Header (`usePwaInstall`), hướng dẫn cài 2 bước cho iOS Safari (`IosInstallModal`) và thông báo trạng thái ngoại tuyến.
- Tối ưu UI di động: hỗ trợ `safe-area-inset`, `font-size: 1rem` chống zoom input trên iOS, và Bottom Sheet cho modal trên màn hình nhỏ (`< 640px`).
- Nâng cấp thông báo nhắc lịch ưu tiên qua `ServiceWorkerRegistration.showNotification()`.

## [0.1.0] - 2026-11-30

### Added
- Khởi tạo ứng dụng web Tra Cứu Lịch Thi bằng React + TypeScript + Vite.
- Bộ đọc file Excel (`.xlsx`, `.xls`, `.csv`) hỗ trợ smart header detection, merged cells và định dạng ngày/giờ tiếng Việt.
- Bộ tìm kiếm đa từ khóa hỗ trợ tiếng Việt không dấu và mã môn không khoảng trắng.
- Bộ sắp xếp lịch thi theo thời gian thực (ngày thi trước lên đầu) và đếm ngược ngày thi theo lịch địa phương.
- Tính năng Note cá nhân, tab *Lịch thi của tôi*, banner thông báo ngày thi, Web Notifications và xuất lịch `.ics`.
- Bộ unit test Vitest cho các module xử lý dữ liệu lõi.
