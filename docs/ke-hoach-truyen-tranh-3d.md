# Kế hoạch thiết kế lại truyện tranh “Hộp mẫu biến mất” thành sách tranh 3D như thật

Ngày lập: 30/12/2026 · Trạng thái: **Kế hoạch chờ duyệt** (chưa sửa mã nguồn)
Phạm vi: truyện tranh lật trang trong Mục 02 (`src/components/journey/Section02ExploreCareer.tsx` → `FlipbookComic.tsx` → `public/truyen-tranh/`)

---

## 1. Mục tiêu

Biến truyện “Hộp mẫu biến mất” từ **một trang web lật ảnh phẳng** thành **một cuốn sách tranh 3D có cảm giác cầm được**, đặt trên bàn bếp, có bìa cứng, gáy sách, tập giấy dày, đèn vàng, bóng đổ, tờ giấy cong thật khi lật — và trang in bên trong cũng được dựng như một ấn phẩm truyện tranh nghiêm túc.

“Thật” được định nghĩa thành **3 lớp**, thiếu lớp nào cũng sẽ bị “giả”:

| Lớp | Câu hỏi kiểm tra | Cách đạt |
|---|---|---|
| 1. Thật vật lý | Nhìn vào có thấy đây là một vật thể có khối lượng, bề dày, chất liệu không? | Sách dựng bằng WebGL/PBR thật: bìa vải, nhũ vàng, giấy, gáy, ánh sáng, bóng đổ, trang giấy cong theo nếp gấp |
| 2. Thật in ấn | Trang giấy có giống một trang truyện được in và xuất bản không? | Bố cục spread 2 trang, bong bóng/đuôi bong bóng/SFX/caption đúng ngữ pháp truyện tranh, chữ sắc nét lắp bằng DOM/canvas, **không có chữ nướng sẵn trong tranh** |
| 3. Thật hành vi | Cầm/lật có đúng phản xạ của giấy và bìa cứng không? | Kéo góc giấy cong theo tay, thả tay có quán tính và nhún nhẹ, bìa mở nặng hơn giấy, camera nghiêng theo con trỏ có giới hạn, tôn trọng reduced-motion |

**Không thuộc phạm vi** (để tránh “3D hoá” lố): không xoay sách 360°, không parallax giả trên mặt giấy in, không nhân vật 3D tả thực kiểu uncanny, không âm thanh tự phát, không tự động phát hoạt hình khi người đọc đang đọc chữ, không WebXR/AR.

---

## 2. Hiện trạng (đo từ mã nguồn đang chạy)

### 2.1 Đang có gì

| Hạng mục | Hiện trạng |
|---|---|
| Nội dung | 6 panel truyện (4:3, ảnh WebP 900/1600 px trong `public/truyen-tranh/assets/`) + bìa (dùng lại `panel-6`) + trang kết “Nhớ 3 điều” = 8 màn |
| Lời kể/thoại | DOM trong `comic.js`: lời kể `.n`, bong bóng `.b`, SFX `.x`; đuôi bong bóng vẽ bằng SVG; vị trí theo tỉ lệ `fx`, `ty` |
| Lật trang | CSS `perspective: 2400px`, mỗi trang là một tấm phẳng `rotateY(0 → -180deg)` quanh mép trái, 620 ms; mặt sau là nền giấy trống; khối giấy, độ dày, bóng đổ khi lật: **không có** |
| Màn nhỏ | `stack` (điện thoại dọc) và `split` (ngang thấp) đẩy chữ xuống dưới/bên cạnh tranh → mất hoàn toàn cảm giác trang truyện |
| Nhúng vào web | iframe cùng origin `hop-mau-bien-mat.html` trong khung `.flipbook-comic-frame` cao `min(78svh, 640px)`, tối thiểu 480 px; `FlipbookComic.tsx` lo toàn màn hình, focus trap, `inert` nền, Esc, postMessage `comic:ready` / `comic:escape` / `comic:goto-thepass`, nút “Mở tab mới” |
| Tranh | Phong cách 3D hoạt hình (Pixar-like), nhưng **có chữ tiếng Việt nằm sẵn trong ảnh**: “MẪU LƯU · CẤM ĂN”, “CANH / RAU / THỊT KHO”, “2–8°C”, “SỔ LƯU MẪU”, “37°C”…; nhân vật thiếu nhất quán nhỏ (Sóc Dẻ mất nơ đỏ ở trang 3 và 6) |
| Hạ tầng | Next.js static export (`output: "export"`, basePath theo `PAGES_BASE_PATH`); `three@0.188.0` đã có trong dependencies và đang được dynamic import cho Sóc 3D và Đảo 3D; font site: Viaoda Libre (tiêu đề) + Be Vietnam Pro (nội dung) + Xanh Mono (nhãn); SW `public/sw.js` bản `v20` precache đúng 1 file HTML truyện, ảnh/font cache-first, file `.js/.css` không được SW chặn |

### 2.2 Vì sao hiện tại “chưa thật”

1. Trang lật là **tấm phẳng không bề dày**, lật quanh gáy trái như tờ rơi bị đóng kim, không có trang trái đối diện, không có chồng giấy, không có cong giấy, không bóng đổ động.
2. Sách chỉ có **một mặt** (mặt trái là nền trống), nên không bao giờ có cảm giác “mở hai trang”.
3. Bong bóng/lời kể là **thẻ HTML đè lên ảnh**, không thuộc về trang in; ở màn nhỏ chúng rời khỏi tranh.
4. Bìa chỉ là một trang truyện đội thêm tiêu đề DOM, không có gáy, không có chất liệu, không có “cảm giác đóng sách”.
5. Tranh có chữ nướng sẵn → chữ bị mờ khi phóng to, sai chính tả khó sửa, không đồng bộ với chữ DOM, trái với nguyên tắc “tranh không chứa chữ” trong `docs/truyen-tranh-brief.md`.
6. Sách không có trang tiêu đề, trang bản quyền, endpaper, gáy — những thứ khiến một cuốn sách **ra dáng sách**.
7. Bối cảnh iframe là nền xanh đậm trơn; không có không gian, ánh sáng, bàn, đèn.

### 2.3 Giữ lại gì

- Toàn bộ **cốt truyện, lời kể, thoại, SFX, 3 điều tóm tắt** và giới hạn sự thật (24 giờ, 2–8°C, mất mẫu báo ngay; không thêm số liệu/sự kiện mới).
- Nút “Mở toàn màn hình”, “Mở tab mới”, luồng focus trap/`inert`/Esc, nút CTA “Vào Trạm Kiểm Duyệt” (điều hướng tới `#thepass`), bản đọc chữ cho trình đọc màn hình, reduced-motion, static export + basePath, cache offline.

---

## 3. Tầm nhìn & khái niệm thiết kế

> **“Cuốn sách bếp trên bàn đèn”** — Một cuốn album bìa cứng khổ 20 × 27 cm, bìa vải terracotta ép nhũ vàng, nằm trên mặt bàn bếp tối màu dưới quầng đèn vàng. Mở bìa ra là hai trang giấy kem dày, in tranh 3D điện ảnh tràn lề, chữ truyện sắc như in. Mỗi lần lật, tờ giấy cong lên, bắt sáng, đổ bóng xuống trang bên dưới rồi đáp xuống nhẹ. Ánh sáng quanh sách đổi theo từng nhịp truyện: đêm tím 22 giờ → bình minh hồng 6 giờ 30 → nắng mật ong → hổ phách 37°C → trời xanh lúc khép truyện.

### 3.1 Ba trụ cột

1. **Vật thể sách thật (WebGL)** — phần “wow” chính nằm ở cuốn sách, ánh sáng và chuyển động, không phải ở hiệu ứng phủ lên trang.
2. **Trang truyện in nghiêm túc (2D bake lên giấy)** — mỗi trang là một canvas 2D vẽ tranh + chữ + bong bóng + số trang, sau đó dán lên lưới 3D; chữ tiếng Việt luôn sắc nét, sửa được bằng dữ liệu, không phụ thuộc ảnh AI.
3. **Hành vi như cầm sách** — kéo góc để lật, thả có quán tính, bấm/keyboard để lật tự động; điện thoại xem từng trang bằng camera lia theo trang; reduced-motion và máy yếu có đường lui êm.

