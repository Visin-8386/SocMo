# Brief sản xuất truyện tranh cho website “Viết nên ước mơ”

Tài liệu bàn giao cho người viết nội dung + họa sĩ (Claude). Đọc hết trước khi vẽ.

## 0. Kết luận chọn mục: **Mục 02 — Khám phá nghề** (Tập 1)

Chấm theo 5 tiêu chí (thang 5; “rủi ro” điểm càng cao càng an toàn):

| Mục | Mạch truyện sẵn có | Tái dùng dữ liệu thật | An toàn nội dung | Chi phí sản xuất | Độ cuốn với học sinh lớp 9 | Tổng |
|---|---|---|---|---|---|---|
| 01 Hiểu mình | 2 — trắc nghiệm trừu tượng | 4 | 2 — dễ vô tình “dán nhãn tính cách” | 3 | 3 | 14 |
| **02 Khám phá nghề** | **5 — 5 mốc giờ = 5 nhịp chuyện** | **5 — timeline + game kiểm duyệt** | **5 — nội dung hướng dẫn, ít nhạy cảm** | **4 — đã có 5 cảnh minh họa SVG** | **5 — kết bằng game tương tác** | **24** |
| 03 Hành trang | 2 — danh sách kỹ năng | 4 | 5 | 4 | 2 | 17 |
| 04 Bản đồ tương lai | 3 — rẽ nhánh tương lai | 3 | 2 — nhiều thông tin pháp lý/lộ trình cần duyệt nguồn | 3 | 3 | 14 |
| 05 Hành động | 4 — nhật ký 7 ngày liền mạch | 4 | 5 | 3 — cần 7 bối cảnh | 4 | 20 |

**Quyết định:** Tập 1 làm ở Mục 02, đặt ngay sau khối timeline và trước trạm game — người học đọc timeline (biết chuyện) → đọc truyện (cảm chuyện) → chơi game (làm thử). Mục 05 (“Nhật ký 7 ngày tập sự”) là ứng viên Tập 2 nếu Tập 1 được đón nhận. Không làm truyện cho Mục 01 và Mục 04 ở giai đoạn này.

## 1. Nhiệm vụ bàn giao cho Claude

Claude thực hiện **hai đầu việc tách bạch**:

1. **Viết/biên tập lời truyện** theo kịch bản từng panel ở mục 4 (được trau chuốt câu chữ, không được thêm sự kiện/số liệu ngoài dữ liệu nguồn).
2. **Vẽ tranh từng panel theo prompt ở mục 4** — tranh **không chứa chữ nào** (không bong bóng thoại, không SFX, không watermark). Toàn bộ chữ sẽ được lắp bằng DOM trên web để sửa lời không phải vẽ lại, và để trình đọc màn hình đọc được.

### Định dạng trả về

- 8 file ảnh: `panel-01.png` … `panel-08.png`, mỗi panel khổ **1600×1200** (tỉ lệ 4:3 ngang), nền giấy kem liền mạch.
- 1 file JSON theo cấu trúc ở mục 5.
- 1 bản model-sheet: Sóc Dẻ và nhân vật “Em” ở 3 góc độ (mặt trước, nghiêng ¾, toàn thân) trên nền trắng — để các panel sau giữ đúng nhân vật. Nếu công cụ vẽ không làm được model-sheet, thay bằng cam kết dùng nguyên văn chuỗi mô tả nhân vật ở mục 3 trong mọi prompt.

## 2. Đặc tả chung

