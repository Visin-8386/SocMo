# KẾ HOẠCH CHI TIẾT — TRANG DEMO "CUỘN ĐỂ BAY QUA CĂN BẾP"

> Trạng thái: **Đã triển khai + vòng 2 sửa theo phê bình thiết kế** · Ngày lập: 28/12/2026
> Phạm vi: trang demo riêng `/demo-cuon` (Phương án A người dùng đã chọn) · Không sửa giao diện các trang hiện có
> Tài liệu liên quan: `AGENTS.md` (luật Next.js của dự án), `package.json`, `next.config.mjs` (`output: "export"`), `src/components/layout/JourneyShell.tsx`, `scripts/qa-overflow.mjs`, `scripts/e2e-manual.mjs`
>
> **Cập nhật vòng 2 (28/12/2026 — "Sửa hết đi"):** các mục đã được sửa trực tiếp trong tài liệu: D1–D2, S4–S5, §2.3 (ánh xạ tiến độ theo đoạn), §3 (title card, một kết thúc, skip link, tương phản, article nền giấy, mobile dải phim), §4.3 (3 tier `hd`/`md`/`sm` + quy tắc DPR), §4.5 (công thức khung theo đoạn), §4.6 (nạp lười), §4.8, §5, §7.1/§7.3, Phụ lục A. Chi tiết + số đo vòng 2 ở **Phụ lục C — Vòng 2** cuối tài liệu. Điểm còn lại chưa kiểm được: thiết bị thật/Lighthouse (xem cuối Phụ lục C).
>
> **Cập nhật vòng 3 (28/12/2026 — thay nguồn phim):** `/demo-cuon` đã đổi sang đoạn **8–17 giây** của clip 4K *Restaurant Massimo FPV Flythrough* (216 khung thật, 24 fps). Các mục §1–§4, Phụ lục A/C vẫn mô tả đúng cơ chế nhưng số khung/thời lượng/kích thước ảnh cũ (396 khung, 16,54 s, nguồn 852×480) là **số lịch sử**; số hiện hành nằm ở **Phụ lục D — Vòng 3** cuối tài liệu.

---

## 0. TÓM TẮT ĐIỀU HÀNH

Trang `/demo-cuon` là một **trải nghiệm điện ảnh cuộn trang (scroll-driven cinema)**: người dùng cuộn chuột/cuộn cảm ứng thì một cú đi bộ POV xuyên qua bếp nhà hàng (`cuon.mp4`, 16,5 giây) được "tua" từng khung hình theo đúng tốc độ cuộn, kèm 6 lớp chữ biên tập + 1 thẻ kết xuất hiện đúng nhịp. Không scroll-jack, không chặn cuộn, không audio, không thư viện mới.

**6 quyết định kỹ thuật đã chốt trong kế hoạch này:**

| # | Quyết định | Lý do ngắn gọn |
|---|---|---|
| D1 | **Không phát video bằng `video.currentTime`.** Dùng **chuỗi 396 ảnh WebP vẽ lên `<canvas>`** | Tua `currentTime` giật/nhảy khung trên Safari–iOS; máy này không có ffmpeg; chuỗi ảnh cho kết quả tất định, đã đo `hd` 18,34 MB (17,49 MiB) + `md` 12,45 MB (11,88 MiB) + `sm` 7,26 MB (6,92 MiB). *Vòng 2:* chỉ tải đủ 396 khung khi người dùng thực sự cuộn (trước đó: cửa sổ quanh khung 0 + khung "chìa" + hàng đợi nền chậm) |
| D2 | **Ba mức ảnh động (`hd` 1600×900 q=80, `md` 1280×720 q=76, `sm` 852×480 q=72) + chế độ tĩnh `article`**; `hd`/`md` phóng to Lanczos4 + unsharp nhẹ từ nguồn 852×480 | *Cập nhật 28/12 sau phản hồi "mờ quá"*: ưu tiên độ nét khi kéo full-bleed trên laptop/desktop. Phóng to không thêm chi tiết thật nhưng giảm rõ mờ do kéo giãn 852→1536 px và mất nét do nén; đổi lại dung lượng tăng. *Vòng 2:* thêm `md` 1280×720 cho laptop DPR 1 (trước đây laptop 1366×768 DPR 1 nhận `hd` 1600×900 = tải thừa ~6 MB, RAM bitmap 184 MB → 74 MB); `sm` giữ đúng độ phân giải nguồn (q=72) cho điện thoại/mạng 3G |
| D3 | **Tăng cường dần (progressive enhancement):** HTML máy chủ render sẵn "bài viết 6 cảnh + ảnh tĩnh + CTA". JS hợp lệ thì nâng cấp thành rạp phim sticky | Không JS / giảm chuyển động / Save-Data / lỗi tải đều vẫn đọc trọn nội dung; tốt cho SEO và a11y |
| D4 | **Tuyến này chạy "trần" (bare) — không Header, không Sóc Mơ, không Sổ tay** bằng cách thêm danh sách miễn trừ nhỏ trong `JourneyShell` | Header `sticky z-50` và mascot sẽ che/đè lên khung phim; demo tự có thanh điều hướng tối giản riêng |
| D5 | **Không thêm thư viện**: toàn bộ engine viết bằng rAF + canvas + `ResizeObserver` + `IntersectionObserver` | `motion` đã có nhưng vòng lặp riêng cho canvas cần kiểm soát tuyệt đối; bundle delta của tuyến ≤ 12 KB gzip |
| D6 | **Ảnh tiền xử lý bằng script Python + OpenCV** (`scripts/build-cuon-frames.py`) và **lưu sẵn trong `public/media/cuon/`** | `output: "export"` cần file tĩnh có sẵn lúc build; máy có Python 3.10 + OpenCV 4.11; script tất định, kiểm tra được bằng checksum |

**Tổng khối lượng ước tính:** ~6,5 ngày công kỹ thuật (7 pha, có cổng thoát rõ ràng) — xem §8.

---

## 1. MỤC TIÊU, PHẠM VI, TIÊU CHÍ THÀNH CÔNG

### 1.1. Mục tiêu

1. Chứng minh hiệu ứng "cuộn tới đâu, camera bay tới đó" trên chính chất liệu của dự án (`cuon.mp4`).
2. Cảm giác **liền mạch, không giật, không nháy khung**, kể cả khi lăn chuột nhanh hay vuốt màn hình.
3. Nội dung có nghề: kể câu chuyện "một ngày trong bếp" gắn với định hướng nghề Đầu bếp của website.
4. Dùng lại được: sau này có thể bê nguyên `ScrollCinema` sang Hero trang chủ hoặc Mục 02 mà không sửa engine.

### 1.2. Phạm vi (In scope)

- Tuyến mới `/demo-cuon` (`src/app/demo-cuon/page.tsx` → `out/demo-cuon.html`).
- Bộ asset ảnh sinh từ `cuon.mp4`: 3 tier ảnh động (`hd`, `md`, `sm` — thêm `md` ở vòng 2) + 6 ảnh tĩnh + `manifest.json`.
- Engine cuộn, renderer canvas, loader có kiểm soát, thanh điều hướng, lớp chữ theo cảnh, thẻ kết.
- Fallback `article`, nút chuyển "Bản đọc ↔ Bản chiếu phim", tôn trọng `prefers-reduced-motion` và Save-Data.
- Bộ test: unit (Vitest), kiểm tra asset, e2e Playwright, QA tràn ngang, Lighthouse thủ công.

### 1.3. Phi mục tiêu (Out of scope — không làm trong đợt này)

- Không đụng vào nội dung/điểm số/lưu trữ của 5 chương; không thêm mục vào `useJourneyProgress`.
- Không dùng Lenis, GSAP, ScrollTrigger, WebGL, WebCodecs, sprite-sheet.
- Không phát âm thanh; không tự phát video; không nhúng `cuon.mp4` vào trang.
- Không làm CMS; chữ nằm trong `src/data/demo-cuon.ts`.
- Không tối ưu SEO cho tuyến demo (mặc định `noindex`, xem §10).

### 1.4. Tiêu chí thành công (đo được)

| Mã | Tiêu chí | Ngưỡng |
|---|---|---|
| S1 | Trên desktop 1366×768, cuộn liên tục hết đường ray: khung hình đổi đúng theo tiến độ | Sai lệch chỉ số khung ≤ ±1 sau khi ổn định |
| S2 | Không giật trong lúc cuộn (máy thử: Chromium headless + CPU throttle 4×) | ≥ 95% khung rAF đạt; không long task > 50 ms |
| S3 | Ấn tượng đầu tiên (LCP) trên mobile 4G | ≤ 2,5 s; CLS ≤ 0,02; INP ≤ 200 ms |
| S4 | Tổng byte tải mỗi lượt xem | *Ngân sách cũ*: Desktop ≤ 7,5 MB; mobile ≤ 5,0 MB; chế độ đọc ≤ 0,45 MB. *Vòng 2 (chốt lại, có cổng e2e)*: **mở trang (chưa cuộn)** chỉ tải poster 0,04 MB + ~34–49 khung đầu (cửa sổ + khung chìa) ≈ **1,5–1,9 MiB** (md) / ≈ 0,7–1,0 MiB (sm) + ảnh tĩnh lazy; **cuộn hết** tải đủ 396 khung: `md` 11,88 MiB (desktop 1366×768 DPR 1), `hd` 17,49 MiB (màn ≥ 1900 px thiết bị), `sm` 6,92 MiB (điện thoại/3G); chế độ đọc ≈ 0,23 MiB. Tổng asset tĩnh trên đĩa: `hd` 18,34 MB + `md` 12,45 MB + `sm` 7,26 MB + stills 0,20 MB + poster 0,04 MB ≈ **38,3 MB** (~36,5 MiB) |
| S5 | Rò bộ nhớ | Bitmap LRU theo tier: `hd` **16** bitmap (16 × 5,76 MB ≈ 92 MB), `md` **20** (20 × 3,69 MB ≈ 74 MB), `sm` **24** (24 × 1,64 MB ≈ 39 MB) — vòng 2 giảm từ 32 để bù cho kích thước bitmap lớn hơn |
| S6 | Mọi chế độ đặc biệt (không JS, reduced-motion, Save-Data, mất mạng giữa chừng) | Vẫn đọc đủ 6 cảnh + CTA, không màn hình trống, không lỗi console |
| S7 | Không tràn ngang ở 8 kích thước kiểm thử ở §7.4 | 0 phần tử vượt viewport |
| S8 | axe-core (mức serious/critical) | 0 lỗi |

---

## 2. DỮ KIỆN NGUỒN VÀ STORYBOARD

### 2.1. Thông số `cuon.mp4` (đã đo bằng OpenCV)

| Thuộc tính | Giá trị |
|---|---|
| Độ phân giải | 852 × 480 (16:9) |
| FPS | 23,9395 |
| Tổng khung | 396 (đánh số 0…395) |
| Thời lượng | 16,54 s |
| Dung lượng gốc | 2,68 MB (H.264) |
| Chuyển động | **Rất nhanh, liên tục** — chênh lệch khung trung vị 12,86/255; p90 = 20,0 → **không được bỏ khung** (lấy cách 1 khung sẽ thấy bước nhảy rõ) |
| Cắt cảnh | **1 cú cắt cứng duy nhất tại khung 271 (≈ 11,32 s)**, chênh lệch 28,8 |
| Nhịp cuối | 3 giây cuối chuyển động chậm dần (diff ~6,5–8,2) → đoạn hành lang phù hợp để giữ lâu hơn |

### 2.2. Bảng phân cảnh (đối chiếu khung đã trích)

| Khung | Thời điểm | Hình ảnh | Vai trò trong kịch bản |
|---|---|---|---|
| 0–40 | 0,00–1,67 s | Lướt dọc quầy pass inox, đầu bếp áo trắng đang xếp món, kệ trên cao | **Cảnh 01 — Quầy pass** |
| 40–103 | 1,67–4,30 s | Đi dọc bếp, đầu bếp đứng bên bếp lửa/khay thực phẩm, ánh đèn vàng | **Cảnh 02 — Khu bếp nóng** |
| 103–166 | 4,30–6,93 s | Tường tủ lạnh inox dán kín giấy ghi chú, bàn pha chế, khăn giấy, lọ gia vị | **Cảnh 03 — Tủ lạnh & nguyên liệu** |
| 166–238 | 6,93–9,94 s | Bồn rửa, kệ gia vị, đầu bếp cạo vảy/ép phi lê cá hồng trên thớt trắng, đồng nghiệp đứng sau | **Cảnh 04 — Bàn sơ chế** |
| 238–268 | 9,94–11,22 s | Nữ đầu bếp bày món lên kệ inox, khay món khai vị, đĩa trắng xếp tầng | **Cảnh 05 — Ra đĩa** |
| 268–275 | 11,22–11,51 s | **Cú cắt cứng 180°** (khung 271) | **Vùng chuyển cảnh (seam)** — không đặt chữ, phủ tối nhẹ |
| 275–365 | 11,51–15,25 s | Góc nhìn qua hành lang bếp: ấm siêu tốc, giấy tờ, lò vi sóng, xa xa đầu bếp bước về phía cửa sáng | **Cảnh 06 — Bước ra ánh sáng** |
| 365–395 | 15,25–16,50 s | Hành lang sáng dần, bóng người đi về phía cửa | **Thẻ kết (EndCard)** |

> Ghi chú: vì chuyển động nền rất nhanh, **tuyệt đối không giảm số khung**; mọi cảm giác "mượt" phải đến từ phép nội suy tiến độ (damping) và độ dài đường ray cuộn, không phải từ việc bỏ khung.

### 2.3. Bảng tiến độ ↔ cảnh (nguồn sự thật duy nhất: `src/data/demo-cuon.ts`)

Gọi `p ∈ [0, 1]` là tiến độ cuộn. **Từ vòng 2**, `p` và khung hình tách nhau bằng ánh xạ **tuyến tính từng đoạn** (`CINEMA_SEGMENTS`): mỗi cảnh có "thời lượng đọc" tối thiểu trên runway thay vì ăn theo số khung của clip (trước đây cảnh 05 chỉ chiếm 7,6% runway và bị bỏ lỡ). Mốc khung trong bảng là `fromFrame`/`toFrame` (nửa mở); `t = frame ÷ 23,9395`.

| Cảnh | Khung `[from,to)` | `p` bắt đầu | `p` kết thúc | `t` (s) | Kicker (mono) | Tiêu đề (Lora) | Thân |
|---|---|---|---|---|---|---|---|
| Title card | 0 | 0,00 | 0,05 | 0,0 | `Hồ sơ nghề · Đầu bếp` (intro) | Một chuyến đi qua căn bếp | Giữ khung 0; intro mờ dần `p 0,02→0,05` |
| 01 | 0–40 | 0,05 | 0,17 | 0,0–1,7 | `01 / QUẦY PASS` | Món ăn bắt đầu từ phía sau cánh cửa | Mỗi đĩa thức ăn đi qua đây trước khi tới bàn. Người đầu bếp đứng giữa nhịp gọi món và ánh đèn vàng. |
| 02 | 40–103 | 0,17 | 0,31 | 1,7–4,3 | `02 / KHU BẾP NÓNG` | Nơi lửa, hơi nước và tiếng dao cùng lúc | Bếp nóng không có chỗ cho sự vội vàng. Tay nghề lớn lên từ những buổi đứng bếp hàng giờ, canh đúng lửa, đúng nhịp. |
| 03 | 103–166 | 0,31 | 0,45 | 4,3–6,9 | `03 / TỦ LẠNH & NGUYÊN LIỆU` | Từng khay là một lời hứa | Giấy ghi chú dán kín cánh tủ inox: ngày nhập, hạn dùng, người phụ trách. An toàn thực phẩm nằm ở những chi tiết nhỏ nhất. |
| 04 | 166–238 | 0,45 | 0,59 | 6,9–9,9 | `04 / BÀN SƠ CHẾ` | Mọi món ngon bắt đầu từ một lát cắt | Con dao đúng, thớt sạch, đôi tay điềm tĩnh. Ở đây, sự tỉ mỉ được tính bằng milimét. |
| 05 | 238–268 | 0,59 | 0,73 | 9,9–11,2 | `05 / RA ĐĨA` | Khi công việc trở thành tác phẩm | Một đĩa thức ăn hoàn thiện trước khi rời bếp. Đằng sau nó là cả một ê-kíp đã chuẩn bị từ nhiều giờ trước. |
| — | 268–275 | 0,73 | 0,76 | 11,2–11,5 | *(trống — seam, phủ tối đỉnh 1,0)* | *(trống)* | *(trống)* |
| 06 | 275–365 | 0,76 | 0,90 | 11,5–15,25 | `06 / BƯỚC RA ÁNH SÁNG` | Phía cuối hành lang là một ca làm mới | Bếp khép lại phía sau, hành lang mở ra phía trước. Một ngày làm nghề luôn kết thúc bằng việc chuẩn bị cho ngày mai. |
| Kết | 365–395 | 0,90 | 1,00 | 15,25–16,5 | `HẾT CHUYẾN ĐI` | Bếp không chỉ là nơi nấu ăn. | Đó là nơi một người trẻ học cách kiên nhẫn, làm việc nhóm và yêu cái nghề mình chọn. |

- Mỗi cảnh có thêm dòng **"Học được gì: …"** (`note`, hiển thị ở cả article và cinema) và nhãn ngắn cho ray/mục lục (`railLabel` suy từ kicker).
- **Alt text ảnh tĩnh** (dùng cho chế độ `article`, mỗi cảnh một câu mô tả như cột "Hình ảnh" ở §2.2, viết đầy đủ trong data).
- **CTA thẻ kết:** `Khám phá nghề Đầu bếp →` (`/muc-02-kham-pha`), `Về trang chủ` (`/`) và nút **`Xem lại từ đầu`** (chỉ ở cinema) gọi engine cuộn về `p=0`. Phần outro phía dưới chỉ còn ghi chú/credits — **không lặp CTA/tiêu đề** (một kết thúc duy nhất).
- **Vòng 2:** mọi cảnh dài ≥ 12% runway; cảnh 05 (ngắn nhất trong clip) được 14%; thẻ kết bắt đầu đúng `p=0,90` sau khi cảnh 06 đã mờ hẳn (hết cảnh "bóng ma" cảnh 06 chồng lên thẻ kết ở `p≈0,92` như bản trước).
- Phần chữ có thể được biên tập lại — chỉ cần giữ **giới hạn độ dài** (kicker ≤ 30 ký tự, tiêu đề ≤ 48 ký tự / tối đa 2 dòng, thân ≤ 140 ký tự / tối đa 3 dòng mobile).

---

## 3. ĐẶC TẢ TRẢI NGHIỆM

### 3.1. Bố cục tổng thể trang (chỉ 1 "màn" duy nhất + dải kết)

```
┌──────────────────────────────────────────────────────────────┐
│ [← Về trang chủ]   DEMO · CUỘN ĐỂ ĐI QUA CĂN BẾP   [Bản đọc] │ ← thanh trên, fixed 56px
│                                                              │
│                  KHUNG PHIM 16:9 (canvas)                    │
│                  + nền mờ ambient phía sau                   │
│                                                              │
│   ┌───────────────────────────────┐                          │
│   │ 01 / QUẦY PASS                │  ← lớp chữ từng cảnh     │
│   │ Món ăn bắt đầu từ phía sau…   │    (góc dưới-trái)       │
│   │ Mỗi đĩa thức ăn đi qua đây…   │                          │
│   └───────────────────────────────┘                          │
│  ▬▬▬▬▬▬▬▬▬▭▭▭▭▭▭▭▭▭▭▭▭▭▭▭▭  01/06   ← ray tiến độ 6 đốt    │
└──────────────────────────────────────────────────────────────┘
   (cuộn tiếp) ────────────────────────────────────────────────
┌──────────────────────────────────────────────────────────────┐
│ Dải kết: "Bạn vừa đi hết một căn bếp." + 2 CTA (luôn hiện)   │
└──────────────────────────────────────────────────────────────┘
```

