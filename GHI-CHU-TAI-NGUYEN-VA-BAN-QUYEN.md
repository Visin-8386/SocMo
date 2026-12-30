# Ghi chú tài nguyên & bản quyền

Tài liệu này ghi lại các tài nguyên hình ảnh/video trong repo có **rủi ro bản quyền chưa được xác nhận**, để trước khi phát hành công khai hoặc dùng ngoài phạm vi lớp học, giáo viên/chủ dự án kiểm tra và thay thế nếu cần.

## 1. Chuỗi ảnh cuộn phim (`public/media/cuon/`)

- Trang chủ (`/`) và trang demo (`/demo-cuon`) dùng chuỗi khung WebP trích từ clip 4K *Restaurant Massimo FPV Flythrough* (YouTube) qua các bản `hd` / `md` / `sm`.
- Clip nguồn **chưa có giấy phép sử dụng thương mại rõ ràng** (xem `KE-HOACH-DEMO-CUON.md` §10 và bảng rủi ro).
- Đã xử lý tạm thời: `/demo-cuon` đặt `noindex, follow` và bị loại khỏi `sitemap.xml`, `robots.txt`; trang chủ vẫn hiển thị chuỗi ảnh này nên **rủi ro bản quyền hiện áp dụng cho cả trang chủ**.
- Đề xuất: xin phép/ghi nguồn rõ ràng, hoặc thay bằng video/khung ảnh do dự án tự quay (hoặc có giấy phép CC0/CC-BY phù hợp), rồi cập nhật lại `public/media/cuon/`, poster, 6 ảnh tĩnh và `src/data/demo-cuon.ts`.

## 2. Video gốc ở thư mục gốc repo

- `cuon.mp4`, `soc-mo-phim.mp4`, `demo-coding-human*.mp4`, `keyboard-samples.mp4`, `YTSave.to_...Restaurant-Massimo...mp4`.
- Đây là tư liệu nguồn, **không được xuất bản vào `out/`** (không nằm trong `public/`) nhưng vẫn nằm trong lịch sử git. Không nên push thêm video nguồn chưa rõ bản quyền lên kho công khai.

## 3. Ảnh/hình minh họa khác

- `public/media/backpack.webp`, `public/media/careers/*.webp`, ảnh `Culinary Craft and Chef’s Backpack.png`: cần xác nhận nguồn/giấy phép trước khi phát hành công khai.
- Ảnh đảo trong `public/islands/*.webp`, ảnh nền và SVG nội bộ: theo tài liệu dự án là tài sản tự tạo của dự án.

## 4. Quy ước từ nay

- Không thêm tài nguyên (ảnh, video, âm thanh, font) mới khi chưa rõ giấy phép.
- Mọi tài nguyên bên thứ ba phải ghi nguồn + giấy phép vào tệp này và vào phần ghi công nếu có.