- **Đối tượng:** học sinh lớp 9 (14–15 tuổi), đọc trên máy chiếu lớp, máy bảng và điện thoại.
- **Độ dài:** đúng 8 panel. Mỗi bong bóng thoại ≤ 18 từ; mỗi ô lời kể ≤ 25 từ. Tổng số từ toàn truyện ≤ 450.
- **Phong cách tranh:** truyện tranh thiếu nhi biên tập ấm áp — nét mực espresso mảnh, tô màu phẳng, nền giấy kem. Chuỗi phong cách bắt buộc gắn cuối mọi prompt (mục 4):
  `warm editorial children's book illustration, flat colors, thin espresso-brown ink outlines, cream paper background #FAF7F2, burnt orange #C2410C and terracotta accents, soft morning light, gentle and encouraging mood, no text, no letters, no watermark`
- **Bảng màu:** nền giấy `#FAF7F2`, mực `#1C1917`, nhấn cam cháy `#C2410C`, xanh thảo `#3F6212`, vàng mật `#B45309`, vàng đậm con dấu `#8C4A12`.
- **Ranh giới sự thật (bắt buộc):**
  - Chỉ dùng sự kiện trong dữ liệu nghề hiện có của website (`src/data/careers/chef.ts`, các mốc `t-0630`, `t-1100`, `t-1400`, `t-1830`, `t-2200` và trạm kiểm duyệt). Không chế thêm: lương, học phí, tên trường/quán có thật, trích dẫn người thật, quy định pháp luật.
  - Việc liên quan dao và lửa luôn có người lớn xuất hiện hoặc được nhắc (“có anh bếp trưởng đứng cạnh”).
  - Giọng kể ngôi thứ hai (“em”), không khẳng định tính cách hay năng lực thật của người đọc.
- **Chữ tiếng Việt:** vì tranh không chứa chữ, yêu cầu dấu tiếng Việt do khâu lắp DOM đảm bảo (font Be Vietnam Pro/Lora đã hỗ trợ đầy đủ dấu).

## 3. Nhân vật (dùng nguyên văn chuỗi này trong mọi prompt)

- **Sóc Dẻ (dẫn truyện):** `a cute fluffy orange squirrel mascot wearing a white chef hat, round glasses and a red bow tie, holding a teal book with a gold star on the cover, big bushy tail`
- **“Em” (nhân vật học sinh phụ bếp):** `a Vietnamese grade-9 student helper in a plain cream apron over a simple school uniform, short black hair, seen mostly from behind or side, face simple and friendly, no school logo or text on clothing` — tránh đặc tả giới tính cố định; đeo tạp dề kem trơn.
- **Bếp trưởng (mentor, chỉ xuất hiện từ panel 4):** `a kind professional head chef in white double-breasted jacket and tall chef hat, calm instructive gesture, no name badge text`

## 4. Kịch bản từng panel

Cột “Lời/thoại mẫu” là bản nháp định hướng — Claude được trau chuốt lại cho tự nhiên, miễn giữ đúng ý và giới hạn từ.

### Panel 01 — Mở đầu: 6:30 sáng, ca bắt đầu
- Bối cảnh: quầy bếp buổi sớm, đèn ấm, Sóc Dẻ vẫy chào ở cửa bếp.
- Lời kể mẫu: “6 giờ 30 sáng. Khi cả khu phố còn ngái ngủ, một ca bếp đã bắt đầu.”
- Thoại Sóc: “Chào em! Hôm nay em phụ ca cùng anh đến tối nhé.”
- SFX: không có.
- Nguồn: mốc `t-0630`.
- Prompt: `early morning professional kitchen just waking up, warm lamps turning on, trays of fresh vegetables arriving, [SÓC], wide establishing shot, [PHONG CÁCH]` (thay bằng chuỗi mục 2).

### Panel 02 — Nhận hàng & kiểm tra
- Bối cảnh: xe đẩy rau thịt, Sóc và Em cùng kiểm tra, bếp trưởng đứng cạnh gật đầu.
- Lời kể: “Trước khi nấu bất cứ món nào, người đầu bếp kiểm tra từng thứ được giao.”
- Thoại Em: “Rau này còn tươi không anh?” — Sóc: “Nhìn lá, ngửi thử, cân đủ — thói quen đầu tiên của người làm bếp.”
- Nguồn: `t-0630` (kiểm tra độ tươi, cân đủ, hạn sữa/trứng).
- Prompt: `close-up inspection of fresh vegetables and meat delivery crates, squirrel chef checking leafy greens beside a student helper, mentor chef nearby, [SÓC][EM], [PHONG CÁCH]`.

