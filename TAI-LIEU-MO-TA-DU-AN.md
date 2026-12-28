# VIẾT NÊN ƯỚC MƠ — HÀNH TRÌNH TRỞ THÀNH ĐẦU BẾP

**Tài liệu mô tả nội dung & thiết kế website (bản cập nhật theo code hiện tại — Chủ đề 01: Đầu bếp)**

> Tài liệu này thay thế bản mô tả cũ "Dự án Sóc Mơ". Toàn bộ nội dung dưới đây được đối chiếu trực tiếp với mã nguồn đang chạy trong dự án (`src/data/careers/chef.ts`, `chef.dishes.ts`, `src/lib/scoring.ts`, các `Section01–05`, `Header`, `SocCompanion`, `DreamPosterModal`…).

---

## 0. TỔNG QUAN

| Hạng mục | Nội dung hiện tại |
|---|---|
| Tên hiển thị | **Viết nên ước mơ — Hành trình trở thành đầu bếp** |
| Mã dự án | `viet-nen-uoc-mo-chef` |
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
| 03 | Hành trang | `/muc-03-hanh-trang` | Chấm mức cả 12 kỹ năng **và** bấm nút "Hoàn thành Mục 03 & ghi vào hồ sơ" |
| 04 | Bản đồ tương lai | `/muc-04-ban-do-tuong-lai` | Chọn 1 trong 3 lộ trình |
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
- Mỗi chặng có nền riêng để tạo nhịp: Mục 01 nền `linen`, Mục 02 đoạn timeline nền `espresso` rồi về `paper`, Mục 03 `paper`, Mục 04 `linen` có lưới chấm drafting (`dot-grid`), Mục 05 `paper`.
- Mỗi mục mở đầu bằng nhãn mono nhỏ `01 / HIỂU MÌNH — CHỌN NGHỀ`, tiêu đề lớn dùng hiệu ứng **MaskReveal** (dòng chữ trồi lên khi cuộn tới), các từ khóa được in nghiêng màu cam.

### 1.2. Header cố định (Sticky Header)
- Cao 56px trên mobile, 64px trên desktop; nền giấy mờ + blur; đường kẻ cam dưới đáy chạy theo tiến độ cuộn trang.
- **Bên trái**: avatar Sóc + `SỐ 01` + tên nghề "Đầu bếp" (bấm về trang chủ).
- **Ở giữa (từ 640px)**: thanh tiến độ 5 chặng nối bằng **đường nét đứt**; mỗi chặng là 1 nút tròn (số chặng, hoặc dấu ✓ xanh khi xong) + nhãn tên chặng (hiện từ 1024px). **Sóc Mơ nét mực** chạy dọc thanh, đứng ở chặng hiện tại và nhích dần sang chặng kế khi cuộn hết trang; có hiệu ứng nhún nhảy (`squirrel-bob`).
- **Dưới 640px**: gộp thành 1 nút mở menu danh sách 5 chặng (kèm thanh tiến độ nhỏ + bộ đếm `x/5`).
- **Bên phải**: nút bật/tắt âm thanh (mặc định tắt, có lưu sở thích) và nút **SỔ TAY x/5** mở ngăn kéo bên phải.

### 1.3. Sóc Mơ — linh vật đồng hành
- **Sóc Dẻ 3D** (Three.js, `SocMascot3D` + `SocCompanion`) là một instance duy nhất ở layout, không tải lại khi chuyển trang. Trên hero có thể kéo để xoay, chạm để chơi.
- Cơ chế **"perch hopping"**: các khối nội dung gắn `data-perch` (trái/phải xen kẽ); khi khối vào vùng đọc, sóc nhảy chéo sang phía đối diện, tự chấm điểm vị trí đậu để **che ít chữ/nút nhất**. Một số khối ở chế độ `peek`: sóc trượt xuống sau khối, nấp rồi thò đầu lên.
- Phản ứng: bấm nút/đáp án → nhảy mừng; gõ vào ô nhập → điệu bộ "đọc"; mắt nhìn theo con trỏ; sang trang → vẫy chào; giữa trang → bóng đèn ý tưởng; gần cuối trang → thả tim; hoàn thành chặng → nhảy mừng; để yên lâu → ngủ gật.
- Từ 768px trở lên và không bật giảm chuyển động mới chạy đầy đủ; màn nhỏ/reduced-motion: sóc đứng yên góc dưới-phải, chỉ phản ứng theo trang.
- Ngoài ra còn phiên bản nét mực 2D (`MascotSocMo`) dùng trong header, badge kết quả, footer, màn mở đầu, con dấu poster.
- **Màn mở đầu** (`OpeningCurtain`): nền espresso, sóc đầu bếp + dòng "Viết nên ước mơ · Số 01", thuần CSS, tối đa 0,85 giây, chỉ hiện 1 lần mỗi phiên, không khóa tương tác.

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
- **Hero**: nhãn `SỐ 01 · HƯỚNG NGHIỆP TƯƠNG TÁC`, tiêu đề "Viết nên ước mơ — Hành trình trở thành đầu bếp." (chữ "đầu bếp." màu cam in nghiêng), đoạn dẫn, 2 nút **Bắt đầu hành trình** / **Xem bản đồ 5 chặng**, thông tin nhanh "5 chặng · 30–45 phút · Điện thoại/Máy bảng/Máy chiếu lớp", khung ảnh vòm minh họa bếp (kèm ghi chú "Sóc Dẻ 3D sẽ đi theo bạn…"), dải marquee tên 5 chặng (có nút tạm dừng).
- **Bản đồ hành trình**: 5 thẻ chặng (số chặng, nhãn "Đã xong"/"Chưa làm", tên chặng, mô tả, "Vào chặng →"), cộng khối "Chặng tiếp theo" nền espresso có nút "Đi tiếp hành trình".
- **Footer**: nền espresso, tiêu đề lớn "Ước mơ không đến từ một cú nhảy vọt.", link 5 chặng, 2 thẻ giới thiệu Chủ đề 02/03 sắp ra mắt, dòng "Dành cho học sinh lớp 9 · Không lưu dữ liệu lên máy chủ".

---

## 2. MỤC 01 — HIỂU MÌNH (trang `/muc-01-hieu-minh`)

