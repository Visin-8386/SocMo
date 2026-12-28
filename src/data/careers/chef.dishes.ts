import type { Dish, FactSource } from "@/types/career";

/**
 * Dữ liệu 5 món Việt cho Trạm Kiểm Duyệt Cửa Bếp.
 * Kết quả đúng theo thiết kế sư phạm: 3 đĩa có lỗi (Phở, Bánh Mì, Gỏi Cuốn),
 * 2 đĩa đạt (Cơm Tấm, Bún Chả) — học sinh không thể chỉ bấm "trả lại" cho mọi đĩa.
 *
 * Nhiệt độ tham chiếu từ WHO "Five Keys to Safer Food" và hướng dẫn an toàn
 * thực phẩm phổ biến: nấu chín thực phẩm tới khi phần trong đạt khoảng 70°C,
 * món nóng giữ trên 60°C, đồ lạnh bảo quản dưới 5°C. Các mốc này gắn
 * needsReview để giáo viên duyệt trước khi dùng chính thức.
 */

const WHO_FIVE_KEYS: FactSource = {
  statement:
    "Năm chìa khóa an toàn thực phẩm của WHO: nấu chín kỹ (phần trong thực phẩm đạt khoảng 70°C), giữ món nóng trên 60°C, bảo quản đồ lạnh dưới 5°C, tách thực phẩm sống và chín, giữ vệ sinh tay và dụng cụ.",
  sourceName: "WHO — Food safety questions and answers (Five Keys to Safer Food)",
  sourceUrl:
    "https://www.who.int/news-room/questions-and-answers/item/food-safety",
  verifiedAt: "2026-12-26",
  needsReview: true,
};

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
    idealRange: [75, 92],
    tempUnitNote: "Nước dùng phở ngon khi bốc khói mạnh, khoảng 75–92°C. Dưới 60°C món đã nguội và mùi thơm bay mất.",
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
      "Phở sống bằng nhiệt: nước dùng nguội là mất hồn món, bán cho khách sẽ bị trả lại ngay. Bếp thật xử lý bằng cách làm nóng lại nước dùng tới bốc khói trước khi chan, và chỉ chan khi tô đã sẵn sàng — không chan sớm để chờ nguội.",
    sources: [WHO_FIVE_KEYS],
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
    idealRange: [70, 85],
    tempUnitNote: "Sườn nướng chín tới và cơm còn nóng khoảng 70–85°C là đạt.",
    faults: [],
    touchZones: [
      { id: "ct-z-rib", label: "Sườn nướng", x: 42, y: 52 },
      { id: "ct-z-rice", label: "Cơm tấm", x: 34, y: 62 },
      { id: "ct-z-egg", label: "Chả trứng", x: 68, y: 46 },
      { id: "ct-z-bi", label: "Bì thính", x: 56, y: 68 },
    ],
    coachComment:
      "Đĩa này đạt: sườn chín tới, cơm nóng, chả trứng vàng đều. Bài học ở cửa bếp là biết dừng đúng lúc — không phải đĩa nào cũng phải tìm ra lỗi. Cho ra món sạch sẽ, gọn gàng cũng là một lần kiểm duyệt tốt.",
    sources: [WHO_FIVE_KEYS],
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
    idealRange: [55, 75],
    tempUnitNote: "Nhân thịt nướng ngon khi nóng khoảng 55–75°C sau khi nướng chín.",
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
      "Thịt chưa chín là lỗi an toàn thực phẩm, không chỉ là lỗi vị giác: vi khuẩn có thể còn sống trong phần thịt hồng. Bếp thật xử lý bằng cách nướng lại phần thịt tới chín đều, cắt kiểm tra một miếng trước khi kẹp bánh — đầu bếp giỏi không bao giờ đoán bằng mắt bên ngoài.",
    sources: [WHO_FIVE_KEYS],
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
    idealRange: [75, 92],
    tempUnitNote: "Nước dùng bún chả phải nóng già khoảng 75–92°C mới giữ được mùi thơm của than nướng.",
    faults: [],
    touchZones: [
      { id: "bc-z-meatball", label: "Chả viên nướng", x: 32, y: 50 },
      { id: "bc-z-meat", label: "Thịt nướng lát", x: 46, y: 60 },
      { id: "bc-z-noodle", label: "Bún rối", x: 72, y: 52 },
      { id: "bc-z-herb", label: "Rau sống", x: 82, y: 66 },
    ],
    coachComment:
      "Suất này đạt trọn vẹn: chả nướng thơm than, nước dùng nóng già, rau sống tươi để riêng. Đây là chuẩn mực để soi các suất khác — khi một đĩa đạt chuẩn trước mắt, bạn sẽ dễ nhận ra đĩa nào lệch chuẩn.",
    sources: [WHO_FIVE_KEYS],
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
    servedTempC: 16,
    tempMeasures: "thân cuốn gỏi",
    idealRange: [8, 24],
    tempUnitNote: "Gỏi cuốn ăn nguội mát khoảng 8–24°C là đúng chuẩn; món này giữ mát là đạt, không cần làm nóng.",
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
      "Dị ứng thực phẩm là ranh giới an toàn tuyệt đối: chỉ một con tôm nhỏ cũng có thể gây nguy hiểm cho khách dị ứng. Bếp thật xử lý bằng cách làm lại cuốn hoàn toàn mới không tôm, dụng cụ sạch riêng — không bao giờ chỉ gỡ con tôm ra rồi phục vụ tiếp.",
    sources: [WHO_FIVE_KEYS],
  },
];
