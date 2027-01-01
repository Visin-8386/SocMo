# VIẾT LÊN ƯỚC MƠ — HÀNH TRÌNH TRỞ THÀNH ĐẦU BẾP

**Tài liệu mô tả nội dung & thiết kế website (bản cập nhật theo code hiện tại — Chủ đề 01: Đầu bếp)**

> Tài liệu này thay thế bản mô tả cũ "Dự án Sóc Mơ". Toàn bộ nội dung dưới đây được đối chiếu trực tiếp với mã nguồn đang chạy trong dự án (`src/data/careers/chef.ts`, `chef.dishes.ts`, `src/lib/scoring.ts`, các `Section01–05`, `Header`, `SocCompanion`, `DreamPosterModal`…).

---

## 0. TỔNG QUAN

| Hạng mục | Nội dung hiện tại |
|---|---|
| Tên hiển thị | **Viết lên ước mơ — Hành trình trở thành đầu bếp** |
| Mã dự án | `viet-len-uoc-mo-chef` |
| Đối tượng | Học sinh lớp 9 (khoảng 30–45 phút cho cả hành trình) |
| Cấu trúc | Trang chủ + **5 chặng là 5 trang riêng** (không phải 5 mục trên cùng một trang) |
| Ngôn ngữ | Tiếng Việt, giọng văn gần gũi, gọi học sinh là "em"/"bạn" |
| Lưu trữ | Chỉ lưu trên trình duyệt của học sinh (`localStorage`), **không có máy chủ**, không tài khoản, không quảng cáo |
| Kiến trúc | **Blueprint đa nghề**: nội dung nghề nằm trong `src/data/careers/`; khung giao diện đọc chung một schema `CareerBlueprint`. Hiện có Chủ đề 01 (Đầu bếp); Chủ đề 02, 03 đã chừa sẵn khe ở Footer |
| Công nghệ | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, `motion` (animation), Three.js (mascot 3D), `modern-screenshot` (xuất ảnh), lucide-react (icon), Vitest + Playwright (kiểm thử) |

### 0.1. Bản đồ 5 chặng

| Chặng | Tên | Route | Điều kiện hoàn thành (tự suy ra từ dữ liệu, không lưu cờ tay) |
|---|---|---|---|
| 01 | Hiểu mình | `/muc-01-hieu-minh` | Làm xong trắc nghiệm 8 câu **và** chọn ≥ 3 điểm mạnh |
| 02 | Khám phá | `/muc-02-kham-pha` | Xem ≥ 3 mốc timeline **và** chọn ≥ 1 môi trường **và** hoàn thành ≥ 1 đĩa trong Trạm Kiểm Duyệt |
| 03 | Bản đồ tương lai | `/muc-03-ban-do-tuong-lai` | Chọn 1 trong 3 lộ trình |
| 04 | Hành trang | `/muc-04-hanh-trang` | Chấm mức cả 12 kỹ năng **và** bấm nút "Hoàn thành Mục 04 & ghi vào hồ sơ" |
| 05 | Hành động | `/muc-05-hanh-dong` | Điền đủ 3 ô bắt buộc: Mục tiêu 3 tháng, Bước nhỏ tuần này, Người lớn mình sẽ chia sẻ |

---

## 1. QUY CHUẨN THIẾT KẾ CHUNG (GLOBAL UI/UX)

### 1.1. Phong cách & bảng màu — "Warm Culinary Editorial"
Giao diện mang tinh thần tạp chí/bếp ấm, không phải app hoạt hình. Chữ tiêu đề dùng serif **Lora** (có italic nhấn), chữ thân bài **Be Vietnam Pro**, nhãn nhỏ dạng mono **JetBrains Mono** viết hoa, giãn chữ.

| Token | Mã màu | Vai trò |
|---|---|---|
| `paper` | `#FAF7F2` | Nền chính (trắng kem ấm) |
| `linen` | `#F3EDE2` | Nền phụ xen kẽ giữa các khối |
| `espresso` / `espresso-soft` | `#1C1917` / `#292524` | Nền tối (timeline, footer, poster CTA) |
| `ink` / `ink-muted` / `ink-faint` | `#1C1917` / `#57534E` / `#6B6156` | Chữ chính / phụ / gợi ý |
| `hairline` | `#E6DDD0` | Đường kẻ mảnh |
| `accent` (cam đất) | `#C2410C` (hover `#9A3412`, sáng trên nền tối `#FB923C`) | Màu nhấn chính, nút CTA, trạng thái chọn |
| `herb` (xanh ô-liu) | `#3F6212` (nền nhạt `#EAF0E4`) | Hoàn thành / đã chọn / tích cực |
| `honey` (mật ong) | `#B45309` (nền nhạt `#FEF3DC`) | Cảnh báo nhẹ, nhắc nhở |
| Đỏ nhạt | `#FDECE6` / chữ `#9A3412` | Mức 1 "Chưa biết", điểm hạn chế |

- Bo góc lớn (`rounded-2xl`/`rounded-3xl`, nút dạng viên thuốc `rounded-full`), bóng đổ mềm, nền giấy có lớp nhiễu hạt mảnh (`PaperGrain`).
- Mỗi chặng có nền riêng để tạo nhịp: Mục 01 nền `linen`, Mục 02 đoạn timeline nền `espresso` rồi về `paper`, Mục 03 `linen` có lưới chấm drafting (`dot-grid`), Mục 04 `paper`, Mục 05 `paper`.
- Mỗi mục mở đầu bằng nhãn mono nhỏ `01 / HIỂU MÌNH — CHỌN NGHỀ`, tiêu đề lớn dùng hiệu ứng **MaskReveal** (dòng chữ trồi lên khi cuộn tới), các từ khóa được in nghiêng màu cam.

### 1.2. Header cố định (Sticky Header)
- Cao 56px trên mobile, 64px trên desktop; nền giấy mờ + blur; đường kẻ cam dưới đáy chạy theo tiến độ cuộn trang.
- **Bên trái**: avatar Sóc + `SỐ 01` + tên nghề "Đầu bếp" (bấm về trang chủ).
- **Ở giữa (từ 640px)**: thanh tiến độ 5 chặng nối bằng **đường nét đứt**; mỗi chặng là 1 nút tròn (số chặng, hoặc dấu ✓ xanh khi xong) + nhãn tên chặng (hiện từ 1024px). **Sóc Mơ nét mực** chạy dọc thanh, đứng ở chặng hiện tại và nhích dần sang chặng kế khi cuộn hết trang; có hiệu ứng nhún nhảy (`squirrel-bob`).
- **Dưới 640px**: gộp thành 1 nút mở menu danh sách 5 chặng (kèm thanh tiến độ nhỏ + bộ đếm `x/5`).
- **Bên phải**: nút bật/tắt âm thanh (mặc định tắt, có lưu sở thích) và nút **SỔ TAY x/5** mở ngăn kéo bên phải.

### 1.3. Sóc Mơ — linh vật đồng hành
- **Sóc Mơ 3D** (Three.js, `SocMascot3D` + `SocCompanion`) là một instance duy nhất ở layout, không tải lại khi chuyển trang. Trên hero có thể kéo để xoay, chạm để chơi.
- Cơ chế **"perch hopping"**: các khối nội dung gắn `data-perch` (trái/phải xen kẽ); khi khối vào vùng đọc, sóc nhảy chéo sang phía đối diện, tự chấm điểm vị trí đậu để **che ít chữ/nút nhất**. Một số khối ở chế độ `peek`: sóc trượt xuống sau khối, nấp rồi thò đầu lên.
- Phản ứng: bấm nút/đáp án → nhảy mừng; gõ vào ô nhập → điệu bộ "đọc"; mắt nhìn theo con trỏ; sang trang → vẫy chào; giữa trang → bóng đèn ý tưởng; gần cuối trang → thả tim; hoàn thành chặng → nhảy mừng; để yên lâu → ngủ gật.
- Từ 768px trở lên và không bật giảm chuyển động mới chạy đầy đủ; màn nhỏ/reduced-motion: sóc đứng yên góc dưới-phải, chỉ phản ứng theo trang.
- Ngoài ra còn phiên bản nét mực 2D (`MascotSocMo`) dùng trong header, badge kết quả, footer, màn mở đầu, con dấu poster.
- **Màn mở đầu** (`OpeningCurtain`): nền espresso, sóc đầu bếp + dòng "Viết lên ước mơ · Số 01", thuần CSS, tối đa 0,85 giây, chỉ hiện 1 lần mỗi phiên, không khóa tương tác.

### 1.4. Sổ tay hành trình (Notebook Drawer)
Ngăn kéo trượt từ phải (rộng tối đa 420px), gồm:
- Danh sách 5 chặng (bấm để đi tới; hiện trạng thái đã xong/chưa).
- **Tóm tắt đã lưu**: hình mẫu nghề nghiệp, số điểm mạnh đã chọn, môi trường yêu thích, kết quả Trạm Kiểm Duyệt (số lượt + sao trung bình), hành trang đã đánh giá + 2 kỹ năng ưu tiên, lộ trình sau THCS, số ngày thử thách đã đóng dấu.
- Nút **"Phiên học sinh mới"** (có hộp xác nhận) để xóa toàn bộ dữ liệu trên máy.