**Tiêu đề**: "Bạn thuộc “hệ” đầu bếp nào?" · **Dẫn**: "Tám câu hỏi ngắn, chọn bằng trực giác đầu tiên. Kết quả cho bạn một hình mẫu tính cách nghề nghiệp và bản đồ radar 5 tố chất — điểm khởi đầu để hiểu mình trước khi chọn đường."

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
8. **Mười năm nữa, hình ảnh nghề nghiệp nào khiến bạn tự hào nhất?**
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
| **Bếp trưởng sáng tạo** | Thích biến món quen thành trải nghiệm mới. | Ý tưởng trình bày món và khả năng kể câu chuyện bằng hình ảnh. | Cần luyện thêm tính nhất quán: món đẹp một lần dễ, đẹp đều mỗi ngày mới khó. |
| **Nghệ nhân hương vị** | Hạnh phúc nằm trong một thìa nước dùng vừa miệng. | Cảm vị tinh tế và sự kiên nhẫn với từng công đoạn nhỏ. | Cần luyện thêm cách đo lường bằng số (gram, phút, độ) để vị ngon lặp lại được. |
| **Chỉ huy vận hành** | Bình tĩnh điều phối cả một ca bếp bận rộn. | Tổ chức công việc và giao tiếp rõ ràng dưới áp lực. | Cần luyện thêm sự kiên nhẫn với người mới, để kỷ luật không thành cằn nhằn. |
| **Người gìn giữ lửa ấm** | Nấu ăn là cách bạn chăm sóc những người mình thương. | Sự tận tâm, chu đáo và khả năng tạo cảm giác được quan tâm. | Cần luyện thêm kiến thức nền (vệ sinh, định lượng) để tình cảm đi cùng chuyên môn. |

**Mô tả đầy đủ từng hình mẫu** (hiển thị trong thẻ kết quả):
- *Bếp trưởng sáng tạo*: Bạn nghĩ đầu tiên về vẻ ngoài và câu chuyện của món ăn. Một đĩa cơm quen thuộc qua tay bạn sẽ có thêm màu sắc, họa tiết và một tên gọi khiến người ta muốn chụp ảnh trước khi ăn.
- *Nghệ nhân hương vị*: Bạn nhạy với mùi và vị hơn người thường. Chỉ cần nếm một lần, bạn biết món thiếu chua, thừa mặn hay cần thêm chút cay. Đây là tố chất của người làm món truyền thống và nghiên cứu công thức.
- *Chỉ huy vận hành*: Bạn nhìn thấy bức tranh toàn cảnh: món nào ra trước, ai làm việc gì, bàn nào đang chờ. Trong giờ cao điểm, người chỉ huy giữ cho mọi thứ chạy đúng nhịp mà vẫn thân thiện với đồng đội.
- *Người gìn giữ lửa ấm*: Bạn đến với nghề bếp bằng tình cảm: bữa cơm nhà ngon, nồi canh của bà, ổ bánh mì buổi sáng. Sức mạnh của bạn là sự bền bỉ và cảm giác ấm áp mà người ăn nhận được qua từng món.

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
| 2 | Khéo tay, tỉ mỉ | Cắt rau, gói bánh, trang trí — làm chậm mà chắc. |
| 3 | Nhớ vị tốt | Ăn một món nhớ được vị của nó rất lâu, phân biệt được ngon – dở. |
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
- **06:30 — Sơ chế & nhận hàng**: Ca bếp bắt đầu trước khi khách đến rất lâu. Đầu bếp nhận nguyên liệu, kiểm tra từng loại: rau có dập không, thịt có đúng phần đã đặt không, sữa trứng còn hạn sử dụng không. Sau đó sơ chế theo kế hoạch của ngày — rửa, cắt, ướp — và cất trữ đúng ngăn nhiệt độ. Một ca bếp chạy êm thường bắt đầu từ khâu nhận hàng cẩn thận này.
- **11:00 — Cao điểm trưa**: Từ 11 giờ đến 13 giờ là lúc đông nhất. Phiếu gọi món đổ về liên tục, mỗi bàn một nhịp riêng. Bếp trưởng đọc phiếu, chia việc cho từng vị trí: người lo món xào, người lo món nấu, người lo món lạnh. Sai một chi tiết nhỏ — quên ít hành, món ra chậm — cả dây chuyền đều cảm nhận được. Đây là lúc kỹ năng quản lý thời gian quan trọng nhất.
- **14:00 — Nghỉ giữa ca & kiểm kho**: Sau giờ trưa, bếp chậm lại. Đội bếp ăn ca cùng nhau, vệ sinh toàn bộ quầy, giặt khăn, kiểm tra tủ lạnh và lên danh sách nguyên liệu cần bổ sung cho ca tối. Đây cũng là lúc đầu bếp học cách bảo quản thực phẩm an toàn: chín sống riêng, nhiệt độ tủ lạnh dưới 5°C, nguyên liệu cũ dùng trước nguyên liệu mới.
- **18:30 — Cao điểm tối**: Ca tối có nhịp khác ca trưa: khách đến theo bàn, nhiều món đặc biệt theo yêu cầu riêng, có bàn cần trang trí sinh nhật. Đầu bếp vừa nấu vừa kiểm tra chất lượng từng đĩa trước khi ra món — đây là công đoạn gọi là "soi cửa bếp" (the pass): nhìn màu sắc, độ nóng, vệ sinh miệng đĩa. Một chiếc đĩa bị lỗi được trả lại bếp ngay, không tiếc công.
- **22:00 — Tổng vệ sinh & chốt bếp**: Khi khách cuối cùng ra về, bếp mới thực sự xong việc. Toàn bộ dụng cụ được rửa và cất đúng chỗ, sàn được quét lau, ga được khóa, tủ lạnh được kiểm tra nhiệt độ lần cuối. Bếp trưởng ghi sổ: hôm nay món nào bán chạy, nguyên liệu nào sắp hết, có sự cố gì cần rút kinh nghiệm. Bếp sạch cuối ca là dấu hiệu của một đội bếp chuyên nghiệp.

> Ghi chú hiển thị: "Năm mốc giờ minh họa một ca làm việc điển hình. Giờ giấc thực tế khác nhau theo từng bếp…"