### 3.2. Thanh trên (TopBar) — `CinemaTopBar`

- `position: fixed; top: 0; left: 0; right: 0; z-index: 60; height: 56px` + `padding-top: env(safe-area-inset-top)`; nền gradient tối trong suốt (không kính mờ để đỡ tốn GPU).
- Trái: liên kết `← Về trang chủ` (chạm ≥ 44×44 px, chữ 13–14 px, màu `paper`).
- Giữa (≥ 768 px): nhãn mono `DEMO · CUỘN ĐỂ ĐI QUA CĂN BẾP`; (< 768 px) ẩn, nhường chỗ cho bộ đếm.
- Phải: bộ đếm `01 / 06` (mono, `aria-live="polite"` chỉ đọc khi đổi cảnh — dùng vùng ẩn riêng, tránh đọc liên tục lúc cuộn) + nút bật/tắt **`Bản đọc`** (chuyển chế độ, ghi nhớ trong `sessionStorage` khóa `demo-cuon:mode`).
- **Luôn hiển thị** (không tự ẩn) vì đây là lối thoát khỏi hiệu ứng; nằm trên nền gradient đen 72% đảm bảo tương phản.
- Trong chế độ `article`: thanh vẫn hiện, nút đổi thành `Bản chiếu phim`, bộ đếm ẩn.

### 3.3. Khung phim (Stage)

- Sticky toàn màn hình: `height: 100svh` (dùng `svh` để thanh địa chỉ mobile không làm nhảy bố cục), nền `#0E0B0A` (biến cục bộ `--cinema-bg`, không thêm vào `@theme` toàn cục).
- **Nền ambient:** một canvas phụ 64×36 px phóng to bằng CSS (không dùng `filter` toàn màn hình); màu tối được trộn sẵn trong canvas (đen + alpha 0,42 ≈ brightness 0,42) và chỉ vẽ lại khi đổi khung ≥ 4 khung — cực nhẹ, kéo giãn bilinear đủ mượt; lấp phần thừa trên màn hình siêu rộng/tỉ lệ lạ.
- **Canvas chính:** tỉ lệ 16:9, chiếm tối đa `min(100vw, 177.78svh)`; intrinsic size = kích thước ảnh của tier (`hd` 1600×900, `sm` 852×480 — khớp `CINEMA_TIERS`); trình duyệt tự scale bằng CSS → không cần tính DPR. `image-rendering` mặc định (làm mịn), `alpha:false`, `desynchronized:true`. Ảnh `hd` được phóng to Lanczos4 + unsharp nhẹ từ nguồn 852×480 để canvas 1600×900 không bị vỡ nét khi kéo full-bleed.
- **Hiệu ứng "bay" nhẹ:** bọc canvas trong lớp `.cinema-stage-scale`, `transform: scale(1.035 → 1.0)` theo `p` (chỉ compositor, không vẽ lại). Tắt ở chế độ `article`.
- **Ảnh poster:** `<img>` khung 0 nằm dưới canvas (không bao giờ thấy nền đen trước khi khung đầu vẽ xong); canvas ẩn cho tới lần vẽ thành công đầu tiên.
- **Lớp phủ:** gradient trên (cho TopBar) + gradient dưới (scrim chữ, từ `rgba(10,8,7,0)` tới `rgba(10,8,7,.9)` ở 55% cuối) + vignette nhẹ 4 góc. Không đặt chữ trực tiếp lên video khi chưa có scrim.
- **Vân giấy:** dùng lại `PaperGrain` nếu nó là lớp phủ độc lập (kiểm tra ở Pha 0); nếu là component gắn vị trí cố định thì dùng nền noise tĩnh nhẹ thay thế, không bắt buộc.
- **Bo góc/viền:** mobile tràn viền; ≥ 768 px có thể bo góc 24 px + viền `hairline-dark` nếu bố cục "khung phim" được chọn (xem §10, mặc định: tràn viền có vignette, giữ chất điện ảnh).

### 3.4. Lớp chữ từng cảnh (Overlay)

- Mỗi cảnh là một `<li>` trong `<ol class="cinema-beats">` (máy chủ render sẵn) — cùng một DOM dùng cho cả 2 chế độ.
- Ở chế độ `cinema`: các `<li>` xếp chồng tuyệt đối ở góc dưới-trái, cách đáy `calc(env(safe-area-inset-bottom) + 72px)` (chừa chỗ cho ray tiến độ), trái `clamp(16px, 4vw, 56px)`, rộng `min(46ch, 92vw)`.
- Phong cách: kicker mono 11 px, hoa, giãn chữ 0,12em, màu `accent-dark` (`#FB923C`); tiêu đề Lora `clamp(1,75rem, 4,2vw, 3,25rem)`, `line-height 1.08`, màu `paper`; thân Be Vietnam Pro 15–17 px, `line-height 1.6`, màu `parchment` (`#D6CFC5`), tối đa 3 dòng.
- **Phong bì hiển thị** cho mỗi cảnh (tính theo tiến độ cục bộ `q ∈ [0,1]` của cảnh):
  - Vào: `q ∈ [0, 0.14]` → opacity 0→1, `translateY(22px → 0)`, easing `cubic-bezier(.22,.61,.36,1)`.
  - Giữ: `q ∈ [0.14, 0.80]` → opacity 1, y = 0.
  - Ra: `q ∈ [0.80, 1.0]` → opacity 1→0, `translateY(0 → -14px)`.
  - Cảnh 01 bỏ pha vào (hiện ngay từ `p=0` để LCP có chữ), chỉ ra ở cuối. Cảnh 06 bỏ pha ra ở cuối (nhường chỗ EndCard vào ở `p ≥ 0.924`). EndCard: vào trong 14% đầu vùng của nó, giữ tới hết.
  - Không animate màu, không animate `filter`, chỉ `opacity` + `transform`.
- **Seam tại cú cắt khung 271:** trong dải `p ∈ [0.672, 0.702]`, phủ một lớp đen `opacity` hình chuông (0 → 0,72 → 0) để che cú nhảy hình; cảnh 05 đã ra trước `p = 0.678`, cảnh 06 chỉ vào từ `p = 0.696`. Lớp này là một `<div>` tĩnh, chỉ đổi opacity.
- **Gợi ý cuộn:** ở `p < 0.02`, hiện nhãn nhỏ mono `CUỘN ĐỂ BƯỚC VÀO BẾP` kèm biểu tượng bánh xe nhấp nhô (CSS thuần, tôn trọng reduced-motion); mờ dần tới `p = 0.035`.

### 3.5. Ray tiến độ + nhảy cảnh (BeatRail)

- Thanh ngang sát đáy `height: 3px`, gồm **6 đốt** ngăn cách bằng khe 4 px; phần đã đi tô `accent` (`#C2410C` → `accent-dark` ở đầu mút), phần chưa tô `#57534E`. Đốt của cảnh đang xem sáng hơn.
- Mỗi đốt có vùng chạm trong suốt ≥ 44×44 px (bàn phím: `<button>` thật, `aria-label="Tới cảnh 03: Tủ lạnh & nguyên liệu"`).
- Bấm → cuộn tới **giữa cảnh** (`p = (from+to)/2`), `behavior: "smooth"`; cảnh 06 → `p = 0.80`; đốt kết → `p = 1`.
- Đốt đang chứa `p` hiện tại có `aria-current="step"`.
- Trong chế độ `article`: ray ẩn.

### 3.6. Thẻ kết (EndCard)

- Hiện từ `p = 0.924`: kicker `HẾT CHUYẾN ĐI`, tiêu đề "Bếp không chỉ là nơi nấu ăn.", thân 1 câu, 2 nút:
  - Chính: `Khám phá nghề Đầu bếp` → `/muc-02-kham-pha` (nền `paper`, chữ `ink`, bo tròn, cao 52 px — theo nút CTA hiện có của site).
  - Phụ: `Về trang chủ` → `/` (viền mảnh `paper/40`, chữ `paper`).
- Trước `p = 0.94`, khối này mang `inert` + `aria-hidden="true"` để liên kết không nhận focus khi vô hình; từ `p ≥ 0.94` bỏ `inert`.
- Dải kết dưới khung phim (luôn hiện, ngoài hiệu ứng) lặp lại 2 liên kết này → liên kết không bao giờ "giam" trong hiệu ứng.

### 3.7. Đường ray cuộn (Runway) — thông số

| Kích thước | `--runway` | Ví dụ chiều cao viewport | Tổng cao vùng | Quãng cuộn thực | px / khung | Nhận xét |
|---|---|---|---|---|---|---|
| ≥ 768 px (desktop/tablet ngang) | 560svh | 768 px | 4301 px | 3533 px | **8,94** | 1 nấc lăn ~100 px ≈ 11 khung, được làm mượt trong ~250 ms |
| < 768 px (điện thoại) | 420svh | 844 px | 3545 px | 2701 px | **6,84** | 1 cú vuốt 300 px ≈ 44 khung (1,8 s video) |

- Công thức: `p_raw = clamp((sectionTop − rect.top) / (section.offsetHeight − stage.offsetHeight), 0, 1)`. Đo bằng `getBoundingClientRect()` một phần tử / 1 lần mỗi khung, cộng `ResizeObserver` trên section + stage để cập nhật hằng số khi xoay màn hình / đổi cỡ cửa sổ.
- **Không** đặt `overflow: hidden/auto` trên section đường ray (làm hỏng sticky); dùng `overflow: clip` (đã an toàn với sticky theo ghi chú trong `globals.css`).
- `html { scroll-behavior: smooth }` toàn cục giữ nguyên; khi nhảy cảnh dùng `window.scrollTo({ top, behavior: "smooth" })`; nếu reduced-motion thì `behavior: "auto"` (hoặc không vào cinema).

### 3.8. Responsive

| Khoảng | Bố cục |
|---|---|
| < 640 px | Stage tràn viền, chữ dưới-trái rộng tối đa 92vw, tiêu đề tối đa 2 dòng, ẩn nhãn giữa TopBar, ray 6 đốt luôn thấy |
| 640–1023 px | Như trên, tiêu đề lớn hơn, TopBar hiện nhãn giữa nếu đủ chỗ |
| ≥ 1024 px | Stage tối đa 16:9 trong viewport, panel chữ rộng 46ch góc dưới-trái, nền ambient hai bên; TopBar đủ 3 khối |
| Màn hình thấp (landscape đt, `max-height: 520px`) | Giảm cỡ tiêu đề, thân còn 2 dòng, panel sát đáy hơn; cân nhắc ẩn thân ở `max-height: 420px` (chỉ giữ kicker + tiêu đề) |
| `prefers-contrast: more` | Scrim đặc hơn (0,96), TopBar nền đặc `#0E0B0A`, bỏ mọi hiệu ứng mờ |

---

## 4. KIẾN TRÚC KỸ THUẬT

### 4.1. Sơ đồ khối

```
src/app/demo-cuon/page.tsx (Server Component: metadata + <ScrollCinema/>)
└─ ScrollCinema.tsx ("use client" — điều phối chế độ, tiến độ, DOM)
   ├─ CinemaTopBar.tsx          (back, đếm cảnh, nút Bản đọc/Bản chiếu phim)
   ├─ CinemaStage.tsx           (poster, ambient canvas, canvas chính, scale)
   ├─ CinemaOverlays.tsx        (gợi ý cuộn, seam, <ol> cảnh, EndCard)
   ├─ CinemaBeatRail.tsx        (6 đốt + điều hướng)
   └─ engine/ (thuần TS, không React)
      ├─ cinemaMath.ts          (progress→frame, phong bì cảnh, clamp, damping)
      ├─ tiers.ts               (chọn tier từ môi trường)
      ├─ frameStore.ts          (tải, hàng đợi ưu tiên, LRU ImageBitmap)
      ├─ renderer.ts            (vẽ khung + ambient, đọc pixel an toàn)
      └─ useCinemaEngine.ts     (hook: rAF, đo tiến độ, gắn renderer/overlay)
src/data/demo-cuon.ts           (hằng số nguồn, beat, copy, alt, tier, mode)
src/components/demo/cinema.css  (CSS riêng tiền tố .cinema-*, ~180 dòng)
scripts/build-cuon-frames.py    (sinh asset)
scripts/verify-cuon-assets.mjs  (kiểm tra manifest/checksum/ngân sách)
scripts/e2e-demo-cuon.mjs       (e2e riêng)
public/media/cuon/…             (asset thành phẩm)
```

### 4.2. Quyết định backend (ADR ngắn)

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| A. `<video>` + `currentTime` (mp4 all-intra) | Ít byte hơn (~?) | Safari/iOS tua kém, nhảy khung, phải có ffmpeg (máy không có), phụ thuộc decoder từng máy | Loại |
| B. **Chuỗi ảnh WebP + canvas** | Tất định, đã đo 6,6 MB, chạy mọi nơi có canvas, kiểm thử được | Nhiều request (396), cần quản lý bộ nhớ decode | **Chọn** |
| C. Sprite-sheet (12–16 khung/tấm) | Giảm request | Tấm nặng 200–300 KB, tải chậm khung đầu, decode cả tấm khi chỉ cần 1 khung | Loại |
| D. WebCodecs | Chất lượng/byte tốt | Safari chưa ổn định, code phức tạp, không cần | Loại |

### 4.3. Pipeline asset

**Script `scripts/build-cuon-frames.py`** (Python 3.10 + OpenCV; thay thế bằng ffmpeg nếu sau này có):

- Đầu vào: `D:\uoc_mo_so\cuon.mp4` (giữ nguyên vị trí, không di chuyển file gốc của người dùng).
- Đầu ra:

```
public/media/cuon/
  manifest.json
  hd/f-000.webp … f-395.webp      # 1600×900, WebP q=80  (Lanczos4 + unsharp 0,42 từ nguồn 852×480)
  sm/f-000.webp … f-395.webp      # 852×480, WebP q=72   (đúng độ phân giải nguồn)
  still/f-000.webp … f-005.webp   # 6 ảnh tĩnh cảnh: khung 8, 66, 128, 192, 250, 330 (1280×720 q=78)
  poster.webp                     # khung 0 (1600×900 q=78, cùng độ nét với hd)
```

- `manifest.json`:
```json
{
  "version": 1,
  "source": { "file": "cuon.mp4", "width": 852, "height": 480, "fps": 23.93954659949622, "frameCount": 396, "duration": 16.54 },
  "poster": { "file": "poster.webp", "width": 1600, "height": 900, "bytes": 37062 },
  "tiers": {
    "hd": { "dir": "hd", "width": 1600, "height": 900, "pattern": "f-{i}.webp", "pad": 3, "frames": 396, "bytes": 18341048, "quality": 80 },
    "sm": { "dir": "sm", "width": 852, "height": 480, "pattern": "f-{i}.webp", "pad": 3, "frames": 396, "bytes": 7255390, "quality": 72 }
  },
  "stills": [{ "beat": "01", "frame": 8, "file": "still/f-000.webp" }, …],
  "stillWidth": 1280, "stillHeight": 720, "stillQuality": 78,
  "sha256": { "hd/f-000.webp": "…" }
}
```
- Script tự **kiểm tra hậu kỳ**: đủ 396 khung mỗi tier, đúng kích thước, không khung nào rỗng/đen bất thường (độ lệch chuẩn điểm ảnh > ngưỡng), tổng byte ≤ ngân sách; in bảng tổng kết; mã thoát ≠ 0 nếu vi phạm. Chạy lại phải ra cùng byte (tất định).
- `scripts/verify-cuon-assets.mjs`: đọc `manifest.json` + kiểm tra file tồn tại, kích thước, checksum, tổng byte; gắn vào `npm run check:cuon`.
- **`package.json` thêm script:** `"assets:cuon": "python scripts/build-cuon-frames.py"`, `"check:cuon": "node scripts/verify-cuon-assets.mjs"`, `"e2e:cuon": "node scripts/e2e-demo-cuon.mjs"`.
- Asset thành phẩm **được giữ trong `public/media/cuon/`** để `npm run build` (static export) không cần Python. Tổng dung lượng deploy thêm ≈ **38,3 MB** (~36,5 MiB) sau vòng 2 (thêm tier `md` 12,45 MB; trước đó 25,8 MB với 2 tier).

**Ngân sách từng tier (số đo thực tế vòng 2, 28/12/2026 — `manifest.json`):**

| Tier | Kích thước | Chất lượng | Đo thực tế | Ngân sách cứng | Dùng khi |
|---|---|---|---|---|---|
| `hd` | 1600×900 (Lanczos4 + unsharp nhẹ) | WebP 80 | **18.341.048 B ≈ 17,49 MiB** (TB 45,2 KB/khung) | ≤ 19 MB | Màn rộng: viewport × min(DPR,2) ≥ 1900 px thiết bị (1920 DPR 1, 1440 DPR 2…), không Save-Data, không 3G |
| `md` | 1280×720 (Lanczos4 + unsharp nhẹ) | WebP 76 | **12.454.190 B ≈ 11,88 MiB** (TB 30,7 KB/khung) | ≤ 12,5 MB | Desktop/laptop phổ thông còn lại (1366×768, 1440×900 DPR 1…) |
| `sm` | 852×480 (đúng cỡ nguồn) | WebP 72 | **7.255.390 B ≈ 6,92 MiB** (TB 17,9 KB/khung) | ≤ 8,2 MB | Cảm ứng/màn < 768 px, hoặc mạng 3G |
| `still` | 1280×720 | WebP 78 | **201.156 B ≈ 196 KB** cho 6 ảnh | ≤ 0,28 MB | Chế độ `article` (tải lười) |
| `poster` | 1600×900 | WebP 78 | **37.062 B ≈ 36 KB** | (gộp vào LCP) | Ảnh chờ/LCP cho cả hai chế độ |

**Quy tắc chọn tier** (`tiers.ts`, thuần, có test):
1. `prefers-reduced-motion: reduce` hoặc `navigator.connection?.saveData === true` hoặc `effectiveType ∈ {slow-2g, 2g}` → **`article`** (không tải khung động).
2. `matchMedia("(pointer: coarse)")` hoặc `innerWidth < 768` → `sm`.
3. `effectiveType` có mà khác `4g` (tức 3g) → `sm` (tiết kiệm byte).
4. Còn lại theo số pixel thiết bị = `innerWidth × min(DPR, 2)`: ≥ 1900 → `hd`; ngược lại → `md`.
5. Tier chốt **một lần** lúc mount; đổi cỡ cửa sổ không đổi tier (tránh tải lại). Ghi đè để thử nghiệm: `?tier=hd|md|sm` (chỉ đọc khi `?debug=1`).
6. `cacheSize` bitmap LRU theo tier: `hd` 16 (≈ 92 MB), `md` 20 (≈ 74 MB), `sm` 24 (≈ 39 MB). Mọi URL khung/poster/still có `?v=2` (`CINEMA_ASSET_VERSION`) để không trúng cache cũ của SW/CDN; `public/sw.js` nâng `CACHE = "viet-nen-uoc-mo-v2"`.