### 1.5. Máy dùng chung & lưu trữ an toàn
- Dữ liệu lưu tại `localStorage` với khóa `career:v1:chef` (dạng `{version, updatedAt, data}`); nếu trình duyệt khóa storage (Safari Private, WebView Zalo/Facebook…) thì tự rơi xuống bộ nhớ tạm, không bao giờ lỗi.
- Khi mở lại trang đã có dữ liệu tiến trình thật, hiện **banner vàng nhạt** đầu trang: "Đang mở hồ sơ đã lưu [của tên] — Tiếp tục, hay bắt đầu phiên mới?" với 2 lựa chọn **Phiên mới** / **Tiếp tục**. Banner chỉ hiện 1 lần mỗi phiên trình duyệt.
- Dữ liệu hỏng/sai phiên bản được bỏ qua an toàn (coi như hồ sơ trống), không crash.

### 1.6. Âm thanh, chuyển động, trợ năng & responsive
- **Âm thanh**: tổng hợp bằng Web Audio (không cần file), các hiệu ứng `softTick`, `paperRustle`, `passBell`, `stampThud`; mặc định tắt, bật bằng nút trên header.
- **Chuyển động**: tôn trọng `prefers-reduced-motion` — tắt marquee, curtain, mask reveal, sóc 3D, thẻ lật 3D chuyển thành hiện/ẩn đơn giản.
- **Trợ năng**: link "Bỏ qua đến nội dung chính", focus-visible rõ, `aria-label`/`aria-pressed`/`aria-live` cho các vùng tương tác, focus trap + đóng bằng Esc cho modal/ngăn kéo, vùng bấm tối thiểu 44–52px, có phương án dùng bàn phím cho game.
- **Responsive**: ưu tiên card; desktop dùng bố cục 2 cột/timeline ngang, mobile chuyển thành accordion/tab gọn; hỗ trợ safe-area (tai thỏ) và màn hình từ 320px.

### 1.7. Trang chủ (`/`)
- **Hero**: nhãn `SỐ 01 · HƯỚNG NGHIỆP TƯƠNG TÁC`, tiêu đề "Viết lên ước mơ — Hành trình trở thành đầu bếp." (chữ "đầu bếp." màu cam in nghiêng), đoạn dẫn, 2 nút **Bắt đầu hành trình** / **Xem bản đồ 5 chặng**, thông tin nhanh "5 chặng · 30–45 phút · Điện thoại/Máy bảng/Máy chiếu lớp", khung ảnh vòm minh họa bếp (kèm ghi chú "Sóc Mơ 3D sẽ đi theo bạn…"), dải marquee tên 5 chặng (có nút tạm dừng).
- **Bản đồ hành trình**: 5 thẻ chặng (số chặng, nhãn "Đã xong"/"Chưa làm", tên chặng, mô tả, "Vào chặng →"), cộng khối "Chặng tiếp theo" nền espresso có nút "Đi tiếp hành trình".
- **Footer**: nền trời đảo nổi, tiêu đề lớn "Ước mơ không đến từ một cú nhảy vọt.", link 5 chặng, link "Về nội dung & đính chính" (`/ve-noi-dung`) và dòng "Dành cho học sinh lớp 9 · Không lưu dữ liệu lên máy chủ".

---

## 2. MỤC 01 — HIỂU MÌNH (trang `/muc-01-hieu-minh`)

**Tiêu đề**: "Bạn thuộc “hệ” đầu bếp nào?" · **Dẫn**: "8 câu hỏi ngắn, chọn bằng trực giác đầu tiên. Kết quả cho bạn một hình mẫu tính cách nghề nghiệp và bản đồ radar 5 tố chất — điểm khởi đầu để hiểu mình trước khi chọn đường."

### 2.1. Trắc nghiệm "Bạn thuộc hệ Đầu bếp nào?" (8 câu × 3 lựa chọn A/B/C)
- Giao diện: thẻ giữa màn hình, mỗi lần chỉ hiện **1 câu**; trên có `Câu 01 / 08`, nút **Quay lại**, thanh tiến độ; mỗi đáp án là thẻ lớn có icon tròn bên trái, nhãn + gợi ý nhỏ, chữ cái A/B/C bên phải. Chọn xong tự động chuyển sang câu kế (độ trễ ~260ms, khóa chống bấm đúp); chọn lại thì đổi đáp án.
- Ghi chú cuối thẻ: "Chọn xong sẽ tự chuyển sang câu kế · Không có đáp án sai".
- Không có đáp án đúng/sai; mỗi lựa chọn cộng điểm vào **5 tố chất**: Sáng tạo, Kiên nhẫn, Tổ chức, Chịu áp lực, Cảm vị.

**Nội dung 8 câu:**

1. **Cuối tuần rảnh một buổi chiều, bạn chọn làm gì?**
   - A. Thử làm lại món tủ nhưng trang trí khác đi — *Món quen, kiểu trình bày mới*
   - B. Vào bếp phụ nấu bữa cơm cho cả nhà — *Cắt rau, nêm canh, dọn mâm*
   - C. Lên danh sách việc nhà rồi phân cho mọi người cùng làm — *Ai cũng có phần, nhà gọn gàng*
2. **Món ăn nào khiến bạn nhớ nhất mỗi khi ngửi thấy mùi?**
   - A. Phở bò — mùi quế, hồi và nước dùng trong veo — *Một món, nhiều lớp hương*
   - B. Cơm tấm với sườn nướng khói thơm — *Ngon nhất khi ăn lúc còn nóng hổi*
   - C. Bánh mì thịt nướng — vỏ giòn, nhân đầy đặn — *Ăn vội buổi sáng trước khi tới lớp*
3. **Khi món bạn nấu bị mặn quá miệng, bạn xử lý thế nào?**
   - A. Nếm lại, thêm nước dùng loãng và ghi chú tỉ lệ lần sau — *Sửa món và sửa cả cách làm*
   - B. Chia bớt cho mọi người ăn kèm rau luộc cho đỡ mặn — *Cứu món bằng cách ăn kèm*
   - C. Bình tĩnh làm lại phần nước dùng, không đổ lỗi cho ai — *Lỗi là của cả quy trình*
4. **Trong một buổi liên hoan lớp, bạn thường là ai?**
   - A. Người đứng ra chia việc: mua gì, ai nấu, ai dọn — *Bữa tiệc có người điều phối*
   - B. Người được gọi để "nếm thử xem thiếu vị gì" — *Cái lưỡi được cả lớp tin tưởng*
   - C. Người bày biện bàn ăn cho đẹp để chụp ảnh — *Đẹp từ ánh nhìn đầu tiên*
5. **Nếu được tự tổ chức một quầy ăn nhỏ ở hội chợ trường, bạn sẽ lo phần nào?**
   - A. Phần thực đơn và cách bày món cho bắt mắt — *Khách nhìn là muốn mua*
   - B. Phần tính tiền, nguyên liệu và lịch trực quầy — *Không thiếu hàng, không chen lấn*
   - C. Phần đứng bếp, nấu món thật ngon và nóng hổi — *Khách ăn xong quay lại mua thêm*
6. **Bạn nhận ra một món ăn "thiếu hồn" bằng cách nào?**
   - A. Nếm một thìa là biết thiếu chua hoặc thiếu béo — *Vị giác dẫn đường*
   - B. Nhìn đĩa ăn thấy trống trải, thiếu màu sắc — *Thiếu một điểm nhấn thị giác*
   - C. Thấy khách ăn chậm, nói chuyện nhiều hơn ăn — *Đọc được phản ứng của người ăn*
7. **Giờ cao điểm trưa ở quán ăn gần nhà rất đông khách. Bạn nghĩ gì?**
   - A. Tim đập nhanh nhưng thấy kích thích, muốn thử sức — *Áp lực là một phần của nghề*
   - B. Chỉ cần món ra đúng vị, đông không làm mình rối — *Tập trung vào nồi niêu của mình*
   - C. Lo nhất là làm khách chờ lâu, mình sẽ tìm cách nhanh hơn — *Nghĩ cho trải nghiệm người ăn*
8. **10 năm nữa, hình ảnh nghề nghiệp nào khiến bạn tự hào nhất?**
   - A. Một nhà hàng nhỏ có món tủ do chính tay mình sáng tạo — *Tên tuổi gắn với một món ăn*
   - B. Người giữ gìn công thức truyền thống của gia đình, dòng họ — *Hương vị được truyền qua nhiều thế hệ*
   - C. Bếp trưởng điều hành cả một đội ngũ bếp chuyên nghiệp — *Dẫn dắt người khác giỏi lên*

