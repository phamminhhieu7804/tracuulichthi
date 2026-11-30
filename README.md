# Tra Cứu Lịch Thi Từ Excel (Exam Schedule Finder)

Ứng dụng web tối giản giúp sinh viên đọc file Excel lịch thi (`.xlsx`, `.xls`, `.csv`), tìm kiếm thông minh, sắp xếp tự động môn thi trước lên đầu, note lịch thi cá nhân và nhận thông báo nhắc ngày thi.

## Tính năng chính

- **Đọc file Excel & Google Sheets**: Hỗ trợ tải trực tiếp file `.xlsx`, `.xls`, `.csv` hoặc dán link Google Sheets công khai (qua proxy `/api/sheet` không bị chặn CORS), tự nhận diện hàng tiêu đề, xử lý ô gộp (`merged cells`), ngày thi tiếng Việt (`Thứ 6, 18/12/2026`), giờ thi (`13h30`, `09h30`) và Excel serial date.
- **Tìm kiếm tức thì không dấu**: Gõ `cs303`, `phan tich`, `hoa khanh`, hoặc số phòng `414` để lọc ngay kết quả.
- **Sắp xếp thời gian thực**: Môn sắp thi sớm nhất luôn đứng đầu danh sách; cùng ngày thì giờ sớm hơn đứng trước; môn đã thi xong tự động tách xuống cuối.
- **Hiển thị đầy đủ 7 thông tin**: Mã môn, Tên môn, Ngày thi, Giờ thi, Địa điểm, Phòng thi, Khối thi & Hình thức.
- **Note cá nhân & Nhắc ngày thi**: Ghim môn vào tab *Lịch thi của tôi*, lưu phòng thi riêng và ghi chú cá nhân, banner đếm ngược ngày thi, thông báo qua Service Worker và xuất file `.ics` cho Google/Apple Calendar.
- **PWA cho điện thoại & Offline-First**: Cài đặt trực tiếp lên màn hình chính Android/iOS, tự động lưu cache App Shell để tra cứu lịch thi ngay cả khi mất mạng, tối ưu thao tác một tay với Bottom Sheet và safe-area.

## Cài đặt & Chạy dự án

```bash
npm install
npm run dev
```

## Kiểm thử & Chất lượng mã nguồn

```bash
npm test          # Chạy unit tests bằng Vitest
npm run lint      # Kiểm tra ESLint
npm run format    # Định dạng code với Prettier
npm run build     # Kiểm tra TypeScript & build production
```