### 4.4. Chế độ hoạt động và máy trạng thái

`data-mode` trên phần tử gốc `.cinema`: `"article"` (mặc định khi SSR) → `"cinema"` (sau khi hydrate, nếu đủ điều kiện) hoặc giữ `"article"`.

```
SSR ──► article (bài viết 6 cảnh + ảnh tĩnh + 2 CTA; CSS article: không sticky, không runway)
          │ hydration
          ├─ không đủ điều kiện (reduced-motion / save-data / mất manifest / lỗi canvas) ─► article (giữ)
          └─ đủ điều kiện ─► boot (đo kích thước, tải khung chìa + poster) ─► cinema
                                   ▲                                         │
                                   └──── nút "Bản đọc"/"Bản chiếu phim" ◄────┘ (đổi data-mode, giữ nguyên vị trí cuộn tương đối)
```

- **Chế độ `article`** (cũng là giao diện không-JS): tiêu đề trang (`h1`), đoạn dẫn, 6 mục `<li>` mỗi mục gồm ảnh tĩnh (lazy, `aspect-ratio: 16/9`, `border-radius: 20px`) + kicker + `h3` + thân + chú thích; cuối là khối CTA. Đây là DOM sẵn có; `cinema` chỉ thêm class/attr và ẩn phần cần ẩn.
- Khi chuyển `article → cinema`: đo lại `section` sau khi CSS đổi (1 frame chờ `requestAnimationFrame`), đặt vị trí cuộn vào giữa cảnh gần nhất (nếu trước đó là article thì cuộn tới đầu section + `p` tương ứng cảnh 01) để không "nhảy" mất ngữ cảnh. Khi chuyển `cinema → article`: tính `p` hiện tại, cuộn tới vị trí tương ứng trong bài viết (mục cảnh đang xem) sau khi đổi layout.
- Khi ở `cinema`, phần mô tả dẫn và dải kết vẫn nằm ngoài vùng sticky (trước/sau runway) nên vẫn cuộn qua bình thường.
- **Lưu lựa chọn người dùng:** nút "Bản đọc" ghi `sessionStorage["demo-cuon:mode"] = "article"` (bọc try/catch như `CURTAIN_SCRIPT`); lần vào sau trong cùng phiên giữ nguyên. `prefers-reduced-motion` luôn thắng (không cho vào cinema kể cả khi bấm nút? — Không: nút "Bản chiếu phim" vẫn cho phép **chủ động** vào cinema, vì là lựa chọn có ý thức; mặc định vẫn là article).

### 4.5. Engine cuộn (công thức chốt)

```
raw     = clamp((sectionTop − rect.top) / max(1, scrollable), 0, 1)
target  = raw
cur    += (target − cur) × (1 − exp(−dt / tau))        // tau = 0,085 s; dt kẹp [0, 0,05] s
if |target − cur| < 0,0003 → cur = target (dừng vòng lặp)
frame   = round( lerp(seg.fromFrame, seg.toFrame, (cur − seg.fromP) / (seg.toP − seg.fromP)) )
          // seg = đoạn CINEMA_SEGMENTS chứa cur (tuyến tính từng đoạn, đơn điệu; vòng 2)
```
- **Vòng 2:** `progressToFrame(p, N, CINEMA_SEGMENTS)` / nghịch đảo `frameToProgress` nằm trong `cinemaMath.ts`, có test; e2e dùng bản sao độc lập của bảng đoạn để đối chiếu. Các đoạn: title `[0,0.05]→0`, 01 `[0.05,0.17]→[0,40)`, 02 `[0.17,0.31]→[40,103)`, 03 `[0.31,0.45]→[103,166)`, 04 `[0.45,0.59]→[166,238)`, 05 `[0.59,0.73]→[238,268)`, seam `[0.73,0.76]→[268,275)`, 06 `[0.76,0.90]→[275,365)`, end `[0.90,1]→[365,395]`. Thời lượng đọc quyết định bởi `fromP/toP` trong `CINEMA_BEATS`, ánh xạ khung quyết định bởi `CINEMA_SEGMENTS`.

- `tau = 0,085 s` → đạt 95% sau ~0,25 s; độc lập tần số quét (60/120/144 Hz cho cùng cảm giác).
- Vòng rAF chỉ chạy khi: (a) section giao với viewport (`IntersectionObserver`, `rootMargin: "10% 0px"`) **và** (b) tab đang hiển thị (`document.visibilityState === "visible"`) **và** (c) chưa hội tụ (`cur ≠ target`) hoặc đang có khung mới cần vẽ. Khi rời vùng → hủy rAF, tạm dừng hàng đợi tải (trừ khi đang ở gần).
- Sự kiện `scroll`/`wheel`/`touchmove` **không** gắn để tính tiến độ (chỉ đọc `rect.top` trong rAF) → không giành giật main thread với trình duyệt.
- `visibilitychange → hidden`: dừng vòng lặp + tạm dừng tải; `visible`: đo lại và vẽ.
- `ResizeObserver` trên section + stage: cập nhật `scrollable`, vẽ lại khung hiện tại; xoay ngang/dọc không reset tiến độ.
- Ghi `canvas.dataset.frame = String(frame)` mỗi lần đổi khung (phục vụ e2e, không ảnh hưởng gì).

### 4.6. Loader & bộ nhớ đệm (`frameStore.ts`)

Vấn đề: 396 khung `hd` đã giải mã = 396 × 1,64 MB ≈ **650 MB** — không thể giữ `ImageBitmap` tất cả.

Thiết kế:

1. **Bộ đệm byte:** trình duyệt tự cache HTTP các file ảnh (`?v=2`); engine giữ mảng `HTMLImageElement[]` cho ảnh đã tải.
2. **Tải theo ưu tiên, nạp lười (vòng 2)** (hàng đợi có thứ tự, tối đa **6** request song song):
   - **Chưa eager (mới mở trang, chưa cuộn qua `p=0,005`)**: *cửa sổ quanh vị trí hiện tại* `[frame−8, frame+16]` trước, rồi mới tới *khung chìa* cách nhau 12 (`0, 12, …, 384`, 34 khung) — tổng ban đầu ≈ 49 khung (~1,5 MB ở `md`, ~0,9 MB ở `sm`), không kéo cả 396 khung. Nhờ vậy trang mở nhanh và không tranh băng thông với poster/LCP.
   - **Đã eager (người dùng thực sự cuộn)**: khung chìa trước, rồi phủ dần các khung còn lại gần `focus` nhất (ưu tiên phía trước) cho tới đủ 396.
   - Hủy/không ưu tiên khi rời vùng (`IntersectionObserver`) hoặc tab ẩn; quay lại thì tiếp tục.
3. **Bộ đệm bitmap LRU** (bộ giải mã thật sự để vẽ tức thì):
   - Dung lượng **theo tier (vòng 2)**: `hd` **16** khung (16 × 5,76 MB ≈ **92 MB**), `md` **20** khung (20 × 3,69 MB ≈ **74 MB**), `sm` **24** khung (24 × 1,64 MB ≈ **39 MB**). (Bản trước: 32 khung cho mọi tier — `hd` ≈ 184 MB.)
   - Khóa = chỉ số khung; khi cần vẽ khung `f`: nếu có trong LRU → dùng; nếu không → yêu cầu đưa vào LRU (nếu ảnh đã tải xong: `createImageBitmap(img)` bất đồng bộ; nếu chưa: vẽ tạm **khung chìa gần nhất đang có** rồi vẽ đúng khung khi bitmap sẵn sàng, kèm một lần vẽ lại được hẹn trước).
   - Khi LRU đầy: đuổi khung **xa `cur` nhất** (không phải LRU thời gian thuần — ưu tiên theo khoảng cách tới vị trí hiện tại), gọi `bitmap.close()` để trả bộ nhớ.
   - Chống "bão" tạo bitmap khi cuộn nhanh: mỗi khung chỉ có tối đa 1 yêu cầu đang bay; bỏ qua yêu cầu cho khung đã cách `cur` > 40; dùng mã thế hệ (`generation`) để hủy kết quả cũ khi đổi tier/reset.
   - `createImageBitmap` là chuẩn; dự phòng `img.decode()` + vẽ trực tiếp `HTMLImageElement` nếu `createImageBitmap` không có.
4. **Lỗi:** ảnh lỗi → đánh dấu khung hỏng, vẽ khung chìa gần nhất; nếu > 10% khung hỏng hoặc `manifest.json` lỗi → hạ xuống `article` (không hiện thông báo lỗi kỹ thuật, chỉ `console.warn`).
5. **Không giữ `ImageBitmap` ngoài LRU**; khi unmount đóng toàn bộ.

### 4.7. Renderer (`renderer.ts`)

- `drawFrame(bitmap)`: `ctx.drawImage(bitmap, 0, 0)` — canvas intrinsic = kích thước ảnh tier → vẽ 1:1, không nội suy trong canvas; CSS lo phần scale.
- `drawAmbient(bitmap)`: vẽ vào canvas phụ 64×36 (đen + alpha 0,42); chỉ gọi khi khung đổi ≥ 4 khung (đủ mượt cho nền mờ); không dùng CSS `filter` blur/brightness toàn màn hình để tránh chi phí raster mỗi khung.
- Không dùng `requestVideoFrameCallback` (không có video). Không `filter` trên canvas chính.
- Chỉ vẽ khi `frame` khác lần vẽ trước hoặc dirty (resize/tier).
- `canvas.getContext("2d", { alpha: false, desynchronized: true })`.

### 4.8. Hợp đồng dữ liệu (`src/data/demo-cuon.ts`)

```ts
export type CinemaBeat = {
  id: string;                 // "01"…"06"
  kicker: string;
  title: string;
  body: string;
  fromFrame: number;          // bao gồm
  toFrame: number;            // bao gồm (điểm cuối của cảnh)
  still: { frame: number; file: string; alt: string };
  enter: number;              // tỉ lệ đầu cảnh dùng cho pha vào (0..1)
  exit: number;               // tỉ lệ đầu cảnh bắt đầu pha ra (0..1)
};

export type CinemaConfig = {
  source: { fps: number; frameCount: number; width: number; height: number };
  assetBase: string;          // "/media/cuon"
  manifestPath: string;
  runwaySvh: { desktop: 560; mobile: 420 };
  seam: { fromP: number; toP: number; peakOpacity: number };  // 0.672 → 0.702, 0.72
  beats: CinemaBeat[];
  endCard: { fromFrame: number; kicker: string; title: string; body: string; cta: {...}[] };
  debug: boolean;             // đọc từ ?debug=1 khi mount (không đưa vào SSR)
};
```

Hàm thuần trong `cinemaMath.ts` (có test): `progressToFrame`, `beatAt(p, beats)`, `beatEnvelope(p, beat, isFirst, isLast)`, `seamOpacity(p, seam)`, `damp(cur, target, dt, tau)`, `tierFor(env)`.

### 4.9. Thay đổi file hiện có (tối thiểu, có kiểm soát)

| File | Thay đổi | Ghi chú |
|---|---|---|
| `src/components/layout/JourneyShell.tsx` | Thêm `const BARE_ROUTES = new Set(["/demo-cuon"])`; sau khi gọi hết hook, nếu `BARE_ROUTES.has(normalizedPath)` trả `<main id="main-content" tabIndex={-1} className="focus:outline-none">{children}</main>` (không Header, SocCompanion, NotebookDrawer, SharedDeviceBanner, Footer) | **Bắt buộc giữ thứ tự hook** (không early-return trước hook). Không đổi hành vi mọi tuyến khác. Kiểm tra lại e2e hiện có |
| `package.json` | Thêm 3 script ở §4.3 | Không thêm dependency |
| `scripts/qa-overflow.mjs` | Chỉ thêm `/demo-cuon` vào danh sách tuyến **nếu** script có danh sách cứng (xác nhận ở Pha 0) | Không sửa logic đo |
| `globals.css` | **Không sửa** (mọi CSS demo nằm trong `src/components/demo/cinema.css`) | Tránh ảnh hưởng toàn cục |

---

## 5. HIỆU NĂNG — NGÂN SÁCH ĐỊNH LƯỢNG

| Hạng mục | Ngân sách | Cách kiểm |
|---|---|---|
| JS riêng của tuyến (sau gzip) | ≤ 12 KB (mục tiêu ~7–9 KB) | So sánh kích thước chunk trước/sau; report build |
| CSS riêng của tuyến (gzip) | ≤ 5 KB *(vòng 2: nâng từ 4 KB do thêm chế độ giấy, mục lục, skip link, tooltip ray, dải phim mobile; đo 4,65 KiB)* | idem (đo bằng gzip chunk CSS chứa `.cinema-`) |
| LCP (mobile 4G, throttle 4×) | ≤ 2,5 s; phần tử LCP = poster hoặc tiêu đề | Lighthouse mobile |
| CLS | ≤ 0,02 | Lighthouse |
| INP | ≤ 200 ms | Lighthouse + trace khi cuộn |
| Long task khi cuộn | Vòng 2: **chỉ ghi nhận tham khảo** trong headless không GPU (không phải cổng ĐẠT); trên máy thật có GPU: 0 task > 50 ms | PerformanceObserver trong e2e/trace |
| Khung rAF bị bỏ khi cuộn liên tục | < 5% | Trace thủ công 3 lượt cuộn |
| Bộ nhớ bitmap | Vòng 2: `hd` ≤ 16 bitmap (≈ 92 MB), `md` ≤ 20 (≈ 74 MB), `sm` ≤ 24 (≈ 39 MB) | `__cinemaDebug` + DevTools Memory |
| Byte tải: mở trang tới khi sẵn sàng cuộn (nạp lười) | poster 0,04 MB + cửa sổ `[0−8,0+16]` + khung chìa ≈ 49 khung ≈ **1,5 MB `md`** / ≈ 0,9 MB `sm` (cổng e2e: ≤ 96 khung, ≤ 5 MiB) + JS/CSS/font | Network panel / e2e E1 |
| Byte tải: xem hết (desktop / mobile / đọc) | `md` 12,45 MB (desktop 1366×768 DPR 1) / `hd` 18,34 MB (màn ≥ 1900 px thiết bị) / `sm` 7,26 MB (điện thoại, 3G); ảnh tĩnh chế độ đọc 0,20 MB + poster 0,04 MB (+ font/JS/CSS dùng chung của site) | Network panel / e2e E1 (≤ 13,5 MiB cho `md` + poster + still) |
| Tải khung trọn đời | `hd` 18.341.048 B / `md` 12.454.190 B / `sm` 7.255.390 B | `check:cuon` |
| Số request ảnh | 396 khung khi cuộn hết (ban đầu ~49: cửa sổ + khung chìa), song song ≤ 6 | Network panel |
| Tác động tuyến khác | **0 byte** (route-split; asset nằm ngoài bundle) | Build manifest |

**Kỹ thuật bắt buộc:** poster `<img loading="eager" fetchpriority="high" decoding="async">`; không preload ảnh khung nào khác trong `<head>` (tránh tranh băng thông với font/CSS); ảnh khung tải bằng `fetch → blob → createImageBitmap` hoặc `Image` + `decode()` (chọn cách cho phép hủy và không giữ DOM node); request `cache: "force-cache"`; tên file có thể thêm tiền tố phiên bản thư mục `v1/` khi cần bust cache.

---

## 6. TRUY CẬP & FALLBACK

### 6.1. Ma trận chế độ

| Điều kiện | Chế độ | Hành vi |
|---|---|---|
| Bình thường + JS + canvas + tải được manifest | `cinema` | Đầy đủ hiệu ứng |
| `prefers-reduced-motion: reduce` | `article` | Bài viết 6 cảnh, ảnh tĩnh; nút "Bản chiếu phim" vẫn cho phép vào cinema nếu người dùng chủ động bấm |
| Save-Data bật / effectiveType 2G | `article` | Như trên, ảnh tĩnh `loading="lazy"`; không tải khung động cho tới khi người dùng bấm "Bản chiếu phim" |
| Không JS | `article` (HTML máy chủ) | Đủ nội dung + CTA; ảnh tĩnh có `alt`; không có 560svh trống (chiều cao runway chỉ áp khi `[data-mode="cinema"]`) |
| Người dùng bấm "Bản đọc" | `article` | Ghi sessionStorage, giữ vị trí tương đối |
| Manifest/ảnh lỗi > 10% hoặc không có canvas | `article` | Hạ cấp im lặng, `console.warn` |
| Tab ẩn | đóng băng | Dừng rAF + tải; hiện lại thì đo lại |
| Xoay màn hình / resize | giữ nguyên | Đo lại `scrollable`, vẽ lại khung hiện tại |

### 6.2. Tiêu chuẩn a11y (bắt buộc)

- **Cấu trúc:** trang có đúng 1 `<h1>` (tiêu đề trong phần dẫn đầu trang, hiển thị cả ở chế độ cinema — đặt phía trên runway hoặc là tiêu đề ẩn thị giác `sr-only` ở cinema? **Chốt:** phần mở đầu ngắn phía trên runway gồm kicker + `<h1>` + 1 câu dẫn, cao ~1 màn hình? Không — để "vào bếp" ngay, đặt `<h1>` trong lớp chữ cảnh 01? Không được trùng với `<h3>`. **Phương án chốt:** `<h1>` là tiêu đề trang "Một chuyến đi qua căn bếp" đặt trong khối mở đầu **phía trên** vùng sticky (hiển thị bình thường ở cả 2 chế độ, chỉ 3 dòng chữ, ~180–240 px, không chiếm màn hình), rồi mới tới runway. Ở `cinema`, người dùng thấy tiêu đề rồi cuộn là khung phim dính vào. Các cảnh dùng `<h2>`? — Trong `cinema`, mỗi cảnh là `<li>` chứa `<p class=kicker>`, `<h2>` tiêu đề cảnh, `<p>` thân. EndCard dùng `<h2>`. Vùng mở đầu dùng `<h1>`. Không nhảy cấp.)
- **Điều hướng bàn phím:** mọi nút (TopBar, 6 đốt, 2 CTA, nút chế độ) là `<button>`/`<a>` thật, thứ tự tab tự nhiên; ring focus dùng token toàn cục (trên nền tối thêm class `on-dark` để đổi sang `accent-dark`). Hiệu ứng **không** bắt phím mũi tên toàn trang; chỉ đốt trong ray là nút bấm được.
- **Screen reader:** toàn bộ 6 cảnh + EndCard luôn có trong cây trợ năng theo thứ tự DOM (opacity không xóa khỏi cây); canvas + poster + ambient mang `aria-hidden="true"` (hình ảnh minh họa, nội dung đã có trong chữ); vùng đếm cảnh `aria-live="polite"` chỉ gồm "Cảnh 3 trên 6: Tủ lạnh và nguyên liệu" và chỉ cập nhật khi đổi cảnh (không theo từng khung). EndCard dùng `inert` khi chưa tới (`p < 0.94`).
- **Không giam focus:** không vòng lặp focus, không modal.
- **Chống chóng mặt:** không parallax nền mạnh, không zoom > 3,5%, không lắc; nút "Bản đọc" luôn hiện; tôn trọng `prefers-reduced-motion`.
- **Tương phản:** chữ `paper`/`parchment` trên scrim `rgba(10,8,7,.9)` ≥ 12:1; `accent-dark #FB923C` trên cùng nền ≥ 6:1; không bao giờ đặt chữ trực tiếp lên vùng ảnh không scrim. Kiểm bằng axe + tính tay với nền sáng nhất (khung hành lang trắng).
- **Vùng chạm:** mọi nút ≥ 44×44 px; khoảng cách giữa các đốt ray đủ để không bấm nhầm.
- **Ngôn ngữ:** `lang="vi"` (đã có ở layout); mọi nhãn `aria-label` tiếng Việt.