### 2.2. Cách tính & kết quả (4 hình mẫu tính cách)
- **Không đếm A/B/C**. Hệ thống cộng điểm 5 tố chất từ các đáp án đã chọn rồi so **cosine similarity** với vector trọng số riêng của 4 hình mẫu; hình mẫu khớp nhất thắng (hòa thì ưu tiên theo thứ tự trong dữ liệu).
- Màn hình kết quả gồm 2 thẻ cạnh nhau:
  1. **Thẻ hình mẫu**: icon + Sóc Mơ đầu bếp, tên hình mẫu, câu tagline, mô tả, **Điểm sáng**, **Điểm cần rèn**, lời nhắc *"Đây là gợi ý để khám phá bản thân, không phải bài đánh giá tâm lý hay kết luận về nghề của bạn."*; nút **Lưu & sang điểm mạnh** và **Làm lại**.
  2. **Radar 5 tố chất**: biểu đồ radar (mỗi trục 12–100, có sàn 12% để luôn đọc được hình dạng) + danh sách 5 tố chất kèm mô tả và điểm số; ghi chú "Radar không xếp loại bạn tốt hay kém…".

| Hình mẫu | Tagline | Điểm sáng | Điểm cần rèn |
|---|---|---|---|
| **Bếp trưởng sáng tạo** | Thích nấu món quen theo cách mới. | Có ý tưởng bày món đẹp, hợp mắt. | Cần luyện thêm để món lúc nào cũng bày gọn đẹp như nhau. |
| **Nghệ nhân hương vị** | Nếm một lần là biết vị đã vừa chưa. | Nếm vị chính xác, chịu khó chỉnh từng chút một. | Cần luyện thêm cách đo lường bằng số (gram, phút, độ) để vị ngon lặp lại được. |
| **Chỉ huy vận hành** | Bình tĩnh điều phối cả một ca bếp bận rộn. | Chia việc gọn, nói rõ khi bận. | Cần kiên nhẫn hơn với người mới, đừng chỉ muốn họ làm nhanh như mình. |
| **Người gìn giữ lửa ấm** | Thích nấu cho người thân ăn. | Chịu khó, để ý khẩu vị và cách ăn của từng người. | Cần học thêm vệ sinh an toàn và định lượng để nấu ngon mà vẫn an toàn. |

**Mô tả đầy đủ từng hình mẫu** (hiển thị trong thẻ kết quả):
- *Bếp trưởng sáng tạo*: Bạn để ý cách bày đĩa trước khi nếm. Món cơm quen cũng được bạn thêm màu sắc, sắp xếp lại cho đẹp và đặt tên mới.
- *Nghệ nhân hương vị*: Bạn nhạy mùi và vị. Nếm một lần là biết món thiếu chua, thừa mặn hay cần thêm chút cay. Hợp với công việc giữ công thức truyền thống hoặc thử công thức mới.
- *Chỉ huy vận hành*: Bạn dễ nắm hết việc đang chạy: món nào ra trước, ai làm phần nào, bàn nào đang chờ. Giờ đông khách bạn vẫn chia việc rõ ràng và nói chuyện bình thường với đồng đội.
- *Người gìn giữ lửa ấm*: Bạn thích nấu cho người thân: bữa cơm nhà, nồi canh của bà, ổ bánh mì buổi sáng. Bạn chịu khó và hay để ý khẩu vị của từng người.

**5 tố chất** (Radar):
| Tố chất | Mô tả |
|---|---|
| Sáng tạo | Nghĩ ra cách trình bày và kết hợp hương vị mới. |
| Kiên nhẫn | Làm các động tác lặp đi lặp lại mà không cẩu thả. |
| Tổ chức | Sắp xếp nguyên liệu, dụng cụ gọn gàng, dễ lấy. |
| Chịu áp lực | Giữ bình tĩnh khi nhiều món phải ra cùng lúc. |
| Cảm vị | Nhận ra vị mặn, chua, ngọt, cay đang lệch chỗ nào. |

### 2.3. Thẻ tích chọn "Điểm mạnh hiện có" (chọn tối thiểu 3)
Lưới 6 thẻ (2 cột trên mobile, 3 cột từ tablet). Thẻ được chọn đổi nền xanh lá nhạt + dấu ✓. Bộ đếm `Đã chọn x/3+`. Nút **Hoàn thành Mục 01** chỉ bật khi đã làm xong quiz **và** chọn ≥ 3; bấm vào sẽ phát chuông và sang Mục 02. Dòng trạng thái nhắc còn thiếu bao nhiêu điểm mạnh.

| # | Điểm mạnh | Mô tả |
|---|---|---|
| 1 | Hay nấu ăn ở nhà | Đã từng vào bếp giúp việc nấu nướng, dù chỉ là việc nhỏ. |
| 2 | Khéo tay, tỉ mỉ | Từng cắt rau, gói bánh, trang trí ở nhà. |
| 3 | Nhớ vị tốt | Ăn xong nhớ vị lâu, nếm ra món nào ngon, món nào còn lệch vị. |
| 4 | Tổ chức ngăn nắp | Bàn học, góc bếp gọn gàng; đồ đạc luôn có chỗ riêng. |
| 5 | Bình tĩnh khi gấp | Càng có nhiều việc cùng lúc càng không rối, biết việc nào làm trước. |
| 6 | Chịu học, kiên trì | Học một kỹ năng mới đến nơi đến chốn, không bỏ ngang. |

---

## 3. MỤC 02 — KHÁM PHÁ NGHỀ ĐẦU BẾP (trang `/muc-02-kham-pha`)

### 3.1. "Một ngày trong bếp thật" — Timeline 5 mốc (nền espresso)
- Desktop: cột trái là danh sách 5 mốc giờ (bấm để chọn, mốc đã xem có dấu ✓ xanh), cột phải là thẻ chi tiết dính (sticky) gồm giờ, tiêu đề, đoạn mô tả dài và các **tag** từ khóa. Đường nét đứt phía trên được tô cam dần theo tiến độ cuộn.
- Mobile/tablet: accordion dọc theo đường nét đứt, chạm để mở/đóng.
- Bộ đếm cuối khối: `Đã xem x/5 mốc giờ`.

| Giờ | Tiêu đề | Tóm tắt | Tags |
|---|---|---|---|
| **06:30** | Sơ chế & nhận hàng | Nhận rau thịt từ chợ đầu mối, kiểm tra độ tươi, cân đủ số lượng. | Nhận hàng · Kiểm tra chất lượng · Sơ chế |
| **11:00** | Cao điểm trưa | Hàng chục đơn món cùng lúc, mỗi món chỉ có vài phút để ra lò. | Đọc phiếu món · Phối hợp đội · Tốc độ |
| **14:00** | Nghỉ giữa ca & kiểm kho | Ăn ca, dọn dẹp quầy, kiểm tra tồn kho cho ca tối. | Vệ sinh quầy · Kiểm kho · An toàn thực phẩm |
| **18:30** | Cao điểm tối | Ca tối thường đông và đa dạng hơn: gia đình, sinh nhật, hẹn hò. | Kiểm tra thành phẩm · Món đặc biệt · Phục vụ bàn |
| **22:00** | Tổng vệ sinh & chốt bếp | Rửa chén nồi, khóa ga, chốt sổ nguyên liệu và ghi lại sự cố trong ca. | Vệ sinh cuối ca · Khóa bếp · Ghi sổ |

**Chi tiết từng mốc (hiển thị trong thẻ):**
- **06:30 — Sơ chế & nhận hàng**: Bếp mở cửa trước khi khách tới khá lâu. Đầu bếp nhận hàng, rồi kiểm tra từng loại: rau có dập không, thịt có đúng phần đã đặt không, sữa trứng còn hạn không. Sau đó rửa, cắt, ướp theo kế hoạch trong ngày và cất đúng ngăn nhiệt độ.
- **11:00 — Cao điểm trưa**: 11 giờ đến 13 giờ là lúc đông nhất. Phiếu gọi món về liên tục. Bếp trưởng đọc phiếu và chia việc: người lo món xào, người lo món nấu, người lo món lạnh. Quên ít hành hay làm chậm một món là bàn khác cũng phải chờ, nên ai cũng phải biết món nào ra trước.
- **14:00 — Nghỉ giữa ca & kiểm kho**: Sau giờ trưa, bếp chậm lại. Đội bếp ăn ca cùng nhau, vệ sinh quầy, giặt khăn, kiểm tra tủ lạnh và lên danh sách nguyên liệu cần bổ sung cho ca tối. Nhớ kiểm tra bảo quản: chín sống riêng, tủ lạnh dưới 5°C, nguyên liệu cũ dùng trước.
- **18:30 — Cao điểm tối**: Ca tối khác ca trưa: khách đến theo bàn, có món đặt riêng, có bàn cần trang trí sinh nhật. Trước khi đưa đĩa ra, đầu bếp soi lại màu sắc, độ nóng và miệng đĩa. Công đoạn này gọi là "soi cửa bếp" (the pass). Đĩa nào lỗi thì trả lại bếp làm lại ngay.
- **22:00 — Tổng vệ sinh & chốt bếp**: Khi khách cuối cùng ra về, bếp mới xong việc. Dụng cụ được rửa và cất đúng chỗ, sàn được quét lau, ga được khóa, tủ lạnh được kiểm tra nhiệt độ lần cuối. Bếp trưởng ghi sổ: hôm nay món nào bán chạy, nguyên liệu nào sắp hết, có sự cố gì cần rút kinh nghiệm.