### 3.2 Bảng quyết định thiết kế then chốt

| # | Quyết định | Chọn | Lý do / phương án thay thế |
|---|---|---|---|
| D1 | Định dạng trang | **Sách dọc 20 × 27 cm (tỉ lệ 1 : 1,35), mở ra thành spread 40 × 27 cm (≈1,48 : 1)**. Desktop/máy chiếu xem spread; khung hẹp xem 1 trang bằng camera | “Sách thật” luôn là trang dọc; spread gần với tỉ lệ 4:3 hiện tại nên khung 640 px vẫn chứa vừa. Thay thế: giữ trang ngang 4:3 → giống album hơn là sách, khó có gáy và trang đối diện |
| D2 | Kiến trúc kỹ thuật | **Chuyển reader vào React trong app** (`src/components/comics/`), `three` dynamic import như `Island3D`/`SocMascot3D`; thêm route tĩnh `/truyen-tranh` cho “Mở tab mới”; **bỏ iframe** sau khi đạt parity | `three` đã nằm trong bundle app; không phải chép thư viện vào `public/`; có TypeScript + vitest; SSR vẫn có bản chữ. Dự phòng: giữ iframe cũ sau cờ `?comic3d=1` đến hết Phase 4 |
| D3 | Tranh | **Vẽ lại 6 spread + bìa trước + bìa sau + trang tiêu đề theo một model sheet**, render 3D tĩnh (Blender/Cycles hoặc image-gen có ảnh tham chiếu + hậu kỳ tay), **tuyệt đối không chữ trong tranh** | Đồng nhất nhân vật, đủ độ phân giải, không lỗi chữ; chữ (kể cả biển hiệu “MẪU LƯU · CẤM ĂN”, nhãn hộp, “37°C”) lắp bằng lớp `props` lúc bake |
| D4 | Lật trang | **Tờ giấy biến dạng cong thật** (mô hình cuộn theo tham số, 2 mặt có tranh), kéo được bằng con trỏ/ngón tay; CSS rotateY bị loại bỏ hoàn toàn | Đây là khác biệt lớn nhất giữa “web lật ảnh” và “sách thật” |
| D5 | Sân khấu | Bàn bếp tối + quầng đèn vàng + hậu cảnh mờ; **ánh sáng đổi theo nhịp truyện** (color script bên dưới) | Tạo không khí “đọc sách ban đêm trong bếp”, khớp chủ đề; nối màu espresso `#123552` của site với tông bếp ấm |
| D6 | 3D tương tác nâng cao | Phase 6 (tuỳ chọn): **1–2 trang pop-up giấy 3D** (paper-craft: tủ mẫu mở ra, nhiệt kế 37°C) dựng bằng Three.js ngay trên mặt giấy | Giữ đúng “thế giới giấy thật”; không làm nhân vật người 3D real-time vì dễ xấu/uncanny |
| D7 | Hiệu năng | 3 tier (high/mid/low) + tier `fallback` (Bản chữ DOM có ảnh tĩnh), tự hạ tier khi đo thấy chậm, render theo nhu cầu | Học sinh dùng máy trường yếu, máy chiếu, iPad, điện thoại cũ |
| D8 | Ràng buộc | Không thêm dependency mới (dùng `three` sẵn có); không gọi CDN/mạng ngoài; giữ static export + basePath; tăng cache SW lên `v21`; giữ nguyên dữ kiện y tế/an toàn | Nhất quán với kiến trúc site và yêu cầu mạng trường |

---

## 4. Thiết kế chi tiết

### 4.1 Vật thể sách

| Thành phần | Đặc tả | Ghi chú triển khai |
|---|---|---|
| Khổ trang | 200 × 270 mm (1 : 1,35); góc ngoài bo bán kính 5 mm, góc gáy vuông | Lưới trang 1,0 × 1,35 đơn vị |
| Bìa | Bìa cứng 2,5 mm, phủ vải dệt terracotta `#B23E12` (sheen), nhũ vàng `#E9B44C` cho tiêu đề + hoa văn gáy, tranh bìa in lõm có phủ bóng spot-UV (clearcoat), đường rãnh gáy (French groove) cách gáy 6 mm, mép bìa nhô hơn ruột 3 mm (squares) | 2 tấm bìa là lưới mỏng có bề dày thật, bản lề ở gáy; vật liệu `MeshPhysicalMaterial` (sheen cho vải, clearcoat cho tranh bìa, metalness 1/roughness 0,25 cho nhũ) |
| Gáy | Gáy tròn, đầu gáy có rằn gáy (headband) hai màu terracotta – kem; chữ gáy in nhũ “HỘP MẪU BIẾN MẤT · TẬP 1” chạy dọc | Khi sách đóng thấy gáy; khi mở phẳng gáy uốn cong vào trong |
| Ruột | 8 tờ giấy mỹ thuật dày 0,35 mm (16 trang in p1–p16), endpaper trước/sau in họa tiết; tổng bề dày đóng ≈ 12 mm | Đủ dày để thấy khối giấy nhưng không phi thực tế với 16 trang |
| Mép giấy | Mép fore-edge và mép đuôi có vân xếp lớp của từng tờ; khi lật, chồng giấy bên trái dày dần, bên phải mỏng dần | Mô hình “chồng giấy” (stack) hai bên có bề dày thay đổi theo số tờ đã lật; bề mặt tờ trên cùng là trang đang đọc |
| Độ cong gáy | Tờ giấy cong lõm vào gáy theo hàm mũ (sâu ~1,2% bề rộng trang, λ ≈ 6% bề rộng), hai bên đối xứng; trang phải cong nhiều hơn trang trái một chút khi mới mở | Tính sẵn vào hàm `pageY(u, v)`; bóng AO tối dần sát gáy |
| Chất liệu giấy | Giấy kem `#FAF4E6`, roughness 0,86, normal map vân giấy thủ công 512 px lặp lại, hơi ố vàng nhẹ ở mép | 1 texture vân giấy dùng chung; giấy không bóng, không phản chiếu mạnh để chữ dễ đọc |

### 4.2 Sân khấu, ánh sáng, hậu kỳ

- **Không gian**: mặt bàn gỗ tối / inox mờ `#2A1C14` – `#3A2418` phản chiếu rất nhẹ bóng đèn; hậu cảnh xa là bóng bếp tối giản, mờ, có đốm sáng cửa sổ và hơi nước; không chi tiết gì tranh mắt khỏi sách.
- **Đèn**: 1 directional/key ấm 2700K từ trên-trái (tạo bóng đổ mềm của tờ giấy đang lật), 1 rim lạnh từ phải (viền bìa), ánh sáng môi trường PBR dựng bằng `PMREMGenerator` từ một scene phòng đơn giản (không tải HDR ngoài), 1 đèn điểm ấm nhỏ giả làm quầng đèn bàn (không đổ bóng để tiết kiệm).
- **Bóng**: shadow map 2048 (high) / 1024 (mid) / 512 tĩnh (low); thêm 1 texture bóng mềm giả dưới tờ giấy đang lật và dưới đáy sách để bóng tiếp xúc trông mềm, không bị “cắt”.
- **Hậu kỳ**: ACES Filmic tone mapping; vignette + film grain nhẹ làm bằng lớp CSS overlay (0 chi phí GPU); **không dùng bokeh/DOF pass** (hậu cảnh đã mờ sẵn bằng thiết kế); bloom chỉ bật ở tier high cho nhũ vàng/đèn (1 pass, tuỳ chọn).
- **Không khí**: 60–80 hạt bụi li ti trôi chậm trong quầng đèn (high), 30 hạt (mid), tắt (low, reduced-motion).
- **Color script** (áp cho cả tranh lẫn ánh sáng sân khấu):