### Panel 03 — Sơ chế an toàn
- Bối cảnh: quầy sơ chế, Em rửa rau dưới vòi nước, dao để xa tầm tay trên nam châm dao; bếp trưởng đứng cạnh.
- Lời kể: “Rửa, cắt, ướp — và cất trữ đúng ngăn nhiệt độ.”
- Thoại bếp trưởng: “Dao sắc chỉ dùng khi có anh ở cạnh, nhớ nhé.”
- Nguồn: `t-0630` (sơ chế + cất trữ đúng ngăn).
- Prompt: `vegetable washing station in a bright kitchen, student rinsing greens, magnetic knife strip on wall safely out of reach, mentor chef supervising, [EM][SÓC ở góc quầy], [PHONG CÁCH]`.

### Panel 04 — 11:00 cao điểm
- Bối cảnh: phiếu gọi món bay dồn dập, bếp trưởng đứng giữa quầy phát phiếu bằng tay, Sóc chạy đưa đĩa.
- Lời kể: “11 giờ trưa — giờ cao điểm. Hàng chục đơn món cùng lúc, mỗi món chỉ có vài phút.”
- Thoại bếp trưởng (ngắn gọn): “Bàn 7, phở tái ít hành. Bàn 3, cơm chiên trước!”
- SFX: `LENG KENG!`
- Nguồn: `t-1100`.
- Prompt: `lunch rush in a professional kitchen, order tickets spiking on a rail, chef coordinator calling orders, steam and motion, squirrel carrying a plate, dynamic wide shot, [PHONG CÁCH]`.