> Ghi chú hiển thị: "5 mốc giờ minh họa một ca làm việc điển hình. Giờ giấc thực tế khác nhau theo từng bếp…"

### 3.2. "Cùng một nghề, 4 thế giới khác nhau" — 4 thẻ môi trường lật 3D
- Lưới 4 thẻ (1 cột mobile → 2 cột tablet → 4 cột desktop). Mặt trước: ảnh minh họa + phụ đề + tên + mô tả ngắn + nút **Lật xem ưu · nhược**. Mặt sau: danh sách **ưu điểm** (✓ xanh) và **hạn chế** (– đỏ nhạt) + nút **Mình thích môi trường này** / **Đã chọn môi trường này** + **Lật lại mặt trước**.
- Chọn **tối đa 2 môi trường**; nếu chọn quá sẽ hiện thông báo "Em đã chọn đủ 2 môi trường rồi…". Bộ đếm `Đã chọn x/2 môi trường yêu thích`; thẻ đã chọn có nhãn "Môi trường em thích".
- Khi bật giảm chuyển động, thẻ không lật 3D mà chuyển mặt đơn giản.

| Môi trường | Phụ đề | Mặt trước | Ưu điểm | Hạn chế |
|---|---|---|---|---|
| **Nhà hàng 5 sao** | Kỷ luật cao, học hỏi nhanh | Nguyên liệu được chọn kỹ, món bày cầu kỳ, mỗi khâu đều có quy định riêng. Làm ở đây bạn học được cách giữ chuẩn ở từng đĩa. | Quy trình bài bản, học được từ đầu bếp giỏi · Cơ hội làm việc ở nhiều quốc gia · Thu nhập và lộ trình thăng tiến rõ ràng | Áp lực giờ cao điểm rất lớn · Quy định khắt khe về đồng phục, tác phong · Những ngày lễ Tết gần như không được nghỉ |
| **Tiệm bánh** | Cân từng gam, canh từng độ | Làm bánh cần cân từng gam bột, canh từng độ lò. Bánh thơm hay hỏng thường nằm ở mấy con số này. | Sản phẩm đẹp, dễ chụp ảnh và chia sẻ · Kỹ năng cân đo chính xác áp dụng được nhiều ngành · Một số tiệm bánh có giờ làm linh hoạt hơn | Nhiều tiệm bắt đầu từ 4–5 giờ sáng · Lỗi nhỏ về nhiệt độ hay tỉ lệ là hỏng cả mẻ · Đứng lâu, môi trường nóng gần lò |
| **Bếp trường học** | Nấu cho hàng trăm bạn nhỏ mỗi ngày | Nấu cho học sinh nên phải ngon, đủ chất và an toàn. Thực đơn lặp theo tuần, đòi hỏi chịu khó và cẩn thận mỗi ngày. | Giờ giấc ổn định theo lịch trường · Môi trường quen thuộc với lứa tuổi học sinh · Nấu cho trẻ em mỗi ngày | Số lượng suất ăn lớn, ít không gian sáng tạo món mới · Tiêu chuẩn an toàn thực phẩm rất nghiêm · Lương thường thấp hơn nhà hàng thương mại |
| **Quán ăn nhỏ** | Gần gũi, đa năng, học nghề nhanh | Chủ quán đến phụ bếp đều làm đủ việc: sơ chế, nấu, bưng bê, tính tiền. Nhờ vậy lên nghề nhanh, nhưng việc cũng dồn hơn. | Học được nhiều kỹ năng trong thời gian ngắn · Dễ xin việc thực tập khi còn đi học · Có thể mở quán riêng trong tương lai | Giờ làm dài, ít ngày nghỉ · Trang thiết bị có thể chưa hiện đại · Phải kiêm nhiều việc cùng lúc |

### 3.3. "Nói thẳng, không tô hồng" — Cơ hội & Thách thức
- Desktop: 2 cột đối xứng (Cơ hội màu xanh ô-liu, Thách thức màu cam đất), mỗi mục đánh số 01–04.
- Mobile: tab chuyển **Cơ hội / Thách thức** (viên thuốc trượt).

**Cơ hội:**
1. Mỗi ngày đều có người cần ăn: nhà hàng, trường học, bệnh viện và bếp cơ quan đều tuyển đầu bếp có tay nghề.
2. Từ một nghề gốc có nhiều hướng đi: bếp trưởng, thợ bánh, nghiên cứu công thức cho chuỗi cửa hàng, đào tạo nghề, quản lý nhà hàng hay làm nội dung ẩm thực.
3. Học bằng làm thật: qua từng ca bếp, tay nghề tiến lên và thấy ngay trong món mình nấu.
4. Cơ hội mở rộng ra quốc tế: bằng cấp và kinh nghiệm bếp được nhiều chuỗi nhà hàng nước ngoài công nhận khi có tiếng Anh và tay nghề vững.

**Thách thức:**
1. Đứng lâu, chịu nóng gần bếp và làm việc theo ca tối; những ngày lễ Tết, khi người khác nghỉ thì bếp lại đông khách nhất.
2. Áp lực tốc độ trong giờ cao điểm: nhiều món cùng lúc, chỉ một phút chậm là cả bàn khách chờ đợi.
3. Kỷ luật vệ sinh và an toàn thực phẩm rất nghiêm: sai sót nhỏ về nhiệt độ hay tách sống – chín đều có hậu quả thật.
4. Thu nhập khởi điểm thường chưa cao và cạnh tranh việc làm ở phân khúc nhà hàng cao cấp khá lớn, đòi hỏi kiên trì tích lũy tay nghề.

### 3.4. "Phim ảnh vs Thực tế" — 6 hiểu lầm thường gặp
Bảng 2 cột: **Trên phim** (câu nói in nghiêng) | **Trong ca bếp thật** (thực tế).

| Trên phim | Trong ca bếp thật |
|---|---|
| Đầu bếp chỉ cần nấu ngon là đủ. | Nấu ngon là điều kiện cần, chưa đủ. Đầu bếp còn phải tính chi phí phần ăn, kiểm soát tồn kho, đảm bảo an toàn thực phẩm và quản lý giờ giấc của cả đội bếp nếu muốn đi xa. |
| Làm bếp thì không cần học văn hóa, chỉ cần học nghề sớm. | Ngành bếp hiện đại cần toán (định lượng, tính giá), khoa học thực phẩm (nhiệt độ, vi sinh) và tiếng Anh (thuật ngữ, thực đơn quốc tế). Học văn hóa tốt giúp bạn học nghề nhanh và đi đường dài hơn. |
| Phim ảnh: đầu bếp quát tháo, ném chảo là bình thường. | Phim thường phóng đại để gây kịch tính. Bếp chuyên nghiệp vẫn có kỷ luật và áp lực, nhưng giao tiếp tôn trọng, rõ ràng mới giữ được người giỏi ở lại với nghề. |
| Đứng bếp cả ngày thì khỏe, không cần rèn thể lực. | Đầu bếp đứng 8–10 tiếng, bê nồi nặng, lúc thì gần bếp nóng, lúc vào tủ lạnh. Không rèn thể lực và tư thế đúng thì dễ mỏi, đau lưng. |
| Nấu ăn ngon là do "có năng khiếu" thiên bẩm. | Cảm vị tốt giúp bạn nhanh hơn, nhưng phần lớn kỹ năng bếp là luyện tập có phương pháp: cắt đúng kỹ thuật, nêm theo quy trình, ghi chép tỉ lệ. Người thường vẫn nấu ngon nếu được hướng dẫn đúng. |
| Học nghề bếp thì chỉ quanh quẩn trong bếp. | Từ bếp có nhiều hướng đi: quản lý nhà hàng, nghiên cứu công thức cho chuỗi cửa hàng, dạy nghề, làm nội dung ẩm thực, kinh doanh thực phẩm. |