| Vị trí | Nhịp truyện | Ánh sáng sân khấu | Tông tranh |
|---|---|---|---|
| Bìa | Mời gọi | Đèn vàng chếch, nền xanh đêm | Terracotta + kem + xanh đêm |
| Spread 1 (p2–p3) | 22:00 — lời dặn | Tím đêm `#1D162A`, đèn vàng, trăng cửa sổ | Đêm tím |
| Spread 2 (p4–p5) | 06:30 — hộp biến mất | Bình minh hồng đào `#E8B08C`, nắng sớm lạnh | Hồng đào – xanh xám |
| Spread 3 (p6–p7) | Bếp trưởng “vẫn đang lưu” | Vàng mật `#E6B784`, nắng chéo | Vàng mật |
| Spread 4 (p8–p9) | Sổ lưu mẫu & câu hỏi | Kem sáng `#ECBC8F`, giấy trắng nổi bật | Kem – trắng |
| Spread 5 (p10–p11) | 37°C | Hổ phách nóng dần `#E0C8AD`, đỏ cảnh báo chỉ ở chi tiết nhiệt kế/tia | Hổ phách |
| Spread 6 (p12–p13) | Sóc Dẻ chốt + 3 điều | Hồng dịu chuyển xanh trời trong `#DFF2FF` | Xanh trời non |
| Trang kết (p14–p15) | Hết truyện | Sáng dần như trời hửng, khớp nền `linen` của section | Kem + xanh trời |

### 4.3 Trang truyện & lời thoại (lettering)

- **Nguyên tắc vàng**: tranh **không chứa chữ**; mọi chữ được vẽ lúc chạy lên canvas trang bằng bộ lettering (bake), theo dữ liệu có cấu trúc.
- **Lớp chữ trên một trang** (vẽ theo thứ tự): tranh (WebP) → bóng gáy + vân giấy → **props** (chữ trên vật thể trong tranh: biển, nhãn hộp, sổ, nhiệt kế — có phép biến đổi phối cảnh nhẹ) → caption lời kể → bong bóng thoại + đuôi → SFX (nét vẽ tay dạng SVG path) → số trang + tên truyện chạy đầu trang.
- **Phong cách chữ**:
  - Tiêu đề bìa / tên truyện / tiêu đề trang: **Viaoda Libre** (font display của site) + nhũ vàng; giữ đúng nhận diện “Viết lên ước mơ”.
  - Lời kể: hộp caption giấy vàng `#FFF3D6`, viền mực 2 px `#1C1917`, bóng cứng lệch 2 px, chữ Be Vietnam Pro 600, cỡ tương đương 15–16 px ở khung 1280 px.
  - Thoại: bong bóng trắng ngà `#FFFDF8`, viền mực 2,5 px, bán kính lớn, đuôi bong bóng cong (quadratic) chỉ đúng vị trí miệng nhân vật; tên người nói in nhỏ màu `#B93C0B` (giữ như bản hiện tại để học sinh lớp 9 dễ theo dõi trên máy chiếu).
  - Câu thoại dài (Sóc Dẻ ở panel 1 và panel 6) **tách thành 2–3 bong bóng nối tiếp**, không đổi một chữ nào — vì một bong bóng 24 từ không bao giờ có trong truyện tranh thật.
  - SFX “Ợ~”: nét mực vẽ tay (path SVG + viền kem), không dùng font.
- **Vùng an toàn**: chữ tránh gáy ±8% bề rộng trang; lề ngoài 7%; không đè số trang; không cắt chữ khi trang cong ở gáy.
- **Chống tràn chữ**: script/unit test tự động kiểm tra hộp chữ không vượt vùng an toàn và không chồng nhau ở cả 3 cỡ bake (desktop/tablet/mobile); nếu tràn → fail test kèm ảnh chụp trang.
- **Chất lượng chữ trong WebGL**: canvas trang bake ở 2× kích thước hiển thị tối đa; lọc `anisotropy = min(8, max)`; mipmap bật; text anti-aliased; ở trạng thái nghỉ (mặt phẳng hướng về camera) chữ phải sắc tương đương DOM.

### 4.4 Dàn trang & bản đồ trang (16 trang in + endpaper + 2 bìa)

Vật lý: **1 bìa trước + 8 tờ giấy + 1 bìa sau = 10 lượt lật** (mở bìa, 8 tờ, đóng bìa) → **9 spread** (`[endpaper | trang lẻ]`).

| Spread | Trang trái | Trang phải | Nội dung | Nguồn dữ liệu |
|---|---|---|---|---|
| Bìa trước | — | Bìa cứng | “Hộp mẫu biến mất”, “Truyện tranh 3D · Tập 1”, tem “An toàn thực phẩm”, tranh Sóc Dẻ; gáy in nhũ | Sự kiện hiện có |
| S0 | Endpaper trước (họa tiết bếp + ô “Cuốn truyện của: ______”) | **p1 — Trang tiêu đề**: tên truyện, “Tập 1 — Khám phá nghề”, 3 chân dung nhân vật (Sóc Dẻ, Em, Bếp trưởng) | Giới thiệu vai trò nhân vật, không thêm dữ kiện |
| S1 | p2 | p3 | **Panel 1 — 22:00, lời dặn.** Tranh tràn spread đêm tím: bếp vắng, 3 hộp mẫu trên quầy, Sóc Dẻ chỉ vào biển “MẪU LƯU · CẤM ĂN” | `t-2200` / lời hiện tại |
| S2 | p4 | p5 | **Panel 2 — 06:30, hộp thịt kho biến mất.** Tủ mở, khoang trống; khoang tủ vẽ lại không chữ, nhãn “CANH / RAU / THỊT KHO” và “2–8°C” là prop | Lời hiện tại |
| S3 | p6 | p7 | **Panel 3 — “Con cứ ghi là vẫn đang lưu.”** Bếp trưởng ngồi xỉa răng, hộp rỗng trước mặt; trang phải: Em khựng lại, nét mặt nghi ngờ | Lời hiện tại |
| S4 | p8 | p9 | **Panel 4 — Sổ lưu mẫu.** Em mở sổ, cột nhiệt độ trống; prop “SỔ LƯU MẪU”, “NHIỆT ĐỘ ___ °C” | Lời hiện tại |
| S5 | p10 | p11 | **Panel 5 — 37°C (spread hero).** Bếp trưởng xoa bụng, tia nhiệt đỏ, nhiệt kế “37°C”; trang phải: SFX “Ợ~” cỡ lớn. **Ứng viên pop-up 3D Phase 6** | Lời hiện tại |
| S6 | p12 | p13 | **Panel 6 — Sóc Dẻ chốt luật.** Trang trái: Sóc Dẻ đeo kính, giơ tay nhắc; trang phải: infographic **3 điều** (24 giờ · 2–8°C · báo ngay, không giấu) | Lời hiện tại + 3 điều cuối |
| S7 | p14 | p15 | **p14 — Hết truyện**: tiêu đề “Nhớ 3 điều trước khi rời bếp”, nút **Vào Trạm Kiểm Duyệt**, **Đọc lại từ đầu**. **p15 — Colophon**: nguồn kiến thức (lưu mẫu 24 giờ, 2–8°C), ghi chú “Ấn phẩm nội bộ phục vụ học sinh”, “Viết lên ước mơ” | Dữ liệu hiện có, không thêm số liệu |
| S8 | p16 | Endpaper sau | **p16 — Ghi chú của em**: 3 dòng kẻ + 3 câu hỏi tự kiểm tra dựa đúng 3 điều (không lưu dữ liệu); endpaper sau họa tiết + lời mời “Lật lại từ đầu” | 3 điều hiện có |
| Bìa sau | — | Bìa cứng | Blurb ngắn (dùng lại lời giới thiệu đang có ở Section 02), 3 chấm “24 giờ · 2–8°C · báo ngay”, chữ ký “Viết lên ước mơ”, “Tập 1” | Lời giới thiệu hiện có |

> Ghi chú: `docs/truyen-tranh-brief.md` (brief 8 panel 4:3) đã cũ so với bản đang chạy (6 panel “Hộp mẫu biến mất”). Kế hoạch này lấy **nội dung đang chạy làm chuẩn**, chỉ giữ nguyên tắc “không chữ trong tranh” của brief.

### 4.5 Chuyển động & tương tác

**Máy trạng thái một lượt lật** (một tờ giấy hoặc bìa):

```
idle → press (bắt góc/trang) → drag (tiến độ p theo con trỏ/ngón tay) → [thả]
   ├─ p ≥ 0,22 hoặc vận tốc > 0,6 trang/s → settle-tới (spring tới p=1, nhún nhẹ 3%)
   └─ ngược lại → spring về p=0
settle → idle (phát sự kiện đổi trang, cập nhật aria-live, nạp trước trang kế)
```