### 3.2. "Cùng một nghề, bốn thế giới khác nhau" — 4 thẻ môi trường lật 3D
- Lưới 4 thẻ (1 cột mobile → 2 cột tablet → 4 cột desktop). Mặt trước: ảnh minh họa + phụ đề + tên + mô tả ngắn + nút **Lật xem ưu · nhược**. Mặt sau: danh sách **ưu điểm** (✓ xanh) và **hạn chế** (– đỏ nhạt) + nút **Mình thích môi trường này** / **Đã chọn môi trường này** + **Lật lại mặt trước**.
- Chọn **tối đa 2 môi trường**; nếu chọn quá sẽ hiện thông báo "Em đã chọn đủ 2 môi trường rồi…". Bộ đếm `Đã chọn x/2 môi trường yêu thích`; thẻ đã chọn có nhãn "Môi trường em thích".
- Khi bật giảm chuyển động, thẻ không lật 3D mà chuyển mặt đơn giản.

| Môi trường | Phụ đề | Mặt trước | Ưu điểm | Hạn chế |
|---|---|---|---|---|
| **Nhà hàng 5 sao** | Kỷ luật cao, học hỏi nhanh | Mỗi món ăn là một tác phẩm nhỏ: nguyên liệu chọn lọc, trình bày cầu kỳ, phục vụ chuẩn mực. Đây là nơi bạn học được tiêu chuẩn cao nhất của nghề. | Quy trình bài bản, học được từ đầu bếp giỏi · Cơ hội làm việc ở nhiều quốc gia · Thu nhập và lộ trình thăng tiến rõ ràng | Áp lực giờ cao điểm rất lớn · Quy định khắt khe về đồng phục, tác phong · Những ngày lễ Tết gần như không được nghỉ |
| **Tiệm bánh** | Ngọt ngào nhưng đúng miligam | Làm bánh là sự kết hợp giữa nấu ăn và khoa học: cân từng gam bột, canh từng độ lò. Sản phẩm làm ra thơm ngon, nhưng không có chỗ cho sự tùy tiện. | Sản phẩm đẹp, dễ chụp ảnh và chia sẻ · Kỹ năng cân đo chính xác áp dụng được nhiều ngành · Một số tiệm bánh có giờ làm linh hoạt hơn | Nhiều tiệm bắt đầu từ 4–5 giờ sáng · Lỗi nhỏ về nhiệt độ hay tỉ lệ là hỏng cả mẻ · Đứng lâu, môi trường nóng gần lò |
| **Bếp trường học** | Nấu cho hàng trăm bạn nhỏ mỗi ngày | Khách hàng là học sinh: cần ngon, đủ chất và tuyệt đối an toàn. Công việc lặp lại theo thực đơn tuần, đòi hỏi tính kiên nhẫn và trách nhiệm cao. | Giờ giấc ổn định theo lịch trường · Môi trường quen thuộc với lứa tuổi học sinh · Ý nghĩa nhân văn: nuôi dưỡng trẻ em mỗi ngày | Số lượng suất ăn lớn, ít không gian sáng tạo món mới · Tiêu chuẩn an toàn thực phẩm rất nghiêm · Lương thường thấp hơn nhà hàng thương mại |
| **Quán ăn nhỏ** | Gần gũi, đa năng, học nghề nhanh | Từ chủ quán đến phụ bếp đều làm mọi việc: sơ chế, nấu, bưng bê, tính tiền. Bạn học được toàn bộ nghề trong thời gian ngắn, nhưng cũng vất vả không kém. | Học được nhiều kỹ năng trong thời gian ngắn · Dễ xin việc thực tập khi còn đi học · Có thể mở quán riêng trong tương lai | Giờ làm dài, ít ngày nghỉ · Trang thiết bị có thể chưa hiện đại · Phải kiêm nhiều việc cùng lúc |

### 3.3. "Nói thẳng, không tô hồng" — Cơ hội & Thách thức
- Desktop: 2 cột đối xứng (Cơ hội màu xanh ô-liu, Thách thức màu cam đất), mỗi mục đánh số 01–04.
- Mobile: tab chuyển **Cơ hội / Thách thức** (viên thuốc trượt).

**Cơ hội:**
1. Nghề luôn cần người: con người cần ăn uống mỗi ngày, nhà hàng, trường học, bệnh viện và bếp ăn cơ quan đều cần đầu bếp có tay nghề.
2. Nhiều hướng đi từ một nghề gốc: bếp trưởng, thợ bánh, nghiên cứu công thức cho chuỗi cửa hàng, đào tạo nghề, quản lý nhà hàng hay sáng tạo nội dung ẩm thực.
3. Học theo hướng thực hành: kỹ năng bếp tiến bộ rõ rệt qua từng ca làm thật, người học được nhìn thấy kết quả ngay trong món ăn.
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
| Đứng bếp cả ngày thì khỏe, không cần rèn thể lực. | Đầu bếp đứng 8–10 tiếng, bê nồi nặng, chịu nóng và lạnh luân phiên. Thể lực bền bỉ và tư thế lao động đúng là một phần của nghề, cần rèn luyện như vận động viên. |
| Nấu ăn ngon là do "có năng khiếu" thiên bẩm. | Cảm vị tốt giúp bạn nhanh hơn, nhưng phần lớn kỹ năng bếp là luyện tập có phương pháp: cắt đúng kỹ thuật, nêm theo quy trình, ghi chép tỉ lệ. Người thường vẫn nấu ngon nếu được hướng dẫn đúng. |
| Học nghề bếp thì chỉ quanh quẩn trong bếp. | Từ bếp có nhiều hướng đi: quản lý nhà hàng, nghiên cứu công thức cho chuỗi cửa hàng, dạy nghề, sáng tạo nội dung ẩm thực, kinh doanh thực phẩm. Bếp là điểm bắt đầu, không phải điểm dừng duy nhất. |