### 3.5. Trạm Kiểm Duyệt Cửa Bếp (The Pass) — mini-game nhúng
- Là game HTML5 độc lập nhúng qua `iframe` (`/thepass/index.html`), cao tự động theo nội dung, có link **Mở game toàn màn hình**. Ngay khi người chơi bắt đầu một ca, khung game tự phủ toàn màn hình (chỉ còn thấy game); thoát bằng nút **✕ Thoát** trong game, phím Esc hoặc thoát toàn màn hình của trình duyệt. Kết quả từng đĩa được gửi về trang chính qua `postMessage` (chỉ chấp nhận đúng origin) và ghi vào hồ sơ chung.
- **Bối cảnh**: học sinh là Bếp trưởng đứng quầy ra món. Có **10 món Việt** vẽ bằng canvas: Cơm tấm sườn bì chả trứng muối, Phở bò tái, Bún chả Hà Nội, Bánh xèo miền Tây, Gỏi cuốn tôm thịt, Bún bò Huế, Bánh mì thịt, Bánh chưng ngày Tết, Bánh bèo Huế, Cà phê phin sữa đá. Mỗi đĩa có thể có tới 2 lỗi. Cuối trang game có ghi chú nguồn tham khảo (WHO, USDA FSIS, Quyết định 1246/QĐ-BYT) và cảnh báo cần giáo viên/phụ huynh duyệt.
- **Luật chơi**:
  - Soi **đĩa ăn**, **phiếu gọi món** và **nhiệt kế**; có mục "Món chuẩn" để đối chiếu. Phiếu ghi rõ **thành phần chuẩn của món** (dòng không bấm được), số lượng, món kèm và ghi chú của khách; "Món chuẩn" đã tính sẵn ghi chú của khách (bỏ ớt/hành/sữa/tôm… đúng theo ghi chú) nên đĩa vi phạm ghi chú khác hẳn bản chuẩn khi so trực tiếp. Lỗi thiếu thành phần được tính theo đúng thành phần chuẩn trên phiếu.
  - Dùng kính lúp (rê chuột hoặc giữ ngón tay kéo) để xem kỹ; bấm/thả tay để đánh dấu lỗi; nhiệt kế và từng dòng phiếu cũng bấm được. Soi trượt quá 5 lần trên một đĩa là hết lượt soi đĩa.
  - Đóng dấu **CHO RA MÓN** hoặc **TRẢ LẠI BẾP**.
  - Các nhóm lỗi: thịt/nhân chưa chín, rau/hành/ngò sai yêu cầu, đậu phộng/ớt lạ, dị vật/mốc, vết sốt bẩn, bát đĩa mẻ nứt, món kèm/dụng cụ, nhiệt độ, ghi chú khách (dị ứng tôm, không ớt, không hành…), sai tên món trên phiếu.
- **Chế độ**: ca ngắn **5 đĩa** (mặc định) hoặc ca dài **đủ 10 món**; nhịp **Thong thả** (không giới hạn giờ, cho người mới) hoặc **Ca cao điểm** (18 giây mỗi đĩa). Có bảng điểm cao nhất, âm thanh bật/tắt, hỗ trợ thao tác bằng bàn phím (danh sách vùng bấm) và thông báo cho trình đọc màn hình.
- **Chấm điểm**: mỗi đĩa quy ra 1–5 sao (điểm 0–1 của game đổi sang sao); hồ sơ lưu **số sao cao nhất** và trạng thái đạt của từng đĩa. Hết ca có tổng kết, nhận xét chuyên môn (ví dụ cảnh báo khi để lọt món gây dị ứng).
- **Dữ liệu 5 món trong blueprint chính** (`chef.dishes.ts`) — bản tóm tắt biên tập của game 10 món, nguồn được trích dẫn ngay dưới phần giới thiệu game trong Mục 02; mỗi món gắn nguồn WHO *Five Keys to Safer Food* (giữ nóng trên 60°C, giữ lạnh dưới 5°C), USDA FSIS (thịt nguyên miếng 63°C và nghỉ 3 phút; thịt xay/nhồi 71°C) và Quyết định 1246/QĐ-BYT (lưu mẫu 2–8°C, ít nhất 24 giờ); tất cả có `verifiedAt: "2026-12-31"` và `needsReview: true`:

| Món | Kết quả chuẩn | Lỗi cần bắt | Nhiệt độ đo / khoảng chuẩn |
|---|---|---|---|
| Phở Bò Tái | Có lỗi | Nước dùng đã nguội (58°C), không còn bốc khói | 58°C / 60–92°C (giữ nóng trên 60°C) |
| Cơm Tấm Sườn Bì Chả | Đạt | Không có lỗi (bài học: biết dừng đúng lúc) | 76°C / 60–85°C |
| Bánh Mì Thịt Nướng | Có lỗi | Thịt nướng chưa chín — giữa còn hồng sống | 63°C / 63–75°C (thịt xay/nhồi 71°C) |
| Bún Chả Hà Nội | Đạt | Không có lỗi (chuẩn mực để soi các suất khác) | 82°C / 60–92°C |
| Gỏi Cuốn Tôm Thịt | Có lỗi | Khách dị ứng tôm nhưng cuốn vẫn có tôm | 4°C / 0–5°C (giữ lạnh dưới 5°C) |

---

## 4. MỤC 04 — TRANG BỊ HÀNH TRANG (trang `/muc-04-hanh-trang`)

**Tiêu đề**: "Đóng gói hành trang của bạn" · **Dẫn**: "12 kỹ năng nền của nghề đầu bếp, chia vào 3 ngăn. Đánh giá đúng mức của mình: chưa biết, đang tập hay đã làm được."

### 4.1. Balo đầu bếp 3 ngăn (minh họa SVG tương tác)
- Balo vẽ nét, 3 ngăn: trái = **Kiến thức nền tảng** (hình cuốn sách, màu mật ong), giữa = **Kỹ năng chuyên môn** (nĩa – muỗng – dao, màu cam đất), phải = **Kỹ năng mềm** (hai người bạn, màu xanh ô-liu). Ngăn đang mở được tô màu và sáng lên; dưới balo có 3 nhãn ngăn và **thanh % sẵn sàng**.
- Thẻ balo hiển thị: `% đã sẵn sàng (x/12 kỹ năng)`, "Đang mở: [tên ngăn]", câu nhắc "Bỏ một ngăn trống cũng không sao…".
- Desktop: balo là cột trái dính; mobile: balo gọn phía trên 3 tab.

### 4.2. 3 tab kỹ năng — chấm mức 1–2–3
- Mỗi tab hiện tên ngăn, mô tả ngăn, số đã chấm `x/4`, gạch chân cam cho tab đang mở.
- Mỗi kỹ năng: tên in đậm + 1 dòng giải thích ngắn bên trái; bên phải là 3 nút viên thuốc:
  - **1 · Chưa biết** → nền đỏ nhạt, chữ nâu đỏ
  - **2 · Đang tập** → nền vàng nhạt, chữ nâu vàng
  - **3 · Khá tự tin** → nền xanh lá nhạt, chữ xanh
- Phải chấm đủ cả 12 kỹ năng thì nút **"Hoàn thành Mục 04 & ghi vào hồ sơ"** mới bật (có thông báo "Hãy chọn mức cho cả 12 kỹ năng để balo được đóng gọn"). Đổi mức bất kỳ sẽ hủy xác nhận để học sinh xác nhận lại.

**Ngăn 1 — Kiến thức nền tảng** *(Những kiến thức học ở trường phổ thông, dùng trực tiếp trong bếp nếu biết cách nối chúng với nhau)*
| Kỹ năng | Mô tả |
|---|---|
| Toán tỉ lệ & định lượng | Nhân công thức từ 2 người ăn lên 20 người ăn mà vị không đổi. |
| Khoa học thực phẩm cơ bản | Hiểu vì sao thịt chín ở nhiệt độ nào, rau vì sao đổi màu khi nấu quá tay. |
| Tiếng Anh thuật ngữ bếp | Đọc được thực đơn, công thức và tên dụng cụ bằng tiếng Anh. |
| An toàn vệ sinh thực phẩm *(ưu tiên 1)* | Chia đồ chín và sống riêng, bảo quản lạnh, rửa tay và lau quầy. |

**Ngăn 2 — Kỹ năng chuyên môn** *(Tay nghề cốt lõi quyết định món ăn ra lò có ngon, an toàn và đúng chuẩn hay không)*
| Kỹ năng | Mô tả |
|---|---|
| Cầm dao & sơ chế an toàn *(ưu tiên 2)* | Cắt nhanh, đều và an toàn, biết gập ngón khi cầm dao. |
| Kiểm soát lửa & nhiệt độ | Đọc được độ nóng của chảo, chỉnh lửa cho chín đều trong mà không cháy ngoài. |
| Nêm nếm & cân bằng vị | Nếm rồi chỉnh mặn, chua, ngọt, cay cho vừa. |
| Sắp xếp quầy mise en place *(ưu tiên 3)* | Mọi nguyên liệu sẵn sàng trong tầm tay trước giờ cao điểm. |

**Ngăn 3 — Kỹ năng mềm** *(Cách làm việc với người và với chính mình trong môi trường áp lực cao của ca bếp)*
| Kỹ năng | Mô tả |
|---|---|
| Quản lý thời gian ca cao điểm *(ưu tiên 4)* | Biết món nào làm trước, món nào chờ, để mọi món ra cùng lúc còn nóng. |
| Giữ bình tĩnh dưới áp lực | Phiếu món dồn dập vẫn làm đúng quy trình, không làm ẩu cho nhanh. |
| Phối hợp & giao tiếp nhóm | Nói ngắn gọn, rõ ràng: "Bàn 7, phở tái, ít hành". |
| Kỷ luật sạch sẽ & đúng giờ | Đến sớm trước ca, quầy sạch cuối ca, đồng phục chỉnh tề mỗi ngày. |

