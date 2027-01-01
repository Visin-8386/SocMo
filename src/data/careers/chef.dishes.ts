import type { Dish, FactSource } from "@/types/career";

/**
 * Dữ liệu 5 món Việt tiêu biểu cho Trạm Kiểm Duyệt Cửa Bếp (bản tóm tắt biên tập;
 * game đầy đủ 10 món nằm trong public/thepass/index.html).
 * Kết quả đúng theo thiết kế sư phạm: 3 đĩa có lỗi (Phở, Bánh Mì, Gỏi Cuốn),
 * 2 đĩa đạt (Cơm Tấm, Bún Chả) — học sinh không thể chỉ bấm "trả lại" cho mọi đĩa.
 *
 * Nhiệt độ tham chiếu:
 * - WHO "Five keys to safer food": nấu chín kỹ tới khi phần trong đạt khoảng 70°C,
 *   giữ món nóng trên 60°C, giữ đồ lạnh dưới 5°C.
 * - USDA FSIS: thịt nguyên miếng (heo/bò/cừu) tối thiểu 63°C và nghỉ 3 phút;
 *   thịt xay hoặc nhồi tối thiểu 71°C; gia cầm tối thiểu 74°C.
 * - Lưu mẫu thức ăn theo Quyết định 1246/QĐ-BYT: 2–8°C, ít nhất 24 giờ
 *   (áp dụng cho bếp ăn tập thể từ 30 suất).
 * Các mốc này gắn needsReview để giáo viên duyệt trước khi dùng chính thức.
 */

const WHO_FIVE_KEYS: FactSource = {
  statement:
    "Năm chìa khóa an toàn thực phẩm của WHO: (1) giữ sạch tay, dụng cụ và bề mặt chế biến; (2) tách riêng thực phẩm sống và thực phẩm chín; (3) nấu chín kỹ: phần trong thực phẩm đạt khoảng 70°C; (4) giữ nhiệt độ an toàn: món nóng trên 60°C, đồ lạnh dưới 5°C; (5) dùng nước sạch và nguyên liệu tươi an toàn.",
  sourceName: "WHO — Five keys to safer food",
  sourceUrl:
    "https://www.who.int/activities/promoting-safe-food-handling/five-key-to-safer-food",
  verifiedAt: "2026-12-31",
  needsReview: true,
};

const USDA_SAFE_TEMPS: FactSource = {
  statement:
    "Nhiệt độ chín an toàn tối thiểu theo USDA FSIS: thịt heo/bò/cừu nguyên miếng 63°C (145°F) và nghỉ 3 phút; thịt xay hoặc nhồi 71°C (160°F); gia cầm 74°C (165°F).",
  sourceName: "USDA FSIS — Safe Temperature Chart",
  sourceUrl:
    "https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/safe-temperature-chart",
  verifiedAt: "2026-12-31",
  needsReview: true,
};

const SAMPLE_STORAGE_1246: FactSource = {
  statement:
    "Lưu mẫu thức ăn theo Quyết định 1246/QĐ-BYT (2017): bảo quản ở 2–8°C trong ít nhất 24 giờ; áp dụng cho bếp ăn tập thể từ 30 suất.",
  sourceName: "Quyết định 1246/QĐ-BYT — Bộ Y tế (2017)",
  sourceUrl: "https://luatvietnam.vn/y-te/quyet-dinh-1246-qd-byt-bo-y-te-113551-d1.html",
  verifiedAt: "2026-12-31",
  needsReview: true,
};

const FOOD_SAFETY_BASICS: FactSource[] = [WHO_FIVE_KEYS, SAMPLE_STORAGE_1246];
const FOOD_SAFETY_WITH_MEAT: FactSource[] = [...FOOD_SAFETY_BASICS, USDA_SAFE_TEMPS];