- **Mô hình cong tờ giấy**: tham số hoá theo `u ∈ [0,1]` (gáy → mép rời) và `p` (tiến độ lật). Góc tiếp tuyến tại gáy = `θ = p·π`; góc uốn cong thêm `curl(u) = b(p)·sin(πu)` với `b(p) = (0,55 + 0,35·|vận tốc|)·sin(πp)`; tích phân theo `u` cho đường tâm tờ giấy, nội suy theo `v` (trục đứng) để có độ vênh nhẹ ở góc khi kéo lệch. Kết quả: giấy **cuộn tròn** chứ không phải tấm phẳng xoay; ở `p = 0,5` tờ giấy dựng cao, cong hình chữ C; hai mép mặt trước/mặt sau cách nhau 0,15 mm.
- **Lực & thời gian**: lật tự động (bấm nút/phím/vuốt nhanh) 620–700 ms, easing kiểu lò xo tới hạn hơi under-damped; mở/đóng bìa 900 ms (nặng hơn, ít cong hơn, kết thúc có “thịch” nhẹ); kéo bằng con trỏ thì bám 1:1, không trễ.
- **Bóng & sáng động**: tờ giấy đang lật đổ bóng lên trang dưới (shadow map + bóng mềm giả); mặt giấy đón ánh đèn theo góc nghiêng (specular thấp do giấy nhám); một vệt sáng lướt rất nhẹ trên nhũ vàng ở bìa khi bìa mở.
- **Cử chỉ & phím**:
  - Chuột: kéo từ mép phải sang trái để lật tới (hoặc bấm nửa phải trang), kéo mép trái sang phải để lật lui; bấm vào góc dưới phải tờ giấy để “hất” nhẹ.
  - Cảm ứng trong khung nhúng: `touch-action: pan-y` — vuốt dọc vẫn cuộn trang web; vuốt ngang trên sách mới lật. Toàn màn hình: khoá cuộn, vuốt ngang/dọc trên sách đều lật theo trục ngang nếu |dx| > |dy|.
  - Phím: `←/PageUp` lùi, `→/PageDown/Space` tiến, `Enter` mở bìa, `Home/End`, `Esc` thoát toàn màn hình. Giữ nguyên logic chống nuốt lượt (queue 1 lượt kế tiếp) như hiện tại.
  - **Không bắt sự kiện lăn chuột** trong khung nhúng để không phá cuộn trang của phụ huynh/học sinh.
- **Camera & “sức sống”**: máy ảnh ảo fov ~30°; khi con trỏ di chuyển trong khung, sách nghiêng nhẹ ±2,5° và camera dịch ±1,5% (có quán tính, trả về khi rời); “thở” rất nhẹ khi đứng yên (0,15° chu kỳ 7 giây, tắt ở reduced-motion); trên điện thoại dùng `deviceorientation` nếu có, không xin quyền, không có thì thôi.
- **Chế độ xem**:
  - **Spread** (khung rộng, tỉ lệ ≥ 1,15): thấy cả 2 trang + viền bàn hai bên; là chế độ mặc định trong khung 640 px và toàn màn hình ngang.
  - **Single-page** (khung hẹp/dọc): vẫn dựng nguyên cuốn sách, camera lia gần vào nửa trang đang đọc. Trình tự đọc: trang phải của spread hiện tại → lật tờ → camera chuyển sang trang trái vừa lộ (trang kế) → “tiếp” lia sang trang phải của cùng spread (không lật) → “tiếp” mới lật tờ kế. Nút “Trước/Tiếp” và chỉ báo “Trang 4–5 / 16” luôn nói rõ đang ở trang nào.
  - **Bản chữ** (nút trong thanh điều khiển): thoát khỏi WebGL, hiện bài đọc DOM đầy đủ (lời kể + thoại từng trang, ảnh tĩnh làm minh họa) — vừa là chế độ trợ năng, vừa là fallback.
- **Thanh điều khiển**: nổi mờ tối ở đáy khung (không chiếm chỗ của sách): `‹ Trang trước` · `Trang 4–5 / 16` · `Trang tiếp ›` · `Bản chữ` · `Tiếng giấy` (tuỳ chọn, mặc định tắt, ghi nhớ lựa chọn). Nút toàn màn hình & “Mở tab mới” vẫn ở tầng ngoài của `FlipbookComic`.
- **Âm thanh (tuỳ chọn, mặc định tắt)**: 3 tiếng giấy rất khẽ (mở bìa, lật tờ, đáp xuống) tổng < 120 KB, tổng hợp bằng WebAudio (nhiễu lọc) để không cần file; chỉ phát sau khi người dùng bật; tắt hoàn toàn ở reduced-motion.

### 4.6 Trạng thái mở đầu & tải trang

1. **Poster tĩnh** (ảnh bìa sách 3D đã render sẵn, ~60 KB WebP) hiện ngay trong khung — không có vòng xoay “Đang mở truyện tranh…” trên nền trơn.
2. Khi khối truyện cách viewport ≤ 400 px: dynamic import engine + tải texture bìa; dựng xong thì cross-fade 250 ms từ poster sang WebGL (không giật bố cục).
3. Khi sách vào khung: trạng thái **đóng**, bìa trước hướng về người đọc, chữ “Mở truyện” là một nút DOM thật đặt cạnh/đè nhẹ lên bìa (vẫn đủ tương phản, focus bàn phím rõ). Bấm → bìa mở (900 ms) → S0.
4. Chỉ tải tranh của spread hiện tại ± 1; tải trước khi người đọc tới gần trang (không nạp cả 6 spread ngay từ đầu).

---

## 5. Kiến trúc kỹ thuật

### 5.1 Sơ đồ luồng

```
Section02ExploreCareer.tsx
  └─ <FlipbookComic />                      (giữ: toàn màn hình, focus trap, inert, Esc, nút mở tab mới)
        └─ <ComicBook />                    (client component, thay cho iframe)
              ├─ <ComicStage>               canvas WebGL + poster + nút “Mở truyện”
              │     └─ import("./engine/comicEngine")   ← three dynamic import, chỉ khi gần viewport
              ├─ <ComicControls>            nút điều hướng, số trang, Bản chữ, Tiếng giấy
              ├─ <ComicReaderText>          Bản chữ DOM (sr-only khi ở chế độ 3D; hiện khi bật “Bản chữ” / fallback)
              └─ dữ liệu: src/data/comic/hop-mau-bien-mat.ts
```

- **Route `/truyen-tranh`** (`src/app/truyen-tranh/page.tsx`): dùng lại `<ComicBook />` toàn màn hình cho nút “Mở tab mới”; `metadata` có title/description; `noindex` giữ như hiện tại nếu đang có (kiểm tra `robots` của route cũ trước khi tạo).
- **Bỏ iframe**: xoá `public/truyen-tranh/hop-mau-bien-mat.html`, `comic.css`, `comic.js` sau khi parity đạt; chuyển tranh, font, poster sang `public/comic/` (tránh trùng tên thư mục với route `/truyen-tranh`). Cập nhật `public/sw.js`: bỏ precache file HTML cũ, thêm route mới nếu cần, **tăng `CACHE` lên `viet-len-uoc-mo-v21`**.
- **`three`**: dùng bản trong dependencies, không thêm gói mới. Import qua dynamic import trong `useEffect` (đúng mẫu `Island3D.tsx`), không import ở server component.
- **Font cho canvas**: đọc family thật từ CSS variables của `next/font` (`--font-sans`, `--font-display`) hoặc tự nạp woff2 trong `public/comic/fonts/` bằng `FontFace`; `await document.fonts.load("700 64px ...")` trước khi bake.

### 5.2 Cấu trúc tệp dự kiến