### Panel 05 — Giữa ca: nghỉ & kiểm kho
- Bối cảnh: quầy đã sạch, Em lau quầy cùng Sóc, tủ lạnh mở với khay đồ ngăn nắp.
- Lời kể: “Giữa ca, cả bếp ăn cùng nhau và kiểm tra lại kho cho ca tối.”
- Thoại Sóc: “Chín và sống để riêng nhé — thói quen nhỏ, trách nhiệm lớn.”
- Nguồn: `t-1400`.
- Prompt: `tidy kitchen midday break, student wiping counter, open refrigerator with organized labeled-free containers, warm calm mood, [EM][SÓC], [PHONG CÁCH].

### Panel 06 — Ca tối & đĩa cuối
- Bối cảnh: đèn quầy vàng ấm, nồi phở bốc khói, Em bưng khay theo sau Sóc.
- Lời kể: “Ca tối đến. Mỗi đĩa ăn đều là kết quả của hàng chục động tác nhỏ, chính xác.”
- Thoại Em: “Anh ơi, đĩa này em soi kỹ rồi ạ!”
- Nguồn: `t-1830`.
- Prompt: `evening dinner service, steaming noodle bowls on trays, warm golden kitchen light, student carrying a tray carefully behind squirrel chef, [PHONG CÁCH]`.

### Panel 07 — Bàn giao sang game
- Bối cảnh: cánh cửa bếp hé mở ánh sáng, phiếu gọi món cuối cùng nằm trên quầy, Sóc chỉ tay về phía trước (hướng xuống dưới trang web).
- Lời kể: “Phiếu cuối cùng đang chờ ở quầy pass. Bếp trưởng giao phần khó nhất cho em: soi đĩa.”
- Thoại Sóc: “Em thử làm kiểm duyệt như một đầu bếp thực thụ nhé!”
- Nguồn: trạm kiểm duyệt hiện có (`ThePassFrame` trong Mục 02).
- Prompt: `kitchen pass counter with a final order ticket and a plated dish, squirrel chef gesturing invitingly toward the dish, doorway light behind, [SÓC], [PHONG CÁCH]`.

### Panel 08 — Kết ca (hồi kết + nút sang game/Mục 03)
- Bối cảnh: bếp đã tắt đèn lớn, chỉ còn đèn quầy; Em tháo tạp dề, Sóc ngồi trên quầy vẫy tay.
- Lời kể: “Một ca bếp khép lại. Ngày mai lại bắt đầu từ 6 giờ 30 — và em đã biết mình muốn đi tiếp hướng nào hơn rồi.”
- Thoại Sóc: “Cuối ca rồi, chơi thử một ca kiểm duyệt ngắn nhé!”
- Nguồn: `t-2200` (mốc cuối timeline) + lời mời chuyển sang game Mục 02 / Mục 03.
- Prompt: `quiet kitchen after service, single warm counter lamp, student folding apron, squirrel sitting on counter waving goodbye, peaceful ending mood, [EM][SÓC], [PHONG CÁCH]`.

## 5. Cấu trúc dữ liệu bàn giao (JSON)

```json
{
  "title": "Ca bếp đầu tiên",
  "panels": [
    {
      "id": "panel-01",
      "image": "panel-01.png",
      "scene": "kitchen",
      "alt": "Mô tả ngắn cảnh cho trình đọc màn hình, không chứa chữ thoại",
      "narration": "Lời kể của panel",
      "bubbles": [
        { "speaker": "soc", "text": "Thoại của Sóc" },
        { "speaker": "em", "text": "Thoại của em" }
      ],
      "sfx": "LENG KENG!"
    }
  ]
}
```

Quy ước: `speaker` chỉ dùng `soc` | `em` | `bep-truong`. Thứ tự panel trong mảng là thứ tự đọc. `scene` tham chiếu kho cảnh sẵn có của web (`kitchen`, `fine-dining`, `bakery`, `school`, `eatery`) khi không vẽ lại nền.

## 6. Checklist nghiệm thu trước khi đưa vào web

- [ ] Mỗi panel đúng khổ 1600×1200, nền giấy kem liền mạch, không chữ trong ảnh.
- [ ] Sóc Dẻ nhất quán mọi panel: mũ đầu bếp trắng, kính tròn, nơ đỏ, đuôi bông lớn, sách bìa xanh đậm có sao vàng.
- [ ] Không logo trường/tên quán có thật, không chữ rác (pseudo-text) trong tranh.
- [ ] Thoại ≤ 18 từ/bong bóng; lời kể ≤ 25 từ/ô; dấu tiếng Việt đúng khi lắp bằng font của web.
- [ ] Việc dao/lửa luôn có người lớn cạnh; không số liệu lương/học phí/pháp luật tự chế.
- [ ] Thứ tự đọc mạch lạc khi xem ở bề rộng 390px (điện thoại): không thành phần nào bị cắt bởi khung panel.
- [ ] Mỗi panel có câu `alt` mô tả cảnh cho người khiếm thị.

## 7. Cách tích hợp vào website sau khi có tranh (để người làm web thực hiện)

- Đặt truyện trong Mục 02, ngay sau khối timeline và trước trạm game; panel cuộn tới đâu hiện dần tới đó.
- Lời kể/thoại lắp bằng DOM (hộp lời kể nền vàng giấy, bong bóng trắng viền mực, đuôi bong bóng hướng đúng nhân vật); SFX dùng font hiện có của web.
- Giai đoạn 2: nút “Tải truyện tranh (ảnh dài)” dùng cơ chế chụp PNG hiện có, khổ ngang của từng panel giữ nguyên tỉ lệ 4:3 khi xếp dọc.
- Giữ slot ảnh: nếu sau này có ảnh vẽ thay thế, chỉ thay file trong thư mục ảnh của truyện, không sửa cấu trúc panel.