---

## 7. KIỂM THỬ & NGHIỆM THU

### 7.1. Unit (Vitest — `src/components/demo/engine/*.test.ts`)

| Nhóm | Ca kiểm |
|---|---|
| `progressToFrame` | Không truyền đoạn: tuyến tính `p=0→0`, `p=1→395`, `p=0.5→198`. Vòng 2 — có `CINEMA_SEGMENTS`: mọi cảnh ≥ 12% runway, các đoạn phủ kín `[0,1]` không chồng lấn/không hở, mốc chính (title card giữ khung 0, biên cảnh 40/275, giữa cảnh 05 → 253, end 365), đơn điệu không nhảy > 1 khung, `frameToProgress` là nghịch đảo của `progressToFrame` với mọi khung 0…395 |
| `beatAt` | Biên dưới thuộc cảnh mới, biên trên thuộc cảnh sau/đoạn trống; title card + dải seam + vùng thẻ kết + `p=1` trả `null`; các cảnh chỉ hở đúng dải seam; cảnh 06 khép vào `CINEMA_END.fromP=0,90` |
| `beatMotion` | 0 tại `q=0` (trừ cảnh đầu), 1 ở đoạn giữ, 0 tại `q=1` (trừ cảnh cuối), đơn điệu ở pha vào/ra, luôn trong `[0,1]`; `enter 0,10`, `exit 0,86` |
| `seamOpacity` | 0 ngoài `[0.73, 0.76]`, đạt đỉnh **1,0** tại tâm, đối xứng |
| `damp` | Hội tụ về đích, độc lập bước thời gian (3 bước `0.05/3` ≈ 1 bước `0.05`), `dt=0`/âm không đổi, bước lớn bị kẹp 0,05 |
| `tiers` | `chooseTier`: coarse → sm; màn < 768 → sm; 3G → sm; còn lại `innerWidth × min(DPR,2) ≥ 1900` → hd, ngược lại md. `chooseAutoMode`: reduced-motion/saveData/2g → article; 3g/4g → cinema. `chooseInitial`: lựa chọn session thắng môi trường; tier ép từ debug thắng tất cả |
| `FrameLRU` | Đuổi khung xa `cur` nhất; chạm vào khung thì giữ; đóng bitmap khi đuổi; không vượt sức chứa |

### 7.2. Kiểm tra asset (`npm run check:cuon`)

- Đủ 396 file mỗi tier; đúng kích thước ảnh (đọc header WebP); đúng checksum so với manifest; tổng byte từng tier ≤ ngân sách §4.3; 6 ảnh still tồn tại; `manifest.json` đúng lược đồ.

### 7.3. E2E (`scripts/e2e-demo-cuon.mjs`, Playwright-core + Chromium có sẵn như `e2e-manual.mjs`, phục vụ từ `out/`)

| # | Kịch bản | Kỳ vọng |
|---|---|---|
| E1 | Mở `/demo-cuon` (1366×768 DPR 1), chờ mạng rỗng | `data-mode="cinema"`, tier `md`, canvas 1280×720, `canvas.dataset.frame="0"`; 0 lỗi console/request; **nạp lười**: chưa eager, số khung đã tải ≤ 96, byte media ban đầu ≤ 5 MiB; title card `absolute` trên khung 0, gợi ý cuộn hiện, bộ đếm `— / 06`; ray 7 nút có tooltip tên cảnh; **cuộn qua title card → eager, đủ 396 khung, intro mờ hẳn, tổng byte ≤ 13,5 MiB**; gợi ý cuộn tắt ở `p=0,2` |
| E2 | Cuộn tới `p` ∈ {0; 0,08; 0,10; 0,24; 0,38; 0,52; 0,66; 0,745; 0,83; 0,94; 1,0}; chờ hội tụ (dataset.frame ổn định 300 ms) | `frame == frameForP(p)` ±1 theo ánh xạ đoạn; cảnh `aria-current` đúng; bộ đếm đúng (kể cả `— / 06` ở title card và seam); 6 đốt + đốt HẾT của ray đúng; intro chỉ hiện ở title card. Bổ sung: giữa mỗi cảnh (theo % runway) chữ cảnh hiện > 0,95, cảnh khác < 0,02, ray giữa đốt — **trực tiếp gác cảnh 05 (p=0,66) và hết "bóng ma" cảnh 06 ở thẻ kết** |
| E3 | Cuộn ngược từ `p=0,94` về `0,24` | Khung về đúng 72 ±1; không kẹt khung cũ |
| E4 | 30 sự kiện `mouse.wheel` liên tiếp (Δt 60 ms) | Tiến độ tăng đơn điệu; không nhảy quá 12% mỗi lần đo; long task > 50 ms **chỉ ghi nhận tham khảo** (headless không GPU — không phải cổng ĐẠT) |
| E5 | Bấm đốt cảnh 04 trên ray | Cuộn dừng trong `[from,to]` của cảnh 04 ±0,02; `aria-current="step"` đúng |
| E6 | Bấm "Bản đọc" rồi "Bản chiếu phim" | Article nền giấy (`rgb(250,247,242)`), topbar sticky nền đặc, 6 ảnh tĩnh + 6 ghi chú nghề, mục lục 6 link `#canh-0x`, ẩn ray/nút replay, skip link article hiện + skip cinema ẩn; quay lại cinema: đúng cảnh đang xem, nền tối, skip đổi chế độ, mục lục ẩn, session ghi đúng |
| E7 | Context `reducedMotion: "reduce"` | `data-mode="article"`; không có phần tử sticky; **0 request vào `hd/`, `md/`, `sm/`** (ảnh tĩnh `still/f-00x` không tính); 6 ảnh tĩnh tải; bật chủ động "Bản chiếu phim" vẫn chạy được |
| E8 | `javaScriptEnabled: false` | Nội dung 6 cảnh + ghi chú + 2 CTA ở thẻ kết hiển thị; ảnh tĩnh có `alt`; outro không có CTA; nút replay ẩn; không có khoảng trống 560svh |
| E9 | Ép `?debug=1&tier=sm` | Canvas intrinsic 852×480; `tier==="sm"`; cache LRU ≤ 24; đủ 396 khung sau khi cuộn; 0 lỗi |
| E10 | Đổi viewport 1366×768 → 390×844 khi đang ở `p≈0,5` | Giữ tier `md`; vẽ lại đúng khung theo `p` mới; không tràn ngang; **mobile: `.cinema-scale` là dải crop phía trên, object-fit cover, cao ~52svh, mép trên ngay dưới topbar, canvas 1280×720 phủ kín dải**; panel chữ không đè ray, nằm trong viewport |
| E11 | Chặn (abort) một phần file ảnh `md/` | 5% (idx%20==7): vẫn cinema, khung 30 vẫn vẽ đúng, `failed` 15–25; 20% (idx%5==2) + cuộn để eager: hạ `article`, nội dung tĩnh còn nguyên |
| E12 | EndCard | `inert` khi `p<0,94`; bỏ `inert` ở `p=1`; opacity > 0,9; 2 liên kết đúng `href` + nút `Xem lại từ đầu` hiện; `#cinema-outro` không có liên kết nào |
| E13 | axe-core quét trang ở `article` và `cinema` | 0 serious/critical |
| E14 | Ảnh chụp màn hình tại `p` = 0; 0,12; 0,24; 0,38; 0,52; 0,66; 0,745; 0,83; 0,94; 1,0 (desktop) và 0; 0,10; 0,24; 0,38; 0,52; 0,66; 0,745; 0,84; 0,94; 1,0 (mobile) | Lưu `qa-screenshots/demo-cuon-*.png`, soát bằng mắt |
| E15 | CPU throttle 4×, cuộn liên tục hết runway | Engine hội tụ khung 395, `endP ≥ 0,999`, 0 lỗi trang (số khung/median/long task chỉ tham khảo, không phải cổng S2) |
| E16 | Rớt mạng giữa chừng (chặn toàn bộ khung `md/` sau đợt tải đầu rồi cuộn mạnh) | Hạ `article`, đủ 6 cảnh chữ, 0 lỗi trang |
| E17 | (gộp trong E6) skip link + mục lục | Hai skip link `#cinema-beats` / `#cinema-outro` hiện/ẩn theo `data-mode`; mục lục chỉ ở article |
| E18 | Bàn phím trong cinema: Home, →, →, End, →, ← | Home → title card; → lần lượt giữa cảnh 01, 02; End → `HẾT`; → từ thẻ kết về cảnh 06; ← về cảnh 05 |
| E19 | Bấm `Xem lại từ đầu` ở `p=1` | Về `p=0`, khung 0, title card hiện lại, bộ đếm `— / 06`, EndCard inert |

### 7.4. QA tràn ngang & hồi quy

- Chạy `npm run qa` (nếu đã thêm `/demo-cuon` vào danh sách) hoặc đo riêng bằng cùng hàm `measureOverflow`: 320×568, 375×812, 430×932, 768×1024, 1024×768, 1366×768, 1440×900, 1920×1080 → 0 phần tử vượt.
- Chạy lại `npm run test:e2e` và `npm run qa` cho các tuyến cũ sau khi sửa `JourneyShell` → toàn bộ xanh như trước.
- `npm run typecheck`, `npm run lint` sạch.

### 7.5. Kiểm thử thủ công (ma trận thiết bị)

| Thiết bị/trình duyệt | Ca chính |
|---|---|
| Chrome/Edge desktop (Windows) | Lăn chuột nhanh/chậm, trackpad hai ngón, kéo thanh cuộn, bàn phím PageDown/Space |
| Firefox desktop | Như trên |
| Safari macOS | Như trên |
| Safari iOS (thật, 2 đời) | Vuốt nhanh, vuốt nhả (quán tính), xoay ngang, thanh địa chỉ ẩn/hiện (kiểm `svh`), chế độ tiết kiệm pin |
| Chrome Android (máy tầm trung) | Vuốt nhanh, Save-Data bật, 4G chập chờn |
| Giảm chuyển động bật ở HĐH | Vào thẳng article |

### 7.6. Hiệu năng

- Lighthouse mobile + desktop (bản `out/` phục vụ qua server tĩnh): LCP/CLS/INP/TBT theo §5; lưu báo cáo vào `qa-results.json` (hoặc file riêng `demo-cuon-lighthouse.json`).
- Trace thủ công: 3 lượt cuộn liên tục 5 giây, CPU 4× → đếm long task, tỉ lệ khung rơi; chụp màn hình Memory (heap + GPU) sau 2 phút cuộn qua lại → không tăng tuyến tính.

---

## 8. KẾ HOẠCH TRIỂN KHAI THEO PHA

| Pha | Nội dung | Deliverable | Ước lượng | Cổng thoát (Gate) |
|---|---|---|---|---|
| **P0 — Chốt & khảo sát** | Trả lời §10; kiểm tra `qa-overflow.mjs`/`e2e-manual.mjs` có danh sách tuyến cứng không; xác nhận `PaperGrain`, `OpeningCurtain` có ảnh hưởng demo không | Ghi chú chốt trong file này (mục §10 được điền) | 0,5 ngày | 4 câu hỏi §10 có đáp án; không còn ẩn số phạm vi |
| **P1 — Pipeline asset** | Viết `build-cuon-frames.py`, `verify-cuon-assets.mjs`; sinh 2 tier + 6 still + manifest; thêm script npm | Bộ asset trong `public/media/cuon/` + manifest + báo cáo byte | 0,75 ngày | `npm run assets:cuon` chạy sạch, chạy lại ra cùng checksum; `npm run check:cuon` xanh; byte ≤ ngân sách |
| **P2 — Lõi thuần + unit test** | `cinemaMath.ts`, `tiers.ts`, `frameStore.ts` (phần LRU/hàng đợi thuần, tách khỏi DOM), test Vitest | Mã + test xanh | 0,75 ngày | Toàn bộ ca §7.1 xanh; coverage các hàm thuần ≥ 90% |
| **P3 — Trang & chế độ article** | `data/demo-cuon.ts`, route `/demo-cuon`, `BARE_ROUTES` trong `JourneyShell`, `cinema.css`, DOM bài viết 6 cảnh + EndCard + dải kết, TopBar tĩnh | Trang chạy được ở chế độ `article` (kể cả không JS) | 1 ngày | E8 xanh; `npm run qa`/`test:e2e` cũ vẫn xanh; ảnh chụp article desktop + mobile đạt thẩm mỹ biên tập |
| **P4 — Runtime cinema** | Loader tải ảnh thật, LRU bitmap, renderer, vòng rAF + damping, sticky/runway, đo tiến độ, overlay theo cảnh, seam, scale, ambient, ray + nhảy cảnh, xử lý resize/visibility | Trải nghiệm đầy đủ | 1,75 ngày | E1–E5, E10 xanh trên desktop; cuộn tay mượt trên máy phát triển; ảnh chụp E14 đạt |
| **P5 — Hoàn thiện & a11y** | Nút Bản đọc/Bản chiếu phim + sessionStorage, reduced-motion, Save-Data, `inert` EndCard, aria-live, focus ring, `prefers-contrast`, `?debug=1`, hạ cấp khi lỗi ảnh | Bản hoàn chỉnh | 1 ngày | E6, E7, E11–E13 xanh; axe 0 serious; kiểm bàn phím tay đạt |
| **P6 — QA, hiệu năng, đóng gói** | Viết `e2e-demo-cuon.mjs` đầy đủ, chạy Lighthouse + trace, ma trận thiết bị, `npm run build`, rà `out/`, dọn mã chết, cập nhật tài liệu ngắn trong file này (mục "Kết quả đo") | Báo cáo QA + bản build tĩnh | 1,25 ngày | Toàn bộ §7 xanh; S1–S8 đạt; `out/demo-cuon.html` + `out/media/cuon/` tồn tại |

**Tổng: ~6,5 ngày công.** Thứ tự bắt buộc P1 → P2 → P3 → P4; P5/P6 có thể chồng nhẹ cuối P4.

---

## 9. RỦI RO & BIỆN PHÁP

| Rủi ro | Khả năng | Ảnh hưởng | Biện pháp |
|---|---|---|---|
| Safari iOS giải mã ảnh chậm / giới hạn bộ nhớ canvas | Trung bình | Cao | Tier `sm` (852×480) + LRU 32 bitmap ≈ 52 MB; luôn có khung chìa thay thế; thử máy thật ở P6 |
| Cuộn nhanh làm khung bị nhảy cóc (dù đúng tiến độ) | Cao | Trung bình | Damping `tau=0,085 s` vẽ đủ khung trung gian trong lúc hội tụ; khung chưa tải thì dùng chìa gần nhất; đường ray đủ dài (≥ 6,8 px/khung) |
| Cú cắt cứng khung 271 phá cảm giác liền mạch | Chắc chắn | Trung bình | Dải seam tối dần + không đặt chữ ở 268–275 (§3.4) |
| Chất lượng nguồn 852×480 trên màn 1366+ hơi mềm | Đã xử lý 28/12 (phản hồi "mờ quá") | — | Tier `hd` phóng to Lanczos4 + unsharp nhẹ lên 1600×900 q=80 (không thêm chi tiết thật nhưng hết mờ do kéo giãn/nén); poster và ảnh tĩnh cũng tăng độ phân giải |
| 396 request ảnh trên hosting HTTP/1.1 | Trung bình | TB | Song song ≤ 6, keep-alive; nếu hosting chỉ HTTP/1.1 thì cân nhắc sprite-sheet như pha tối ưu sau — không làm trước |
| Tăng ~24,6 MB dung lượng deploy (sau nâng chất lượng) | Chắc chắn | TB | Đã đo; đánh đổi có chủ đích để hết mờ. Nếu cần giảm: hạ `hd` về 1280×720 q=78 (≈ 12,1 MB ước tính) hoặc cacheSize 32 → 16 (RAM `hd` 184 → 92 MB) |
| Sửa `JourneyShell` gây hồi quy tuyến khác | Thấp | Cao | Chỉ thêm nhánh sau hook; chạy lại toàn bộ e2e/qa cũ ở P3 và P6 |
| Bản quyền clip `cuon.mp4` chưa rõ | ? | Cao | Mặc định `noindex`; chốt quyền sử dụng trước khi công bố (§10) |
| Người dùng không thích hiệu ứng / bị say | Trung bình | TB | Không scroll-jack; nút "Bản đọc" luôn hiện; reduced-motion tôn trọng triệt để |
| Static export: `/demo-cuon` 404 trên host không hỗ trợ `.html` | Thấp | TB | Cùng cơ chế mọi tuyến hiện có (`out/demo-cuon.html`); kiểm bằng server tĩnh của e2e; ghi chú host rewrite nếu cần |

---

## 10. CÂU HỎI MỞ CẦN CHỐT TRƯỚC KHI CODE (Pha 0)

| # | Câu hỏi | Mặc định đề xuất nếu không đổi |
|---|---|---|
| Q1 | Chữ 6 cảnh ở §2.3 có được duyệt (hoặc muốn chỉnh giọng văn/độ dài)? | Dùng nguyên văn §2.3 |
| Q2 | Tuyến demo có cho Google lập chỉ mục không? | `robots: { index: false, follow: true }` + `<meta name="robots">`; chỉ đổi khi clip được xác nhận bản quyền và muốn quảng bá |
| Q3 | Đồng ý cho tuyến demo chạy "trần" (không Header/Sóc Mơ/Sổ tay) và thêm `BARE_ROUTES` vào `JourneyShell`? | Có — bắt buộc cho trải nghiệm điện ảnh; đã tính phương án thay thế là giữ Header nhưng sẽ phải chừa lề trên 56–64 px |
| Q4 | Chấp nhận dung lượng: ~24,6 MB asset tĩnh trong repo/`out/` (sau nâng chất lượng 28/12; trước đó ~11,5 MB); mỗi lượt xem tải trọn bộ ảnh khung ≈ 17,5 MB desktop / ≈ 6,9 MB mobile? | Có — ưu tiên độ nét theo phản hồi người dùng |
| Q5 | Khung phim: tràn viền điện ảnh (mặc định) hay "khung phim" bo góc 24 px có viền như thẻ biên tập của site? | Tràn viền + vignette; có thể đổi bằng 1 biến CSS |
| Q6 | Xác nhận quyền sử dụng `cuon.mp4` (clip quay bếp có sẵn) | Chưa rõ → giữ `noindex`, không dùng ngoài demo nội bộ |

---

## 11. DEFINITION OF DONE