### 3.5. Trạm Kiểm Duyệt Cửa Bếp (The Pass) — mini-game nhúng
- Là game HTML5 độc lập nhúng qua `iframe` (`/thepass/index.html`), cao tự động theo nội dung, có link **Mở game toàn màn hình**. Ngay khi người chơi bắt đầu một ca, khung game tự phủ toàn màn hình (chỉ còn thấy game); thoát bằng nút **✕ Thoát** trong game, phím Esc hoặc thoát toàn màn hình của trình duyệt. Kết quả từng đĩa được gửi về trang chính qua `postMessage` (chỉ chấp nhận đúng origin) và ghi vào hồ sơ chung.
- **Bối cảnh**: học sinh là Bếp trưởng đứng quầy ra món. Có **10 món Việt** vẽ bằng canvas: Cơm tấm sườn bì chả trứng muối, Phở bò tái, Bún chả Hà Nội, Bánh xèo miền Tây, Gỏi cuốn tôm thịt, Bún bò Huế, Bánh mì thịt, Bánh chưng ngày Tết, Bánh bèo Huế… Mỗi đĩa có thể có tới 2 lỗi.
- **Luật chơi**:
  - Soi **đĩa ăn**, **phiếu gọi món** và **nhiệt kế**; có mục "Món chuẩn" để đối chiếu. Phiếu ghi rõ **thành phần chuẩn của món** (dòng không bấm được), số lượng, món kèm và ghi chú của khách; "Món chuẩn" đã tính sẵn ghi chú của khách (bỏ ớt/hành/sữa/tôm… đúng theo ghi chú) nên đĩa vi phạm ghi chú khác hẳn bản chuẩn khi so trực tiếp. Lỗi thiếu thành phần được tính theo đúng thành phần chuẩn trên phiếu.
  - Dùng kính lúp (rê chuột hoặc giữ ngón tay kéo) để xem kỹ; bấm/thả tay để đánh dấu lỗi; nhiệt kế và từng dòng phiếu cũng bấm được. Soi trượt quá 5 lần trên một đĩa là hết lượt soi đĩa.
  - Đóng dấu **CHO RA MÓN** hoặc **TRẢ LẠI BẾP**.
  - Các nhóm lỗi: thịt/nhân chưa chín, rau/hành/ngò sai yêu cầu, đậu phộng/ớt lạ, dị vật/mốc, vết sốt bẩn, bát đĩa mẻ nứt, món kèm/dụng cụ, nhiệt độ, ghi chú khách (dị ứng tôm, không ớt, không hành…), sai tên món trên phiếu.
- **Chế độ**: ca ngắn **5 đĩa** (mặc định) hoặc ca dài **đủ 10 món**; nhịp **Thong thả** (không giới hạn giờ, cho người mới) hoặc **Ca cao điểm** (18 giây mỗi đĩa). Có bảng điểm cao nhất, âm thanh bật/tắt, hỗ trợ thao tác bằng bàn phím (danh sách vùng bấm) và thông báo cho trình đọc màn hình.
- **Chấm điểm**: mỗi đĩa quy ra 1–5 sao (điểm 0–1 của game đổi sang sao); hồ sơ lưu **số sao cao nhất** và trạng thái đạt của từng đĩa. Hết ca có tổng kết, nhận xét chuyên môn (ví dụ cảnh báo khi để lọt món gây dị ứng).
- **Dữ liệu 5 món trong blueprint chính** (`chef.dishes.ts`) — dùng cho huy hiệu/ghi chú trong hồ sơ, đều dẫn nguồn WHO *Five Keys to Safer Food* (nấu chín tới ~70°C, món nóng giữ trên 60°C, đồ lạnh dưới 5°C…; `needsReview: true`):

| Món | Kết quả chuẩn | Lỗi cần bắt | Nhiệt độ đo / khoảng chuẩn |
|---|---|---|---|
| Phở Bò Tái | Có lỗi | Nước dùng đã nguội (58°C), không còn bốc khói | 58°C / 75–92°C |
| Cơm Tấm Sườn Bì Chả | Đạt | — (bài học: biết dừng đúng lúc, không phải đĩa nào cũng có lỗi) | 76°C / 70–85°C |
| Bánh Mì Thịt Nướng | Có lỗi | Thịt nướng chưa chín — giữa còn hồng sống | 63°C / 55–75°C |
| Bún Chả Hà Nội | Đạt | — (chuẩn mực để soi các suất khác) | 82°C / 75–92°C |
| Gỏi Cuốn Tôm Thịt | Có lỗi | Khách dị ứng tôm nhưng cuốn vẫn có tôm | 16°C / 8–24°C |

---

## 4. MỤC 03 — TRANG BỊ HÀNH TRANG (trang `/muc-03-hanh-trang`)

**Tiêu đề**: "Đóng gói hành trang của bạn" · **Dẫn**: "Mười hai kỹ năng nền của nghề đầu bếp, xếp trong balo ba ngăn. Hãy trung thực với từng ô: chưa biết là chưa biết, đang tập là đang tập — xếp đúng ngăn mới mang theo được."

### 4.1. Balo đầu bếp ba ngăn (minh họa SVG tương tác)
- Balo vẽ nét, 3 ngăn: trái = **Kiến thức nền tảng** (hình cuốn sách, màu mật ong), giữa = **Kỹ năng chuyên môn** (nĩa – muỗng – dao, màu cam đất), phải = **Kỹ năng mềm** (hai người bạn, màu xanh ô-liu). Ngăn đang mở được tô màu và sáng lên; dưới balo có 3 nhãn ngăn và **thanh % sẵn sàng**.
- Thẻ balo hiển thị: `% đã sẵn sàng (x/12 kỹ năng)`, "Đang mở: [tên ngăn]", câu nhắc "Bỏ một ngăn trống cũng không sao…".
- Desktop: balo là cột trái dính; mobile: balo gọn phía trên 3 tab.

### 4.2. Ba tab kỹ năng — chấm mức 1–2–3
- Mỗi tab hiện tên ngăn, mô tả ngăn, số đã chấm `x/4`, gạch chân cam cho tab đang mở.
- Mỗi kỹ năng: tên in đậm + 1 dòng giải thích ngắn bên trái; bên phải là 3 nút viên thuốc:
  - **1 · Chưa biết** → nền đỏ nhạt, chữ nâu đỏ
  - **2 · Đang tập** → nền vàng nhạt, chữ nâu vàng
  - **3 · Khá tự tin** → nền xanh lá nhạt, chữ xanh
