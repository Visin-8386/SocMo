import type { CareerBlueprint } from "@/types/career";
import { chefDishes } from "./chef.dishes";

/**
 * Dữ liệu nghề đầu bếp — Chủ đề số 01.
 * Toàn bộ nội dung tiếng Việt thật, viết cho học sinh lớp 9.
 * Nhân bản nghề 02/03: tạo file tương tự, không sửa khung giao diện.
 */
export const chefBlueprint: CareerBlueprint = {
  id: "chef",
  edition: "01",
  careerName: "Đầu bếp",

  hero: {
    kicker: "SỐ 01 · HƯỚNG NGHIỆP TƯƠNG TÁC",
    titleLines: ["Viết lên ước mơ —", "Hành trình trở thành", "đầu bếp."],
    titleAccentIndex: 2,
    lead: "Không cần đợi đến khi tốt nghiệp mới bắt đầu. Hôm nay bạn sẽ tìm hiểu mình, xem một ca bếp thật và tìm hướng đi từ lớp 9.",
    imageCaption: "Giờ cao điểm trong bếp: món ra liên tục, mỗi đĩa đều phải qua nhiều công đoạn trước khi bưng ra.",
    imageCredit: "Minh họa biên tập · Hành trình Viết lên ước mơ",
  },

  chapters: [
    {
      id: "chapter-1",
      no: "01",
      label: "Hiểu mình",
      anchor: "muc-01",
      route: "/muc-01-hieu-minh",
      description: "Làm trắc nghiệm 8 câu để khám phá tố chất, xem Radar 5 tố chất và chọn 3 điểm mạnh sẵn có.",
    },
    {
      id: "chapter-2",
      no: "02",
      label: "Khám phá",
      anchor: "muc-02",
      route: "/muc-02-kham-pha",
      description: "Xem một ca bếp thật, đọc truyện tranh “Hộp mẫu biến mất”, so sánh 4 môi trường làm việc và chơi Trạm Kiểm Duyệt Cửa Bếp.",
    },
    {
      id: "chapter-4",
      no: "03",
      label: "Bản đồ tương lai",
      anchor: "muc-03",
      route: "/muc-03-ban-do-tuong-lai",
      description: "Chọn 1 trong 3 lộ trình sau THCS, xem 5 bậc thang sự nghiệp và chuẩn bị cách nói chuyện với bố mẹ.",
    },
    {
      id: "chapter-3",
      no: "04",
      label: "Hành trang",
      anchor: "muc-04",
      route: "/muc-04-hanh-trang",
      description: "Tự đánh giá 12 kỹ năng nền của nghề trong balo 3 ngăn và chọn 2 kỹ năng rèn trước.",
    },
    {
      id: "chapter-5",
      no: "05",
      label: "Hành động",
      anchor: "muc-05",
      route: "/muc-05-hanh-dong",
      description: "Thử thách 7 ngày tập sự an toàn, viết kế hoạch cá nhân và tạo Hồ sơ ước mơ.",
    },
  ],

  palette: {
    accent: "#C2410C",
    herb: "#3F6212",
    honey: "#B45309",
  },

  ui: {
    inspectionTitle: "Trạm Kiểm Duyệt Cửa Bếp",
    inspectionSubtitle: "The Pass",
    passStamp: "CHO RA MÓN",
    returnStamp: "TRẢ LẠI BẾP",
    backpackLabel: "Balo đầu bếp",
    skillsCompleteCta: "Hoàn thành Mục 04 & ghi vào hồ sơ",
    posterCta: "TẠO HỒ SƠ ƯỚC MƠ CỦA TÔI",
    quizDisclaimer:
      "Đây là gợi ý để khám phá bản thân, không phải bài đánh giá tâm lý hay kết luận về nghề của bạn.",
  },

  traits: [
    { id: "creativity", label: "Sáng tạo", description: "Nghĩ ra cách trình bày và kết hợp hương vị mới." },
    { id: "patience", label: "Kiên nhẫn", description: "Làm các động tác lặp đi lặp lại mà không cẩu thả." },
    { id: "organization", label: "Tổ chức", description: "Sắp xếp nguyên liệu, dụng cụ gọn gàng, dễ lấy." },
    { id: "pressure", label: "Chịu áp lực", description: "Giữ bình tĩnh khi nhiều món phải ra cùng lúc." },
    { id: "taste", label: "Cảm vị", description: "Nhận ra vị mặn, chua, ngọt, cay đang lệch chỗ nào." },
  ],

  archetypes: [
    {
      id: "creator",
      title: "Bếp trưởng sáng tạo",
      tagline: "Thích nấu món quen theo cách mới.",
      description:
        "Bạn để ý cách bày đĩa trước khi nếm. Món cơm quen cũng được bạn thêm màu sắc, sắp xếp lại cho đẹp và đặt tên mới.",
      icon: "sparkles",
      brightSpot: "Có ý tưởng bày món đẹp, hợp mắt.",
      toGrow: "Cần luyện thêm để món lúc nào cũng bày gọn đẹp như nhau.",
      vector: { creativity: 3, taste: 1, pressure: 0.5, patience: 0.5, organization: 0 },
    },
    {
      id: "artisan",
      title: "Nghệ nhân hương vị",
      tagline: "Nếm một lần là biết vị đã vừa chưa.",
      description:
        "Bạn nhạy mùi và vị. Nếm một lần là biết món thiếu chua, thừa mặn hay cần thêm chút cay. Hợp với công việc giữ công thức truyền thống hoặc thử công thức mới.",
      icon: "chef",
      brightSpot: "Nếm vị chính xác, chịu khó chỉnh từng chút một.",
      toGrow: "Cần luyện thêm cách đo lường bằng số (gram, phút, độ) để vị ngon lặp lại được.",
      vector: { taste: 3, patience: 1, creativity: 0.5, organization: 0, pressure: 0 },
    },
    {
      id: "commander",
      title: "Chỉ huy vận hành",
      tagline: "Bình tĩnh điều phối cả một ca bếp bận rộn.",
      description:
        "Bạn dễ nắm hết việc đang chạy: món nào ra trước, ai làm phần nào, bàn nào đang chờ. Giờ đông khách bạn vẫn chia việc rõ ràng và nói chuyện bình thường với đồng đội.",
      icon: "compass",
      brightSpot: "Chia việc gọn, nói rõ khi bận.",
      toGrow: "Cần kiên nhẫn hơn với người mới, đừng chỉ muốn họ làm nhanh như mình.",
      vector: { organization: 3, pressure: 3, patience: 1, creativity: 0, taste: 0.5 },
    },
    {
      id: "keeper",
      title: "Người gìn giữ lửa ấm",
      tagline: "Thích nấu cho người thân ăn.",
      description:
        "Bạn thích nấu cho người thân: bữa cơm nhà, nồi canh của bà, ổ bánh mì buổi sáng. Bạn chịu khó và hay để ý khẩu vị của từng người.",
      icon: "heart",
      brightSpot: "Chịu khó, để ý khẩu vị và cách ăn của từng người.",
      toGrow: "Cần học thêm vệ sinh an toàn và định lượng để nấu ngon mà vẫn an toàn.",
      vector: { patience: 3, taste: 0.5, creativity: 1, organization: 1, pressure: 1 },
    },
  ],

  quiz: [
    {
      id: "q1",
      question: "Cuối tuần rảnh một buổi chiều, bạn chọn làm gì?",
      context: "Chọn câu giống bạn nhất. Không có đáp án sai.",
      options: [
        {
          id: "q1-a",
          label: "Thử làm lại món tủ nhưng trang trí khác đi",
          hint: "Món quen, kiểu trình bày mới",
          scores: { creativity: 3, taste: 1 },
          archetypeId: "creator",
        },
        {
          id: "q1-b",
          label: "Vào bếp phụ nấu bữa cơm cho cả nhà",
          hint: "Cắt rau, nêm canh, dọn mâm",
          scores: { patience: 3, taste: 1 },
          archetypeId: "keeper",
        },
        {
          id: "q1-c",
          label: "Lên danh sách việc nhà rồi phân cho mọi người cùng làm",
          hint: "Ai cũng có phần, nhà gọn gàng",
          scores: { organization: 3, pressure: 1 },
          archetypeId: "commander",
        },
      ],
    },
    {
      id: "q2",
      question: "Món ăn nào khiến bạn nhớ nhất mỗi khi ngửi thấy mùi?",
      context: "Chọn món mà chỉ cần ngửi mùi là bạn nhớ ra ngay.",
      options: [
        {
          id: "q2-a",
          label: "Phở bò: mùi quế, hồi và nước dùng trong",
          hint: "Một món, nhiều lớp hương",
          scores: { taste: 3, patience: 2 },
          archetypeId: "artisan",
        },
        {
          id: "q2-b",
          label: "Cơm tấm với sườn nướng khói thơm",
          hint: "Ngon nhất khi ăn lúc còn nóng hổi",
          scores: { taste: 2, pressure: 1 },
          archetypeId: "artisan",
        },
        {
          id: "q2-c",
          label: "Bánh mì thịt nướng: vỏ giòn, nhân đầy",
          hint: "Ăn vội buổi sáng trước khi tới lớp",
          scores: { patience: 2, creativity: 1, organization: 1 },
          archetypeId: "keeper",
        },
      ],
    },
    {
      id: "q3",
      question: "Khi món bạn nấu bị mặn quá miệng, bạn xử lý thế nào?",
      options: [
        {
          id: "q3-a",
          label: "Nếm lại, thêm nước dùng loãng và ghi chú tỉ lệ lần sau",
          hint: "Sửa món và sửa cả cách làm",
          scores: { taste: 3, organization: 2 },
          archetypeId: "artisan",
        },
        {
          id: "q3-b",
          label: "Chia bớt cho mọi người ăn kèm rau luộc cho đỡ mặn",
          hint: "Cứu món bằng cách ăn kèm",
          scores: { creativity: 2, patience: 1 },
          archetypeId: "creator",
        },
        {
          id: "q3-c",
          label: "Bình tĩnh làm lại phần nước dùng, không đổ lỗi cho ai",
          hint: "Lỗi là của cả quy trình",
          scores: { pressure: 2, patience: 2 },
          archetypeId: "keeper",
        },
      ],
    },
    {
      id: "q4",
      question: "Trong một buổi liên hoan lớp, bạn thường là ai?",
      options: [
        {
          id: "q4-a",
          label: "Người đứng ra chia việc: mua gì, ai nấu, ai dọn",
          hint: "Bữa tiệc có người điều phối",
          scores: { organization: 3, pressure: 2 },
          archetypeId: "commander",
        },
        {
          id: "q4-b",
          label: "Người được gọi để \"nếm thử xem thiếu vị gì\"",
          hint: "Cái lưỡi được cả lớp tin tưởng",
          scores: { taste: 3, creativity: 1 },
          archetypeId: "artisan",
        },
        {
          id: "q4-c",
          label: "Người bày biện bàn ăn cho đẹp để chụp ảnh",
          hint: "Đẹp từ ánh nhìn đầu tiên",
          scores: { creativity: 3, patience: 1 },
          archetypeId: "creator",
        },
      ],
    },
    {
      id: "q5",
      question: "Nếu được tự tổ chức một quầy ăn nhỏ ở hội chợ trường, bạn sẽ lo phần nào?",
      options: [
        {
          id: "q5-a",
          label: "Phần thực đơn và cách bày món cho bắt mắt",
          hint: "Khách nhìn là muốn mua",
          scores: { creativity: 3, taste: 1 },
          archetypeId: "creator",
        },
        {
          id: "q5-b",
          label: "Phần tính tiền, nguyên liệu và lịch trực quầy",
          hint: "Không thiếu hàng, không chen lấn",
          scores: { organization: 3, pressure: 1 },
          archetypeId: "commander",
        },
        {
          id: "q5-c",
          label: "Phần đứng bếp, nấu món thật ngon và nóng hổi",
          hint: "Khách ăn xong quay lại mua thêm",
          scores: { patience: 3, taste: 1 },
          archetypeId: "keeper",
        },
      ],
    },
    {
      id: "q6",
      question: "Bạn nhận ra một món ăn \"thiếu hồn\" bằng cách nào?",
      options: [
        {
          id: "q6-a",
          label: "Nếm một thìa là biết thiếu chua hoặc thiếu béo",
          hint: "Vị giác dẫn đường",
          scores: { taste: 3, patience: 1 },
          archetypeId: "artisan",
        },
        {
          id: "q6-b",
          label: "Nhìn đĩa ăn thấy trống trải, thiếu màu sắc",
          hint: "Thiếu một điểm nhấn thị giác",
          scores: { creativity: 3 },
          archetypeId: "creator",
        },
        {
          id: "q6-c",
          label: "Thấy khách ăn chậm, nói chuyện nhiều hơn ăn",
          hint: "Đọc được phản ứng của người ăn",
          scores: { pressure: 1, organization: 1, taste: 1 },
          archetypeId: "commander",
        },
      ],
    },
    {
      id: "q7",
      question: "Giờ cao điểm trưa ở quán ăn gần nhà rất đông khách. Bạn nghĩ gì?",
      options: [
        {
          id: "q7-a",
          label: "Tim đập nhanh nhưng thấy kích thích, muốn thử sức",
          hint: "Áp lực là một phần của nghề",
          scores: { pressure: 3 },
          archetypeId: "commander",
        },
        {
          id: "q7-b",
          label: "Chỉ cần món ra đúng vị, đông không làm mình rối",
          hint: "Tập trung vào nồi niêu của mình",
          scores: { taste: 2, patience: 2 },
          archetypeId: "artisan",
        },
        {
          id: "q7-c",
          label: "Lo nhất là làm khách chờ lâu, mình sẽ tìm cách nhanh hơn",
          hint: "Nghĩ cho trải nghiệm người ăn",
          scores: { pressure: 2, creativity: 1 },
          archetypeId: "keeper",
        },
      ],
    },
    {
      id: "q8",
      question: "10 năm nữa, hình ảnh nghề nghiệp nào khiến bạn tự hào nhất?",
      options: [
        {
          id: "q8-a",
          label: "Một nhà hàng nhỏ có món tủ do chính tay mình sáng tạo",
          hint: "Tên tuổi gắn với một món ăn",
          scores: { creativity: 3, taste: 1 },
          archetypeId: "creator",
        },
        {
          id: "q8-b",
          label: "Người giữ gìn công thức truyền thống của gia đình, dòng họ",
          hint: "Hương vị được truyền qua nhiều thế hệ",
          scores: { patience: 3, taste: 1 },
          archetypeId: "keeper",
        },
        {
          id: "q8-c",
          label: "Bếp trưởng điều hành cả một đội ngũ bếp chuyên nghiệp",
          hint: "Dẫn dắt người khác giỏi lên",
          scores: { pressure: 2, organization: 3 },
          archetypeId: "commander",
        },
      ],
    },
  ],

  strengths: [
    { id: "s-cook-home", label: "Hay nấu ăn ở nhà", description: "Đã từng vào bếp giúp việc nấu nướng, dù chỉ là việc nhỏ." },
    { id: "s-steady-hands", label: "Khéo tay, tỉ mỉ", description: "Từng cắt rau, gói bánh, trang trí ở nhà." },
    { id: "s-good-taste", label: "Nhớ vị tốt", description: "Ăn xong nhớ vị lâu, nếm ra món nào ngon, món nào còn lệch vị." },
    { id: "s-tidy", label: "Tổ chức ngăn nắp", description: "Bàn học, góc bếp gọn gàng; đồ đạc luôn có chỗ riêng." },
    { id: "s-calm", label: "Bình tĩnh khi gấp", description: "Càng có nhiều việc cùng lúc càng không rối, biết việc nào làm trước." },
    { id: "s-persistent", label: "Chịu học, kiên trì", description: "Học một kỹ năng mới đến nơi đến chốn, không bỏ ngang." },
  ],

  timeline: [
    {
      id: "t-0630",
      time: "06:30",
      title: "Sơ chế & nhận hàng",
      summary: "Nhận rau thịt từ chợ đầu mối, kiểm tra độ tươi, cân đủ số lượng.",
      detail:
        "Bếp mở cửa trước khi khách tới khá lâu. Đầu bếp nhận hàng, rồi kiểm tra từng loại: rau có dập không, thịt có đúng phần đã đặt không, sữa trứng còn hạn không. Sau đó rửa, cắt, ướp theo kế hoạch trong ngày và cất đúng ngăn nhiệt độ.",
      tags: ["Nhận hàng", "Kiểm tra chất lượng", "Sơ chế"],
    },
    {
      id: "t-1100",
      time: "11:00",
      title: "Cao điểm trưa",
      summary: "Hàng chục đơn món cùng lúc, mỗi món chỉ có vài phút để ra lò.",
      detail:
        "11 giờ đến 13 giờ là lúc đông nhất. Phiếu gọi món về liên tục. Bếp trưởng đọc phiếu và chia việc: người lo món xào, người lo món nấu, người lo món lạnh. Quên ít hành hay làm chậm một món là bàn khác cũng phải chờ, nên ai cũng phải biết món nào ra trước.",
      tags: ["Đọc phiếu món", "Phối hợp đội", "Tốc độ"],
    },
    {
      id: "t-1400",
      time: "14:00",
      title: "Nghỉ giữa ca & kiểm kho",
      summary: "Ăn ca, dọn dẹp quầy, kiểm tra tồn kho cho ca tối.",
      detail:
        "Sau giờ trưa, bếp chậm lại. Đội bếp ăn ca cùng nhau, vệ sinh quầy, giặt khăn, kiểm tra tủ lạnh và lên danh sách nguyên liệu cần bổ sung cho ca tối. Nhớ kiểm tra bảo quản: chín sống riêng, tủ lạnh dưới 5°C, nguyên liệu cũ dùng trước.",
      tags: ["Vệ sinh quầy", "Kiểm kho", "An toàn thực phẩm"],
    },
    {
      id: "t-1830",
      time: "18:30",
      title: "Cao điểm tối",
      summary: "Ca tối thường đông và đa dạng hơn: gia đình, sinh nhật, hẹn hò.",
      detail:
        "Ca tối khác ca trưa: khách đến theo bàn, có món đặt riêng, có bàn cần trang trí sinh nhật. Trước khi đưa đĩa ra, đầu bếp soi lại màu sắc, độ nóng và miệng đĩa. Công đoạn này gọi là \"soi cửa bếp\" (the pass). Đĩa nào lỗi thì trả lại bếp làm lại ngay.",
      tags: ["Kiểm tra thành phẩm", "Món đặc biệt", "Phục vụ bàn"],
    },
    {
      id: "t-2200",
      time: "22:00",
      title: "Tổng vệ sinh & chốt bếp",
      summary: "Rửa chén nồi, khóa ga, chốt sổ nguyên liệu và ghi lại sự cố trong ca.",
      detail:
        "Khi khách cuối cùng ra về, bếp mới xong việc. Dụng cụ được rửa và cất đúng chỗ, sàn được quét lau, ga được khóa, tủ lạnh được kiểm tra nhiệt độ lần cuối. Bếp trưởng ghi sổ: hôm nay món nào bán chạy, nguyên liệu nào sắp hết, có sự cố gì cần rút kinh nghiệm.",
      tags: ["Vệ sinh cuối ca", "Khóa bếp", "Ghi sổ"],
    },
  ],

  environments: [
    {
      id: "env-fine-dining",
      title: "Nhà hàng 5 sao",
      subtitle: "Kỷ luật cao, học hỏi nhanh",
      imageCaption: "Quầy bếp mở với hệ thống đèn soi đĩa của nhà hàng cao cấp.",
      frontText: "Nguyên liệu được chọn kỹ, món bày cầu kỳ, mỗi khâu đều có quy định riêng. Làm ở đây bạn học được cách giữ chuẩn ở từng đĩa.",
      pros: ["Quy trình bài bản, học được từ đầu bếp giỏi", "Cơ hội làm việc ở nhiều quốc gia", "Thu nhập và lộ trình thăng tiến rõ ràng"],
      cons: ["Áp lực giờ cao điểm rất lớn", "Quy định khắt khe về đồng phục, tác phong", "Những ngày lễ Tết gần như không được nghỉ"],
    },
    {
      id: "env-bakery",
      title: "Tiệm bánh",
      subtitle: "Cân từng gam, canh từng độ",
      imageCaption: "Quầy bánh với lò nướng và khay bánh vừa ra lò.",
      frontText: "Làm bánh cần cân từng gam bột, canh từng độ lò. Bánh thơm hay hỏng thường nằm ở mấy con số này.",
      pros: ["Sản phẩm đẹp, dễ chụp ảnh và chia sẻ", "Kỹ năng cân đo chính xác áp dụng được nhiều ngành", "Một số tiệm bánh có giờ làm linh hoạt hơn"],
      cons: ["Nhiều tiệm bắt đầu từ 4–5 giờ sáng", "Lỗi nhỏ về nhiệt độ hay tỉ lệ là hỏng cả mẻ", "Đứng lâu, môi trường nóng gần lò"],
    },
    {
      id: "env-school",
      title: "Bếp trường học",
      subtitle: "Nấu cho hàng trăm bạn nhỏ mỗi ngày",
      imageCaption: "Bếp ăn trường học với khay cơm được chia phần sẵn sàng.",
      frontText: "Nấu cho học sinh nên phải ngon, đủ chất và an toàn. Thực đơn lặp theo tuần, đòi hỏi chịu khó và cẩn thận mỗi ngày.",
      pros: ["Giờ giấc ổn định theo lịch trường", "Môi trường quen thuộc với lứa tuổi học sinh", "Nấu cho trẻ em mỗi ngày"],
      cons: ["Số lượng suất ăn lớn, ít không gian sáng tạo món mới", "Tiêu chuẩn an toàn thực phẩm rất nghiêm", "Lương thường thấp hơn nhà hàng thương mại"],
    },
    {
      id: "env-small-eatery",
      title: "Quán ăn nhỏ",
      subtitle: "Gần gũi, đa năng, học nghề nhanh",
      imageCaption: "Quầy quán ăn gia đình với nồi phở bốc khói nghi ngút.",
      frontText: "Chủ quán đến phụ bếp đều làm đủ việc: sơ chế, nấu, bưng bê, tính tiền. Nhờ vậy lên nghề nhanh, nhưng việc cũng dồn hơn.",
      pros: ["Học được nhiều kỹ năng trong thời gian ngắn", "Dễ xin việc thực tập khi còn đi học", "Có thể mở quán riêng trong tương lai"],
      cons: ["Giờ làm dài, ít ngày nghỉ", "Trang thiết bị có thể chưa hiện đại", "Phải kiêm nhiều việc cùng lúc"],
    },
  ],

  myths: [
    {
      id: "m1",
      claim: "Đầu bếp chỉ cần nấu ngon là đủ.",
      reality: "Nấu ngon là điều kiện cần, chưa đủ. Đầu bếp còn phải tính chi phí phần ăn, kiểm soát tồn kho, đảm bảo an toàn thực phẩm và quản lý giờ giấc của cả đội bếp nếu muốn đi xa.",
    },
    {
      id: "m2",
      claim: "Làm bếp thì không cần học văn hóa, chỉ cần học nghề sớm.",
      reality: "Ngành bếp hiện đại cần toán (định lượng, tính giá), khoa học thực phẩm (nhiệt độ, vi sinh) và tiếng Anh (thuật ngữ, thực đơn quốc tế). Học văn hóa tốt giúp bạn học nghề nhanh và đi đường dài hơn.",
    },
    {
      id: "m3",
      claim: "Phim ảnh: đầu bếp quát tháo, ném chảo là bình thường.",
      reality: "Phim thường phóng đại để gây kịch tính. Bếp chuyên nghiệp vẫn có kỷ luật và áp lực, nhưng giao tiếp tôn trọng, rõ ràng mới giữ được người giỏi ở lại với nghề.",
    },
    {
      id: "m4",
      claim: "Đứng bếp cả ngày thì khỏe, không cần rèn thể lực.",
      reality: "Đầu bếp đứng 8–10 tiếng, bê nồi nặng, lúc thì gần bếp nóng, lúc vào tủ lạnh. Không rèn thể lực và tư thế đúng thì dễ mỏi, đau lưng.",
    },
    {
      id: "m5",
      claim: "Nấu ăn ngon là do \"có năng khiếu\" thiên bẩm.",
      reality: "Cảm vị tốt giúp bạn nhanh hơn, nhưng phần lớn kỹ năng bếp là luyện tập có phương pháp: cắt đúng kỹ thuật, nêm theo quy trình, ghi chép tỉ lệ. Người thường vẫn nấu ngon nếu được hướng dẫn đúng.",
    },
    {
      id: "m6",
      claim: "Học nghề bếp thì chỉ quanh quẩn trong bếp.",
      reality: "Từ bếp có nhiều hướng đi: quản lý nhà hàng, nghiên cứu công thức cho chuỗi cửa hàng, dạy nghề, làm nội dung ẩm thực, kinh doanh thực phẩm.",
    },
  ],

  opportunities: [
    "Mỗi ngày đều có người cần ăn: nhà hàng, trường học, bệnh viện và bếp cơ quan đều tuyển đầu bếp có tay nghề.",
    "Từ một nghề gốc có nhiều hướng đi: bếp trưởng, thợ bánh, nghiên cứu công thức cho chuỗi cửa hàng, đào tạo nghề, quản lý nhà hàng hay làm nội dung ẩm thực.",
    "Học bằng làm thật: qua từng ca bếp, tay nghề tiến lên và thấy ngay trong món mình nấu.",
    "Cơ hội mở rộng ra quốc tế: bằng cấp và kinh nghiệm bếp được nhiều chuỗi nhà hàng nước ngoài công nhận khi có tiếng Anh và tay nghề vững.",
  ],

  challenges: [
    "Đứng lâu, chịu nóng gần bếp và làm việc theo ca tối; những ngày lễ Tết, khi người khác nghỉ thì bếp lại đông khách nhất.",
    "Áp lực tốc độ trong giờ cao điểm: nhiều món cùng lúc, chỉ một phút chậm là cả bàn khách chờ đợi.",
    "Kỷ luật vệ sinh và an toàn thực phẩm rất nghiêm: sai sót nhỏ về nhiệt độ hay để lẫn đồ sống và đồ chín đều có hậu quả thật.",
    "Thu nhập khởi điểm thường chưa cao và cạnh tranh việc làm ở phân khúc nhà hàng cao cấp khá lớn, đòi hỏi kiên trì tích lũy tay nghề.",
  ],

  skillGroups: [
    {
      id: "group-foundation",
      title: "Kiến thức nền tảng",
      shortTitle: "Nền tảng",
      description: "Kiến thức ở trường phổ thông, dùng được ngay trong bếp.",
    },
    {
      id: "group-craft",
      title: "Kỹ năng chuyên môn",
      shortTitle: "Chuyên môn",
      description: "Các kỹ năng để nấu món ngon, an toàn, đúng chuẩn.",
    },
    {
      id: "group-soft",
      title: "Kỹ năng mềm",
      shortTitle: "Kỹ năng mềm",
      description: "Cách làm việc với đồng đội và giữ mình bình tĩnh khi bếp bận.",
    },
  ],

  skills: [
    { id: "sk-math-ratio", groupId: "group-foundation", label: "Toán tỉ lệ & định lượng", description: "Nhân công thức từ 2 người ăn lên 20 người ăn mà vị không đổi." },
    { id: "sk-food-science", groupId: "group-foundation", label: "Khoa học thực phẩm cơ bản", description: "Hiểu vì sao thịt chín ở nhiệt độ nào, rau vì sao đổi màu khi nấu quá tay." },
    { id: "sk-english-terms", groupId: "group-foundation", label: "Tiếng Anh thuật ngữ bếp", description: "Đọc được thực đơn, công thức và tên dụng cụ bằng tiếng Anh." },
    { id: "sk-food-safety", groupId: "group-foundation", label: "An toàn vệ sinh thực phẩm", description: "Chia đồ chín và sống riêng, bảo quản lạnh, rửa tay và lau quầy.", priority: 1 },
    { id: "sk-knife", groupId: "group-craft", label: "Cầm dao & sơ chế an toàn", description: "Cắt nhanh, đều và an toàn, biết gập ngón khi cầm dao.", priority: 2 },
    { id: "sk-fire-control", groupId: "group-craft", label: "Kiểm soát lửa & nhiệt độ", description: "Đọc được độ nóng của chảo, chỉnh lửa cho chín đều trong mà không cháy ngoài." },
    { id: "sk-seasoning", groupId: "group-craft", label: "Nêm nếm & cân bằng vị", description: "Nếm rồi chỉnh mặn, chua, ngọt, cay cho vừa." },
    { id: "sk-mise-en-place", groupId: "group-craft", label: "Sắp xếp quầy mise en place", description: "Mọi nguyên liệu sẵn sàng trong tầm tay trước giờ cao điểm.", priority: 3 },
    { id: "sk-time-rush", groupId: "group-soft", label: "Quản lý thời gian ca cao điểm", description: "Biết món nào làm trước, món nào chờ, để mọi món ra cùng lúc còn nóng.", priority: 4 },
    { id: "sk-calm-pressure", groupId: "group-soft", label: "Giữ bình tĩnh dưới áp lực", description: "Phiếu món dồn dập vẫn làm đúng quy trình, không làm ẩu cho nhanh." },
    { id: "sk-team-communicate", groupId: "group-soft", label: "Phối hợp & giao tiếp nhóm", description: "Nói ngắn gọn, rõ ràng: \"Bàn 7, phở tái, ít hành\"." },
    { id: "sk-discipline", groupId: "group-soft", label: "Kỷ luật sạch sẽ & đúng giờ", description: "Đến sớm trước ca, quầy sạch cuối ca, đồng phục chỉnh tề mỗi ngày." },
  ],

  routeFilters: [
    { id: "all", label: "Tất cả" },
    { id: "early-work", label: "Đi làm sớm" },
    { id: "degree", label: "Bằng cấp cao" },
    { id: "balanced", label: "Cân bằng chi phí" },
  ],

  routes: [
    {
      id: "route-vocational-secondary",
      title: "Trung học nghề: vừa học văn hóa, vừa học nghề",
      filter: "early-work",
      duration: "3 năm · vừa học văn hóa, vừa học nghề",
      costLabel: "Cần trao đổi cụ thể với trường tại địa phương",
      description:
        "Trung học nghề là bậc học mới theo Luật Giáo dục nghề nghiệp số 124/2025/QH15 (hiệu lực từ 01/01/2026). Chương trình kéo dài 3 năm: vừa học kiến thức cốt lõi THPT vừa học nghề. Bên cạnh đó, trung cấp (thường gọi là “hệ 9+”) vẫn tuyển học sinh tốt nghiệp THCS đến hết 31/12/2030, trừ lĩnh vực sức khỏe. Hãy kiểm tra xem trường nghề tại địa phương đã tuyển sinh trung học nghề ngành bếp chưa.",
      pros: ["Vào nghề sớm nhưng vẫn học văn hóa song song", "Tích lũy kinh nghiệm thực hành trong thời gian học", "Sau khi tốt nghiệp vẫn có thể liên thông lên cao đẳng, đại học"],
      watchOut: "Khả năng tuyển sinh của từng trường khác nhau. Hãy xác nhận trực tiếp với trường và so sánh chương trình thực hành bếp thật.",
      sources: [
        {
          statement:
            "Luật Giáo dục nghề nghiệp 124/2025/QH15 (hiệu lực 01/01/2026) quy định bậc trung học nghề; Điều 45 cho phép tuyển sinh trung cấp đối với người đã hoàn thành THCS đến hết 31/12/2030, trừ các ngành thuộc lĩnh vực sức khỏe.",
          sourceName: "Luật Giáo dục nghề nghiệp số 124/2025/QH15",
          sourceUrl:
            "https://congbao.chinhphu.vn/van-ban/luat-so-124-2025-qh15-468685.htm",
          verifiedAt: "2026-12-31",
          needsReview: true,
        },
        {
          statement:
            "Thông tư 79/2026/TT-BGDĐT: chương trình giáo dục trung học nghề đối với người có bằng tốt nghiệp THCS là 3 năm học; khối lượng học tập tối thiểu 90 tín chỉ (bậc 3) hoặc 100 tín chỉ (bậc 4).",
          sourceName: "Thông tư 79/2026/TT-BGDĐT — Quy chế đào tạo giáo dục nghề nghiệp",
          sourceUrl: "https://vanban.chinhphu.vn/?pageid=27160&docid=219646",
          verifiedAt: "2026-12-31",
          needsReview: true,
        },
      ],
    },
    {
      id: "route-highschool-college",
      title: "THPT → Cao đẳng / Đại học",
      filter: "degree",
      duration: "3 năm THPT + 2 – 4 năm đào tạo",
      costLabel: "Cần trao đổi cụ thể với gia đình và cơ sở đào tạo",
      description:
        "Học xong THPT rồi vào cao đẳng nấu ăn hoặc đại học ngành công nghệ thực phẩm, quản trị nhà hàng. Hướng này mở cửa cho vị trí quản lý, nghiên cứu công thức và làm việc cho chuỗi lớn hoặc nước ngoài.",
      pros: ["Kiến thức nền vững: toán, khoa học, tiếng Anh", "Nhiều cơ hội thực tập tại nhà hàng lớn", "Dễ chuyển hướng sang quản trị, kinh doanh ẩm thực"],
      watchOut: "Thời gian dài hơn; cần chủ động xin thực tập trải nghiệm bếp thật trong lúc đi học, đừng chỉ học lý thuyết.",
    },
    {
      id: "route-apprentice",
      title: "Sơ cấp nghề / Học nghề tại nơi làm việc",
      filter: "balanced",
      duration: "3 – 12 tháng khóa sơ cấp, tùy cơ sở",
      costLabel: "Cân bằng: một số nơi vừa học vừa làm",
      description:
        "Học các khóa sơ cấp ngắn hạn về bếp Việt, bếp Âu, bánh hoặc pha chế, kết hợp học nghề và tập nghề tại quán ăn, nhà hàng. Theo khoản 4 Điều 61 Bộ luật Lao động 2019, người học nghề hoặc tập nghề để làm việc cho người sử dụng lao động phải từ đủ 14 tuổi và đủ sức khỏe phù hợp. Người chưa đủ 18 tuổi còn là lao động chưa thành niên nên bị giới hạn công việc và giờ làm theo Chương XI của luật.",
      pros: ["Thời gian ngắn, thử được nghề thật trước khi quyết định đường dài", "Vừa học vừa làm, giảm áp lực tài chính cho gia đình", "Dễ chuyển sang lộ trình khác khi đã có nền"],
      watchOut: "Chứng chỉ sơ cấp giúp bắt đầu làm sớm, nhưng em vẫn nên tiếp tục học văn hóa và hỏi rõ điều kiện lao động với người lớn.",
      sources: [
        {
          statement:
            "Khoản 4 Điều 61 Bộ luật Lao động 2019: người học nghề, người tập nghề phải đủ 14 tuổi trở lên và có đủ sức khỏe phù hợp với yêu cầu học nghề, tập nghề.",
          sourceName: "Bộ luật Lao động 2019 — khoản 4 Điều 61",
          sourceUrl:
            "https://luatvietnam.vn/lao-dong/bo-luat-lao-dong-2019-so-45-2019-qh14-179015-d1.html",
          verifiedAt: "2026-12-31",
          needsReview: true,
        },
        {
          statement:
            "Chương XI Bộ luật Lao động 2019 (Điều 143–147): lao động chưa thành niên là người chưa đủ 18 tuổi; người từ đủ 15 tuổi đến chưa đủ 18 tuổi không được làm công việc hoặc làm việc tại nơi làm việc quy định tại Điều 147.",
          sourceName: "Bộ luật Lao động 2019 — Chương XI (lao động chưa thành niên)",
          sourceUrl:
            "https://luatvietnam.vn/lao-dong/bo-luat-lao-dong-2019-so-45-2019-qh14-179015-d1.html",
          verifiedAt: "2026-12-31",
          needsReview: true,
        },
      ],
    },
  ],

  ladder: [
    {
      id: "ladder-1",
      stepNo: "01",
      title: "Lớp 9 — Nền tảng",
      years: "Hiện tại",
      role: "Học sinh khám phá nghề",
      description: "Tập trung học văn hóa, đặc biệt là toán tỉ lệ và khoa học tự nhiên. Thử nấu các món đơn giản tại nhà dưới sự hướng dẫn của người lớn, ghi chép lại những gì học được sau mỗi lần vào bếp.",
    },
    {
      id: "ladder-2",
      stepNo: "02",
      title: "Phụ bếp / Học việc",
      years: "1 – 3 năm đầu",
      role: "Phụ bếp",
      description: "Làm quen với ca bếp thật: sơ chế, rửa rau, chuẩn bị nguyên liệu theo mise en place, nhận việc từ bếp trưởng. Phải đủ tuổi và đúng điều kiện lao động mới bắt đầu làm phụ bếp hoặc học việc.",
    },
    {
      id: "ladder-3",
      stepNo: "03",
      title: "Đầu bếp độc lập",
      years: "3 – 5 năm kinh nghiệm",
      role: "Đầu bếp phụ trách quầy",
      description: "Được giao một quầy riêng (quầy xào, quầy nấu, quầy lạnh) và chịu trách nhiệm chất lượng món của quầy đó trong giờ cao điểm. Bắt đầu được nếm thử, đánh giá và góp ý món.",
    },
    {
      id: "ladder-4",
      stepNo: "04",
      title: "Tổ trưởng / Bếp phó",
      years: "5 – 8 năm kinh nghiệm",
      role: "Tổ trưởng ca / Bếp phó",
      description: "Chia việc cho đội, soi món ở cửa bếp, hướng dẫn người mới. Ngoài tay nghề, còn phải biết sắp xếp công việc cho cả nhóm.",
    },
    {
      id: "ladder-5",
      stepNo: "05",
      title: "Bếp trưởng",
      years: "8+ năm kinh nghiệm",
      role: "Bếp trưởng điều hành",
      description: "Chịu trách nhiệm toàn bộ bếp: thực đơn, chi phí, tuyển dụng, đào tạo và an toàn thực phẩm.",
    },
  ],

  stickyNotes: [
    {
      id: "note-1",
      title: "Chuẩn bị thông tin thật",
      tone: "honey",
      body: "Trước khi nói chuyện, hãy tìm hiểu 3 việc thật: một ngày làm của đầu bếp, lộ trình học sau THCS và lương khởi điểm. Nói có số liệu thì bố mẹ dễ tin hơn.",
    },
    {
      id: "note-2",
      title: "Chứng minh bằng hành động",
      tone: "herb",
      body: "Đừng chỉ nói \"con ước mơ làm đầu bếp\". Hãy nấu một bữa cơm cho cả nhà, dọn quầy sạch, làm đều vài tuần rồi kể lại cho bố mẹ.",
    },
    {
      id: "note-3",
      title: "Đặt phương án dự phòng",
      tone: "accent",
      body: "Trình bày cả 2 phương án: nếu được học nghề ngay thì sao, nếu học THPT rồi mới vào nghề thì sao. Khi bố mẹ thấy bạn đã nghĩ kỹ cho cả hai, cuộc trò chuyện sẽ nhẹ nhàng hơn nhiều.",
    },
  ],

  sevenDays: [
    {
      id: "d1",
      day: 1,
      title: "Quan sát một bữa cơm nhà",
      body: "Ngồi xem người nấu trong gia đình làm một món, ghi lại thứ tự các bước: nguyên liệu chuẩn bị trước, món nào nấu trước, nêm nếm lúc nào. Hôm nay chưa cần nấu, chỉ xem và ghi lại.",
      minutes: 15,
    },
    {
      id: "d2",
      day: 2,
      title: "Rửa và sơ chế rau cùng người lớn",
      body: "Cùng người lớn rửa rau, nhặt lá hỏng, ngâm nước muối loãng theo hướng dẫn. Học cách nhận biết rau tươi qua màu lá, độ giòn và mùi. Rửa tay sạch trước khi bắt đầu.",
      minutes: 20,
      warning: "Dao cắt để người lớn phụ trách. Bạn chỉ dùng dao nhỏ khi có người lớn bên cạnh và đã được hướng dẫn cầm dao đúng cách.",
    },
    {
      id: "d3",
      day: 3,
      title: "Trộn một món gỏi đơn giản",
      body: "Làm món trộn nguội không qua lửa: gỏi rau củ hoặc trái cây trộn cùng sốt giấm đường. Luyện kỹ năng nêm theo tỉ lệ: thử một thìa, điều chỉnh từng chút, ghi lại tỉ lệ cuối cùng đã dùng.",
      minutes: 25,
    },
    {
      id: "d4",
      day: 4,
      title: "Học toán định lượng qua công thức",
      body: "Chọn một công thức cho 2 người ăn, tự tính sang 4 người và 6 người bằng phép nhân tỉ lệ. Ghi lại cách tính. Bài toán này giống phần tỉ lệ ở lớp 9, chỉ khác là tính xong có món để ăn.",
      minutes: 20,
    },
    {
      id: "d5",
      day: 5,
      title: "Dọn một quầy bếp nhỏ đúng chuẩn",
      body: "Sắp xếp lại một góc quầy bếp hoặc bàn ăn theo nguyên tắc mise en place: nguyên liệu nhóm này để cạnh nhau, dụng cụ dùng trước đặt gần tay nhất. Chụp lại trước và sau nếu muốn, rồi tự đánh giá chỗ nào còn bất tiện.",
      minutes: 20,
    },
    {
      id: "d6",
      day: 6,
      title: "Nấu một món chín hoàn toàn cùng người lớn",
      body: "Cùng người lớn nấu một món ăn chín hoàn toàn như canh rau, trứng chiên hoặc cơm rang. Bạn phụ trách trộn, nêm nếm và trình bày; người lớn phụ trách phần lửa và dao sắc. Nếm thử và ghi lại nhận xét trung thực.",
      minutes: 40,
      warning: "Bếp ga, chảo nóng và dầu sôi do người lớn trực tiếp phụ trách. Không tự ý bật bếp khi không có người lớn trong phòng.",
    },
    {
      id: "d7",
      day: 7,
      title: "Tổng kết tuần tập sự & trình bày với gia đình",
      body: "Xem lại ghi chép 6 ngày: món nào làm tốt, chỗ nào còn vụng. Chọn một món ưng ý nhất nấu lại cho cả nhà ăn, rồi kể cho bố mẹ nghe những gì mình đã làm được tuần này.",
      minutes: 30,
    },
  ],

  dishes: chefDishes,
};