```
docs/ke-hoach-truyen-tranh-3d.md                 ← tài liệu này
src/data/comic/types.ts                          ← kiểu dữ liệu trang/spread/prop/bong bóng
src/data/comic/hop-mau-bien-mat.ts               ← toàn bộ lời kể, thoại, SFX, tọa độ, nguồn, mood
src/components/comics/FlipbookComic.tsx          ← giữ khung toàn màn hình; thay iframe bằng <ComicBook/>
src/components/comics/ComicBook.tsx              ← điều phối trạng thái, tải lazy, chuyển chế độ
src/components/comics/ComicReaderText.tsx        ← Bản chữ DOM + ảnh tĩnh (trợ năng & fallback)
src/components/comics/lettering/bakePage.ts      ← vẽ trang canvas: tranh + props + caption + bubble + SFX + folio
src/components/comics/lettering/balloons.ts      ← hình học bong bóng, đuôi, tự co chữ, kiểm tra tràn
src/components/comics/engine/comicEngine.ts      ← renderer, scene, camera, loop theo nhu cầu, resize, context loss
src/components/comics/engine/book.ts             ← bìa, gáy, tờ giấy, chồng giấy, lưới cong
src/components/comics/engine/turn.ts             ← toán cong tờ giấy + máy trạng thái lật + spring
src/components/comics/engine/materials.ts        ← vải, nhũ, giấy, env PMREM, texture dùng chung
src/components/comics/engine/stage.ts            ← bàn, đèn, bụi, hậu cảnh mờ, color script
src/components/comics/engine/tiers.ts            ← phát hiện tier, hạ tier thích ứng
src/components/comics/engine/__tests__/*.test.ts ← test toán lật, dàn trang, dữ liệu
src/app/truyen-tranh/page.tsx                    ← trang đứng riêng
public/comic/art/spread-{1..6}-{1600,2400,4000}.webp|avif
public/comic/art/cover-front-*.webp, cover-back-*.webp, poster-cover.webp, endpaper-*.webp
public/comic/art/lqip/*.webp                     ← ảnh mờ 24 px cho placeholder
public/comic/fonts/*                             ← Be Vietnam Pro / Viaoda Libre (self-host)
scripts/e2e-comic.mjs                            ← E2E + chụp ảnh + đo fps
scripts/verify-comic-assets.mjs                  ← kiểm tra kích thước, không thiếu file, không chữ nướng (review tay + checklist)
```

### 5.3 Dữ liệu (schema đề xuất)

```ts
export type Mood = "night" | "dawn" | "honey" | "cream" | "amber" | "sky" | "morning";
export type SpeakerId = "soc" | "em" | "bep-truong";

export interface Spread {
  id: "s1" | "s2" | "s3" | "s4" | "s5" | "s6";
  mood: Mood;
  source: string;                       // "t-2200", trạm kiểm duyệt… (đối chiếu dữ liệu nghề)
  art: { desktop: string; tablet: string; mobile: string; alt: string; lqip: string };
  props: Array<{ text: string; x: number; y: number; rot?: number; skew?: [number, number]; kind: "sign" | "label" | "display"; maxW?: number }>;
  captions: Array<{ text: string; x: number; y: number; w: number }>;
  bubbles: Array<{ who: SpeakerId; name?: string; text: string; at: [number, number]; tailTo: [number, number]; tone?: "normal" | "shout" | "whisper" }>;
  sfx?: Array<{ text: string; x: number; y: number; rot: number; size: number }>;
}
```

- `x, y, w` tính theo tỉ lệ 0..1 của **cả spread** (gốc trên-trái); lúc bake tách nửa trái/phải theo đường gáy x = 0,5.
- Bong bóng dài tách thành nhiều mục `bubbles` cùng `who` (giữ nguyên từng chữ).
- `art.alt` mô tả cảnh cho trình đọc màn hình (không chứa lời thoại).

### 5.4 Texture & bộ nhớ

| Tier | Kích thước bake mỗi trang | Trang giữ trong VRAM | VRAM ước tính (kể cả mipmap) |
|---|---|---|---|
| High (desktop) | 1536 × 2072 | 6 (spread hiện tại 2 + 2 mặt tờ đang lật + spread kế 2) | ~100–120 MB |
| Mid (tablet/laptop) | 1152 × 1556 | 4 | ~55–65 MB |
| Low (điện thoại) | 960 × 1296 | 3 | ~25–32 MB |

- Mỗi trang = 1 `CanvasTexture` bake từ ảnh WebP đã giải mã + lớp chữ; bìa/endpaper bake tương tự, giữ thường trú (2 texture).
- Khi lật xong, giải phóng texture của spread cũ quá 1 bước (`texture.dispose()`), giữ tối đa theo bảng.
- Ảnh nguồn tải theo tier: 4000 px (high), 2400 px (mid), 1600 px (low); có LQIP hiện mờ trước khi ảnh nét về.
- **Không dùng KTX2/Basis** ở giai đoạn này (cần transcoder + công cụ encode ngoài repo); nếu sau này cần giảm VRAM mới cân nhắc.

### 5.5 Tiers & ngân sách hiệu năng

| Hạng mục | High | Mid | Low |
|---|---|---|---|
| Nhận diện ban đầu | Không phải thiết bị di động, ≥ 8 nhân, không phải GPU phần mềm | Tablet/laptop phổ thông, GPU tích hợp | Điện thoại, `hardwareConcurrency ≤ 4`, GPU phần mềm (SwiftShader/llvmpipe) |
| DPR cap | 2,0 | 1,5 | 1,25 |
| Đèn | Key + rim + env + 1 point giả | Key + env | Key + env |
| Shadow map | 2048 | 1024 | Tĩnh (bóng nướng sẵn) |
| Bụi | 80 hạt | 32 hạt | 0 |
| Bloom | Có (1 pass) | Không | Không |
| Mục tiêu khi lật | 60 fps (p95 frame ≤ 16,7 ms) | ≥ 45 fps (p95 ≤ 22 ms) | ≥ 30 fps (p95 ≤ 33 ms) |

- **Tự hạ tier**: đo 20 frame đầu của lượt lật đầu tiên; nếu p95 vượt ngưỡng → hạ dần (bloom → DPR → số trang giữ → shadow tĩnh), ghi vào `sessionStorage`. Nếu vẫn tệ sau 2 bước → gợi ý “Bản chữ” (không tự bật).
- **Render theo nhu cầu**: `IntersectionObserver` + `visibilitychange`; khi ở ngoài viewport hoặc tab ẩn → dừng hẳn vòng lặp; khi đứng yên → 30 fps cho “thở”/bụi; khi đang kéo/lật → 60 fps. Không có vòng `requestAnimationFrame` chạy vô ích.
- **Ngân sách tải**:
  - JS ban đầu của khối truyện (trước khi tải engine): ≤ 25 KB gz; engine + three dynamic chunk: ≤ 220 KB gz (three dùng chung với phần còn lại của site nên nhiều khả năng đã có trong cache trình duyệt).
  - Poster bìa ≤ 80 KB; ảnh spread high ≤ 900 KB/ảnh (WebP/AVIF), mid ≤ 450 KB, low ≤ 220 KB.
  - Tổng tải trọn truyện (desktop): ≤ 6 MB; mobile: ≤ 2,5 MB (chỉ khi đọc hết).
  - Không request ra ngoài origin; không font ngoài; không HDR ngoài.
  - Không gây layout shift (CLS = 0): khung `.flipbook-comic-frame` giữ nguyên chiều cao; poster có đúng tỉ lệ khung.

### 5.6 Tích hợp site, SW, basePath

- `FlipbookComic.tsx`: giữ nguyên toàn bộ logic toàn màn hình (khoá cuộn, `inert`, focus trap, Esc, trả focus, `goToThePass`) — chỉ thay phần `<iframe>` + loading overlay bằng `<ComicBook />`. Khi chuyển sang React, `comic:goto-thepass` trở thành callback `onGoToThePass` truyền vào; bỏ lớp `postMessage`.
- `Section02ExploreCareer.tsx`: giữ nhãn “2.2 / Truyện tranh lật trang” (hoặc đổi thành “Truyện tranh 3D” nếu duyệt), giữ lời giới thiệu; có thể nâng `.flipbook-comic-frame` lên `min(82svh, 700px)` nếu ảnh chụp cho thấy sách còn nhỏ — quyết định bằng ảnh chụp thật, không đoán.
- Khung bao ngoài: nền tối `#0E2A44` → `#123552` (espresso của site), bo `28px` như hiện tại; sách nằm trên nền tối để nổi khối.
- `public/sw.js`: `CACHE` → `v21`; `PRECACHE` bỏ `truyen-tranh/hop-mau-bien-mat.html`, thêm route mới nếu là HTML tĩnh; thêm đuôi `.avif` vào regex cache tĩnh (nếu dùng AVIF); ảnh/font của truyện vẫn cache-first.
- `basePath`: mọi URL ảnh/font lấy từ dữ liệu dùng tiền tố `withBasePath()` hoặc đường dẫn tương đối tính từ asset trong `public/`; kiểm tra bằng build `PAGES_BASE_PATH=/SocMo`.
- Route `/truyen-tranh`: đặt `robots: { index: false }` như tinh thần `noindex` hiện có của bản iframe (đối chiếu trước khi làm), `metadata` đầy đủ, nút “Đóng/Quay lại” về Mục 02.
- Xoá file cũ: chỉ xoá `hop-mau-bien-mat.html`, `comic.css`, `comic.js`, ảnh cũ trong `assets/` **sau khi** Phase 4–5 đạt nghiệm thu, để còn đường lùi.