### 4.3. Hộp tóm tắt "Ghi vào sổ tay · Ưu tiên rèn trước"
- Luôn hiển thị **2 kỹ năng ưu tiên** nên luyện trước: xếp theo mức thấp nhất trước (chưa xếp = 0), hòa mức thì theo độ ưu tiên trong dữ liệu (An toàn vệ sinh thực phẩm → Cầm dao → Sắp xếp quầy → Quản lý thời gian), rồi theo thứ tự gốc. Nếu cả 12 kỹ năng đều mức 3, hộp chuyển thành gợi ý hướng nâng cao (đào sâu một kỹ năng yêu thích và giúp bạn bè cùng tập).
- Câu nhắc: "Không cần giỏi hết 12 kỹ năng ngay. Chọn 2 kỹ năng còn yếu nhất để luyện trước."
- Hiển thị `Đã xếp x/12 kỹ năng`. 2 kỹ năng ưu tiên này tự động vào Hồ sơ ước mơ và Sổ tay.

---

## 5. MỤC 03 — VẼ BẢN ĐỒ TƯƠNG LAI (trang `/muc-03-ban-do-tuong-lai`)

**Tiêu đề**: "Vẽ bản đồ đi từ lớp 9" (nền `linen` + lưới chấm drafting) · **Dẫn**: "3 lối đi thật sau THCS, 5 bậc thang sự nghiệp và cách mở lời với bố mẹ. Mỗi người có điều kiện và sở thích khác nhau, nên không có một lối đi chung cho tất cả."

### 5.1. 3 lối đi sau THCS (thẻ so sánh + bộ lọc)
- **Bộ lọc ưu tiên** (viên thuốc, có hiệu ứng trượt): `Tất cả` · `Đi làm sớm` · `Bằng cấp cao` · `Cân bằng chi phí`.
- Mỗi thẻ: thời gian (nhãn mono trên đầu), tên lộ trình, nhãn chi phí, mô tả, danh sách ưu điểm (✓), ô **Lưu ý**, danh sách **nguồn tham chiếu** (kèm ngày cập nhật, link "Xem nguồn" nếu có và cảnh báo "Cần giáo viên/phụ huynh duyệt" nếu `needsReview`), nút chọn ở đáy.
- Chọn 1 thẻ: thẻ có viền cam + bóng, hiện nhãn **"Đã chọn"** ở góc, nút đổi thành "Đang chọn lối đi này". Chỉ chọn được 1 lộ trình (bấm thẻ khác sẽ đổi sang thẻ đó).

**Lộ trình 1 — Trung học nghề — vừa học văn hóa, vừa học nghề** *(nhóm "Đi làm sớm")*
- Thời gian: **3 năm · vừa học văn hóa, vừa học nghề**
- Chi phí: Cần trao đổi cụ thể với trường tại địa phương
- Mô tả: Trung học nghề là bậc học mới theo **Luật Giáo dục nghề nghiệp số 124/2025/QH15** (hiệu lực từ 01/01/2026). Chương trình kéo dài 3 năm: vừa học kiến thức cốt lõi THPT vừa học nghề. Bên cạnh đó, trung cấp (thường gọi là "hệ 9+") vẫn tuyển học sinh tốt nghiệp THCS đến hết 31/12/2030, trừ lĩnh vực sức khỏe. Hãy kiểm tra xem trường nghề tại địa phương đã tuyển sinh trung học nghề ngành bếp chưa.
- Ưu điểm: Vào nghề sớm nhưng vẫn học văn hóa song song · Tích lũy kinh nghiệm thực hành trong thời gian học · Sau khi tốt nghiệp vẫn có thể liên thông lên cao đẳng, đại học
- Lưu ý: Khả năng tuyển sinh của từng trường khác nhau. Hãy xác nhận trực tiếp với trường và so sánh chương trình thực hành bếp thật.
- Nguồn (cần duyệt, cập nhật 31/12/2026): (1) **Luật Giáo dục nghề nghiệp số 124/2025/QH15** — quy định bậc trung học nghề; Điều 45 cho phép tuyển sinh trung cấp đối với người đã hoàn thành THCS đến hết 31/12/2030, trừ các ngành thuộc lĩnh vực sức khỏe; (2) **Thông tư 79/2026/TT-BGDĐT** — chương trình trung học nghề đối với người có bằng tốt nghiệp THCS là 3 năm học, khối lượng tối thiểu 90 tín chỉ (bậc 3) hoặc 100 tín chỉ (bậc 4).

**Lộ trình 2 — THPT → Cao đẳng / Đại học** *(nhóm "Bằng cấp cao")*
- Thời gian: **3 năm THPT + 2 – 4 năm đào tạo**
- Chi phí: Cần trao đổi cụ thể với gia đình và cơ sở đào tạo
- Mô tả: Học xong THPT rồi vào cao đẳng nấu ăn hoặc đại học ngành công nghệ thực phẩm, quản trị nhà hàng. Hướng này mở cửa cho vị trí quản lý, nghiên cứu công thức và làm việc cho chuỗi lớn hoặc nước ngoài.
- Ưu điểm: Kiến thức nền vững: toán, khoa học, tiếng Anh · Nhiều cơ hội thực tập tại nhà hàng lớn · Dễ chuyển hướng sang quản trị, kinh doanh ẩm thực
- Lưu ý: Thời gian dài hơn; cần chủ động xin thực tập trải nghiệm bếp thật trong lúc đi học, đừng chỉ học lý thuyết.

**Lộ trình 3 — Sơ cấp nghề / Học nghề tại nơi làm việc** *(nhóm "Cân bằng chi phí")*
- Thời gian: **3 – 12 tháng khóa sơ cấp, tùy cơ sở**
- Chi phí: Cân bằng — một số nơi vừa học vừa làm
- Mô tả: Học các khóa sơ cấp ngắn hạn về bếp Việt, bếp Âu, bánh hoặc pha chế, kết hợp học nghề và tập nghề tại quán ăn, nhà hàng. Theo **khoản 4 Điều 61 Bộ luật Lao động 2019**, người học nghề hoặc tập nghề để làm việc cho người sử dụng lao động phải từ đủ 14 tuổi và đủ sức khỏe phù hợp. Người chưa đủ 18 tuổi còn là lao động chưa thành niên nên bị giới hạn công việc và giờ làm theo Chương XI của luật.
- Ưu điểm: Thời gian ngắn, thử được nghề thật trước khi quyết định đường dài · Vừa học vừa làm, giảm áp lực tài chính cho gia đình · Dễ chuyển sang lộ trình khác khi đã có nền
- Lưu ý: Chứng chỉ sơ cấp giúp bắt đầu làm sớm, nhưng em vẫn nên tiếp tục học văn hóa và hỏi rõ điều kiện lao động với người lớn.
- Nguồn (cần duyệt, cập nhật 31/12/2026): **Bộ luật Lao động 2019** — khoản 4 Điều 61 (người học nghề, tập nghề phải đủ 14 tuổi trở lên và có đủ sức khỏe phù hợp); Chương XI (Điều 143–147) quy định về lao động chưa thành niên là người chưa đủ 18 tuổi.

### 5.2. 5 bậc thang sự nghiệp (timeline bậc thang)
- Desktop: 5 nút tròn số 01–05 nằm ngang trên đường nét đứt được tô cam dần khi cuộn; chạm mỗi bậc để chọn, thẻ chi tiết bên dưới cập nhật. Mobile: danh sách dọc 5 bậc, bậc chọn mở rộng. Ghi chú: "Khung tham khảo của ngành, không phải cam kết thời gian cho bất kỳ cá nhân nào."
- Bậc đã chọn được lưu vào hồ sơ (mặc định hiển thị bậc 01 nếu chưa chọn).

| Bậc | Tên | Thời gian | Vai trò | Mô tả |
|---|---|---|---|---|
| 01 | Lớp 9: Nền tảng | Hiện tại | Học sinh khám phá nghề | Tập trung học văn hóa, đặc biệt là toán tỉ lệ và khoa học tự nhiên. Thử nấu các món đơn giản tại nhà dưới sự hướng dẫn của người lớn, ghi chép lại những gì học được sau mỗi lần vào bếp. |
| 02 | Phụ bếp / Học việc | 1 – 3 năm đầu | Phụ bếp | Làm quen với ca bếp thật: sơ chế, rửa rau, chuẩn bị nguyên liệu theo mise en place, nhận việc từ bếp trưởng. Phải đủ tuổi và đúng điều kiện lao động mới bắt đầu làm phụ bếp hoặc học việc. |
| 03 | Đầu bếp độc lập | 3 – 5 năm kinh nghiệm | Đầu bếp phụ trách quầy | Được giao một quầy riêng (quầy xào, quầy nấu, quầy lạnh) và chịu trách nhiệm chất lượng món của quầy đó trong giờ cao điểm. Bắt đầu được nếm thử, đánh giá và góp ý món. |
| 04 | Tổ trưởng / Bếp phó | 5 – 8 năm kinh nghiệm | Tổ trưởng ca / Bếp phó | Chia việc cho đội, soi món ở cửa bếp, hướng dẫn người mới. Ngoài tay nghề, còn phải biết sắp xếp công việc cho cả nhóm. |
| 05 | Bếp trưởng | 8+ năm kinh nghiệm | Bếp trưởng điều hành | Chịu trách nhiệm toàn bộ bếp: thực đơn, chi phí, tuyển dụng, đào tạo và an toàn thực phẩm. |