- Phải chấm đủ cả 12 kỹ năng thì nút **"Hoàn thành Mục 03 & ghi vào hồ sơ"** mới bật (có thông báo "Hãy chọn mức cho cả 12 kỹ năng để balo được đóng gọn"). Đổi mức bất kỳ sẽ hủy xác nhận để học sinh xác nhận lại.

**Ngăn 1 — Kiến thức nền tảng** *(Những kiến thức học ở trường phổ thông, dùng trực tiếp trong bếp nếu biết cách nối chúng với nhau)*
| Kỹ năng | Mô tả |
|---|---|
| Toán tỉ lệ & định lượng | Nhân công thức từ 2 người ăn lên 20 người ăn mà vị không đổi. |
| Khoa học thực phẩm cơ bản | Hiểu vì sao thịt chín ở nhiệt độ nào, rau vì sao đổi màu khi nấu quá tay. |
| Tiếng Anh thuật ngữ bếp | Đọc được thực đơn, công thức và tên dụng cụ bằng tiếng Anh. |
| An toàn vệ sinh thực phẩm *(ưu tiên 1)* | Biết nguyên tắc chín – sống riêng, bảo quản lạnh và vệ sinh tay, quầy. |

**Ngăn 2 — Kỹ năng chuyên môn** *(Tay nghề cốt lõi quyết định món ăn ra lò có ngon, an toàn và đúng chuẩn hay không)*
| Kỹ năng | Mô tả |
|---|---|
| Cầm dao & sơ chế an toàn *(ưu tiên 2)* | Cắt thái nhanh, đều tay mà không đứt tay, đúng tư thế gập ngón. |
| Kiểm soát lửa & nhiệt độ | Đọc được độ nóng của chảo, chỉnh lửa cho chín đều trong mà không cháy ngoài. |
| Nêm nếm & cân bằng vị | Nếm và điều chỉnh mặn – chua – ngọt – cay theo trình tự hợp lý. |
| Sắp xếp quầy mise en place *(ưu tiên 3)* | Mọi nguyên liệu sẵn sàng trong tầm tay trước giờ cao điểm. |

**Ngăn 3 — Kỹ năng mềm** *(Cách làm việc với người và với chính mình trong môi trường áp lực cao của ca bếp)*
| Kỹ năng | Mô tả |
|---|---|
| Quản lý thời gian ca cao điểm *(ưu tiên 4)* | Biết món nào làm trước, món nào chờ, để mọi món ra cùng lúc còn nóng. |
| Giữ bình tĩnh dưới áp lực | Phiếu món dồn dập vẫn làm đúng quy trình, không làm ẩu cho nhanh. |
| Phối hợp & giao tiếp nhóm | Báo cáo rõ ràng: "Bàn 7, phở tái, ít hành" — ngắn, đúng, không gây hiểu lầm. |
| Kỷ luật sạch sẽ & đúng giờ | Đến sớm trước ca, quầy sạch cuối ca, đồng phục chỉnh tề mỗi ngày. |

### 4.3. Hộp tóm tắt "Ghi vào sổ tay · Ưu tiên rèn trước"
- Luôn hiển thị **2 kỹ năng ưu tiên** nên luyện trước: xếp theo mức thấp nhất trước (chưa xếp = 0), hòa mức thì theo độ ưu tiên trong dữ liệu (An toàn vệ sinh thực phẩm → Cầm dao → Sắp xếp quầy → Quản lý thời gian), rồi theo thứ tự gốc. Nếu cả 12 kỹ năng đều mức 3, hộp chuyển thành gợi ý hướng nâng cao (đào sâu một kỹ năng yêu thích và giúp bạn bè cùng tập).
- Câu nhắc: "Không cần giỏi cả mười hai kỹ năng cùng lúc… bắt đầu từ hai kỹ năng còn yếu nhất này."
- Hiển thị `Đã xếp x/12 kỹ năng`. Hai kỹ năng ưu tiên này tự động vào Hồ sơ ước mơ và Sổ tay.

---

## 5. MỤC 04 — VẼ BẢN ĐỒ TƯƠNG LAI (trang `/muc-04-ban-do-tuong-lai`)

**Tiêu đề**: "Vẽ bản đồ đi từ lớp 9" (nền `linen` + lưới chấm drafting) · **Dẫn**: "Ba lối đi thật sau THCS, năm bậc thang sự nghiệp và cách mở lời với bố mẹ. Không có lối nào đúng cho tất cả — chỉ có lối hợp với hoàn cảnh và quyết tâm của riêng em."

### 5.1. Ba lối đi sau THCS (thẻ so sánh + bộ lọc)
- **Bộ lọc ưu tiên** (viên thuốc, có hiệu ứng trượt): `Tất cả` · `Đi làm sớm` · `Bằng cấp cao` · `Cân bằng chi phí`.
- Mỗi thẻ: thời gian (nhãn mono trên đầu), tên lộ trình, nhãn chi phí, mô tả, danh sách ưu điểm (✓), ô **Lưu ý**, danh sách **nguồn tham chiếu** (kèm cảnh báo "Cần giáo viên/phụ huynh duyệt thông tin này" nếu có), nút chọn ở đáy.
- Chọn 1 thẻ: thẻ có viền cam + bóng, hiện nhãn **"Đã chọn"** ở góc, nút đổi thành "Đang chọn lối đi này". Chỉ chọn được 1 lộ trình (bấm thẻ khác sẽ đổi sang thẻ đó).