### 5.7 Xử lý lỗi & fallback

| Tình huống | Hành vi |
|---|---|
| Không có WebGL2 / tạo context thất bại | Hiện ngay **Bản chữ** có ảnh tĩnh (không màn hình trắng, không spinner treo) |
| `webglcontextlost` | Chặn sự kiện, thử `restore` 1 lần; nếu không được → chuyển Bản chữ, thông báo nhẹ |
| Engine chunk tải lỗi (mạng chập chờn) | Giữ poster tĩnh + nút “Thử lại” + nút “Đọc bản chữ” |
| `prefers-reduced-motion: reduce` | Không camera sway, không bụi, không “thở”; lật trang = chuyển tức thì (hoặc crossfade 120 ms), giữ nguyên bố cục spread tĩnh; âm thanh tắt |
| Ảnh trang chậm về | LQIP mờ phóng to làm nền + sau 6 giây hiện nút “Đọc bản chữ” |
| Mất mạng sau lần đầu | SW trả ảnh/font/JS đã cache; engine + spread đã đọc vẫn mở được offline (kiểm thử ở Phase 5) |
| `localStorage` bị khoá | Mọi thiết lập (âm thanh, tier) bọc `try/catch`, mặc định an toàn |

---

## 6. Mỹ thuật & tài sản cần sản xuất

### 6.1 Model sheet (làm trước mọi tranh)

- **Sóc Dẻ**: chuột sóc lông cam, mũ đầu bếp trắng, kính tròn gọng tối, **nơ đỏ** (bắt buộc ở mọi trang), đuôi bông lớn, có sách xanh có sao vàng khi cần — 3 góc: chính diện, 3/4, toàn thân; 4 biểu cảm: thân thiện, nghiêm, hài hước, khích lệ.
- **Em**: học sinh lớp 9 (không cố định giới tính rõ ràng), tóc đen ngắn, tạp dề kem trơn, mũ beret kem, đồng phục đơn giản không logo — 3 góc + biểu cảm (lo lắng, nghiêm, nhẹ nhõm).
- **Bếp trưởng**: nam trung niên, mũ đầu bếp cao, áo trắng cài hai hàng cúc, khăn cổ cam, ria + chòm râu nhỏ, không huy hiệu chữ — 3 góc + biểu cảm (tỉnh bơ, khựng lại, ngượng).
- **Bối cảnh**: bộ kit bếp chung (tủ mát, quầy inox, đèn thả, cửa sổ nhìn thành phố) để 6 spread cùng một thế giới; bảng màu lấy từ mục 4.2.
- **Quy tắc**: không logo trường/quán thật, không chữ trong tranh, mọi chữ trên vật thể do lớp `props` vẽ; người lớn luôn hiện diện khi có dao/lửa (giữ đúng brief).

### 6.2 Danh sách tranh & thông số xuất file

| Tài sản | Kích thước gốc (px) | Xuất các cỡ | Ghi chú |
|---|---|---|---|
| `spread-1` … `spread-6` (6 tranh chính, mỗi tranh 40 × 27 cm) | 4000 × 2700 | 4000 / 2400 / 1600 (WebP q80 + AVIF q55) + LQIP 32 px | Chừa **vùng gáy an toàn**: không mặt, không chi tiết quan trọng trong ±6% quanh giữa; chừa khoảng trống cho bong bóng theo layout dữ liệu |
| `cover-front` | 2400 × 3240 (dọc) | 2400 / 1600 / 1000 + LQIP | Bố cục chừa dải gáy bên trái; tiêu đề và nhũ vàng là **texture chữ riêng** (vẽ bằng Viaoda Libre trên canvas) để sắc và sửa được |
| `cover-back` | 2400 × 3240 | 1600 / 1000 | Blurb + họa tiết |
| `endpaper` (trước/sau) | 1536 × 2072 | 1 cỡ | Họa tiết vector vẽ bằng canvas, không cần ảnh AI |
| `poster-cover` | 1200 × 800 | 1 cỡ | Ảnh chụp/render cảnh sách đóng trên bàn (dùng lúc tải & fallback) — có thể render từ chính engine sau khi làm xong |
| Ảnh minh họa cho Bản chữ | 1600 × 1080 (6 tranh 16:9 crop từ spread) | 900/1600 | Dùng lại tranh spread, không cần vẽ thêm |
| Model sheet & bối cảnh | 2 trang A3 | — | Tài liệu nội bộ, không xuất bản |

### 6.3 Quy trình duyệt tranh (bắt buộc, vì tranh cũ từng lệch nhân vật)

1. Ký duyệt model sheet trước khi vẽ bất kỳ spread nào.
2. Mỗi spread: sketch đen trắng kèm khung bong bóng (thumb) → duyệt → render màu → duyệt.
3. Checklist từng tranh: đúng nhân vật (nơ đỏ, kính, mũ…), không chữ, không logo, không chi tiết quan trọng trong vùng gáy ±6%, ánh sáng đúng mood, đủ độ phân giải, không artifact AI (tay, mắt, chữ nhỏ).
4. So sánh cạnh nhau cả 6 spread trong một bảng contact sheet trước khi chốt.

---

## 7. Lộ trình triển khai

Giả định: 1 lập trình viên frontend/WebGL + 1 họa sĩ 3D; họa sĩ làm song song với lập trình. Ước lượng theo **người-ngày**.

| Giai đoạn | Mục tiêu | Đầu ra kiểm chứng được | Ước lượng | Cổng qua (Gate) |
|---|---|---|---|---|
| **P0. Chốt hướng & prototype** | Dựng 1 khối 3D tách biệt: bìa + 2 tờ giấy + lật cong + đèn + tier; thử 2 kiểu sân khấu (bàn bếp tối vs nền trời xanh) trên đúng khung 1280×640 | Prototype chạy được (có thể ở route tạm `?comic3d=1`), ảnh chụp 3 trạng thái (đóng, mở, đang lật p=0,5), số đo fps trên 2–3 máy thật (desktop + tablet + điện thoại) | 2–3 dev + 1 art | Nhìn ảnh chụp thấy **“sách thật”**; đạt ≥ ngưỡng fps tối thiểu; chốt D1–D8 |
| **P1. Dữ liệu & lettering** | Schema dữ liệu, chuyển toàn bộ lời hiện tại sang dữ liệu, bộ bake trang (bong bóng, đuôi, props, SFX, số trang), Bản chữ DOM | Trang vẽ từ dữ liệu với tranh giả (placeholder); test chống tràn chữ; Bản chữ đọc được toàn bộ truyện | 2–3 dev | Text không đổi nghĩa/số liệu; test xanh; Bản chữ đủ nội dung |
| **P2. Mỹ thuật (song song)** | Model sheet → 6 spread + bìa trước/sau + trang tiêu đề + endpaper | Bộ ảnh đủ cỡ, contact sheet được duyệt, file `verify-comic-assets` xanh | 6–9 art | Checklist 6.3 đạt 100%; không chữ trong tranh |
| **P3. Engine sách 3D** | Hoàn thiện vật thể sách, gáy, chồng giấy, cong gáy, cong khi lật, kéo thả, bìa, camera, color script, tiers, context loss | Engine hoàn chỉnh nối với dữ liệu thật + tranh thật | 5–7 dev | Tất cả cổng tương tác chạy; fps đạt trên 3 hạng máy |
| **P4. Tích hợp & UI** | Thay iframe bằng `<ComicBook />` trong `FlipbookComic`, giữ toàn màn hình; thanh điều khiển; route `/truyen-tranh`; SW v21; poster/loading | Site build tĩnh chạy được cả ở gốc và `/SocMo`; offline sau lần đầu | 3–4 dev | Không hồi quy focus trap/Esc/CTA ThePass; không layout shift |
| **P5. QA, đo lường, dọn dẹp** | E2E + ảnh chụp đa thiết bị, đo fps thật, axe, reduced-motion, WebGL tắt, mạng chậm; xoá mã cũ | Báo cáo QA + `qa-e2e-comic-results.json`; xoá `hop-mau-bien-mat.html`, `comic.js`, `comic.css`, ảnh cũ | 3–4 dev | Toàn bộ mục 8 đạt |
| **P6. Pop-up 3D (tuỳ chọn)** | 1–2 trang paper-craft 3D nổi khỏi giấy (ưu tiên S5 – 37°C; tuỳ chọn S2 – tủ mẫu) | Trang pop-up tương tác được, tắt được ở reduced-motion/low tier | 4–6 dev + 1–2 art | Chỉ bắt đầu khi P0–P5 xong và có KPI ổn định; nếu không đạt KPI thì dừng, không đội vốn |