- [x] `/demo-cuon` chạy từ bản build tĩnh (`out/demo-cuon.html` + `out/media/cuon/…`), không phụ thuộc server.
- [x] S1, S3–S8 (§1.4) đạt theo nghĩa đã đo và ghi rõ ngoại lệ (xem "Kết quả đo" + **Phụ lục C — Vòng 2**): S4 chốt lại có cổng e2e — mở trang chưa cuộn tải 48 khung ≈ 1,41 MiB (`md`, đo thực); cuộn hết `md` 11,91 MiB, `hd` 18,34 MB, `sm` 7,26 MB; S3 mới đo lab local; S5 vòng 2 còn 16/20/24 bitmap theo tier (`hd`/`md`/`sm`); S2 **chưa chốt được ngưỡng ổn định** trong headless CPU throttle 4× (vòng 2: 209 mẫu, median 34,7 ms, 1,44% rơi, 2 long task tối đa 51 ms — chỉ tham khảo, không phải cổng) — cần trace trên máy thật có GPU.
- [x] Toàn bộ ca unit §7.1, `check:cuon` §7.2, e2e **E1–E19 (64/64)** §7.3, QA tràn ngang §7.4 xanh.
- [x] `tsc --noEmit`, `eslint`, `vitest run`, `next build` sạch; QA toàn site (`qa-overflow.mjs`: offenders=0, axe=0, consoleErrors=0) và hồi quy hành trình 5 chương (`e2e-manual.mjs`: 53/53) vẫn xanh.
- [ ] Kiểm thủ công trên ít nhất: Chrome desktop, Safari iOS thật, Chrome Android tầm trung. *(chưa — mới chạy Chrome headless desktop + giả lập mobile touch 390×844)*
- [x] Không còn mã chết, không `console.log`, không asset thừa trong `public/media/cuon/`.
- [x] Tài liệu: file này được cập nhật mục "Kết quả đo"; `TAI-LIEU-MO-TA-DU-AN.md` không cần sửa (tuyến demo nằm ngoài hành trình 5 chương) — trừ khi Q2/Q3 đổi.
- [x] (Sau này) Bê `ScrollCinema` sang Hero/Mục 02 chỉ cần đổi `assetBase` + dữ liệu cảnh, không sửa engine.

---

## PHỤ LỤC A — Tham số mặc định (một nơi duy nhất: `src/data/demo-cuon.ts`)

| Tham số | Giá trị |
|---|---|
| `frameCount` / `fps` | 396 / 23,93954659949622 |
| `runwaySvh.desktop` / `.mobile` | 560 / 420 |
| `tau` (damping) | 0,085 s |
| `tau` khi nhảy cảnh bằng nút | 0,12 s (mượt hơn) |
| Pha vào / ra mặc định của cảnh | `enter 0,10` / `exit 0,86` (vòng 2; trước: 14% / 20%) |
| `seam` | `fromP 0.73`, `toP 0.76`, đỉnh **1,0** (vòng 2; trước: 0,672–0,702, đỉnh 0,72) |
| EndCard `fromP` | **0,90** (vòng 2; trước 0,924); bỏ `inert` từ 0,94 |
| Intro title card | mờ dần `p 0,02 → 0,05`; gợi ý cuộn giữ tới `p 0,08`, tắt hẳn ở `p 0,17` |
| Ánh xạ p → khung | tuyến tính từng đoạn `CINEMA_SEGMENTS` (xem §2.3 / §4.5) |
| Khung chìa | bước 12 (34 khung), chỉ tải sau cửa sổ ban đầu; đủ 396 khung khi eager (người dùng cuộn) |
| Cửa sổ ưu tiên | `[cur−8, cur+16]` |
| LRU bitmap | `hd` 16 / `md` 20 / `sm` 24 khung (vòng 2; trước: 32 cho mọi tier) |
| Song song tải ảnh | 6 |
| Ngưỡng hạ cấp do lỗi ảnh | > 10% khung lỗi |
| Kích thước ảnh chìa gần nhất khi thiếu khung | luôn có (khung 0 tải trước tiên) |
| `scale` khung phim | `1.03 → 1.0` theo `p`; mobile `transform-origin: 50% 0%` (chỉ nở xuống dưới) |
| Phiên bản asset | `CINEMA_ASSET_VERSION = 2` (`?v=2` trên khung/poster/still); SW cache `viet-nen-uoc-mo-v2` |

## PHỤ LỤC B — Lệnh vận hành

```bash
npm run assets:cuon     # sinh lại toàn bộ ảnh từ cuon.mp4 (cần Python + opencv-python)
npm run check:cuon      # kiểm tra manifest, checksum, kích thước, ngân sách byte
npm run dev             # xem http://localhost:3000/demo-cuon
npm run build           # static export -> out/
npm run e2e:cuon        # e2e riêng cho /demo-cuon (phục vụ từ out/)
npm run qa              # QA tràn ngang + axe toàn site
npm run test:e2e        # e2e hành trình 5 chương (hồi quy)
npm run test            # vitest (gồm test engine demo)
```

## KẾT QUẢ ĐO (Pha 6 — 28/12/2026, **vòng 1 — số liệu lịch sử**; vòng 2 xem **Phụ lục C**)

> Các bảng dưới đây là số đo **vòng 1** (trước khi sửa theo phê bình thiết kế). Chúng được giữ lại để đối chiếu; mọi con số hiện hành (3 tier `hd`/`md`/`sm`, nạp lười, 64 ca e2e, 63 ca unit, CSS/JS gzip…) nằm ở **Phụ lục C**.

Môi trường đo: Chrome hệ thống (headless qua `playwright-core`), server tĩnh nội bộ phục vụ `out/` **không nén** (không có gzip/brotli), không throttle mạng. Lighthouse không được cài trong repo (`node_modules/lighthouse` không tồn tại) nên các số LCP/CLS/INP là đo lab bằng PerformanceObserver, không phải điểm Lighthouse 4G.

| Chỉ số | Ngân sách | Đo được | Đạt? |
|---|---|---|---|
| LCP mobile / desktop | ≤ 2,5 s / ≤ 1,8 s | 192 ms (mobile 390×844) / 768 ms (desktop 1366×768); phần tử LCP = `IMG.cinema-poster` ở cả hai (lab local, không throttle) | Đạt (lab) |
| CLS / INP | ≤ 0,02 / ≤ 200 ms | CLS: 0,0003 (mobile) · 0,00002 (desktop) · 0 (article). INP proxy: 0 sự kiện `wheel` nào > 16 ms trong 30 lần lăn liên tiếp (E4) | Đạt |
| Byte tải desktop / mobile / article | *Đổi ngân sách 28/12*: ưu tiên độ nét | Ảnh khung: **17,49 MB** (`hd` 1600×900 q=80) / **6,92 MB** (`sm` 852×480 q=72) khi xem hết; ảnh tĩnh chế độ đọc: **0,20 MB** (6 ảnh 1280×720, tải lười) + poster **0,04 MB**; chưa tính font + JS/CSS dùng chung của site (~1 MB tuỳ trang, server nội bộ không nén). Trước nâng chất lượng (28/12): 7,97 / 5,78 / 1,32 MB với ảnh khung 6,75 / 4,48 MB | Vượt ngân sách cũ một cách có chủ đích (đã chốt Q4); trên server có gzip/brotli phần JS/CSS/font nhỏ đi đáng kể nhưng ảnh WebP không nén thêm |
| JS tuyến (gzip) | ≤ 12 KB | **8,10 KB** (1 chunk `1zz_6z8eghl99.js`) — đo bằng e2e (quét chunk chứa dấu hiệu riêng của demo). CSS riêng của tuyến: 2,90 KB gzip (1 file `04dt_uhh8ip68.css`, 11,6 KB raw; ngân sách 4 KB) | Đạt |
| Long task khi cuộn | 0 | 0 task > 50 ms trong 30 lần `mouse.wheel` (PerformanceObserver `longtask`); tiến độ tăng đơn điệu, bước lớn nhất 2,83% | Đạt |
| Khung rAF rơi | < 5% | **Chưa chốt S2 trong headless (raster phần mềm, không GPU)**. *Sau nâng chất lượng 28/12 (`hd` 1600×900)* — E15 lượt cuối (CPU throttle 4×, `scrollTo` lập trình mỗi rAF): 135 khung/5,5 s, median 55,6 ms, **0% khung rơi** (định nghĩa tương đối theo 1,5× median nên median tăng thì tỉ lệ rơi = 0), **74 long task > 50 ms** (tối đa 70 ms) do `drawImage` canvas 1600×900 bằng raster phần mềm; engine vẫn hội tụ về khung 395 sau 671 ms, 0 lỗi trang. *Trước nâng chất lượng (canvas 852×480)* — sau khi bỏ CSS `filter` blur/brightness toàn màn hình của nền ambient và chỉ vẽ nền mỗi ≥ 4 khung: 262 khung, median 20,9 ms, 8,43% rơi, **0 long task**; lượt A/B: 199 khung, 3,0% rơi, 0 long task. Trước tối ưu nền: 3,35–27% rơi, 5–42 long task (tối đa 98–494 ms) tùy tải máy. E4 (30 lần `mouse.wheel`, không throttle CPU) vẫn 0 long task, bước tiến lớn nhất 2,83% | Chưa chốt trong headless: canvas lớn hơn làm long task tăng khi không có GPU (máy thật có GPU tăng tốc `drawImage`); cần trace rAF trên máy thật |
| Bitmap cache tối đa | ≤ 32 | 32 (E9 tier `sm`; desktop `hd` cũng chốt 32 sau 70 bước cuộn hết phim, 396/396 khung tải, 0 lỗi) | Đạt |
| axe serious/critical | 0 | 0 (cinema tại p=0,5 + article; E13) | Đạt |

### Kết quả kiểm thử (vòng 1 — lịch sử; vòng 2: 63/63 unit, 64/64 e2e, 1195 file asset — xem Phụ lục C)

| Hạng mục | Lệnh | Kết quả |
|---|---|---|
| Unit engine | `vitest run` | **55/55** ca (gồm 39 ca demo: toán, tier, LRU) — 4 tệp test |
| Asset | `node scripts/verify-cuon-assets.mjs` (`check:cuon`) | **ĐẠT** — 800 tệp, checksum khớp manifest: hd 18.341.048 B ≤ 19 MB (1600×900, q=80), sm 7.255.390 B ≤ 8,2 MB (852×480, q=72), stills 201.156 B ≤ 280 KB (1280×720, q=78, 6 ảnh), poster 37.062 B (1600×900, q=78); tổng 25,83 MB (~24,6 MiB) |
| E2E `/demo-cuon` | `node scripts/e2e-demo-cuon.mjs` (`e2e:cuon`) | **50/50 ĐẠT** — E1–E16: E15 (CPU throttle 4×: engine hội tụ tới khung 395, không lỗi trang; lượt cuối sau nâng chất lượng ảnh: 135 khung, median 55,6 ms, 0% rơi, 74 long task tối đa 70 ms, settle 671 ms; chi tiết trong detail) và E16 (rớt mạng giữa chừng → hạ cấp `article`, đủ 6 cảnh, 0 lỗi) + mobile 390×844 (tier `sm`, canvas 852×480) + 8 kích thước tràn ngang + ngân sách JS/CSS (8,10 KB / 2,90 KB gzip); chi tiết `qa-e2e-demo-cuon-results.json`, ảnh `qa-screenshots/demo-cuon-*.png`. Các kịch bản lỗi ảnh/mất mạng chặn service worker (`serviceWorkers: "block"`) để SW cache-first không đi vòng qua `route.abort()` |
| Hồi quy hành trình 5 chương | `node scripts/e2e-manual.mjs` (`test:e2e`) | **53/53 ĐẠT** (`qa-e2e-results.json`) sau khi thêm `BARE_ROUTES` |
| QA tràn ngang + axe toàn site | `node scripts/qa-overflow.mjs` (`qa`) | offenders=0, axeSeriousNodes=0, consoleErrors=0 (`qa-results.json`) |
| Typecheck / lint / build | `tsc --noEmit`, `eslint .`, `next build` | Sạch (0 lỗi, 0 cảnh báo); `out/demo-cuon.html` + `out/media/cuon/` tồn tại, 9 trang tĩnh |

### Ghi chú triển khai (khác/chi tiết so với kế hoạch)

- **Tuyến `/demo-cuon` xuất tĩnh kèm `noindex`**: không chặn production bằng `notFound()` (đã thống nhất với chủ dự án); `out/demo-cuon.html` chứa meta `noindex`, vẫn có bản đọc tĩnh 6 cảnh. Một bản sửa song song từng thêm `if (NODE_ENV === "production") notFound()` làm bản export 404 — đã bỏ.
- **Service worker của site (thêm song song trong đợt QA khác)**: `Providers` đăng ký `/sw.js` ở production, cache-first ảnh tĩnh. Các context e2e mô phỏng lỗi ảnh/mất mạng của demo dùng `serviceWorkers: "block"` để SW không phục vụ khung đã cache thay cho `route.abort()`; luồng bình thường (desktop, mobile, reduced-motion, không JS) vẫn chạy cùng SW.
- **Không tải `manifest.json` lúc chạy**: hằng số (frameCount, fps, tier, khung cảnh, seam…) nằm trong `src/data/demo-cuon.ts`; manifest chỉ dùng cho tooling/kiểm tra. Nhờ vậy không có request manifest và không có nhánh "manifest lỗi".
- **Gộp thành phần**: TopBar, Stage, Overlays, BeatRail, EndCard nằm chung trong `src/components/demo/ScrollCinema.tsx` (một tệp ~200 dòng) thay vì 5 tệp rời; engine tách riêng trong `src/components/demo/engine/` (`cinemaMath.ts`, `tiers.ts`, `lru.ts`, `frameStore.ts`, `renderer.ts`, `useCinemaEngine.ts`).
- **Nút chế độ ghi `sessionStorage["demo-cuon:mode"] = "article" | "cinema"`** (không xoá khoá); lựa chọn thủ công trong phiên thắng cả `prefers-reduced-motion` / Save-Data (người dùng chủ động bấm "Bản chiếu phim").
- **Resize khi đang chiếu phim**: vị trí cuộn tuyệt đối giữ nguyên nên tiến độ `p` đổi theo runway mới (desktop 560svh ↔ mobile 420svh); engine vẽ lại đúng khung của `p` mới, tier giữ nguyên từ lúc mount (E10 kiểm `p 0,5 → 0,633`, khung 250).
- **Tối ưu nền ambient (sau đo S2)**: bỏ `filter: blur(38px) brightness(.42) saturate(1.2)` toàn màn hình (đắt khi raster phần mềm dưới CPU throttle 4×); màu tối trộn sẵn trong canvas 64×36 (đen + alpha 0,42) và engine chỉ gọi `drawAmbient` khi khung đổi ≥ 4 khung. Kết quả: long task khi cuộn giảm từ 5–42 xuống 0, số khung/5,5 s tăng ~2×; ảnh chụp mobile (nền hiện ở dải trên/dưới) và desktop vẫn mượt, không lộ pixel.
- **Nền tối cho rãnh thanh cuộn**: `html:has(.cinema-page)` đặt nền `#0e0b0a` + `color-scheme: dark` để rãnh `scrollbar-gutter: stable` của `globals.css` không lộ dải sáng bên phải; article dùng TopBar nền đặc để chữ cuộn qua không chồng mờ.
- **Bể chứa ảnh tĩnh ở chế độ cinema**: 6 ảnh still `loading="lazy"` bị ẩn bằng CSS nhưng trình duyệt vẫn có thể tải trước vài ảnh khi chúng nằm trong viewport (đo được ~0,09 MB trên mobile); chấp nhận vì nhỏ so với ngân sách khung.
- **`?tier=hd|sm` chỉ có tác dụng khi kèm `?debug=1`**; `window.__cinemaDebug` là hàm trả bản chụp trạng thái (không phải object tĩnh) gồm `mode`, `tier`, `p`, `target`, `frame`, `store`, `gotoProgress`, `gotoBeat`, `toggleMode`.
- **Nâng chất lượng ảnh (28/12, sau phản hồi "mờ quá")**: nguồn `cuon.mp4` chỉ 852×480; ảnh `hd` được phóng to Lanczos4 + unsharp nhẹ (0,42; sigma 1,1) lên **1600×900** rồi nén WebP q=80 (18,34 MB); `sm` giữ đúng cỡ nguồn 852×480 q=72 (7,26 MB); poster 1600×900 q=78; 6 ảnh tĩnh 1280×720 q=78. `ScrollCinema` lấy kích thước canvas/poster/ảnh tĩnh từ `CINEMA_TIERS`/`CINEMA_POSTER`/`CINEMA_STILL` trong `src/data/demo-cuon.ts` (khớp manifest); e2e cập nhật kỳ vọng canvas (E9 852×480, E10 1600×900, mobile 852×480); `verify-cuon-assets` kiểm ảnh tĩnh theo `stillWidth/Height` và ngân sách 280 KB. So sánh ảnh chụp trước/sau tại p=0,5 (cùng khung 250, 1536×800): chữ trên áo, kệ inox, nhãn thiết bị rõ hơn rõ rệt; đổi lại ảnh khung tăng ~2,7×, cache bitmap `hd` ≈ 184 MB, và E15 trong headless không GPU phát sinh long task khi vẽ canvas 1600×900.
- **Chưa làm**: Lighthouse 4G, trace rAF thủ công trên máy thật có GPU để chốt S2, ma trận thiết bị thật (Safari iOS, Chrome Android, Firefox, Safari macOS) — cần thiết bị/trình duyệt ngoài môi trường này. S2 hiện chưa chốt được trong headless (xem bảng "Kết quả đo"): trước nâng chất lượng đạt 0 long task nhưng tỉ lệ rơi 3,0–8,4%; sau nâng chất lượng còn 74 long task (50–70 ms) do raster phần mềm canvas 1600×900 dù tỉ lệ rơi tương đối 0%; E15 xác nhận engine không treo, không lỗi và vẫn hội tụ tới khung cuối dưới CPU throttle 4×.

---

## PHỤ LỤC C — VÒNG 2: SỬA THEO PHÊ BÌNH THIẾT KẾ + CHUYÊN MÔN (28/12/2026)

### C.1. Đã sửa gì (theo nhóm)

**Trải nghiệm & kể chuyện**
- Timeline viết lại: `CINEMA_SEGMENTS` tuyến tính từng đoạn (bảng §2.3); title card giữ khung 0 trên runway `[0; 0,05]`; cảnh 05 chiếm 14% runway (trước 7,6%); seam phủ tối đỉnh 1,0; thẻ kết bắt đầu 0,90 (trước 0,924); mọi cảnh vào 0,10 / ra 0,86.
- Title card mở đầu (`.cinema-intro`) kèm gợi ý cuộn (bản chuột / bản cảm ứng), mờ dần `p 0,02→0,05`; gợi ý cuộn tắt hẳn ở `p 0,17`. Khi ở title card: bộ đếm `— / 06`, ray không đánh dấu cảnh nào.
- Một kết thúc duy nhất: thẻ kết giữ tiêu đề + 2 CTA + nút **`Xem lại từ đầu`** (`restart()`); outro phía dưới chỉ còn ghi chú/credits, không lặp CTA/tiêu đề.
- Mỗi cảnh có thêm dòng "Học được gì" (`note`), hiện ở cả cinema lẫn article; ảnh tĩnh có alt riêng từng cảnh.
- Bàn phím trong cinema: ←/→, Home, End (từ title card → cảnh 01; từ seam → 05/06; từ thẻ kết → về cảnh 06).
- Skip link theo ngữ cảnh: article → `#cinema-beats`, cinema → `#cinema-outro`; chỉ hiện đúng chế độ. Mục lục 6 cảnh chỉ có ở article.
- `aria-live` gộp tin báo cảnh (debounce 350 ms) để trình đọc màn hình không đọc dồn khi cuộn nhanh.