**Lộ trình 1 — Trung học nghề — vừa học văn hóa, vừa học nghề** *(nhóm "Đi làm sớm")*
- Thời gian: **3 năm, cùng cấp học với THPT**
- Chi phí: Cần trao đổi cụ thể với trường tại địa phương
- Mô tả: Bậc học mới theo **Luật Giáo dục nghề nghiệp số 124/2025/QH15** (hiệu lực từ 01/01/2026): cùng cấp học với THPT, học 3 năm, vừa học văn hóa vừa học nghề. Bên cạnh đó, trung cấp (thường gọi là "hệ 9+") còn được tuyển học sinh tốt nghiệp THCS đến hết 31/12/2030, trừ lĩnh vực sức khỏe. Hãy kiểm tra xem trường nghề tại địa phương của bạn đã tuyển sinh trung học nghề ngành bếp chưa.
- Ưu điểm: Vào nghề sớm nhưng vẫn học văn hóa song song · Tích lũy kinh nghiệm thực hành trong thời gian học · Sau khi tốt nghiệp vẫn có thể liên thông lên cao đẳng, đại học
- Lưu ý: Khả năng tuyển sinh của từng trường tại địa phương khác nhau. Cần xác nhận trực tiếp với trường và so sánh chương trình thực hành bếp thật của trường.
- Nguồn (cần duyệt): Luật Giáo dục nghề nghiệp số 124/2025/QH15 — (1) Trung học nghề là bậc học cùng cấp THPT, đào tạo 3 năm; (2) Trung cấp còn được tuyển học sinh tốt nghiệp THCS đến hết 31/12/2030, trừ lĩnh vực sức khỏe.

**Lộ trình 2 — THPT → Cao đẳng / Đại học** *(nhóm "Bằng cấp cao")*
- Thời gian: **3 năm THPT + 2 – 4 năm đào tạo**
- Chi phí: Cần trao đổi cụ thể với gia đình và cơ sở đào tạo
- Mô tả: Học xong THPT rồi vào cao đẳng nấu ăn hoặc đại học ngành công nghệ thực phẩm, quản trị nhà hàng. Hướng này mở cửa cho vị trí quản lý, nghiên cứu công thức và làm việc cho chuỗi lớn hoặc nước ngoài.
- Ưu điểm: Kiến thức nền vững: toán, khoa học, tiếng Anh · Nhiều cơ hội thực tập tại nhà hàng lớn · Dễ chuyển hướng sang quản trị, kinh doanh ẩm thực
- Lưu ý: Thời gian dài hơn; cần chủ động xin thực tập trải nghiệm bếp thật trong lúc đi học, đừng chỉ học lý thuyết.

**Lộ trình 3 — Sơ cấp nghề / Học nghề tại nơi làm việc** *(nhóm "Cân bằng chi phí")*
- Thời gian: **3 – 12 tháng khóa sơ cấp, tùy cơ sở**
- Chi phí: Cân bằng — một số nơi vừa học vừa làm
- Mô tả: Học các khóa sơ cấp ngắn hạn về bếp Việt, bếp Âu, bánh hoặc pha chế, kết hợp học nghề và tập nghề tại quán ăn, nhà hàng. Theo **Bộ luật Lao động 2019**, người học nghề, tập nghề để làm việc cho người sử dụng lao động phải từ đủ 14 tuổi; người dưới 18 tuổi bị giới hạn công việc được làm và giờ làm việc, đồng thời được khuyến khích tiếp tục học văn hóa.
- Ưu điểm: Thời gian ngắn, thử được nghề thật trước khi quyết định đường dài · Vừa học vừa làm, giảm áp lực tài chính cho gia đình · Dễ chuyển sang lộ trình khác khi đã có nền
- Lưu ý: Chứng chỉ sơ cấp có giá trị nhất định khi bắt đầu; hãy coi đây là bước thử và tích lũy, đồng thời vẫn duy trì việc học văn hóa.
- Nguồn (cần duyệt): Bộ luật Lao động 2019, Điều 61 — người học nghề, tập nghề để làm việc cho người sử dụng lao động phải từ đủ 14 tuổi; người dưới 18 tuổi bị giới hạn công việc và giờ làm việc.

### 5.2. Năm bậc thang sự nghiệp (timeline bậc thang)
- Desktop: 5 nút tròn số 01–05 nằm ngang trên đường nét đứt được tô cam dần khi cuộn; chạm mỗi bậc để chọn, thẻ chi tiết bên dưới cập nhật. Mobile: danh sách dọc 5 bậc, bậc chọn mở rộng. Ghi chú: "Khung tham khảo của ngành, không phải cam kết thời gian cho bất kỳ cá nhân nào."
- Bậc đã chọn được lưu vào hồ sơ (mặc định hiển thị bậc 01 nếu chưa chọn).

| Bậc | Tên | Thời gian | Vai trò | Mô tả |
|---|---|---|---|---|
| 01 | Lớp 9 — Nền tảng | Hiện tại | Học sinh khám phá nghề | Tập trung học văn hóa, đặc biệt là toán tỉ lệ và khoa học tự nhiên. Thử nấu các món đơn giản tại nhà dưới sự hướng dẫn của người lớn, ghi chép lại những gì học được sau mỗi lần vào bếp. |
| 02 | Phụ bếp / Học việc | 1 – 3 năm đầu | Phụ bếp | Làm quen với nhịp ca bếp thật: sơ chế, rửa rau, chuẩn bị nguyên liệu theo mise en place. Đây là giai đoạn học kỷ luật quầy, nhịp độ và cách nhận việc từ bếp trưởng. Việc làm phụ bếp/học việc chỉ bắt đầu khi đủ tuổi và đáp ứng các điều kiện lao động theo luật. |
| 03 | Đầu bếp độc lập | 3 – 5 năm kinh nghiệm | Đầu bếp phụ trách quầy | Được giao một quầy riêng (quầy xào, quầy nấu, quầy lạnh) và chịu trách nhiệm chất lượng món của quầy đó trong giờ cao điểm. Bắt đầu được nếm thử, đánh giá và góp ý món. |
| 04 | Tổ trưởng / Bếp phó | 5 – 8 năm kinh nghiệm | Tổ trưởng ca / Bếp phó | Chia việc cho đội, kiểm tra chất lượng thành phẩm ở cửa bếp, đào tạo người mới. Người ở nấc này vừa giỏi tay nghề, vừa giỏi điều phối con người. |
| 05 | Bếp trưởng | 8+ năm kinh nghiệm | Bếp trưởng điều hành | Chịu trách nhiệm toàn bộ bếp: thực đơn, chi phí, tuyển dụng và đào tạo đội ngũ, tiêu chuẩn an toàn thực phẩm. Bếp trưởng giỏi là người biến một đội bếp thành một tập thể nhịp nhàng. |