**Tổng phần lõi (P0–P5): ≈ 21–30 người-ngày**, tương đương **4–5 tuần lịch** cho 1 dev + 1 họa sĩ làm song song. P6 cộng thêm 1–1,5 tuần nếu làm.

### 7.1 Thứ tự ưu tiên nếu phải cắt phạm vi

1. Bắt buộc: sách 3D thật + lật cong + spread + chữ bake + Bản chữ/fallback (P0–P5 lõi).
2. Nên có: color script theo nhịp, âm thanh giấy tuỳ chọn, endpaper/colophon.
3. Có thì tốt: pop-up 3D, hoa văn nhũ động trên bìa, hạt bụi.

---

## 8. Kiểm thử & tiêu chí nghiệm thu

### 8.1 Checklist nghiệm thu (Definition of Done)

**Cảm giác & hình ảnh**
- [ ] Ảnh chụp 1280×640 (khung nhúng) và 1920×1080 (toàn màn hình) cho thấy rõ: bìa cứng có gáy, chồng giấy, trang trái + trang phải, ánh đèn, bóng đổ — người xem lạ mô tả được “đây là cuốn sách” mà không cần giải thích.
- [ ] Ở giữa lượt lật (p = 0,5) tờ giấy cong rõ, hai mặt hiện đúng tranh, không lộ mặt sau trắng trơn, không rách hình, không z-fighting.
- [ ] 6 spread + bìa + trang kết hiển thị đúng color script; không trang nào lệch nhân vật (nơ đỏ Sóc Dẻ, kính, mũ, tạp dề Em, khăn cổ bếp trưởng).
- [ ] Chữ trên trang sắc nét ở trạng thái nghỉ (so sánh ảnh crop 1:1 với DOM); không chữ nào nằm trong tranh gốc; không lỗi dấu tiếng Việt.

**Chuyển động & tương tác**
- [ ] Kéo mép phải tờ giấy: tờ giấy bám con trỏ 1:1, cong theo; thả trước 22% thì trở lại, sau 22% hoặc vuốt nhanh thì lật hết rồi nhún nhẹ.
- [ ] Lật tự động bằng nút/phím/vuốt: 620–700 ms (bìa 900 ms); bấm nhanh liên tiếp không kẹt, không nuốt quá 1 lượt.
- [ ] Vuốt dọc trong khung nhúng vẫn cuộn trang web bình thường; không có sự kiện `wheel` nào bị chặn.
- [ ] Khung dọc/điện thoại: camera lia đúng trình tự trang (phải → lật → trái → lia → phải → lật…), số trang “Trang X–Y / 16” đúng.
- [ ] Toàn màn hình: focus trap, `inert` nền, Esc, trả focus về nút mở, nút Đóng — giống hệt hành vi hiện tại (không hồi quy).
- [ ] CTA “Vào Trạm Kiểm Duyệt” cuộn tới `#thepass` và trao focus (cả khi đang toàn màn hình); “Đọc lại từ đầu” về bìa.

**Hiệu năng (đo bằng `window.__comicDebug()` + trace thật)**
- [ ] High: p95 frame ≤ 16,7 ms khi lật; Mid: ≤ 22 ms; Low: ≤ 33 ms. Ghi rõ máy đo (CPU/GPU) trong báo cáo.
- [ ] VRAM theo bảng 5.4; không rò texture sau 30 lượt lật (đếm `renderer.info.memory.textures` ổn định).
- [ ] Khi cuộn khối truyện ra khỏi viewport: vòng rAF dừng (0 frame/s).
- [ ] Tải lần đầu tới lúc bìa tương tác được: ≤ 2,5 s trên mạng 4G mô phỏng (Fast 4G, CPU 4×); tổng tải trọn truyện ≤ 6 MB desktop / ≤ 2,5 MB mobile.
- [ ] Không request ra ngoài origin; không dependency mới.

**Trợ năng & nội dung**
- [ ] Điều hướng chỉ bằng bàn phím đọc hết truyện từ bìa đến trang kết, tới được CTA.
- [ ] `aria-live` đọc đúng nội dung từng spread như bản hiện tại (lời kể + thoại + số trang); canvas có nhãn; ảnh có `alt`.
- [ ] Bản chữ: đủ toàn bộ lời kể/thoại/3 điều, chọn/copy được, không phụ thuộc WebGL.
- [ ] `prefers-reduced-motion`: không camera sway, không bụi, lật tức thì, không âm thanh.
- [ ] axe-core trên khối truyện: 0 lỗi serious/critical (cả chế độ 3D và Bản chữ).
- [ ] Lời kể/thoại/3 điều **khớp nguyên văn** bản hiện tại (khác biệt duy nhất: tách bong bóng dài, không đổi chữ); không thêm số liệu/sự kiện; không logo trường/quán thật.

**Bền vững & triển khai**
- [ ] WebGL bị tắt (`--disable-webgl` hoặc chặn context): tự chuyển Bản chữ, không trắng trang, không spinner treo.
- [ ] `webglcontextlost` giữa chừng: khôi phục hoặc chuyển Bản chữ trong ≤ 1 s.
- [ ] Build với `PAGES_BASE_PATH=/SocMo` + serve dưới `/SocMo/`: ảnh, font, engine tải đúng.
- [ ] Offline (SW): sau lần xem đầu, tắt mạng vẫn mở được truyện, lật đủ 6 spread, mở Bản chữ; SW cache là `viet-len-uoc-mo-v21`.
- [ ] `tsc --noEmit`, eslint, vitest, build tĩnh đều xanh; `scripts/verify-comic-assets.mjs` xanh.

### 8.2 Công cụ & kịch bản kiểm thử

- **Unit (vitest)**: toán cong tờ giấy (`turn.ts`) — tính đơn điệu, liên tục tại p=0/0,5/1, không lật ngược; máy trạng thái (ngưỡng cam kết, spring về); dàn trang lettering (không tràn vùng an toàn, không chồng nhau, không chạm vùng gáy); dữ liệu (tổng từ ≤ 450, mỗi bong bóng ≤ 18 từ, đủ 6 nhịp, nguồn hợp lệ).
- **E2E (`scripts/e2e-comic.mjs`, Playwright + Chrome hệ thống như `e2e-manual.mjs`)**:
  - Viewport: 390×844, 768×1024, 1024×768 (máy chiếu), 1366×768, 1920×1080; mỗi viewport chụp: bìa đóng, S0, S5, giữa lật (dùng hook `snapTurn(0.5)`), trang kết, Bản chữ.
  - Luồng: bàn phím đi hết truyện; kéo chuột lật tới/lui; bấm CTA; mở/đóng toàn màn hình (Esc, nút, focus); reduced-motion; WebGL tắt; offline sau lần đầu (SW); basePath.
  - Hook gỡ lỗi: `window.__comicDebug()` trả `{ state, spread, page, progress, tier, renderInfo, stats(), snapTurn(p), setTier(t) }` (chỉ bật khi `?debug=1` hoặc luôn nhẹ, không lộ dữ liệu cá nhân) — cùng triết lý `window.__cinemaDebug()` của `/demo-cuon`.