export const chefDishes: Dish[] = [
  {
    id: "pho-bo-tai",
    name: "Phở Bò Tái",
    subtitle: "Nước dùng trong, thịt tái vừa chín tới",
    description:
      "Tô phở quốc dân: bánh phở mềm, thịt bò tái hồng trên mặt nước dùng bốc khói, hành lá, rau mùi và chanh ớt để riêng.",
    art: "pho",
    outcome: "faulty",
    ticketLines: [
      { id: "pho-t1", text: "1 phở bò tái — ít hành tây", isFault: false },
      { id: "pho-t2", text: "Thêm thịt tái, bánh phở chín kỹ", isFault: false },
      { id: "pho-t3", text: "Hành lá thái nhỏ, chanh ớt để riêng", isFault: false },
      { id: "pho-t4", text: "Ít cay, không thêm mì chính", isFault: false },
    ],
    servedTempC: 58,
    tempMeasures: "nước dùng trong bát",
    idealRange: [60, 92],
    tempUnitNote: "Nước dùng phở ngon nhất khi bốc khói khoảng 75–92°C; an toàn khi giữ nóng trên 60°C. Dưới 60°C món đã nguội và mùi thơm bay mất.",
    faults: [
      {
        id: "pho-temp-cold",
        zone: "temp",
        label: "Nước dùng đã nguội (58°C), không còn bốc khói",
        hint: "Bấm nút đọc nhiệt kế để kiểm tra nhiệt độ nước dùng.",
      },
    ],
    touchZones: [
      { id: "pho-z-beef", label: "Thịt bò tái", x: 38, y: 50 },
      { id: "pho-z-noodle", label: "Bánh phở", x: 52, y: 64 },
      { id: "pho-z-herb", label: "Hành lá và rau mùi", x: 70, y: 32 },
      { id: "pho-z-broth-surface", label: "Bề mặt nước dùng", x: 58, y: 44 },
    ],
    coachComment:
      "Nước dùng 58°C là đã nguội, phở sẽ không bốc khói và khách có thể trả lại. Bếp phải đun nóng lại nước dùng tới khi bốc khói rồi mới chan, và chỉ chan khi tô đã sẵn sàng.",
    sources: FOOD_SAFETY_BASICS,
  },
  {
    id: "com-tam-suon-bi-cha",
    name: "Cơm Tấm Sườn Bì Chả",
    subtitle: "Hạt cơm rời, sườn nướng cạnh xém",
    description:
      "Đĩa cơm tấm Sài Gòn: cơm rời rạc thơm mùi gạo tấm, sườn nướng vàng cạnh, bì thính, chả trứng và mỡ hành quyện cùng nước mắm pha.",
    art: "com-tam",
    outcome: "good",
    ticketLines: [
      { id: "ct-t1", text: "1 đĩa đầy đủ — sườn nướng chín tới", isFault: false },
      { id: "ct-t2", text: "Mỡ hành để riêng, nước mắm pha ngọt vừa", isFault: false },
      { id: "ct-t3", text: "Thêm bì, ít cơm", isFault: false },
      { id: "ct-t4", text: "Dưa leo để cạnh đĩa", isFault: false },
    ],
    servedTempC: 76,
    tempMeasures: "sườn và cơm trên đĩa",
    idealRange: [60, 85],
    tempUnitNote: "Sườn nướng chín tới (thịt nguyên miếng tối thiểu 63°C, nghỉ 3 phút) và cơm còn nóng trên 60°C là đạt; ngon nhất khoảng 70–85°C.",
    faults: [],
    touchZones: [
      { id: "ct-z-rib", label: "Sườn nướng", x: 42, y: 52 },
      { id: "ct-z-rice", label: "Cơm tấm", x: 34, y: 62 },
      { id: "ct-z-egg", label: "Chả trứng", x: 68, y: 46 },
      { id: "ct-z-bi", label: "Bì thính", x: 56, y: 68 },
    ],
    coachComment:
      "Đĩa này đạt: sườn chín tới, cơm nóng, chả trứng vàng đều. Không có lỗi thì cho ra món luôn, không cần tìm lỗi cho được.",
    sources: FOOD_SAFETY_WITH_MEAT,
  },
  {
    id: "banh-mi-thit-nuong",
    name: "Bánh Mì Thịt Nướng",
    subtitle: "Vỏ giòn tan, nhân nóng hổi",
    description:
      "Ổ bánh mì Việt: vỏ ngoài giòn rụm, ruột xốp, thịt nướng thơm mùi sả, đồ chua, dưa leo, rau mùi, sốt bơ và nước tương tỏi ớt.",
    art: "banh-mi",
    outcome: "faulty",
    ticketLines: [
      { id: "bm-t1", text: "1 bánh mì thịt nướng — nướng giòn vỏ", isFault: false },
      { id: "bm-t2", text: "Không pate, thêm đồ chua", isFault: false },
      { id: "bm-t3", text: "Thịt nướng chín kỹ, không hồng", isFault: false },
      { id: "bm-t4", text: "Ít cay, nhiều rau mùi", isFault: false },
    ],
    servedTempC: 63,
    tempMeasures: "nhân thịt nướng",
    idealRange: [63, 75],
    tempUnitNote: "Thịt nướng nguyên miếng chín an toàn từ 63°C và nghỉ 3 phút; nếu là thịt xay hoặc nhồi thì tối thiểu 71°C (USDA). Ăn nóng khoảng 63–75°C.",
    faults: [
      {
        id: "bm-undercooked-meat",
        zone: "dish",
        label: "Thịt nướng chưa chín — cắt ra bên trong còn hồng sống",
        hint: "Chạm vào phần thịt nướng để kiểm tra: miếng thịt có vị trí nào còn hồng đậm ở giữa không?",
        x: 64,
        y: 56,
      },
    ],
    touchZones: [
      { id: "bm-z-bread", label: "Vỏ bánh mì", x: 30, y: 42 },
      { id: "bm-z-meat", label: "Thịt nướng", x: 64, y: 56, faultId: "bm-undercooked-meat" },
      { id: "bm-z-pickle", label: "Đồ chua", x: 52, y: 64 },
      { id: "bm-z-herb", label: "Rau mùi và dưa leo", x: 80, y: 40 },
    ],
    coachComment:
      "Thịt còn hồng ở giữa là chưa chín, vi khuẩn có thể vẫn còn. Phải nướng lại tới khi chín đều, cắt một miếng kiểm tra rồi mới kẹp bánh; không nhìn vỏ ngoài để đoán.",
    sources: FOOD_SAFETY_WITH_MEAT,
  },
  {
    id: "bun-cha-ha-noi",
    name: "Bún Chả Hà Nội",
    subtitle: "Chả viên nướng than, nước dùng nóng ngọt dịu",
    description:
      "Bún chả Hà Nội: chả viên và thịt nướng than hoa thơm lừng, ngâm trong nước dùng nóng pha chua ngọt, ăn kèm bún rối và rau sống tươi mát.",
    art: "bun-cha",
    outcome: "good",
    ticketLines: [
      { id: "bc-t1", text: "1 suất bún chả — nước dùng nóng già", isFault: false },
      { id: "bc-t2", text: "Thêm chả viên, ít bún", isFault: false },
      { id: "bc-t3", text: "Rau sống tươi để riêng một đĩa nhỏ", isFault: false },
      { id: "bc-t4", text: "Đu đủ xanh giòn, nhiều tỏi", isFault: false },
    ],
    servedTempC: 82,
    tempMeasures: "nước dùng pha sẵn",
    idealRange: [60, 92],
    tempUnitNote: "Nước dùng bún chả giữ nóng trên 60°C là an toàn; ngon nhất khoảng 75–92°C để giữ mùi thơm của than nướng. Chả nướng nguyên miếng tối thiểu 63°C, nghỉ 3 phút.",
    faults: [],
    touchZones: [
      { id: "bc-z-meatball", label: "Chả viên nướng", x: 32, y: 50 },
      { id: "bc-z-meat", label: "Thịt nướng lát", x: 46, y: 60 },
      { id: "bc-z-noodle", label: "Bún rối", x: 72, y: 52 },
      { id: "bc-z-herb", label: "Rau sống", x: 82, y: 66 },
    ],
    coachComment:
      "Suất này đạt: chả thơm than, nước dùng nóng già, rau sống để riêng. Giữ đúng mức này cho những suất sau.",
    sources: FOOD_SAFETY_WITH_MEAT,
  },
  {
    id: "goi-cuon-tom-thit",
    name: "Gỏi Cuốn Tôm Thịt",
    subtitle: "Bánh tráng mềm trong, nhân tươi mát",
    description:
      "Cuốn gỏi tươi mát: bánh tráng trong mềm bọc tôm hồng, thịt ba chỉ, bún, rau thơm và xà lách, chấm cùng tương đậu phộng hoặc nước mắm chua ngọt.",
    art: "goi-cuon",
    outcome: "faulty",
    ticketLines: [
      { id: "gc-t1", text: "2 cuốn thịt — KHÔNG tôm", isFault: false },
      { id: "gc-t2", text: "Bánh tráng mềm vừa, cuốn chặt tay", isFault: false },
      { id: "gc-t3", text: "Khách dị ứng tôm: chuyển sang cuốn thịt không tôm", isFault: true, faultId: "gc-allergy-shrimp" },
      { id: "gc-t4", text: "Nước chấm để riêng, ít cay", isFault: false },
    ],
    servedTempC: 4,
    tempMeasures: "thân cuốn gỏi",
    idealRange: [0, 5],
    tempUnitNote: "Gỏi cuốn là món nguội: giữ lạnh dưới 5°C (WHO) cho tới khi dùng; không để món đã chín ở nhiệt độ phòng quá 2 giờ.",
    faults: [
      {
        id: "gc-allergy-shrimp",
        zone: "ticket",
        label: "Khách dị ứng tôm nhưng cuốn vẫn có tôm",
        hint: "Đọc dòng dị ứng ở cuối phiếu, rồi chạm vào con tôm trên cuốn để đối chiếu.",
      },
    ],
    touchZones: [
      { id: "gc-z-shrimp", label: "Con tôm trên cuốn", x: 36, y: 42, faultId: "gc-allergy-shrimp" },
      { id: "gc-z-ricepaper", label: "Bánh tráng cuốn", x: 52, y: 56 },
      { id: "gc-z-pork", label: "Thịt ba chỉ", x: 64, y: 50 },
      { id: "gc-z-noodle-herb", label: "Bún và rau thơm", x: 46, y: 68 },
    ],
    coachComment:
      "Khách dị ứng tôm mà trong cuốn vẫn có tôm là lỗi nghiêm trọng, có thể gây nguy hiểm. Phải làm cuốn mới hoàn toàn không có tôm, dùng dụng cụ sạch riêng; không được gỡ con tôm ra rồi bưng lại.",
    sources: FOOD_SAFETY_BASICS,
  },
];