### 5.3. "Bí kíp nói chuyện với bố mẹ" — 3 mẩu giấy nhớ (sticky notes)
Ba thẻ giấy nhớ ghim nghiêng nhẹ, có băng dính, tông màu mật ong / xanh ô-liu / cam đất. Mỗi thẻ có nút **Đánh dấu đã đọc** → **Đã nghiền ngẫm xong** (đổi nền tối, lưu vào hồ sơ).

| # | Tiêu đề | Nội dung |
|---|---|---|
| 1 | Chuẩn bị thông tin thật | Trước khi nói chuyện, hãy tìm hiểu ba thông tin thật về nghề: một ngày làm việc của đầu bếp, các lộ trình học sau THCS, và mức lương khởi điểm. Bố mẹ tin những điều có thật, không tin những lời hứa suông. |
| 2 | Chứng minh bằng hành động | Đừng chỉ nói "con ước mơ làm đầu bếp". Hãy nấu một bữa cơm cho cả nhà, dọn quầy sạch sẽ, và duy trì việc này vài tuần. Hành động đều đặn thuyết phục hơn mọi lời nói. |
| 3 | Đặt phương án dự phòng | Trình bày cả hai phương án: nếu được học nghề ngay thì sao, nếu học THPT rồi mới vào nghề thì sao. Khi bố mẹ thấy bạn đã nghĩ kỹ cho cả hai, cuộc trò chuyện sẽ nhẹ nhàng hơn nhiều. |

---

## 6. MỤC 05 — BẮT ĐẦU HÀNH ĐỘNG & XUẤT HỒ SƠ (trang `/muc-05-hanh-dong`)

**Tiêu đề**: "Bảy ngày tập sự an toàn" · **Dẫn**: "Đọc bản đồ xong chưa đủ — phải đi vài bước thật. Bảy ngày tập sự nhỏ, an toàn, luôn có người lớn ở những việc liên quan tới dao và lửa. Làm ngày nào đóng dấu ngày đó."

### 6.1. Thử thách "7 ngày tập sự an toàn"
- **Bảng punch-card 7 ngày** (1 cột mobile → 2 cột → 3 cột → 4 cột desktop): mỗi ô ghi `NGÀY 01`… kèm thời lượng gợi ý `~x phút` và tiêu đề. Chọn 1 ô để xem chi tiết bên dưới.
- **Tiến độ**: `x/7 ngày` + thanh tiến độ xanh; ghi chú "Không khóa theo ngày lịch · Đóng dấu nhầm có thể bỏ".
- **Chi tiết ngày đang chọn**: đoạn hướng dẫn đầy đủ, hộp **cảnh báo an toàn** màu vàng nếu có, con dấu tròn **"ĐẠT!"** (hiệu ứng đóng dấu), **đồng hồ tập sự** đếm ngược theo thời lượng gợi ý (Bắt đầu hẹn giờ / Tạm dừng / Tiếp tục / Đặt lại giờ), ô **ghi chú của ngày này** (tối đa 140 ký tự, tự lưu), nút **Đóng dấu ĐẠT! ngày này** / **Bỏ dấu (nếu đóng nhầm)**.

| Ngày | Tiêu đề | Thời lượng | Nội dung | Cảnh báo an toàn |
|---|---|---|---|---|
| 01 | Quan sát một bữa cơm nhà | ~15 phút | Ngồi xem người nấu trong gia đình làm một món, ghi lại thứ tự các bước: nguyên liệu chuẩn bị trước, món nào nấu trước, nêm nếm lúc nào. Không cần đụng tay hôm nay — chỉ quan sát và ghi chép như một đầu bếp thực thụ ghi sổ ca. | — |
| 02 | Rửa và sơ chế rau cùng người lớn | ~20 phút | Cùng người lớn rửa rau, nhặt lá hỏng, ngâm nước muối loãng theo hướng dẫn. Học cách nhận biết rau tươi qua màu lá, độ giòn và mùi. Rửa tay sạch trước khi bắt đầu — quy tắc đầu tiên của mọi ca bếp. | Dao cắt để người lớn phụ trách. Bạn chỉ dùng dao nhỏ khi có người lớn bên cạnh và đã được hướng dẫn cầm dao đúng cách. |
| 03 | Trộn một món gỏi đơn giản | ~25 phút | Làm món trộn nguội không qua lửa: gỏi rau củ hoặc trái cây trộn cùng sốt giấm đường. Luyện kỹ năng nêm theo tỉ lệ: thử một thìa, điều chỉnh từng chút, ghi lại tỉ lệ cuối cùng đã dùng. | — |
| 04 | Học toán định lượng qua công thức | ~20 phút | Chọn một công thức cho 2 người ăn, tự tính sang 4 người và 6 người bằng phép nhân tỉ lệ. Ghi lại cách tính. Đây chính là bài toán tỉ lệ trong chương trình lớp 9, chỉ khác là được ăn kết quả. | — |
| 05 | Dọn một quầy bếp nhỏ đúng chuẩn | ~20 phút | Sắp xếp lại một góc quầy bếp hoặc bàn ăn theo nguyên tắc mise en place: nguyên liệu nhóm này để cạnh nhau, dụng cụ dùng trước đặt gần tay nhất. Chụp lại trước – sau nếu muốn, rồi tự đánh giá chỗ nào còn bất tiện. | — |
| 06 | Nấu một món chín hoàn toàn cùng người lớn | ~40 phút | Cùng người lớn nấu một món ăn chín hoàn toàn như canh rau, trứng chiên hoặc cơm rang. Bạn phụ trách trộn, nêm nếm và trình bày; người lớn phụ trách phần lửa và dao sắc. Nếm thử và ghi lại nhận xét trung thực. | Bếp ga, chảo nóng và dầu sôi do người lớn trực tiếp phụ trách. Không tự ý bật bếp khi không có người lớn trong phòng. |
| 07 | Tổng kết tuần tập sự & trình bày với gia đình | ~30 phút | Ngồi lại xem ghi chép 6 ngày: món nào làm tốt, kỹ thuật nào còn vụng. Chọn một món tâm đắc nhất để trình bày lại với gia đình trong bữa cơm chung. Đây là bước đầu tiên của "bí kíp nói chuyện với bố mẹ": chứng minh bằng hành động thật. | — |