- **Đo thật**: mỗi hạng máy (desktop rời/iGPU, laptop trường, tablet, điện thoại) chạy 5 lượt lật, xuất bảng p50/p95 frame, số draw call, số texture, dung lượng tải. Ghi rõ giới hạn nếu chỉ đo được headless (Chrome headless dùng GPU phần mềm nên **không thay thế** đo máy thật).
- **Ghi chú môi trường**: nếu `npm/npx` lỗi như ghi chú bàn giao trước, chạy binary trực tiếp: `node node_modules/typescript/bin/tsc --noEmit`, `node node_modules/eslint/bin/eslint.js …`, `node node_modules/vitest/vitest.mjs run`, `node node_modules/next/dist/bin/next build`.

### 8.3 Thời điểm chốt “đủ thật” (go/no-go)

Sau P0, hội đồng nhỏ (giáo viên + học sinh + người làm web) xem **ảnh chụp không chú thích** ở 3 trạng thái và trả lời 3 câu: (1) Đây có phải một cuốn sách thật không? (2) Có muốn lật thử không? (3) Chữ có dễ đọc trên máy chiếu không? Nếu ≥ 2/3 người trả lời “có” cho câu 1 và đạt fps → đi tiếp; nếu không → sửa hướng thiết kế sân khấu trước khi làm tranh, không làm tiếp bằng mọi giá.

---

## 9. Rủi ro & giảm thiểu

| Rủi ro | Mức | Giảm thiểu |
|---|---|---|
| Trông “giả”, kiểu đồ hoạ game cũ / uncanny | Cao | Phần tả thực dồn vào **vật thể sách + ánh sáng** (thứ WebGL làm tốt); nhân vật chỉ nằm trong tranh render tĩnh; pop-up dùng thủ công giấy; cổng go/no-go ở P0 |
| Máy trường yếu, GPU tích hợp, Chrome cũ | Cao | 3 tier + tự hạ tier + render theo nhu cầu + fallback Bản chữ; đo trên máy thật; DPR cap; không post-processing nặng |
| VRAM điện thoại / iOS Safari | Trung bình–cao | Giới hạn 3 trang resident ở low; bake 960×1296; dispose rõ ràng; test trên iOS thật nếu có |
| Chữ bake bị mờ khi trang nghiêng/cong | Trung bình | Bake 2×, anisotropy 8+, mipmap; chữ không đặt sát vùng cong mạnh; test crop 1:1 ở trạng thái nghỉ và p=0,25 |
| Chi phí mỹ thuật (6 spread + bìa) vượt dự toán | Trung bình | Model sheet khoá sớm; tranh tràn spread chỉ 6 ảnh (không tăng số tranh); duyệt sketch trước khi render; dùng lại một bộ kit bối cảnh |
| Chuyển iframe → React gây hồi quy (focus trap, CTA, SW, basePath) | Trung bình | Giữ `FlipbookComic` gần như nguyên trạng; cờ tắt `?comic3d=1` để so sánh/lùi; test E2E bám đúng hành vi cũ; không xoá mã cũ đến hết P5 |
| Nội dung bị “biên tập” quá tay khi tách bong bóng | Thấp–trung bình | Unit test so khớp chuỗi đã ghép với lời gốc; có cột “nguồn” cho từng spread; không thêm số liệu |
| Quên tăng cache SW → người dùng thấy bản cũ | Thấp | `CACHE` → `v21` nằm trong checklist P4; kiểm offline trong E2E |
| Pop-up 3D (P6) ngốn thời gian | Trung bình | Tách hẳn sau P5, timebox, có KPI; mặc định không làm nếu P5 chưa xanh |

---

## 10. Việc cần chốt trước khi bắt đầu (đề xuất mặc định)

| Câu hỏi | Đề xuất mặc định của kế hoạch |
|---|---|
| 1. Giữ trang ngang 4:3 hay chuyển sách dọc 20×27 mở 2 trang? | **Sách dọc 20×27, mở spread** (D1) |
| 2. Đồng ý bỏ iframe, đưa reader vào React + route `/truyen-tranh`? | **Có** (D2) — nếu cần giữ iframe tuyệt đối, cần thêm ~3–5 ngày để vendor three và build engine riêng |
| 3. Tranh mới làm bằng cách nào (Blender/Cycles, image-gen có reference + retouch)? | **Model sheet trước, mỗi spread duyệt sketch → màu**; công cụ nào cũng được miễn checklist 6.3 đạt |
| 4. Có làm pop-up 3D (P6) không? | **Để sau P5**, ưu tiên S5 (37°C) |
| 5. Có bật âm thanh giấy không? | **Tuỳ chọn, mặc định tắt** |
| 6. Nội dung p15–p16 (colophon, ghi chú của em) có được phép thêm không? | Có, miễn không thêm dữ kiện/số liệu; nếu không muốn thêm trang, gộp vào p14 và bỏ S8 → còn 7 spread |

---

## Phụ lục A — Lời gốc phải giữ nguyên (đối chiếu khi viết dữ liệu)

| Panel | Lời kể | Thoại | SFX |
|---|---|---|---|
| 1 | 22 giờ, tan ca. Sóc Dẻ dặn với theo một câu. | Sóc Dẻ: “Ba hộp này là mẫu lưu đấy. Đủ 24 tiếng mới được dọn, CẤM ĂN nghe chưa!” *(tách 2 bong bóng)* | — |
| 2 | Sáng hôm sau, 6 giờ 30. Em mở tủ kiểm tra. | Em: “Chú ơi!!! Hộp mẫu thịt kho đâu mất rồi?” | — |
| 3 | Bếp trưởng đang ngồi xỉa răng. Chú khựng lại. | Bếp trưởng: “…Con cứ ghi là vẫn đang lưu.” | — |
| 4 | Em mở sổ lưu mẫu, nghiêm mặt hỏi. | Em: “Lưu ở đâu ạ? Sổ ghi cả nhiệt độ nữa mà.” | — |
| 5 | Chú xoa bụng. Im một lúc lâu. | Bếp trưởng: “Ba mươi bảy độ.” | Ợ~ |
| 6 | Sóc Dẻ chốt lại một câu. | Sóc Dẻ: “Đừng học chú nha! Mẫu lưu phải để tủ mát 2–8°C, ai lại để trong bụng. Mất mẫu thì báo ngay, đừng giấu.” *(tách 3 bong bóng)* | — |
| Kết | Nhớ 3 điều trước khi rời bếp | ① Giữ mẫu lưu đủ **24 giờ**. ② Bảo quản trong tủ mát **2–8°C**. ③ Mất mẫu phải báo ngay, không giấu. | — |

## Phụ lục B — Thông số nhanh cho lập trình viên

- Đơn vị sách: trang 1,0 × 1,35; bìa nhô 0,015 mỗi cạnh; bìa dày 0,025; tờ giấy dày 0,0035; gáy tròn bán kính ≈ tổng bề dày/2 + 0,01.
- Cong gáy: `z(u) = -d · exp(-min(u, 1-u)·W / λ)`, `d = 0,012`, `λ = 0,06·W`.
- Cong khi lật (gợi ý): `tangentAngle(u) = pπ + b(p)·(1 - cos(πu))·(u - 0,15)`; `b(p) = (0,55 + 0,35·vNorm)·sin(πp)`; tích phân số 32 đoạn theo `u` mỗi khung hình, 64 đoạn ở high.
- Spring kết thúc: `ω = 14`, `ζ = 0,82` (nhún ~3%), thời gian tự động ≈ `620 ms` giấy / `900 ms` bìa.
- Camera spread: fov 30°, khoảng cách sao cho spread chiếm ~86% chiều rộng hoặc ~78% chiều cao (lấy giá trị nhỏ hơn); single-page: phóng 1,9× và dịch ngang ±0,5 đơn vị trang.
- `window.__comicDebug()`: `state`, `spread`, `page`, `progress`, `tier`, `stats()`, `snapTurn(p)`, `setTier(tier)`.
- Thứ tự màu sân khấu: `#1D162A → #E8B08C → #E6B784 → #ECBC8F → #E0C8AD → #DFF2FF`; nền khung `#0E2A44`–`#123552`; nhấn `#C2410C`; giấy `#FAF4E6`; mực `#1C1917`.