### 5.3. "Bí kíp nói chuyện với bố mẹ" — 3 mẩu giấy nhớ (sticky notes)
3 thẻ giấy nhớ ghim nghiêng nhẹ, có băng dính, tông màu mật ong / xanh ô-liu / cam đất. Mỗi thẻ có nút **Đánh dấu đã đọc** → **Đã nghiền ngẫm xong** (đổi nền tối, lưu vào hồ sơ).

| # | Tiêu đề | Nội dung |
|---|---|---|
| 1 | Chuẩn bị thông tin thật | Trước khi nói chuyện, hãy tìm hiểu 3 việc thật: một ngày làm của đầu bếp, lộ trình học sau THCS và lương khởi điểm. Nói có số liệu thì bố mẹ dễ tin hơn. |
| 2 | Chứng minh bằng hành động | Đừng chỉ nói "con ước mơ làm đầu bếp". Hãy nấu một bữa cơm cho cả nhà, dọn quầy sạch, làm đều vài tuần rồi kể lại cho bố mẹ. |
| 3 | Đặt phương án dự phòng | Trình bày cả hai phương án: nếu được học nghề ngay thì sao, nếu học THPT rồi mới vào nghề thì sao. Khi bố mẹ thấy bạn đã nghĩ kỹ cho cả hai, cuộc trò chuyện sẽ nhẹ nhàng hơn nhiều. |

---

## 6. MỤC 05 — BẮT ĐẦU HÀNH ĐỘNG & XUẤT HỒ SƠ (trang `/muc-05-hanh-dong`)

**Tiêu đề**: "7 ngày tập sự an toàn" · **Dẫn**: "Xem xong bản đồ rồi, giờ thử làm vài việc thật. 7 ngày tập sự nhỏ, an toàn; việc nào dùng dao hoặc lửa đều có người lớn bên cạnh. Làm ngày nào đóng dấu ngày đó."

### 6.1. Thử thách "7 ngày tập sự an toàn"
- **Bảng punch-card 7 ngày** (1 cột mobile → 2 cột → 3 cột → 4 cột desktop): mỗi ô ghi `NGÀY 01`… kèm thời lượng gợi ý `~x phút` và tiêu đề. Chọn 1 ô để xem chi tiết bên dưới.
- **Tiến độ**: `x/7 ngày` + thanh tiến độ xanh; ghi chú "Không khóa theo ngày lịch · Đóng dấu nhầm có thể bỏ".
- **Chi tiết ngày đang chọn**: đoạn hướng dẫn đầy đủ, hộp **cảnh báo an toàn** màu vàng nếu có, con dấu tròn **"ĐẠT!"** (hiệu ứng đóng dấu), **đồng hồ tập sự** đếm ngược theo thời lượng gợi ý (Bắt đầu hẹn giờ / Tạm dừng / Tiếp tục / Đặt lại giờ), ô **ghi chú của ngày này** (tối đa 140 ký tự, tự lưu), nút **Đóng dấu ĐẠT! ngày này** / **Bỏ dấu (nếu đóng nhầm)**.

| Ngày | Tiêu đề | Thời lượng | Nội dung | Cảnh báo an toàn |
|---|---|---|---|---|
| 01 | Quan sát một bữa cơm nhà | ~15 phút | Ngồi xem người nấu trong gia đình làm một món, ghi lại thứ tự các bước: nguyên liệu chuẩn bị trước, món nào nấu trước, nêm nếm lúc nào. Hôm nay chưa cần nấu, chỉ xem và ghi lại. | — |
| 02 | Rửa và sơ chế rau cùng người lớn | ~20 phút | Cùng người lớn rửa rau, nhặt lá hỏng, ngâm nước muối loãng theo hướng dẫn. Học cách nhận biết rau tươi qua màu lá, độ giòn và mùi. Rửa tay sạch trước khi bắt đầu. | Dao cắt để người lớn phụ trách. Bạn chỉ dùng dao nhỏ khi có người lớn bên cạnh và đã được hướng dẫn cầm dao đúng cách. |
| 03 | Trộn một món gỏi đơn giản | ~25 phút | Làm món trộn nguội không qua lửa: gỏi rau củ hoặc trái cây trộn cùng sốt giấm đường. Luyện kỹ năng nêm theo tỉ lệ: thử một thìa, điều chỉnh từng chút, ghi lại tỉ lệ cuối cùng đã dùng. | — |
| 04 | Học toán định lượng qua công thức | ~20 phút | Chọn một công thức cho 2 người ăn, tự tính sang 4 người và 6 người bằng phép nhân tỉ lệ. Ghi lại cách tính. Bài toán này giống phần tỉ lệ ở lớp 9, chỉ khác là tính xong có món để ăn. | — |
| 05 | Dọn một quầy bếp nhỏ đúng chuẩn | ~20 phút | Sắp xếp lại một góc quầy bếp hoặc bàn ăn theo nguyên tắc mise en place: nguyên liệu nhóm này để cạnh nhau, dụng cụ dùng trước đặt gần tay nhất. Chụp lại trước và sau nếu muốn, rồi tự đánh giá chỗ nào còn bất tiện. | — |
| 06 | Nấu một món chín hoàn toàn cùng người lớn | ~40 phút | Cùng người lớn nấu một món ăn chín hoàn toàn như canh rau, trứng chiên hoặc cơm rang. Bạn phụ trách trộn, nêm nếm và trình bày; người lớn phụ trách phần lửa và dao sắc. Nếm thử và ghi lại nhận xét trung thực. | Bếp ga, chảo nóng và dầu sôi do người lớn trực tiếp phụ trách. Không tự ý bật bếp khi không có người lớn trong phòng. |
| 07 | Tổng kết tuần tập sự & trình bày với gia đình | ~30 phút | Xem lại ghi chép 6 ngày: món nào làm tốt, chỗ nào còn vụng. Chọn một món ưng ý nhất nấu lại cho cả nhà ăn, rồi kể cho bố mẹ nghe những gì mình đã làm được tuần này. | — |

### 6.2. Khung lập kế hoạch cá nhân — "Trang sổ tay · Kế hoạch của em"
Thiết kế như trang sổ có dòng kẻ ngang, gồm 4 ô nhập (cao tối đa 140 ký tự, riêng Tên & Lớp 40 ký tự), có bộ đếm ký tự và tự lưu:

| Trường | Nhãn | Gợi ý (placeholder) | Ghi chú |
|---|---|---|---|
| `nameClass` | Tên & Lớp *(bắt buộc để tạo chứng chỉ)* | VD: Minh An · 9A2 | Bấm "Tạo Hồ sơ ước mơ" khi chưa có tên sẽ mở hộp nhập tên rồi chuyển sang trang `/ho-so-uoc-mo`; trên trang cũng có nút đổi tên. Kèm dòng cam kết: "Mọi dữ liệu của hành trình này chỉ lưu trên chính thiết bị này — không gửi lên máy chủ, không quảng cáo, không theo dõi." |
| `goal3Months` | Mục tiêu 3 tháng | VD: Nấu được 3 món chín hoàn toàn cùng người lớn… | Bắt buộc để hoàn thành Mục 05 |
| `smallStep` | Bước nhỏ tuần này | VD: Mỗi tối thứ 7 phụ nấu một món với mẹ… | Bắt buộc |
| `shareWith` | Người lớn mình sẽ chia sẻ | VD: Mẹ, cô giáo chủ nhiệm… | Bắt buộc |

### 6.3. Khối CTA "Hồ sơ ước mơ" (nền espresso)
- Tiêu đề "Gom cả hành trình thành một tờ hồ sơ.", mô tả những gì sẽ có trên hồ sơ, nút lớn **TẠO HỒ SƠ ƯỚC MƠ CỦA TÔI**, ghi chú "Có thể tạo ngay cả khi chưa làm hết — hồ sơ sẽ ghi rõ phần nào còn chờ em quay lại."