### 6.2. Khung lập kế hoạch cá nhân — "Trang sổ tay · Kế hoạch của em"
Thiết kế như trang sổ có dòng kẻ ngang, gồm 4 ô nhập (cao tối đa 140 ký tự, riêng Tên & Lớp 40 ký tự), có bộ đếm ký tự và tự lưu:

| Trường | Nhãn | Gợi ý (placeholder) | Ghi chú |
|---|---|---|---|
| `nameClass` | Tên & Lớp *(tùy chọn)* | VD: Minh An · 9A2 | Để trống vẫn được; nếu trống, hồ sơ dùng tên mặc định "Nhà khám phá Ẩm thực". Kèm dòng cam kết: "Mọi dữ liệu của hành trình này chỉ lưu trên chính thiết bị này — không gửi lên máy chủ, không quảng cáo, không theo dõi." |
| `goal3Months` | Mục tiêu 3 tháng | VD: Nấu được 3 món chín hoàn toàn cùng người lớn… | Bắt buộc để hoàn thành Mục 05 |
| `smallStep` | Bước nhỏ tuần này | VD: Mỗi tối thứ 7 phụ nấu một món với mẹ… | Bắt buộc |
| `shareWith` | Người lớn mình sẽ chia sẻ | VD: Mẹ, cô giáo chủ nhiệm… | Bắt buộc |

### 6.3. Khối CTA "Hồ sơ ước mơ" (nền espresso)
- Tiêu đề "Gom cả hành trình thành một tờ hồ sơ.", mô tả những gì sẽ có trên hồ sơ, nút lớn **TẠO HỒ SƠ ƯỚC MƠ CỦA TÔI**, ghi chú "Có thể tạo ngay cả khi chưa làm hết — hồ sơ sẽ ghi rõ phần nào còn chờ em quay lại."

### 6.4. Hồ sơ ước mơ — Modal xuất kết quả
- Mở dạng hộp thoại (tải lười khi bấm), có 2 chế độ (tab):
  1. **A4 · In / PDF**: bản `PosterA4` tỷ lệ 210×297, 1 trang, khung chứng chỉ kép + đinh góc kim cương, tiêu đề "HỒ SƠ ƯỚC MƠ", dòng "Trao cho học sinh [Tên]", dòng "Đã ghi lại hành trình khám phá nghề đầu bếp qua 5 chặng", dải trạng thái **"Hoàn thành hành trình · x/5 chặng"** hoặc **"Đang trên hành trình · x/5 chặng"**, bảng 5 dòng theo chặng, ghi chú nguồn cần duyệt (nếu chọn lộ trình có nguồn), ngày lập hồ sơ, dòng ký tên "Chữ ký của em", con dấu chứng chỉ (rosette vàng + avatar Sóc). Nút **In / Lưu PDF A4** (chỉ in đúng vùng hồ sơ qua `@media print`).
  2. **9:16 · Ảnh PNG**: bản `PosterStory` dọc, tự động chụp thành ảnh **1080×1920** (`modern-screenshot`) ngay khi mở tab. Nút **Tải ảnh PNG 9:16**, **Chia sẻ / Lưu ảnh** (Web Share nếu trình duyệt hỗ trợ), **Tạo lại ảnh**; trên mobile/trình duyệt trong app (Zalo/Facebook…) luôn hiện ảnh xem trước để nhấn giữ lưu thủ công, kèm gợi ý mở Chrome/Safari.
- Nút **Làm lại từ đầu** (có hộp xác nhận, xóa toàn bộ dữ liệu hành trình trên máy).
- Hỗ trợ bàn phím (focus trap, Esc đóng), khóa cuộn nền.

**Nội dung 5 dòng trên hồ sơ** (hàm `buildPosterLines`; chặng nào chưa làm sẽ hiện dòng in nghiêng "Chưa khám phá — quay lại Mục 0x", không bao giờ để trống):

| Dòng | Nguồn dữ liệu | Giá trị hiển thị |
|---|---|---|
| 01 · Hiểu mình | Mục 01 | `[Hình mẫu tính cách] · Điểm mạnh: [các điểm mạnh đã chọn]` |
| 02 · Khám phá | Mục 02 | `Môi trường yêu thích: [các môi trường đã chọn] · Trạm Kiểm Duyệt Cửa Bếp: đã kiểm duyệt X lượt · trung bình Y★` |
| 03 · Hành trang | Mục 03 | `Sẵn sàng [x]% · Ưu tiên rèn trước: [2 kỹ năng ưu tiên]` |
| 04 · Bản đồ tương lai | Mục 04 | `[Lộ trình đã chọn] · Bậc thang hướng tới: [bậc đã chọn]` |
| 05 · Hành động | Mục 05 | `Mục tiêu 3 tháng: … · Bước nhỏ tuần này: … · Sẽ chia sẻ với: … · Thử thách 7 ngày: x/7 ngày` |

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
  skillsConfirmed: boolean;                      // đã bấm xác nhận Mục 03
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
    muc-03-hanh-trang/page.tsx
    muc-04-ban-do-tuong-lai/page.tsx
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
    chef.dishes.ts            # 5 món cho Trạm Kiểm Duyệt + nguồn WHO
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
- **Nội dung có yếu tố pháp lý / an toàn** (lộ trình học theo luật, nhiệt độ an toàn thực phẩm, độ tuổi lao động) đều được gắn `sources` với `needsReview: true` — **cần giáo viên/người phụ trách duyệt trước khi dùng chính thức**; không nên xóa cảnh báo này khỏi giao diện khi chưa xác minh lại.
- **Không có backend**: mọi dữ liệu nằm ở trình duyệt; nếu triển khai trên máy dùng chung, dùng nút "Phiên học sinh mới" hoặc banner đầu trang để tránh lẫn dữ liệu bạn học trước.
- **Game Trạm Kiểm Duyệt** nằm riêng trong `public/thepass/index.html`; giao tiếp với trang chính qua `postMessage` (`thepass:resize`, `thepass:start`, `thepass:exit`, `thepass:finish`; trang chính gửi lại `thepass:fullscreen` để đồng bộ trạng thái phủ toàn màn hình) và chỉ nhận message cùng origin.
- Khi sửa token màu/font, sửa tại `src/app/globals.css` (nguồn sự thật) và `palette` trong `chef.ts`; tránh hard-code màu mới rải rác.