**Thị giác**
- Scrim cục bộ chuyển từ hộp chữ sang lớp phủ toàn khung `.cinema-beat[data-layout]::before` (đường alpha 0 luôn nằm trong khung hoặc ngoài màn hình → không còn thấy mép chữ nhật trên ảnh); thẻ kết là thẻ bo góc có viền + nền tối có chủ đích. Bố cục chữ: 01 trái/lg, 02 trái/md, 03 phải, 04 trái, 05 giữa/lg, 06 phải.
- Nền phim có grain nhẹ; ray: vạch mờ hơn, nhãn 11px, tooltip tên cảnh khi hover/focus, đốt HẾT chạy theo engine trên `[0,90; 1]`, `aria-current` ở cảnh kết.
- **Sửa lỗi thứ tự vẽ (phát hiện khi mở thử trình duyệt trong app ở 800×600):** `.cinema-beat-copy` được đặt `z-index: 1` để luôn vẽ TRÊN lớp scrim `::before` của `.cinema-beat`; trước đó (khi mở trang mới, cuộn thẳng tới cảnh 03) Chromium vẽ `::before` chồng lên chữ làm chữ bị phủ tối dù `opacity` tính toán = 1. Đã chụp lại 800×600 DPR 2 + 1366×768 DPR 1: chữ sáng đúng; E2E chạy lại 64/64.
- TopBar: nhãn `Việt Nên Ước Mơ · Demo tương tác`, nút pill ≥ 44px; article nền giấy (`#faf7f2`), chữ `#1c1917`, accent cam `#c2410c`, topbar sticky nền đặc, mục lục 6 cảnh; cinema accent `#fb923c`. `globals.css` không sửa.

**Hiệu năng & dữ liệu**
- Thêm tier `md` 1280×720 q=76 (12.454.190 B) cho laptop DPR 1: quanh mức 720p thực, `innerWidth × min(DPR,2) ≥ 1900 → hd`, còn lại `md`; cảm ứng / < 768 px / 3G → `sm`; reduced-motion / Save-Data / 2g → `article`.
- LRU bitmap theo tier: `hd` 16, `md` 20, `sm` 24 (trước: 32 cho mọi tier).
- Nạp lười: chưa cuộn (`eager=false`) chỉ tải cửa sổ quanh khung hiện tại + khung chìa (đo: 48 khung, 1.476.380 B ≈ 1,41 MiB); cuộn quá `p=0,005` mới eager và tải đủ 396 khung.
- `?v=2` cho mọi URL ảnh (`CINEMA_ASSET_VERSION = 2`); `public/sw.js` bump cache `viet-nen-uoc-mo-v2` để không phục vụ bản cũ.
- Engine so sánh trước khi ghi `style.*` (bớt ghi style mỗi rAF); intro mờ bằng opacity qua ref.

**Di động**
- Dải phim crop phía trên: `.cinema-scale` cao 52svh ngay dưới topbar, `transform-origin: 50% 0%` (hiệu ứng nở bay chỉ xuống dưới), poster/canvas `object-fit: cover`; scrim đặc từ đáy dải phim trở xuống; chữ nằm dưới dải phim, ray ở đáy màn hình; topbar thu gọn (nút quay lại chỉ còn mũi tên ≤ 520px, bộ đếm co min-width 0 ≤ 400px).

### C.2. Số đo vòng 2

| Hạng mục | Kết quả |
|---|---|
| Asset (`check:cuon`) | **ĐẠT** — `public/media/cuon`: 1.196 tệp, tổng 38.397.234 B ≈ 38,4 MB (36,6 MiB): `hd` 18.341.048 B (17,49 MiB), `md` 12.454.190 B (11,88 MiB), `sm` 7.255.390 B (6,92 MiB), stills 201.156 B (6 ảnh 1280×720 q=78), poster 37.062 B (1600×900 q=78), manifest; checksum khớp |
| Unit (`vitest run`) | 4 tệp, **63/63 ĐẠT** (cinemaMath 26, tiers, LRU, …) |
| Typecheck / lint / build | `tsc --noEmit` sạch, `eslint src/components/demo src/data/demo-cuon.ts` sạch, `next build` xuất tĩnh thành công (`out/demo-cuon.html`) |
| E2E `/demo-cuon` | **64/64 ĐẠT** (E1–E19 + mobile 390×844 + overflow 8 kích thước + ngân sách JS); chi tiết `qa-e2e-demo-cuon-results.json`, ảnh `qa-screenshots/demo-cuon-*.png` |
| Nạp lười (E1) | Lúc mở: `eager=false`, 48 khung, **1.476.380 B (1,41 MiB)** media đã phục vụ; sau khi cuộn qua title card: đủ 396 khung, **12.491.252 B = 11,91 MiB** (396 khung + poster; cổng ≤ 13,5 MiB) |
| JS riêng tuyến | **9,72 KiB gzip** (`1k9iw7ua37-qa.js`; cổng ≤ 12 KB) |
| CSS riêng tuyến | **4.760 B gzip / 21.562 B raw** (~4,65 KiB; ngân sách vòng 2 ≤ 5 KB) |
| E10 mobile | Dải phim top 68 (topbarBottom 66), cao 443,4 ≈ 52% của 844; canvas phủ kín dải; chữ 579–768; ray 784–836; không tràn ngang |
| E15 (tham khảo, headless CPU 4×) | 206 mẫu, median 34,7 ms, 2,93% rơi, 1 long task (56 ms), hội tụ khung 395 (`endP=1`), settle 695 ms, 0 lỗi |
| E13 axe | 0 serious/critical (cinema + article) |
| Overflow 8 kích thước | 0 tràn ngang; TopBar vừa; hai nút ≥ 44px |
| QA toàn site (`scripts/qa-overflow.mjs`) | **ĐẠT** — offenders=0, axeSeriousNodes=0, consoleErrors=0 (`qa-results.json`) |
| Hồi quy hành trình 5 chương (`scripts/e2e-manual.mjs`) | **53/53 ĐẠT** (`qa-e2e-results.json`) |
| Ảnh chụp | 22 ảnh `qa-screenshots/demo-cuon-*.png` (12 desktop + 10 mobile, gồm article/no-JS) — đã soát mắt: scrim mượt không còn mép hộp, thẻ kết bo góc rõ là thẻ, mobile dải crop sạch, chữ không đè ray |

### C.3. Điều chỉnh ngân sách / cổng (có chủ đích)

- CSS riêng tuyến: ≤ 4 KB → **≤ 5 KB gzip** (đo 4,65 KiB) vì vòng 2 thêm chế độ giấy, mục lục, skip link, tooltip ray, `prefers-contrast`, dải phim mobile.
- Long task khi cuộn trong headless không GPU: **không còn là cổng ĐẠT** (chỉ ghi nhận tham khảo ở E4/E15); cổng E15 là hội tụ tới khung 395 + 0 lỗi trang. S2 vẫn **chưa chốt**, cần trace trên máy thật có GPU.
- Byte media E1: cổng mới ≤ 96 khung / < 5 MiB lúc mở và ≤ 13,5 MiB cho `md` khi cuộn hết; đo ở phía server (độ dài file thật) vì `request.sizes().responseBodySize` của Playwright trả giá trị âm/không ổn định với ảnh đã decode từ cache HTTP.

### C.4. Chưa làm được / còn lại

- Nguồn `cuon.mp4` vẫn 852×480; `hd`/`md` chỉ là phóng to Lanczos4 + unsharp nhẹ, không thêm chi tiết thật.
- Chưa đo Lighthouse 4G hay thiết bị thật (Safari iOS, Chrome Android, Firefox, Safari macOS); S2 chỉ có số headless tham khảo.
- `public/sw.js`, `Providers`, `globals.css` thuộc luồng công việc khác: vòng này chỉ bump tên cache SW lên `viet-nen-uoc-mo-v2` và thêm `?v=2` cho URL ảnh; không sửa `globals.css`.
- Workspace không có git nên không có diff/commit; thay đổi nằm trực tiếp trên đĩa.

### C.5. Tệp đã sửa (vòng 2)

- `src/data/demo-cuon.ts`
- `src/components/demo/engine/`: `cinemaMath.ts`, `cinemaMath.test.ts`, `tiers.ts`, `tiers.test.ts`, `types.ts`, `frameStore.ts`, `useCinemaEngine.ts`
- `src/components/demo/ScrollCinema.tsx`, `src/components/demo/cinema.css`
- `public/sw.js`, `public/media/cuon/**` (sinh lại gồm tier `md`), `public/media/cuon/manifest.json`
- `scripts/build-cuon-frames.py`, `scripts/e2e-demo-cuon.mjs`
- `KE-HOACH-DEMO-CUON.md`

### C.6. Lệnh tái lập

```bash
node scripts/verify-cuon-assets.mjs
node node_modules/vitest/vitest.mjs run
node node_modules/typescript/bin/tsc --noEmit
node node_modules/next/dist/bin/next build
node scripts/e2e-demo-cuon.mjs
```

---

## PHỤ LỤC D — VÒNG 3 (28/12/2026: thay nguồn phim, cắt 8–17 s)

### D.1. Yêu cầu & nguồn mới

- Yêu cầu: đổi nguồn `/demo-cuon` sang clip `YTSave.to_YouTube_Media_DPDZ3npicDw_Restaurant-Massimo-FPV-Restaurant-Flythrough_001_2160p.mp4`, **cắt đoạn từ giây 8 tới giây 17**.
- Nguồn: 3840×2160, **24,000 fps**, 1583 khung, 65,96 s. Cắt `[8 s, 17 s)` = khung gốc **192…407** = **216 khung thật** (9,000 s), không nội suy, không lấy lại mẫu (giữ đúng 24 fps). Đã kiểm tra seek `CAP_PROP_POS_FRAMES` cho kết quả trùng khớp tuyệt đối với đọc tuần tự.
- `scripts/build-cuon-frames.py`:
  - thêm `--start`/`--end` (mặc định 8 / 17), `--src` mặc định là file 4K trên; ghi `clipStart`, `clipEnd`, `sourceFrameStart` vào `manifest.json`;
  - vì nguồn là 4K thật, mọi tier đều là **thu nhỏ** (`INTER_AREA`) + unsharp nhẹ (`hd` q=80 1600×900, `md` q=76 1280×720, `sm` q=72 852×480), poster 1600×900 q=78;
  - 6 ảnh tĩnh (1280×720 q=78) lấy tại khung **12, 80, 128, 144, 176, 200** — mỗi ảnh là khung đại diện đúng cảnh của nó;
  - ngân sách byte giữ nguyên cho tier (hd 19 MB, md 12,5 MB, sm 8,2 MB); ngân sách ảnh tĩnh nâng 280 KB → **420 KB** cho 6 ảnh (thực tế 293 KB).
- `CINEMA_ASSET_VERSION` 2 → **3** (`?v=3` cho mọi URL ảnh), `public/sw.js` đổi tên cache `viet-nen-uoc-mo-v2` → **`viet-nen-uoc-mo-v3`** (SW tự xoá cache cũ khi activate).

### D.2. Dung lượng asset sinh lại (`public/media/cuon`, 216 khung/tier)

| Thành phần | Byte | Ghi chú |
|---|---:|---|
| poster.webp | 60.230 | 1600×900 q=78, khung 0 |
| hd 216 khung | **14.628.006** (13,95 MiB) | TB 66,1 KiB/khung (min 43,7 · max 98,1) — ngân sách 19 MB |
| md 216 khung | **9.798.290** (9,34 MiB) | TB 44,3 KiB/khung (min 29,3 · max 66,1) — ngân sách 12,5 MB |
| sm 216 khung | **5.024.680** (4,79 MiB) | TB 22,7 KiB/khung (min 15,8 · max 32,8) — ngân sách 8,2 MB |
| 6 ảnh tĩnh | **300.388** (293,3 KiB) | 46–69 KB/ảnh — ngân sách 420 KB |
| Tổng thư mục (3 tier + poster + still + manifest) | 28,43 MB | |

Vì clip ngắn hơn (9 s thay vì 16,54 s) và nén tốt hơn, các tier nhẹ hơn hẳn bản cũ dù hình sắc nét hơn nhiều (nguồn 4K thật thay vì 852×480 phóng to).

### D.3. Mạch hình ↔ mạch chữ (giữ nguyên tiêu đề/nội dung, chỉ đổi thứ tự kicker 03–05)

Clip 8–17 s đi liền một mạch: quầy bar → bếp nóng dọc dãy bếp → đầu bếp thái/bày ở quầy pass → chuyển sang góc sơ chế/khay dưới quầy → cánh tủ inox dán giấy ghi chú, đầu bếp tạp dề xanh trước cửa sổ sáng. Để chữ khớp hình mà **không viết lại tiêu đề/thân/nốt "Học được gì"**, thứ tự kicker được xếp lại thành: 01 Quầy pass · 02 Khu bếp nóng · **03 Bàn sơ chế** · **04 Ra đĩa** · **05 Tủ lạnh & nguyên liệu** · 06 Bước ra ánh sáng.

| Cảnh | p | Khung | Thời điểm trong clip | Hình ảnh thực tế | Ảnh tĩnh |
|---|---|---|---|---|---|
| 01 Quầy pass | 0,05–0,17 | 0–30 | 8,00–9,25 s | Quầy bar: ly treo, tủ kính ánh xanh, màn hình POS, rèm nhựa dẫn vào bếp mở | f-000 (khung 12) |
| 02 Khu bếp nóng | 0,17–0,31 | 30–104 | 9,25–12,33 s | Lướt dọc dãy bếp ga/inox, đầu bếp áo trắng đứng canh chảo, quầy pass và kệ ly bên phải | f-001 (khung 80) |
| 03 Bàn sơ chế | 0,31–0,45 | 104–136 | 12,33–13,67 s | Đầu bếp áo trắng/tạp dề đen cúi làm bên thớt gỗ ở quầy pass, bên trái là dãy bếp | f-002 (khung 128) |
| 04 Ra đĩa | 0,45–0,59 | 136–162 | 13,67–14,75 s | Đầu bếp bày món tại quầy pass dưới đèn thả màu đồng, thố inox và khay nguyên liệu | f-003 (khung 144) |
| 05 Tủ lạnh & nguyên liệu | 0,59–0,73 | 162–186 | 14,75–15,75 s | Tủ inox dán giấy ghi chú, khay thịt sống/hộp nguyên liệu tiền cảnh, đầu bếp tạp dề xanh ở bàn sau trước cửa sổ sáng | f-004 (khung 176) |
| *seam* | 0,73–0,76 | 186–192 | 15,75–16,00 s | Nhịp tối hoàn toàn (đỉnh 1,0) — giữ như một nhịp chuyển tối, dù clip mới liền mạch | — |
| 06 Bước ra ánh sáng | 0,76–0,90 | 192–204 | 16,00–16,50 s | Cánh tủ inox dán giấy ghi chú tiền cảnh; đầu bếp tạp dề xanh với lên kệ, hàng cửa sổ sáng phía sau | f-005 (khung 200) |
| Thẻ kết | 0,90–1 | 204–215 | 16,50–16,96 s | Ảnh nền giữ khung cuối dần | — |

- Các con số trong `src/data/demo-cuon.ts`, `cinemaMath.test.ts`, `scripts/e2e-demo-cuon.mjs`, `scripts/verify-cuon-assets.mjs` (216 khung, khung cuối 215, mốc cảnh 30/104/136/162/186/192/204, seam 186→192) đã cập nhật đồng bộ.
- Chữ đổi theo nguồn: `CINEMA_INTRO.lede` → "9 giây lướt xuyên một nhà bếp thật…", `page.tsx` description → "lướt xuyên… từ quầy bar, dãy bếp nóng tới cánh tủ dán giấy ghi chú", `CINEMA_OUTRO.note` tự sinh "216 khung hình từ một clip 9.0 giây". Alt 6 ảnh tĩnh viết lại theo đúng khung ảnh mới.

### D.4. Kiểm thử lại (vòng 3, trên bản build cuối)

| Hạng mục | Kết quả |
|---|---|
| `tsc --noEmit` / `eslint` (demo, data, app) | sạch, 0 lỗi |
| `vitest run` | **63/63 ĐẠT** (4 tệp) |
| `verify-cuon-assets.mjs` | **ĐẠT** (frameCount 216, manifest khớp file, ngân sách đạt) |
| `next build` (static export) | OK |
| `e2e-demo-cuon.mjs` | **64/64 ĐẠT** |
| E1 nạp lười lúc mở | 33 khung, 1.527.350 B ≈ 1,46 MiB |
| E1 đủ 216 khung `md` + poster + still | 9,40 MiB (9.858.520 B), 217 tệp — dưới cổng 13,5 MiB |
| E1 nhãn ray | 01 Quầy pass · 02 Khu bếp nóng · 03 Bàn sơ chế · 04 Ra đĩa · 05 Tủ lạnh & nguyên liệu · 06 Bước ra ánh sáng · HẾT |
| E3 cuộn ngược p=0,24 | khung 67 (±1) đúng |
| E9 tier `sm` 852×480 | đủ 216 khung, LRU 24, 0 lỗi |
| E11a ~5% khung lỗi | vẫn cinema, khung 20 vẽ đúng, 11 khung hỏng / 216 |
| E15 CPU 4× (tham khảo, headless) | hội tụ khung 215, `endP=1`, 0 lỗi trang |
| E10 / MOBILE 390×844 | tier `md` khi resize / `sm` trên mobile, canvas 852×480, khung đúng ±1 ở mọi mốc p, không tràn ngang, chữ không đè ray |
| Ảnh chụp | `qa-screenshots/demo-cuon-*.png` sinh lại theo clip mới |

### D.5. Chưa làm / lưu ý

- `cuon.mp4` cũ vẫn còn trên đĩa nhưng **không còn được dùng**; có thể xoá thủ công nếu muốn gọn.
- Chưa đo lại Lighthouse 4G hay thiết bị thật cho nguồn mới; số E15 vẫn chỉ là headless tham khảo. Thumbnail/clip gốc thuộc YouTube — giấy phép nguồn vẫn chưa chốt nên trang tiếp tục `noindex`.
- Ảnh tier `hd`/`md`/`sm` là thu nhỏ từ 4K nên sắc nét hơn nhiều so với bản phóng to cũ; nếu cần nhẹ thêm, hạ `q` trong `TIERS` của script sinh ảnh rồi chạy lại toàn bộ kiểm thử.

### D.6. Tệp đã sửa (vòng 3)

- `scripts/build-cuon-frames.py`
- `public/media/cuon/**` (sinh lại: `hd|md|sm/f-000…215.webp`, `still/f-000…005.webp`, `poster.webp`, `manifest.json`)
- `src/data/demo-cuon.ts`
- `src/components/demo/engine/cinemaMath.test.ts`, `src/components/demo/engine/frameStore.ts` (chỉ chú thích)
- `src/app/demo-cuon/page.tsx` (meta description)
- `public/sw.js` (tên cache `viet-nen-uoc-mo-v3`)
- `scripts/verify-cuon-assets.mjs`, `scripts/e2e-demo-cuon.mjs`
- `KE-HOACH-DEMO-CUON.md`

---

## PHỤ LỤC E — VÒNG 4 (28/12/2026: sửa "đen thui" sau khi đổi nguồn)

### E.1. Hiện tượng & nguyên nhân