### 6.4. Hồ sơ ước mơ — Trang riêng `/ho-so-uoc-mo` (chủ đạo Đảo phù thủy)
- Là **trang riêng** (không còn là modal), chủ đạo là **Đảo phù thủy** (`theme = phep-thuat`, đảo 3D + trời đêm tím sao), có 3 chế độ (tab):
  1. **A4 · In / PDF**: bản `PosterA4` tỷ lệ 210×297, 1 trang, khung chứng chỉ kép + đinh góc kim cương, tiêu đề "HỒ SƠ ƯỚC MƠ", dòng "Trao cho học sinh [Tên]", dòng "Hành trình khám phá nghề đầu bếp", dải trạng thái **"Hoàn thành hành trình · x/5 chặng"** hoặc **"Đang trên hành trình · x/5 chặng"**, bảng 5 dòng theo chặng, ngày lập hồ sơ, dòng ký tên "Chữ ký của em", con dấu chứng chỉ (rosette vàng + avatar Sóc). Nút **In / Lưu PDF A4** (chỉ in đúng vùng hồ sơ qua `@media print`).
  2. **9:16 · Ảnh PNG**: bản `PosterStory` dọc, tự động chụp thành ảnh **1080×1920** (`modern-screenshot`) ngay khi mở tab. Nút **Tải ảnh PNG 9:16**, **Chia sẻ / Lưu ảnh** (Web Share nếu trình duyệt hỗ trợ), **Tạo lại ảnh**; trên mobile/trình duyệt trong app (Zalo/Facebook…) luôn hiện ảnh xem trước để nhấn giữ lưu thủ công, kèm gợi ý mở Chrome/Safari.
  3. **16:9 · Ảnh PNG**: bản `PosterWide` ngang, chụp thành ảnh **1920×1080**, tải PNG 16:9 / chia sẻ.
- Nút **Tên & lớp** để nhập/đổi tên ngay trên trang; chưa có tên thì tự mở hộp nhập tên trước.
- Nút **Làm lại từ đầu** (có hộp xác nhận, xóa toàn bộ dữ liệu hành trình trên máy).
- Hỗ trợ bàn phím (focus trap, Esc đóng hộp xác nhận/nhập tên).

**Nội dung 5 dòng trên hồ sơ** (hàm `buildPosterLines`; chặng nào chưa làm sẽ hiện dòng in nghiêng "Chưa khám phá — quay lại Mục 0x", không bao giờ để trống):

| Dòng | Nguồn dữ liệu | Giá trị hiển thị |
|---|---|---|
| 01 · Hiểu mình | Mục 01 | `[Danh hiệu hình mẫu tính cách]` |
| 02 · Khám phá | Mục 02 | `[Các môi trường đã chọn]` (chưa chọn: `Kiểm duyệt X lượt`) |
| 03 · Bản đồ tương lai | Mục 03 | `[Lộ trình đã chọn] · [bậc đã chọn]` |
| 04 · Hành trang | Mục 04 | `Sẵn sàng [x]%` |
| 05 · Hành động | Mục 05 | `[Mục tiêu 3 tháng]` |

---

## 7. MÔ HÌNH DỮ LIỆU HÀNH TRÌNH (JourneyState)

Toàn bộ tiến trình của học sinh được gói trong một đối tượng, lưu tại `localStorage` khóa `career:v1:chef`:

```ts
interface JourneyState {
  version: 1;
  quizAnswers: Record<string, number>;          // câu hỏi -> chỉ số đáp án đã chọn
  strengths: string[];                           // id điểm mạnh đã tích
  timelineViewed: string[];                      // id các mốc giờ đã xem
  favoriteEnvironments: string[];                // tối đa 2 id môi trường yêu thích
  kitchen: Record<string, { stars: number; passed: boolean }>; // kết quả tốt nhất từng đĩa game
  skills: Record<string, 1 | 2 | 3>;            // mức tự đánh giá từng kỹ năng
  skillsConfirmed: boolean;                      // đã bấm xác nhận Mục 04
  routeId: string | null;                        // lộ trình đã chọn
  ladderId: string | null;                       // bậc thang đã chọn
  notesRead: string[];                           // sticky note đã đánh dấu đọc
  sevenDays: Record<string, { done: boolean; note: string }>; // từng ngày thử thách
  plan: { nameClass: string; goal3Months: string; smallStep: string; shareWith: string };
}
```

- Tên mặc định khi chưa nhập: **"Nhà khám phá Ẩm thực"**.
- "Hồ sơ phiên trước" (`hadSaved`) chỉ được tính khi có ít nhất một dữ liệu tiến trình thật (không tính state trống mặc định).

---

## 8. KIẾN TRÚC KỸ THUẬT & KIỂM THỬ

### 8.1. Cấu trúc thư mục chính
```
src/
  app/
    layout.tsx                # font Lora + Be Vietnam Pro + JetBrains Mono, metadata, OpeningCurtain
    page.tsx                  # Trang chủ: Hero + bản đồ 5 chặng
    muc-01-hieu-minh/page.tsx
    muc-02-kham-pha/page.tsx
    muc-03-ban-do-tuong-lai/page.tsx
    muc-04-hanh-trang/page.tsx
    muc-05-hanh-dong/page.tsx
    globals.css               # design tokens Tailwind v4, print A4, animation
  components/
    layout/                   # Header, JourneyShell (state dùng chung), Footer, NotebookDrawer, SharedDeviceBanner, NextChapterBar
    journey/                  # Section01SelfDiscovery … Section05ActionPlan, HeroSection, DreamPosterModal, RadarChartSvg
      poster/                 # PosterA4, PosterStory, PosterSeal, buildSummary.ts
    mascot/                   # SocCompanion (điều phối), SocMascot3D (Three.js), soc-mascot-3d.ts (engine)
    games/inspection/         # ThePassFrame (nhúng game)
    ui/                       # MascotSocMo, MaskReveal, EditorialArt/ImageSlot, PaperGrain, OpeningCurtain, ConfirmDialog
  data/careers/
    chef.ts                   # Toàn bộ nội dung Chủ đề 01 (CareerBlueprint)
    chef.dishes.ts            # 5 món tóm tắt biên tập (game đầy đủ 10 món ở public/thepass) + nguồn WHO/USDA/QĐ 1246
    index.ts                  # registry nghề, DEFAULT_CAREER_ID = "chef"
  hooks/                      # useJourneyProgress, useFocusTrap, useMediaFlags
  lib/                        # scoring.ts (+ scoring.test.ts), storage.ts, sound.ts, export.ts, utils.ts
  types/career.ts             # Schema CareerBlueprint & JourneyState
public/
  thepass/index.html          # Game Trạm Kiểm Duyệt Cửa Bếp (10 món, canvas, kính lúp)
  avatar-soc.png, favicon...
scripts/
  e2e-manual.mjs              # Kiểm thử E2E thủ công (Playwright)
  qa-overflow.mjs             # Quét tràn ngang / lỗi responsive
```

### 8.2. Lệnh thường dùng
| Lệnh | Chức năng |
|---|---|
| `npm run dev` | Chạy môi trường phát triển Next.js |
| `npm run build` / `npm start` | Build & chạy bản production |
| `npm run lint` | ESLint |
| `npm run typecheck` | Kiểm tra TypeScript |
| `npm test` | Chạy unit test Vitest (chấm điểm radar, hình mẫu, chấm sao game, điều kiện hoàn thành chặng…) |
| `npm run test:e2e` | Chạy kịch bản kiểm thử E2E |
| `npm run qa` | Quét lỗi tràn ngang giao diện |

### 8.3. Điểm cần lưu ý khi bảo trì / mở rộng
- **Thêm nghề mới (Chủ đề 02, 03…)**: tạo file `src/data/careers/<nghe>.ts` theo đúng schema `CareerBlueprint`, đăng ký trong `data/careers/index.ts`; không sửa khung giao diện.
- **Nội dung có yếu tố pháp lý / an toàn** (lộ trình học theo luật, nhiệt độ an toàn thực phẩm, độ tuổi lao động) đều được gắn `sources` kèm `sourceUrl`, `verifiedAt` (ngày kiểm chứng, hiện `2026-12-31`) và `needsReview: true` — **cần giáo viên/người phụ trách duyệt trước khi dùng chính thức**; không nên xóa cảnh báo này khỏi giao diện khi chưa xác minh lại. Trang giải thích nguồn và tiếp nhận đính chính nằm ở `/ve-noi-dung` (link trong Footer); ngày kiểm chứng dùng chung lấy từ `src/lib/content-meta.ts`.
- **Không có backend**: mọi dữ liệu nằm ở trình duyệt; nếu triển khai trên máy dùng chung, dùng nút "Phiên học sinh mới" hoặc banner đầu trang để tránh lẫn dữ liệu bạn học trước.
- **Game Trạm Kiểm Duyệt** nằm riêng trong `public/thepass/index.html`; giao tiếp với trang chính qua `postMessage` (`thepass:resize`, `thepass:start`, `thepass:exit`, `thepass:finish`; trang chính gửi lại `thepass:fullscreen` để đồng bộ trạng thái phủ toàn màn hình) và chỉ nhận message cùng origin.
- Khi sửa token màu/font, sửa tại `src/app/globals.css` (nguồn sự thật) và `palette` trong `chef.ts`; tránh hard-code màu mới rải rác.
