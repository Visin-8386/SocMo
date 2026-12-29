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
    titleLines: ["Viết nên ước mơ —", "Hành trình trở thành", "đầu bếp."],
    titleAccentIndex: 2,
    lead: "Không cần chờ đến khi tốt nghiệp mới bắt đầu. Hôm nay, bạn sẽ hiểu mình, bước vào một ca bếp thật, trang bị hành trang và vẽ bản đồ đi từ lớp 9 đến con đường của riêng bạn.",
    imageCaption: "Một ca bếp vào giờ cao điểm — nơi mỗi đĩa ăn là kết quả của hàng chục động tác nhỏ, chính xác.",
    imageCredit: "Minh họa biên tập · Hành trình Viết nên ước mơ",
  },

  chapters: [
    {
      id: "chapter-1",
      no: "01",
      label: "Hiểu mình",
      anchor: "muc-01",
      route: "/muc-01-hieu-minh",
      description: "Làm trắc nghiệm khám phá tố chất, xem Radar 5 tố chất và chọn điểm mạnh sẵn có.",
    },
    {
      id: "chapter-2",
      no: "02",
      label: "Khám phá",
      anchor: "muc-02",
      route: "/muc-02-kham-pha",
      description: "Bước vào một ca bếp thật: timeline một ngày, truyện tranh lật trang “Hộp mẫu biến mất”, bốn môi trường, phim ảnh với thực tế — và game Trạm Kiểm Duyệt Cửa Bếp (chơi để hoàn thành chặng).",
    },
    {
      id: "chapter-3",
      no: "03",
      label: "Hành trang",
      anchor: "muc-03",
      route: "/muc-03-hanh-trang",
      description: "Đánh giá mười hai kỹ năng nền của nghề trong balo ba ngăn, chọn hai kỹ năng rèn trước.",
    },
    {
      id: "chapter-4",
      no: "04",
      label: "Bản đồ tương lai",
      anchor: "muc-04",
      route: "/muc-04-ban-do-tuong-lai",
      description: "Chọn một trong ba lộ trình sau THCS, năm bậc thang sự nghiệp và cách nói chuyện với bố mẹ.",
    },
    {
      id: "chapter-5",
      no: "05",
      label: "Hành động",
      anchor: "muc-05",
      route: "/muc-05-hanh-dong",
      description: "Thử thách bảy ngày tập sự an toàn, viết kế hoạch cá nhân và tạo Hồ sơ ước mơ.",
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
    skillsCompleteCta: "Hoàn thành Mục 03 & ghi vào hồ sơ",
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
      tagline: "Thích biến món quen thành trải nghiệm mới.",
      description:
        "Bạn nghĩ đầu tiên về vẻ ngoài và câu chuyện của món ăn. Một đĩa cơm quen thuộc qua tay bạn sẽ có thêm màu sắc, họa tiết và một tên gọi khiến người ta muốn chụp ảnh trước khi ăn.",
      icon: "sparkles",
      brightSpot: "Ý tưởng trình bày món và khả năng kể câu chuyện bằng hình ảnh.",
      toGrow: "Cần luyện thêm tính nhất quán: món đẹp một lần dễ, đẹp đều mỗi ngày mới khó.",
      vector: { creativity: 3, taste: 1, pressure: 0.5, patience: 0.5, organization: 0 },
    },
    {
      id: "artisan",
      title: "Nghệ nhân hương vị",
      tagline: "Hạnh phúc nằm trong một thìa nước dùng vừa miệng.",
      description:
        "Bạn nhạy với mùi và vị hơn người thường. Chỉ cần nếm một lần, bạn biết món thiếu chua, thừa mặn hay cần thêm chút cay. Đây là tố chất của người làm món truyền thống và nghiên cứu công thức.",
      icon: "chef",
      brightSpot: "Cảm vị tinh tế và sự kiên nhẫn với từng công đoạn nhỏ.",
      toGrow: "Cần luyện thêm cách đo lường bằng số (gram, phút, độ) để vị ngon lặp lại được.",
      vector: { taste: 3, patience: 1, creativity: 0.5, organization: 0, pressure: 0 },
    },
    {
      id: "commander",
      title: "Chỉ huy vận hành",
      tagline: "Bình tĩnh điều phối cả một ca bếp bận rộn.",
      description:
        "Bạn nhìn thấy bức tranh toàn cảnh: món nào ra trước, ai làm việc gì, bàn nào đang chờ. Trong giờ cao điểm, người chỉ huy giữ cho mọi thứ chạy đúng nhịp mà vẫn thân thiện với đồng đội.",
      icon: "compass",
      brightSpot: "Tổ chức công việc và giao tiếp rõ ràng dưới áp lực.",
      toGrow: "Cần luyện thêm sự kiên nhẫn với người mới, để kỷ luật không thành cằn nhằn.",
      vector: { organization: 3, pressure: 3, patience: 1, creativity: 0, taste: 0.5 },
    },
    {
      id: "keeper",
      title: "Người gìn giữ lửa ấm",
      tagline: "Nấu ăn là cách bạn chăm sóc những người mình thương.",
      description:
        "Bạn đến với nghề bếp bằng tình cảm: bữa cơm nhà ngon, nồi canh của bà, ổ bánh mì buổi sáng. Sức mạnh của bạn là sự bền bỉ và cảm giác ấm áp mà người ăn nhận được qua từng món.",
      icon: "heart",
      brightSpot: "Sự tận tâm, chu đáo và khả năng tạo cảm giác được quan tâm.",
      toGrow: "Cần luyện thêm kiến thức nền (vệ sinh, định lượng) để tình cảm đi cùng chuyên môn.",
      vector: { patience: 3, taste: 0.5, creativity: 1, organization: 1, pressure: 1 },
    },
  ],

  quiz: [
    {
      id: "q1",
      question: "Cuối tuần rảnh một buổi chiều, bạn chọn làm gì?",
      context: "Chọn câu trả lời giống bạn nhất — không có đáp án sai.",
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
      context: "Mùi hương thường đánh thức ký ức của vị giác.",
      options: [
        {
          id: "q2-a",
          label: "Phở bò — mùi quế, hồi và nước dùng trong veo",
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
          label: "Bánh mì thịt nướng — vỏ giòn, nhân đầy đặn",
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
      question: "Mười năm nữa, hình ảnh nghề nghiệp nào khiến bạn tự hào nhất?",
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
    { id: "s-steady-hands", label: "Khéo tay, tỉ mỉ", description: "Cắt rau, gói bánh, trang trí — làm chậm mà chắc." },
    { id: "s-good-taste", label: "Nhớ vị tốt", description: "Ăn một món nhớ được vị của nó rất lâu, phân biệt được ngon – dở." },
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
        "Ca bếp bắt đầu trước khi khách đến rất lâu. Đầu bếp nhận nguyên liệu, kiểm tra từng loại: rau có dập không, thịt có đúng phần đã đặt không, sữa trứng còn hạn sử dụng không. Sau đó sơ chế theo kế hoạch của ngày — rửa, cắt, ướp — và cất trữ đúng ngăn nhiệt độ. Một ca bếp chạy êm thường bắt đầu từ khâu nhận hàng cẩn thận này.",
      tags: ["Nhận hàng", "Kiểm tra chất lượng", "Sơ chế"],
    },
    {
      id: "t-1100",
      time: "11:00",
      title: "Cao điểm trưa",
      summary: "Hàng chục đơn món cùng lúc, mỗi món chỉ có vài phút để ra lò.",
      detail:
        "Từ 11 giờ đến 13 giờ là lúc đông nhất. Phiếu gọi món đổ về liên tục, mỗi bàn một nhịp riêng. Bếp trưởng đọc phiếu, chia việc cho từng vị trí: người lo món xào, người lo món nấu, người lo món lạnh. Sai một chi tiết nhỏ — quên ít hành, món ra chậm — cả dây chuyền đều cảm nhận được. Đây là lúc kỹ năng quản lý thời gian quan trọng nhất.",
      tags: ["Đọc phiếu món", "Phối hợp đội", "Tốc độ"],
    },
    {
      id: "t-1400",
      time: "14:00",
      title: "Nghỉ giữa ca & kiểm kho",
      summary: "Ăn ca, dọn dẹp quầy, kiểm tra tồn kho cho ca tối.",
      detail:
        "Sau giờ trưa, bếp chậm lại. Đội bếp ăn ca cùng nhau, vệ sinh toàn bộ quầy, giặt khăn, kiểm tra tủ lạnh và lên danh sách nguyên liệu cần bổ sung cho ca tối. Đây cũng là lúc đầu bếp học cách bảo quản thực phẩm an toàn: chín sống riêng, nhiệt độ tủ lạnh dưới 5°C, nguyên liệu cũ dùng trước nguyên liệu mới.",
      tags: ["Vệ sinh quầy", "Kiểm kho", "An toàn thực phẩm"],
    },
    {
      id: "t-1830",
      time: "18:30",
      title: "Cao điểm tối",
      summary: "Ca tối thường đông và đa dạng hơn: gia đình, sinh nhật, hẹn hò.",
      detail:
        "Ca tối có nhịp khác ca trưa: khách đến theo bàn, nhiều món đặc biệt theo yêu cầu riêng, có bàn cần trang trí sinh nhật. Đầu bếp vừa nấu vừa kiểm tra chất lượng từng đĩa trước khi ra món — đây là công đoạn gọi là \"soi cửa bếp\" (the pass): nhìn màu sắc, độ nóng, vệ sinh miệng đĩa. Một chiếc đĩa bị lỗi được trả lại bếp ngay, không tiếc công.",
      tags: ["Kiểm tra thành phẩm", "Món đặc biệt", "Phục vụ bàn"],
    },
    {
      id: "t-2200",
      time: "22:00",
      title: "Tổng vệ sinh & chốt bếp",
      summary: "Rửa chén nồi, khóa ga, chốt sổ nguyên liệu và ghi lại sự cố trong ca.",
      detail:
        "Khi khách cuối cùng ra về, bếp mới thực sự xong việc. Toàn bộ dụng cụ được rửa và cất đúng chỗ, sàn được quét lau, ga được khóa, tủ lạnh được kiểm tra nhiệt độ lần cuối. Bếp trưởng ghi sổ: hôm nay món nào bán chạy, nguyên liệu nào sắp hết, có sự cố gì cần rút kinh nghiệm. Bếp sạch cuối ca là dấu hiệu của một đội bếp chuyên nghiệp.",
      tags: ["Vệ sinh cuối ca", "Khóa bếp", "Ghi sổ"],
    },
  ],

  environments: [
    {
      id: "env-fine-dining",
      title: "Nhà hàng 5 sao",
      subtitle: "Kỷ luật cao, học hỏi nhanh",
      imageCaption: "Quầy bếp mở với hệ thống đèn soi đĩa của nhà hàng cao cấp.",
      frontText: "Mỗi món ăn là một tác phẩm nhỏ: nguyên liệu chọn lọc, trình bày cầu kỳ, phục vụ chuẩn mực. Đây là nơi bạn học được tiêu chuẩn cao nhất của nghề.",
      pros: ["Quy trình bài bản, học được từ đầu bếp giỏi", "Cơ hội làm việc ở nhiều quốc gia", "Thu nhập và lộ trình thăng tiến rõ ràng"],
      cons: ["Áp lực giờ cao điểm rất lớn", "Quy định khắt khe về đồng phục, tác phong", "Những ngày lễ Tết gần như không được nghỉ"],
    },
    {
      id: "env-bakery",
      title: "Tiệm bánh",
      subtitle: "Ngọt ngào nhưng đúng miligam",
      imageCaption: "Quầy bánh với lò nướng và khay bánh vừa ra lò.",
      frontText: "Làm bánh là sự kết hợp giữa nấu ăn và khoa học: cân từng gam bột, canh từng độ lò. Sản phẩm làm ra thơm ngon, nhưng không có chỗ cho sự tùy tiện.",
      pros: ["Sản phẩm đẹp, dễ chụp ảnh và chia sẻ", "Kỹ năng cân đo chính xác áp dụng được nhiều ngành", "Một số tiệm bánh có giờ làm linh hoạt hơn"],
      cons: ["Nhiều tiệm bắt đầu từ 4–5 giờ sáng", "Lỗi nhỏ về nhiệt độ hay tỉ lệ là hỏng cả mẻ", "Đứng lâu, môi trường nóng gần lò"],
    },
    {
      id: "env-school",
      title: "Bếp trường học",
      subtitle: "Nấu cho hàng trăm bạn nhỏ mỗi ngày",
      imageCaption: "Bếp ăn trường học với khay cơm được chia phần sẵn sàng.",
      frontText: "Khách hàng là học sinh: cần ngon, đủ chất và tuyệt đối an toàn. Công việc lặp lại theo thực đơn tuần, đòi hỏi tính kiên nhẫn và trách nhiệm cao.",
      pros: ["Giờ giấc ổn định theo lịch trường", "Môi trường quen thuộc với lứa tuổi học sinh", "Ý nghĩa nhân văn: nuôi dưỡng trẻ em mỗi ngày"],
      cons: ["Số lượng suất ăn lớn, ít không gian sáng tạo món mới", "Tiêu chuẩn an toàn thực phẩm rất nghiêm", "Lương thường thấp hơn nhà hàng thương mại"],
    },
    {
      id: "env-small-eatery",
      title: "Quán ăn nhỏ",
      subtitle: "Gần gũi, đa năng, học nghề nhanh",
      imageCaption: "Quầy quán ăn gia đình với nồi phở bốc khói nghi ngút.",
      frontText: "Từ chủ quán đến phụ bếp đều làm mọi việc: sơ chế, nấu, bưng bê, tính tiền. Bạn học được toàn bộ nghề trong thời gian ngắn, nhưng cũng vất vả không kém.",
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
      reality: "Đầu bếp đứng 8–10 tiếng, bê nồi nặng, chịu nóng và lạnh luân phiên. Thể lực bền bỉ và tư thế lao động đúng là một phần của nghề, cần rèn luyện như vận động viên.",
    },
    {
      id: "m5",
      claim: "Nấu ăn ngon là do \"có năng khiếu\" thiên bẩm.",
      reality: "Cảm vị tốt giúp bạn nhanh hơn, nhưng phần lớn kỹ năng bếp là luyện tập có phương pháp: cắt đúng kỹ thuật, nêm theo quy trình, ghi chép tỉ lệ. Người thường vẫn nấu ngon nếu được hướng dẫn đúng.",
    },
    {
      id: "m6",
      claim: "Học nghề bếp thì chỉ quanh quẩn trong bếp.",
      reality: "Từ bếp có nhiều hướng đi: quản lý nhà hàng, nghiên cứu công thức cho chuỗi cửa hàng, dạy nghề, sáng tạo nội dung ẩm thực, kinh doanh thực phẩm. Bếp là điểm bắt đầu, không phải điểm dừng duy nhất.",
    },
  ],

  opportunities: [
    "Nghề luôn cần người: con người cần ăn uống mỗi ngày, nhà hàng, trường học, bệnh viện và bếp ăn cơ quan đều cần đầu bếp có tay nghề.",
    "Nhiều hướng đi từ một nghề gốc: bếp trưởng, thợ bánh, nghiên cứu công thức cho chuỗi cửa hàng, đào tạo nghề, quản lý nhà hàng hay sáng tạo nội dung ẩm thực.",
    "Học theo hướng thực hành: kỹ năng bếp tiến bộ rõ rệt qua từng ca làm thật, người học được nhìn thấy kết quả ngay trong món ăn.",
    "Cơ hội mở rộng ra quốc tế: bằng cấp và kinh nghiệm bếp được nhiều chuỗi nhà hàng nước ngoài công nhận khi có tiếng Anh và tay nghề vững.",
  ],

  challenges: [
    "Đứng lâu, chịu nóng gần bếp và làm việc theo ca tối; những ngày lễ Tết, khi người khác nghỉ thì bếp lại đông khách nhất.",
    "Áp lực tốc độ trong giờ cao điểm: nhiều món cùng lúc, chỉ một phút chậm là cả bàn khách chờ đợi.",
    "Kỷ luật vệ sinh và an toàn thực phẩm rất nghiêm: sai sót nhỏ về nhiệt độ hay tách sống – chín đều có hậu quả thật.",
    "Thu nhập khởi điểm thường chưa cao và cạnh tranh việc làm ở phân khúc nhà hàng cao cấp khá lớn, đòi hỏi kiên trì tích lũy tay nghề.",
  ],

  skillGroups: [
    {
      id: "group-foundation",
      title: "Kiến thức nền tảng",
      shortTitle: "Nền tảng",
      description: "Những kiến thức học ở trường phổ thông, dùng trực tiếp trong bếp nếu biết cách nối chúng với nhau.",
    },
    {
      id: "group-craft",
      title: "Kỹ năng chuyên môn",
      shortTitle: "Chuyên môn",
      description: "Tay nghề cốt lõi quyết định món ăn ra lò có ngon, an toàn và đúng chuẩn hay không.",
    },
    {
      id: "group-soft",
      title: "Kỹ năng mềm",
      shortTitle: "Kỹ năng mềm",
      description: "Cách làm việc với người và với chính mình trong môi trường áp lực cao của ca bếp.",
    },
  ],

  skills: [
    { id: "sk-math-ratio", groupId: "group-foundation", label: "Toán tỉ lệ & định lượng", description: "Nhân công thức từ 2 người ăn lên 20 người ăn mà vị không đổi." },
    { id: "sk-food-science", groupId: "group-foundation", label: "Khoa học thực phẩm cơ bản", description: "Hiểu vì sao thịt chín ở nhiệt độ nào, rau vì sao đổi màu khi nấu quá tay." },
    { id: "sk-english-terms", groupId: "group-foundation", label: "Tiếng Anh thuật ngữ bếp", description: "Đọc được thực đơn, công thức và tên dụng cụ bằng tiếng Anh." },
    { id: "sk-food-safety", groupId: "group-foundation", label: "An toàn vệ sinh thực phẩm", description: "Biết nguyên tắc chín – sống riêng, bảo quản lạnh và vệ sinh tay, quầy.", priority: 1 },
    { id: "sk-knife", groupId: "group-craft", label: "Cầm dao & sơ chế an toàn", description: "Cắt thái nhanh, đều tay mà không đứt tay, đúng tư thế gập ngón.", priority: 2 },
    { id: "sk-fire-control", groupId: "group-craft", label: "Kiểm soát lửa & nhiệt độ", description: "Đọc được độ nóng của chảo, chỉnh lửa cho chín đều trong mà không cháy ngoài." },
    { id: "sk-seasoning", groupId: "group-craft", label: "Nêm nếm & cân bằng vị", description: "Nếm và điều chỉnh mặn – chua – ngọt – cay theo trình tự hợp lý." },
    { id: "sk-mise-en-place", groupId: "group-craft", label: "Sắp xếp quầy mise en place", description: "Mọi nguyên liệu sẵn sàng trong tầm tay trước giờ cao điểm.", priority: 3 },
    { id: "sk-time-rush", groupId: "group-soft", label: "Quản lý thời gian ca cao điểm", description: "Biết món nào làm trước, món nào chờ, để mọi món ra cùng lúc còn nóng.", priority: 4 },
    { id: "sk-calm-pressure", groupId: "group-soft", label: "Giữ bình tĩnh dưới áp lực", description: "Phiếu món dồn dập vẫn làm đúng quy trình, không làm ẩu cho nhanh." },
    { id: "sk-team-communicate", groupId: "group-soft", label: "Phối hợp & giao tiếp nhóm", description: "Báo cáo rõ ràng: \"Bàn 7, phở tái, ít hành\" — ngắn, đúng, không gây hiểu lầm." },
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
      title: "Trung học nghề — vừa học văn hóa, vừa học nghề",
      filter: "early-work",
      duration: "3 năm, cùng cấp học với THPT",
      costLabel: "Cần trao đổi cụ thể với trường tại địa phương",
      description:
        "Bậc học mới theo Luật Giáo dục nghề nghiệp số 124/2025/QH15 (hiệu lực từ 01/01/2026): cùng cấp học với THPT, học 3 năm, vừa học văn hóa vừa học nghề. Bên cạnh đó, trung cấp (thường gọi là “hệ 9+”) còn được tuyển học sinh tốt nghiệp THCS đến hết 31/12/2030, trừ lĩnh vực sức khỏe. Hãy kiểm tra xem trường nghề tại địa phương của bạn đã tuyển sinh trung học nghề ngành bếp chưa.",
      pros: ["Vào nghề sớm nhưng vẫn học văn hóa song song", "Tích lũy kinh nghiệm thực hành trong thời gian học", "Sau khi tốt nghiệp vẫn có thể liên thông lên cao đẳng, đại học"],
      watchOut: "Khả năng tuyển sinh của từng trường tại địa phương khác nhau. Cần xác nhận trực tiếp với trường và so sánh chương trình thực hành bếp thật của trường.",
      sources: [
        {
          statement: "Trung học nghề là bậc học cùng cấp THPT, đào tạo 3 năm theo Luật Giáo dục nghề nghiệp 124/2025/QH15 hiệu lực 01/01/2026.",
          sourceName: "Luật Giáo dục nghề nghiệp số 124/2025/QH15",
          needsReview: true,
        },
        {
          statement: "Trung cấp còn được tuyển học sinh tốt nghiệp THCS đến hết 31/12/2030, trừ lĩnh vực sức khỏe.",
          sourceName: "Luật Giáo dục nghề nghiệp số 124/2025/QH15",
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
      costLabel: "Cân bằng — một số nơi vừa học vừa làm",
      description:
        "Học các khóa sơ cấp ngắn hạn về bếp Việt, bếp Âu, bánh hoặc pha chế, kết hợp học nghề và tập nghề tại quán ăn, nhà hàng. Theo Bộ luật Lao động 2019, người học nghề, tập nghề để làm việc cho người sử dụng lao động phải từ đủ 14 tuổi; người dưới 18 tuổi bị giới hạn công việc được làm và giờ làm việc, đồng thời được khuyến khích tiếp tục học văn hóa.",
      pros: ["Thời gian ngắn, thử được nghề thật trước khi quyết định đường dài", "Vừa học vừa làm, giảm áp lực tài chính cho gia đình", "Dễ chuyển sang lộ trình khác khi đã có nền"],
      watchOut: "Chứng chỉ sơ cấp có giá trị nhất định khi bắt đầu; hãy coi đây là bước thử và tích lũy, đồng thời vẫn duy trì việc học văn hóa.",
      sources: [
        {
          statement: "Người học nghề, tập nghề để làm việc cho người sử dụng lao động phải từ đủ 14 tuổi (Điều 61 Bộ luật Lao động 2019); người dưới 18 tuổi bị giới hạn công việc và giờ làm việc.",
          sourceName: "Bộ luật Lao động 2019, Điều 61",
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
      description: "Làm quen với nhịp ca bếp thật: sơ chế, rửa rau, chuẩn bị nguyên liệu theo mise en place. Đây là giai đoạn học kỷ luật quầy, nhịp độ và cách nhận việc từ bếp trưởng. Việc làm phụ bếp/học việc chỉ bắt đầu khi đủ tuổi và đáp ứng các điều kiện lao động theo luật.",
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
      description: "Chia việc cho đội, kiểm tra chất lượng thành phẩm ở cửa bếp, đào tạo người mới. Người ở nấc này vừa giỏi tay nghề, vừa giỏi điều phối con người.",
    },
    {
      id: "ladder-5",
      stepNo: "05",
      title: "Bếp trưởng",
      years: "8+ năm kinh nghiệm",
      role: "Bếp trưởng điều hành",
      description: "Chịu trách nhiệm toàn bộ bếp: thực đơn, chi phí, tuyển dụng và đào tạo đội ngũ, tiêu chuẩn an toàn thực phẩm. Bếp trưởng giỏi là người biến một đội bếp thành một tập thể nhịp nhàng.",
    },
  ],

  stickyNotes: [
    {
      id: "note-1",
      title: "Chuẩn bị thông tin thật",
      tone: "honey",
      body: "Trước khi nói chuyện, hãy tìm hiểu ba thông tin thật về nghề: một ngày làm việc của đầu bếp, các lộ trình học sau THCS, và mức lương khởi điểm. Bố mẹ tin những điều có thật, không tin những lời hứa suông.",
    },
    {
      id: "note-2",
      title: "Chứng minh bằng hành động",
      tone: "herb",
      body: "Đừng chỉ nói \"con ước mơ làm đầu bếp\". Hãy nấu một bữa cơm cho cả nhà, dọn quầy sạch sẽ, và duy trì việc này vài tuần. Hành động đều đặn thuyết phục hơn mọi lời nói.",
    },
    {
      id: "note-3",
      title: "Đặt phương án dự phòng",
      tone: "accent",
      body: "Trình bày cả hai phương án: nếu được học nghề ngay thì sao, nếu học THPT rồi mới vào nghề thì sao. Khi bố mẹ thấy bạn đã nghĩ kỹ cho cả hai, cuộc trò chuyện sẽ nhẹ nhàng hơn nhiều.",
    },
  ],

  sevenDays: [
    {
      id: "d1",
      day: 1,
      title: "Quan sát một bữa cơm nhà",
      body: "Ngồi xem người nấu trong gia đình làm một món, ghi lại thứ tự các bước: nguyên liệu chuẩn bị trước, món nào nấu trước, nêm nếm lúc nào. Không cần đụng tay hôm nay — chỉ quan sát và ghi chép như một đầu bếp thực thụ ghi sổ ca.",
      minutes: 15,
    },
    {
      id: "d2",
      day: 2,
      title: "Rửa và sơ chế rau cùng người lớn",
      body: "Cùng người lớn rửa rau, nhặt lá hỏng, ngâm nước muối loãng theo hướng dẫn. Học cách nhận biết rau tươi qua màu lá, độ giòn và mùi. Rửa tay sạch trước khi bắt đầu — quy tắc đầu tiên của mọi ca bếp.",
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
      body: "Chọn một công thức cho 2 người ăn, tự tính sang 4 người và 6 người bằng phép nhân tỉ lệ. Ghi lại cách tính. Đây chính là bài toán tỉ lệ trong chương trình lớp 9, chỉ khác là được ăn kết quả.",
      minutes: 20,
    },
    {
      id: "d5",
      day: 5,
      title: "Dọn một quầy bếp nhỏ đúng chuẩn",
      body: "Sắp xếp lại một góc quầy bếp hoặc bàn ăn theo nguyên tắc mise en place: nguyên liệu nhóm này để cạnh nhau, dụng cụ dùng trước đặt gần tay nhất. Chụp lại trước – sau nếu muốn, rồi tự đánh giá chỗ nào còn bất tiện.",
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
      body: "Ngồi lại xem ghi chép 6 ngày: món nào làm tốt, kỹ thuật nào còn vụng. Chọn một món tâm đắc nhất để trình bày lại với gia đình trong bữa cơm chung. Đây là bước đầu tiên của \"bí kíp nói chuyện với bố mẹ\": chứng minh bằng hành động thật.",
      minutes: 30,
    },
  ],

  dishes: chefDishes,
};