- Mở thẻ kết (HẾT) sau khi đổi clip 4K: gần như chỉ thấy trần + đèn, toàn bộ quầy bếp/đầu bếp/cửa sổ chìm trong bóng tối; các cảnh giữa cũng tối hơn mức cần thiết.
- Nguyên nhân: các lớp phủ tối được căn cho clip cũ 852×480 (hình mờ, xỉn):
  1. `.cinema-scrim` (toàn khung) có gradient đáy `0,94 → 0,72 @22% → 0 @54%` + vignette `0,38` → phủ tối gần nửa dưới khung phim.
  2. `.cinema-beat::before` (scrim cục bộ) bán kính 52%×62% tâm 30%/72% đỉnh 0,88 → vẫn phủ ~0,5 độ đậm lên **giữa** khung, che chủ thể.
  3. Thẻ kết: thẻ đặc 0,74 + blur 6px nằm đúng vùng nửa dưới khung; khung cuối (204–215) có chủ thể (đầu bếp, quầy, cửa sổ sáng) ở nửa dưới nên bị thẻ che, phần lộ ra phía trên chỉ là trần.

### E.2. Đã sửa

- `src/components/demo/cinema.css`:
  - `.cinema-scrim`: gradient đáy còn `0,58 → 0,30 @10% → 0 @28%`, vignette 0,18, gradient trên giữ nguyên cho topbar.
  - `.cinema-beat::before`: thu còn `46%×50%` tâm `24%/80%` (đối xứng `76%/80%` cho layout phải, `52%×52%` cho giữa), đỉnh 0,84 → 0,62@44% → 0,24@72% → 0@88% — ôm sát khối chữ, nhường phần trên và nửa đối diện của khung.
  - Bù tương phản bằng bóng chữ: tiêu đề `0 1px 3px / 0 2px 26px`; kicker/thân/ghi chú trong cinema `0 1px 2px / 0 1px 14px`.
  - Thẻ kết: nền thẻ 0,74 → 0,68, blur 6px → 4px.
- `src/components/demo/engine/useCinemaEngine.ts`: từ p > 0,90 (thẻ kết), trên màn ≥ 768px, khung phim được **nâng lên** nhẹ (smoothstep tới 8,5% chiều cao stage) kèm zoom bù `s × (1 + 2·lift)` để không hở mép — chủ thể nửa dưới (đầu bếp, quầy, cửa sổ) lộ ra phía trên thẻ kết. Di động (< 768px) không nâng (dải phim nằm sát topbar).
- Không đổi dữ liệu, khung, chữ hay asset (vẫn 216 khung, `?v=3`).

### E.3. Kiểm chứng

- Ảnh chụp trình duyệt trong app (910×670): cảnh 01, 02, 03, 04, 06 và thẻ kết — khung phim sáng rõ, chữ vẫn đọc tốt; thẻ kết thấy đầu bếp với kệ, cửa sổ và quầy bếp.
- `tsc --noEmit`, `eslint`: sạch; `vitest`: 63/63; `verify-cuon-assets.mjs`: ĐẠT; `e2e-demo-cuon.mjs`: **64/64 ĐẠT** (đã chạy lại sau khi sửa; xem `qa-e2e-demo-cuon-results.json` + ảnh chụp `qa-screenshots/demo-cuon-*.png`).
- CSS gzip riêng tuyến `/demo-cuon` sau sửa: **21.934 B raw / 4.818 B gzip** (≈ 4,70 KiB, trong ngân sách ≤ 5 KB).
- Ảnh chụp E2E mới: `qa-screenshots/demo-cuon-desktop-p1000.png` (thẻ kết: cửa sổ, quầy, đầu bếp sáng rõ sau thẻ) và `demo-cuon-mobile-p1000.png` (dải phim phía trên vẫn sáng, chữ trên nền tối).

### E.4. Tệp đã sửa (vòng 4)

- `src/components/demo/cinema.css`
- `src/components/demo/engine/useCinemaEngine.ts`
- `KE-HOACH-DEMO-CUON.md`

---

## PHỤ LỤC F — Vòng 5 (28/12/2026: thêm khung hình + rạp phim toàn màn hình, bỏ hết chữ phủ)

### F.1. Yêu cầu

- **“Thêm frame”**: tăng mật độ khung để cú cuộn mượt hơn (thêm khung giữa các khung gốc).
- **“Chỉ cần cái cuộn đó toàn màn hình, thơ viết đồ lùm la chi z bỏ hết đi”**: rạp phim chỉ còn khung phim cuộn phủ kín màn hình; bỏ toàn bộ chữ truyện phủ lên phim.

### F.2. Đã làm

- **Nội suy 2× (216 khung thật → 431 khung, 48 fps hiệu dụng)**:
  - `scripts/build-cuon-frames.py`: giữa mỗi cặp khung thật (24 fps) sinh 1 khung trung gian bằng optical flow Farneback hai chiều (tính ở 960×540) + warp đối xứng + trộn 50/50, tất định; khung thật ở chỉ số chẵn (0, 2, …, 430), khung nội suy ở chỉ số lẻ. Ảnh tĩnh 6 cảnh vẫn lấy từ khung thật, ghi `frame` theo timeline mới (24, 160, 256, 288, 352, 400). Manifest thêm `sourceFps`, `interpolation`, `interpolatedFrames`.
  - Kích thước thực tế: `hd` 431 khung 1600×900 = **26,36 MB** (ngân sách 38 MB); `md` 1280×720 = **17,57 MB** (ngân sách 25 MB); `sm` 852×480 = **8,92 MB** (ngân sách 13 MB); still 293,3 KB; poster 58,8 KB; tổng tĩnh 3 tier + poster + still **53,20 MB**.
  - `src/data/demo-cuon.ts`: `CINEMA_SOURCE` fps 48, frameCount 431, nhịp mới mọi mốc ×2 (giữ khung 0 [0–0,05] · 01 0–60 · 02 60–208 · 03 208–272 · 04 272–324 · 05 324–372 · seam 372–384 · 06 384–408 · cuối 408–430); `CINEMA_END_FROM_FRAME = 408`; `CINEMA_ASSET_VERSION = 4`; `CINEMA_TUNING.keyStep = 24`, `windowBack = 16`, `windowForward = 32`; `CINEMA_TIERS.bytes` cập nhật theo manifest.
  - `public/sw.js`: tên cache `viet-nen-uoc-mo-v4`.
- **Rạp phim toàn màn hình, không chữ**:
  - `src/components/demo/ScrollCinema.tsx`: ở chế độ cinema **không render** intro, mục lục, 6 cảnh chữ + ảnh tĩnh, thẻ kết/CTA/nút xem lại, outro, nhãn topbar, bộ đếm, skip link. Chỉ còn topbar 2 nút (Về trang chủ, Bản đọc), gợi ý cuộn lúc mới vào và thanh tua 7 đốt mảnh (có `aria-label`, không nhãn chữ hiển thị).
  - `src/components/demo/cinema.css`: bỏ dải phim 52svh + nền tối nửa dưới trên di động; `.cinema-poster` / `.cinema-canvas` phủ kín stage (`position:absolute; inset:0; width/height:100%; object-fit:cover`), stage sticky 100svh trải hết bề ngang nội dung; `scrollbar-gutter:auto` riêng cho `html:has(.cinema-page[data-mode="cinema"])` để trên thanh cuộn nổi/ẩn (điện thoại, headless) phim chạm mép phải; scrim chỉ còn hai dải mỏng trên/dưới cho nút và thanh tua. Bản đọc (article) giữ nguyên CSS/chữ/ảnh tĩnh/CTA/outro.
  - `src/components/demo/engine/useCinemaEngine.ts`: bỏ điều khiển intro/copy/seam/thẻ kết và hiệu ứng nâng khung cuối; chỉ còn gợi ý cuộn, zoom nhẹ 1,03 → 1,00, thanh tua, trạng thái cảnh/cuối phim, bàn phím, chuyển chế độ.
- **Kiểm thử/kiểm chứng**: `scripts/e2e-demo-cuon.mjs` viết lại theo hành vi mới (431 khung, không chữ trong cinema nhưng đủ chữ ở article/no-JS, hình phủ kín viewport trên desktop + mobile, ngân sách `md` ≤ 26 MiB) và `src/components/demo/engine/cinemaMath.test.ts` cập nhật mốc khung; `scripts/verify-cuon-assets.mjs` kiểm 431 khung.

### F.3. Kết quả kiểm chứng (số hiện hành)

| Hạng mục | Kết quả |
|---|---|
| `tsc --noEmit` / `eslint` (demo, data, app) | sạch, 0 lỗi |
| `vitest run` | **63/63 ĐẠT** (4 tệp) |
| `verify-cuon-assets.mjs` | **ĐẠT** (431 khung/tier, sha256 khớp, ngân sách đạt) |
| `next build` (static export, `PAGES_BASE_PATH` trống) | OK |
| `e2e-demo-cuon.mjs` | **63/63 ĐẠT** |
| E1 nạp lười lúc mở | 49 khung, 2.134.916 B ≈ 2,04 MiB (chưa eager) |
| E1 eager + đủ `md` 431 khung + poster | **17,63 MiB** (18.486.826 B), 432 tệp — dưới ngân sách 26 MiB |
| E2 các mốc p | khung đúng ±1 theo nhịp mới (0, 60, 208, 272, 324, 372, 384, 408, 430), thanh tua + gợi ý đúng, 0 nút chữ phủ |
| E10 / MOBILE 390×844 | tier `md` khi resize / `sm` trên mobile; canvas & `.cinema-scale` phủ kín 390×844 (`object-fit: cover`), 0 chữ phủ, thanh tua trong màn |
| E11a ~5% khung lỗi (idx % 40 == 7) | vẫn cinema, khung 20 vẽ đúng, 11 khung hỏng / 431 |
| E15 CPU 4× (tham khảo, headless) | hội tụ khung 430, `endP=1`, 0 lỗi trang |
| E19 thanh tua | đốt cuối tới p > 0,97, `aria-current` đúng; không tồn tại nút Xem lại/thẻ kết trong cinema |
| axe-core (cinema + article) | 0 vi phạm serious/critical |
| JS riêng route `/demo-cuon` | 9,01 KB gzip (≤ 12 KB) |
| CSS riêng route `/demo-cuon` | 12.038 B raw / 3.191 B gzip |
| Ảnh chụp | `qa-screenshots/demo-cuon-*.png` sinh lại (desktop + mobile, 10 mốc mỗi bên) — đã xem p000/p0520/p1000 cả hai cỡ: phim phủ kín, không còn chữ truyện/thẻ kết, chỉ còn 2 nút + gợi ý + thanh tua |

### F.4. Tệp đã sửa (vòng 5)

- `scripts/build-cuon-frames.py`
- `public/media/cuon/**` (sinh lại: `hd|md|sm/f-000…430.webp`, `still/f-000…005.webp`, `poster.webp`, `manifest.json`)
- `src/data/demo-cuon.ts`
- `src/components/demo/ScrollCinema.tsx`
- `src/components/demo/cinema.css`
- `src/components/demo/engine/useCinemaEngine.ts`
- `src/components/demo/engine/cinemaMath.test.ts`
- `public/sw.js` (tên cache `viet-nen-uoc-mo-v4`)
- `scripts/verify-cuon-assets.mjs`, `scripts/e2e-demo-cuon.mjs`
- `KE-HOACH-DEMO-CUON.md`

### F.5. Lưu ý / chưa làm

- Chưa đo lại Lighthouse/thiết bị thật; E15 vẫn là số headless tham khảo. Chi phí dữ liệu tier `md` tăng từ ~9,4 MiB lên ~17,6 MiB do gấp đôi số khung (đánh đổi đã chấp nhận để cuộn mượt hơn); tier `sm` ~8,9 MB cho di động.
- Khung nội suy có thể hơi nhoe (ghosting) ở đoạn máy quay lia nhanh — chấp nhận được ở tốc độ cuộn thực tế; nếu cần nét tối đa có thể giảm `INTERPOLATION` về 1 trong script sinh ảnh.
- Trong cinema không còn lối đọc chữ/CTA trực tiếp; người dùng chuyển sang “Bản đọc” hoặc No-JS/reduced-motion để thấy đầy đủ nội dung (article giữ nguyên).

---

## PHỤ LỤC G — Vòng 6 (28/12/2026: review nghiêm vì cảm giác “khựng khựng” khi cuộn)

### G.1. Nguyên nhân (review đối kháng + đo trực tiếp)

- **Hay thiếu đúng khung của vsync hiện tại rồi giữ khung cũ, sau đó nhảy một cụm** — đúng bản chất “khựng”. `frameStore.resolve()` cũ: khi bitmap đúng khung chưa có trong LRU (20 khung md) thì trả **bitmap gần nhất** trước cả ảnh HTML đúng khung đã tải, khiến hình đi lệch ±vài khung rồi nhảy lại. Đo cuộn liên tục 6 giây (headless): chỉ **34,7%** số mẫu vẽ đúng khung của tiến độ hiện tại.
- Tải/decode chạy theo khung đang hiển thị (đang trễ sau damping) chứ không chạy theo đích cuộn; eager lại tải khung “chìa” khắp phim trước khung ngay trước mắt; ảnh chỉ `decoding="async"` mà không `decode()`; bitmap tạo hỏng là đánh dấu khung hỏng vĩnh viễn.
- Stack composite toàn màn hình đắt: grain `mix-blend-mode: overlay`, canvas ambient bị poster/canvas opaque che kín mà vẫn vẽ + composite, poster nằm dưới canvas mãi, và zoom `scale()` ghi transform mỗi nhịp rAF.
- Damping `tau=0,085` gây trễ tích lũy theo tốc độ cuộn; nhịp rAF đầu tiên sau khi dừng có `dt=0` làm mất một nhịp.
- E2E cũ chỉ kiểm mốc cuối đã hội tụ (`waitSettled`) nên không thấy chuỗi khung khựng ở giữa đường.

### G.2. Đã sửa

- `src/components/demo/engine/frameStore.ts`: ưu tiên ảnh HTML **đúng khung** hơn bitmap gần nhất; theo dõi chiều cuộn; eager tải khung gần focus theo chiều cuộn trước (khung chìa sau); cửa sổ lazy lệch theo chiều cuộn; gọi `img.decode()` cho khung gần focus khi tải xong; bitmap hỏng không còn giết khung (giữ `<img>` vẽ được, không thử lại vô hạn); `nearestLoaded` ưu tiên phía trước theo chiều cuộn; `dispose()` giải phóng cả mảng ảnh.
- `src/components/demo/engine/useCinemaEngine.ts`: focus tải/decode theo **target** (đích cuộn phía trước); bỏ zoom per-frame và ambient; `renderer.draw()` trả `false` khi chưa vẽ được để không đánh dấu “đã vẽ” giả; nhịp đầu tiên dùng `dt=1/60`.
- `src/components/demo/engine/renderer.ts`: bỏ hẳn canvas ambient, `draw()` trả kết quả thành công/thất bại.
- `src/components/demo/ScrollCinema.tsx` + `cinema.css`: bỏ lớp ambient và grain; bỏ `will-change`/transform của `.cinema-scale`; poster `visibility:hidden` sau khi canvas sẵn sàng (`:has`).
- `src/data/demo-cuon.ts`: `tau 0,085 → 0,035`, `tauJump 0,12 → 0,09`, bỏ `scaleFrom` (không còn dùng).
- `scripts/e2e-demo-cuon.mjs`: E15 ghi chuỗi khung thực vẽ khi cuộn liên tục dưới CPU throttle 4× và yêu cầu **không lùi khung**.

### G.3. Kết quả kiểm chứng (số hiện hành)

| Hạng mục | Trước sửa | Sau sửa |
|---|---|---|
| Đo cuộn liên tục 6 s (headless, đã tải đủ khung): vẽ đúng khung của tiến độ hiện tại | 34,7% | **100%** |
| Mẫu rAF trong 6 s / gap > 25 ms / gap lớn nhất | 366 / 61 / 48,6 ms | **687 / 2 / 27,8 ms** |
| Bước khung lùi / đảo chiều / nhảy tối đa | 1 / 2 / 6 khung | **0 / 0 / 3 khung** |
| Kịch bản lạnh (cuộn ngay khi chưa tải đủ, loopback) | — | đúng khung 100%, 0 lùi |

- `tsc --noEmit`: sạch; `eslint`: 0 lỗi (2 warning cũ trong script e2e); `vitest`: **63/63 ĐẠT**; `verify-cuon-assets.mjs`: **ĐẠT**; `next build`: OK; `e2e-demo-cuon.mjs`: **63/63 ĐẠT**.
- E15 mới: `uniqueFrames=93`, `backwardSteps=0`, hội tụ khung 430 (median rAF 27,7 ms là số headless + CPU throttle 4×, chỉ tham khảo).
- JS riêng route `/demo-cuon`: **8,93 KB gzip**; ngân sách media md đủ 431 khung: 17,63 MiB (không đổi — không sinh lại asset).
- Đã xem lại ảnh chụp desktop/mobile sau sửa: phim vẫn phủ kín toàn màn hình, không còn grain/ambient.

### G.4. Lưu ý / đánh đổi

- Bỏ zoom nhẹ 1,03→1,00, grain và ambient để đổi lấy nhịp cuộn mượt; đây là chủ đích của vòng này.
- Độ dốc khung/giây vẫn khác nhau giữa các cảnh theo thiết kế timing cũ (cảnh 02 nhanh hơn hẳn) — đã giảm trễ damping nhưng **chưa** làm mượt đạo hàm tại ranh giới cảnh (PCHIP) hay kéo dài runway. Nếu trên máy thật vẫn còn cảm giác “thắt” đúng tại ranh giới cảnh, bước tiếp theo là một trong hai việc đó.
- Khung nội suy (chỉ số lẻ) mềm hơn khung thật (~45% độ nét Laplacian) nhưng đã đối chiếu trực tiếp với các biến thể warp một phía/chọn-theo-occlusion: hai biến thể kia rách hình ở mép vật thể, nên giữ cách trộn đối xứng hiện tại. Chưa đo trên thiết bị thật/GPU thật; số rAF trên đây là headless software rendering.
- File đo tạm dùng cho vòng này (`qa-profile-cuon.mjs`) đã xóa sau khi đo; số liệu đo được ghi ở bảng G.3.

---

## PHỤ LỤC H — Vòng 7 (28/12/2026: nghiên cứu sâu cadence — “đã tối ưu hoàn toàn chưa”)

### H.1. Kết luận review vòng 2 (đối kháng)

Chưa tối ưu hoàn toàn ở vòng 6: vòng đó sửa *đúng khung & độ trễ* (phù hợp trackpad) chứ chưa sửa *nhịp điệu khung* (phù hợp bánh xe chuột). Ba nguyên nhân còn lại, xếp theo mức độ:

1. **Nấc bánh xe × damping mũ**: một nấc ~100px là một bước vị trí; bộ lọc mũ trả lời bằng “vọt–rê–dừng” rồi lặp lại mỗi nấc (đo được chuỗi tăng khung kiểu [11,7,4,3,1,1…] ở cảnh 02). Việc giảm `tau` ở vòng 6 làm bánh xe tệ hơn dù trackpad nhanh nhạy hơn.
2. **Độ dốc khung/p lệch 6,2 lần** giữa các đoạn (cảnh 02: 3,5px/khung; cảnh 06: 21,5px/khung; cộng vùng giữ khung đầu ~184px chết) — cùng tốc độ tay, phim lúc hóa “vọt” lúc thành slideshow, giật ngay tại ranh giới cảnh.
3. **Lượng tử khung nguyên**: dưới ~60 khung/giây hiển thị bắt buộc là giữ–nhảy–giữ; 48fps trên màn 60Hz thêm nhịp 1,1,1,2 vsync. Kèm nhịp nét xen kẽ khung thật/khung nội suy mềm hơn (~45% Laplacian) ở tầng asset.

### H.2. Đã sửa

- **Lò xo tới hạn có feedforward vận tốc** thay damping mũ (`cinemaMath.springStep`, ω=16 thường / ω=10 khi nhảy cảnh): vận tốc liên tục qua các nấc bánh xe, bám đích đang trượt với trễ ~0 ở tốc độ không đổi; `dt` đầu nhịp đo từ thời điểm `kick()` thật (bỏ giả định 1/60); hình học runway được cache, chỉ đo lại khi resize.
- **Phân bổ lại tiến độ theo số khung^0,724** (`demo-cuon.ts`): độ dốc lệch tối đa ~2 lần thay vì 6,2 lần; bỏ vùng giữ khung đầu (cuộn là hình chuyển ngay); runway dài hơn (desktop 560→680svh, mobile 420→500svh) giảm khung/giây cần thiết theo tay. Khung tại biên cảnh giữ nguyên (0/60/208/272/324/372/384/408/430).
- **Hòa khung phân số khi cuộn chậm** (`progressToFrameFloat` + `renderer.draw(source, alpha)`): chỉ khi tốc độ hiển thị trong (2, 55) khung/giây và cả hai khung kề đều có sẵn đúng khung — biến lượng tử khung thành chuyển động liên tục ở tốc độ thấp; cuộn nhanh vẫn vẽ một khung cho nét.
- **Lookahead theo vận tốc + thứ tự tải theo đoạn demand→focus** (`frameStore`): focus dự đoán ở đích sau ~0,35s theo vận tốc đích đã làm mượt; eager tải đoạn khung chắc chắn sắp hiện trước, rồi mới tới lookahead. Theo dõi `demand` từ `resolve()`.
- Cập nhật test/E2E theo ánh xạ mới (`cinemaMath.test.ts` thêm test `springStep`/`progressToFrameFloat`, tổng 65 test; `e2e-demo-cuon.mjs` mốc đoạn + kỳ vọng bàn phím/gợi ý cuộn mới).

### H.3. Kết quả kiểm chứng (số hiện hành)

| Hạng mục | Vòng 6 (trước) | Vòng 7 (sau) |
|---|---|---|
| Mô phỏng bánh xe 100px/130ms (headless, đã tải đủ): đúng khung của tiến độ hiện tại | 97,9% | **99%** |
| Trễ trung bình so với đích cuộn | 1,4 khung (cảnh 02: 4,8) | **0,5 khung** (mọi cảnh 0,1–2,6) |
| Nhảy ≥3 khung trong một nhịp / lùi khung | 18 / 0 | **1 / 0** |

- `tsc --noEmit`: sạch; `eslint`: 0 lỗi (2 warning cũ trong script e2e); `vitest`: **65/65 ĐẠT**; `verify-cuon-assets.mjs`: ĐẠT; `next build`: OK; `e2e-demo-cuon.mjs`: **63/63 ĐẠT** (E15 chuỗi khung đơn điệu, `backwardSteps=0`, `uniqueFrames=106`).
- JS riêng route `/demo-cuon`: 9,65 KB gzip; media md giữ nguyên 17,63 MiB (không sinh lại asset). Ảnh chụp desktop/mobile xem lại: phủ kín toàn màn hình như cũ.
- File đo tạm vòng này (`qa-profile-wheel.mjs`) đã xóa; số liệu ở bảng H.3 đo trong headless (rAF ảo ~144Hz, bánh xe được Chrome làm mượt sẵn) nên chỉ so sánh tương đối trước/sau, không đại diện tuyệt đối cho máy thật 60Hz.

### H.4. Còn lại (chưa “hoàn toàn”)

- **Nhịp nét xen kẽ của asset**: khung lẻ nội suy mềm/ghost hơn khung chẵn (~45% độ nét Laplacian) — đây là giới hạn của phương pháp nội suy hai chiều đã chọn; đã thử warp-một-phía/chọn-theo-occlusion ở vòng 6 và bị rách hình nên giữ nguyên. Muốn hết hẳn phải sinh lại khung bằng mô hình nội suy tốt hơn (ví dụ RIFE) — ngoài phạm vi “không thêm dep/ffmpeg” hiện tại.
- **Cuộn rất nhanh / mạng lạnh**: vẫn phải bỏ qua khung (bản chất scrub), chỉ khác là bỏ qua đều và có khung đúng để vẽ nhờ lookahead; mạng chậm kéo dài vẫn thấy giữ hình ở đoạn tải chưa tới.
- **Backing store cố định theo tier** rồi CSS cover-scale: trên iGPU yếu yếu tố này vẫn ăn ngân sách vsync; khớp backing theo stage×DPR + tự crop trong renderer là bước tối ưu tiếp theo nếu máy thật còn khựng khi đã ấm bộ nhớ đệm.
- Chưa đo trên thiết bị/GPU thật hay màn 60Hz thật — cảm giác còn lại (nếu có) nhiều khả năng nằm ở hai mục trên.

---

## PHỤ LỤC J — Vòng 9 (29/12/2026: giật khi dừng — đo trực tiếp trên tab người dùng)

### J.1. Chẩn đoán

Người dùng báo “mỗi lần dừng lại nó giật giật” tại `http://localhost:3100/demo-cuon?debug=1` (static server phục vụ `out/`). Đo quỹ đạo dừng (cuộn đều rồi dừng đột ngột, ghi `p/target/frame` theo từng nhịp) cho thấy: lò xo vọt quá đích rồi quay lui từng khung trong ~300ms — đúng cảm giác giật khi dừng. Hai thành phần:

1. **Feedforward_gain = 1 khi thiết kế ban đầu**: cur luôn ở phía trước đích một nhịp khi đang trượt; khi tay dừng, đà thừa mang cur qua đích ~4 khung (0,35p/s) tới ~9–12 khung (0,85–1,0p/s) rồi lò xo kéo ngược lại.
2. **Estimator đối xứng ở bản đầu** làm overshoot nặng thêm ở pha dừng (đã sửa ở vòng 8 bằng EMA bất đối xứng + boost ω khi nhả — còn ~6 khung ở 0,5p/s theo mô phỏng).

Lưu ý trong quá trình đo: cổng 3100 phục vụ bản build cũ trong `out/` (server `cuon-serve.cjs` đã chết giữa chừng và được khởi động lại); mọi số “trước/sau” dưới đây đều đo trên cùng một tab sau khi build lại bản mới.

### J.2. Đã sửa

- **`feedforwardGain = 0,65`** (`CINEMA_TUNING.feedforwardGain`, tham số mới của `springStep`): cur tiếp cận đích từ phía sau khi đang trượt (trễ hằng định ~35ms — không cảm nhận được) nên khi dừng không còn đà vọt qua đích. Mô phỏng khép kín: overshoot dừng 11,9→0,3 khung ở 0,35p/s (gain 0,6), 11,8→0,8 khung ở 1,0p/s.
- **Chốt chặn khi dừng hẳn**: khi đích đứng yên tuyệt đối trong nhịp hiện tại (`instVel === 0`), vận tốc đích ước lượng đã nhỏ (<0,35p/s) và cur đã vọt quá đích theo hướng vận tốc, thì khóa `cur = target`, `vel = 0` — hình đứng yên tại khung đích, không quay lui. Không áp dụng khi đích đang di chuyển nên đảo chiều không bị nhảy khung. (Thử nghiệm tăng ω×3 và hãm vận tốc trực tiếp đều bị loại: trên trình duyệt thật không cải thiện mà có dấu hiệu dao động số học.)
- Debug API (chỉ khi `?debug=1`) phơi thêm `vel/targetVel/frameVel` để đo được từ ngoài.
- Unit test mô phỏng khép kín cập nhật theo luật mới: dừng overshoot <1 khung, đảo chiều <16 khung.

### J.3. Kết quả đo trực tiếp trên tab người dùng (cổng 3100, bản build mới)

| Kịch bản dừng đột ngột | Trước (bản cũ trên 3100) | Sau (vòng 9) |
|---|---|---|
| 0,35 p/s: vọt quá đích / bước lùi / đứng yên sau | ~4 khung / 3 bước lùi / ~278ms | **0 khung / 0 / 66ms** |
| 0,85 p/s: vọt quá đích / bước lùi / đứng yên sau | ~9,2 khung / nhiều bước lùi / đuôi ~650ms | **0 khung / 0 / 66ms** |

Quỹ đạo sau sửa: cur bám sau đích (−5 đến −12 khung) khi đang trượt, tiếp cận đích từ phía sau và dừng khựng đúng khung đích (vận tốc triệt tiêu trong một nhịp chốt chặn).

### J.4. Kiểm chứng

- `tsc --noEmit`: sạch; `vitest`: **60/60 ĐẠT**; `next build`: OK; `e2e-demo-cuon.mjs`: **64/64 ĐẠT**.
- Server tĩnh cổng 3100 (`cuon-serve.cjs`) đã được khởi động lại với bản `out/` mới nhất — tải lại trang là dùng bản đã sửa, không cần build tay.
- Giới hạn còn lại: đảo chiều đột ngột ở tốc độ cao vẫn có quán tính ~11–22 khung theo mô phỏng (bản chất vật lý của lò xo bám đích); nhịp nét xen kẽ khung nội suy (H.4) không đổi.

---

## PHỤ LỤC I — Vòng 8 (28/12/2026: professional review toàn diện `/demo-cuon`)

### I.1. Kết luận review

Không có lỗi Critical (crash/mất dữ liệu) trong snapshot được review, nhưng có các mục Required về đúng-đắn/trải nghiệm đã được sửa trong vòng này (bên dưới). Lưu ý: reviewer đọc snapshot lúc đang dọn mã chết nên báo “unit suite đỏ” — tại thời điểm chốt vòng này toàn bộ suite xanh (60/60).

### I.2. Đã sửa theo review

| Mục | Sửa |
|---|---|
| Chuyển chế độ mất chỗ (seam/vùng cuối → cảnh 01; vào cinema từ bản đọc bằng ref cũ) | Cinema→đọc: dùng `lastBeatRef` khi không có cảnh hiện tại, riêng vùng cuối cuộn tới thẻ kết. Đọc→cinema: suy vị trí từ DOM bản đọc (thẻ kết chứa điểm giữa viewport → p=0,97; ngược lại cảnh chứa/gần nhất). Thêm ca E2E E6c |
| Feedforward overshoot khi dừng/đảo chiều (~12/~21 khung) | `estimateTargetVel` EMA bất đối xứng (bắt 90ms, nhả 30ms) + tăng ω×1,7 khi đang nhả. Mô phỏng khép kín: dừng 11,9→**5,9 khung**, đảo chiều 21,4→**11,2 khung**; có unit test mô phỏng tương ứng |
| Resize để lại `prevTarget` cũ gây vọt vận tốc | Cả hai đường resize/ResizeObserver đều reset `prevTarget` + `targetVel=0` |
| Mã chết sau các vòng bỏ overlay/zoom/damping | Xóa `beatMotion/seamOpacity/endCardOpacity/frameToProgress/ease*/lerp`, field `enter/exit/layout/size/peakOpacity/fadeFromP/fadeToP/endInertFromP/replayLabel`, `CINEMA_TIER_NAMES`, `CinemaSeam` type, cặp CSS nút tối bị shadow hoàn toàn; gộp doc comment trùng ở `cinemaMath` |
| Theo dõi decode viết-mà-không-đọc + giải mã đôi | Xóa `kickDecode/decodeReady/decodePending`; `ensureBitmap` là đường giải mã duy nhất (đếm `decodedCount` chỉ khi thực sự insert vào LRU); bọc try/catch đồng bộ quanh `createImageBitmap` |
| Khung hỏng tạm thời thành lỗ vĩnh viễn | Thử lại đúng một lần khi focus tới gần (không tính thêm vào tỉ lệ lỗi khi hỏng lần hai); chặn đệ quy vô hạn ở nhánh `Image` undefined |
| Live region chỉ gắn ở cinema + thông báo chỉ có số cảnh | Live region gắn ở cả hai chế độ; thông báo gồm số + tên cảnh; chuyển chế độ có thông báo “Chế độ chiếu phim/Bản đọc tĩnh”; reset dedup khi rời cảnh để vào lại cùng cảnh vẫn đọc lại |
| Một nấc bánh xe tải cả phim; 3G vẫn eager | Ngưỡng eager `p>0,005 → p>0,02` và không eager khi `effectiveType=3g` (cửa sổ + khung chìa vẫn tải quanh focus) |
| TS ↔ manifest trôi cấu hình không ai bắt | Thêm unit test đọc `manifest.json` đối chiếu `CINEMA_SOURCE`/`CINEMA_TIERS`/danh sách still |
| Cadence chỉ ghi mà không cổng | E15 đo thêm `exactPct` (khung vẽ so với tiến độ hiện tại) và cổng ≥75% — thực đo **100%** |
| Poster tải cả ở bản đọc/no-JS | Chỉ render poster khi cinema |
| Landmark + vùng chạm rail | Root là `<main>`; nút rail cao 34→44px (giữ nguyên hình đường ray) |
| Store bị tạo lại mỗi lần chuyển chế độ (giải mã lại 431 khung; headless crash 2 lần liên tiếp ở ca chuyển chế độ) | Frame store được tái dùng qua các lần chuyển (chỉ tạo lại khi đổi tier, dispose khi unmount); thêm `retryAll()` để người dùng chủ động bật lại cinema sau fatal |

### I.3. Giữ nguyên có chủ đích (trade-off đã cân nhắc)

- **Giữ tham chiếu mọi `<img>` đã tải**: là nguồn dự phòng khi bitmap bị LRU đuổi; bỏ tham chiếu sẽ tạo lỗ vĩnh viễn. Bộ nhớ bị chặn bởi LRU bitmap (giới hạn theo tier) + cache giải mã do browser tự tiết dưới áp lực. Đã ghi chú tại khai báo field.
- **Ngưỡng chọn tier theo pixel thiết bị** và tier đóng băng lúc mount: đánh đổi dung lượng/độ nét đã chốt từ đầu; đổi ngưỡng là thay đổi sản phẩm, không phải lỗi.
- **Không `<h1>` hiển thị trong cinema**: thiết kế đã chốt (phim thuần hình); bù bằng live-region gắn thường trực + thông báo có tên cảnh.
- **Backing store cố định theo tier + CSS cover-scale**: hai lượt xử lý trên GPU được chấp nhận cho demo; khớp backing theo stage×DPR là tối ưu tiếp theo nếu cần (xem H.4).
- Tách god-hook `useCinemaEngine` thành các hàm thuần nhỏ (estimator đã tách + có test trong vòng này; bàn phím/blend-gating vẫn trong hook) — làm tiếp khi chạm vào các phần đó lần nữa, không refactor đại trà trong vòng sửa lỗi.

### I.4. Kiểm chứng vòng 8

- `tsc --noEmit`: sạch; `eslint`: 0 lỗi (2 warning cũ trong script e2e); `vitest`: **60/60 ĐẠT** (gồm test estimator/overshoot khép kín và test manifest); `verify-cuon-assets.mjs`: ĐẠT; `next build`: OK.
- `e2e-demo-cuon.mjs`: **64/64 ĐẠT** (thêm E6c; E15: `exactPct=100%`, `backwardSteps=0`, `uniqueFrames=108`, hội tụ khung 430 dưới CPU throttle 4× — median rAF 55,5ms trong headless-throttle vẫn chỉ là số tham khảo).
- JS riêng route `/demo-cuon`: 9,97 KB gzip. Hai lần chạy E2E trước khi sửa store-reuse bị “Target crashed” ở ca chuyển chế độ; sau khi tái dùng store, chạy trọn xanh.
- Chưa đo thiết bị/GPU thật; các số cadence là headless (đã ghi rõ ở H.3).

---

## PHỤ LỤC K — Vòng 10 (29/12/2026: hết khựng trên GPU thật — decode ngoài main thread + hòa khung mọi tốc độ)

### K.1. Chẩn đoán trên Chrome có GPU thật (Intel UHD, màn 144Hz)

- Dùng Chrome headed (không headless) đo trên chính máy người dùng: khi cuộn bánh xe 12 nấc/130ms, rAF 144Hz bị hụt vsync liên tục — **87/257 khung giãn >12ms**, có khung 20–28ms (mất 2–4 nhịp); lúc idle thì 0 khung hụt.
- Nguyên nhân không phải GPU vẽ canvas (A/B tắt hẳn `drawImage` vẫn hụt vsync) mà là **`createImageBitmap(HTMLImageElement)` chặn main thread ~7–8ms mỗi khung** (đo sync 7,7ms; `img.decode()` ~6ms). Cứ mỗi khung mới đi qua vùng LRU là một lần khựng.
- `createImageBitmap(Blob)` chỉ chặn đồng bộ ~0,1ms, phần decode chạy ngoài main thread (~7,6ms async).
- CTX profiler xác nhận `createImageBitmap` chiếm ~30% thời gian CPU lúc cuộn; callback rAF tối đa 20,4ms.

### K.2. Đã sửa

- `src/components/demo/engine/frameStore.ts`: tải khung bằng `fetch` → `Blob` → `createImageBitmap(Blob)`; giữ Blob trong bộ nhớ thay `<img>`; giải mã trước cửa sổ quanh vị trí đang hiển thị (một nửa cache phía trước, 1/5 phía sau, giới hạn đồng thời, tự lấp tiếp khi xong); LRU đuổi theo `demand` thực; có fallback `HTMLImageElement` từ object URL (thu hồi URL khi đuổi/dispose) và abort fetch khi dispose.
- `src/components/demo/engine/useCinemaEngine.ts`: hòa khung phân số `lo + lo+1` ở **mọi tốc độ** (bỏ ngưỡng 2–55 khung/s; trước đây lúc chậm dần <2 khung/s tắt hòa → bước nhảy nửa khung khi dừng, lúc nhanh >55 tắt hòa → nhảy 2–5 khung).
- `src/data/demo-cuon.ts`: `springOmega` 16 → 12 (không tắt vận tốc giữa các nấc bánh xe cách ~130ms), bỏ `decodeRadius`/`blendBelowFrameVel`.

### K.3. Kết quả đo lại (Chrome headed, Intel UHD, 144Hz)

| Kịch bản | Trước | Sau |
|---|---|---|
| Cuộn 12 nấc/130ms: rAF giãn >12ms | 87/257 khung (có khung 20–28ms) | **0–1 khung**, không quá 20ms |
| Callback rAF tối đa / trung bình | 20,4ms / 1,40ms | **2,5ms / 0,18ms** |
| Callback >4ms | 75 lần | **0 lần** |
| Tier `hd`/`md`/`sm`, chậm–vừa–nhanh | — | rAF 6,9ms, không bước lùi khung, 0 (tối đa 1) khung hụt |

- `tsc --noEmit`: sạch; `eslint`: 0 lỗi (2 warning cũ trong script e2e); `vitest`: **60/60 ĐẠT**; `verify-cuon-assets.mjs`: ĐẠT; `next build`: OK; `e2e-demo-cuon.mjs`: **64/64 ĐẠT**.
- Giới hạn còn lại: khung lẻ nội suy vẫn mềm hơn khung thật (~45% Laplacian) → có thể còn nhấp nháy nét mềm/nét ở 24Hz; muốn hết phải bỏ khung nội suy (chỉ dùng 216 khung thật + hòa khung) hoặc sinh lại asset bằng phương pháp tốt hơn.

