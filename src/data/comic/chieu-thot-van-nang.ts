import { withBasePath } from "@/lib/base-path";

/** Trang truyện "Chiếc thớt vạn năng" — sinh tự động từ scripts/build-thot-pages.mjs. */
export interface ThotPage {
  src: string;
  alt: string;
  text: string;
}

export const THOT_PAGES: ThotPage[] = [
  { src: withBasePath("/thot/pages/01.webp"), alt: "Bìa: chú Tám giơ chiếc thớt cũ như giơ cúp vô địch, Bống lo lắng nhìn theo.", text: "CHIẾC THỚT VẠN NĂNG Chuyện vui trong bếp chú Tám" },
  { src: withBasePath("/thot/pages/02.webp"), alt: "Chín giờ sáng, chú Tám khoe chiếc thớt đã theo chú mười năm với phụ bếp Bống.", text: "9 giờ sáng, bếp ăn trưa. Chú Tám khoe \"báu vật\" với phụ bếp mới. Em này theo chú 10 năm, cái gì cũng chặt! Dạ... nhìn là biết 10 năm ạ." },
  { src: withBasePath("/thot/pages/03.webp"), alt: "Chú Tám rửa gà sống dưới vòi, nước mang vi khuẩn bắn sang rổ dưa leo.", text: "TÓE! Trước khi chặt, chú cho gà đi tắm. Gà phải tắm kỹ thì mới thơm! Chú ơi! Nước văng qua rổ dưa rồi!" },
  { src: withBasePath("/thot/pages/04.webp"), alt: "Chú Tám chặt gà bôm bốp, Bống lấy nắp nồi làm khiên.", text: "BỐP! BỐP! BỐP! Chặt gà là phải có khí thế! Khí thế bay tới tận đây luôn!" },
  { src: withBasePath("/thot/pages/05.webp"), alt: "Chú Tám rút khăn trên vai quẹt thớt một đường rồi tuyên bố sạch bong.", text: "QUẸT! Cái khăn vắt vai xuất chiêu. Quẹt một phát... SẠCH BONG!" },
  { src: withBasePath("/thot/pages/06.webp"), alt: "Bống kể cái khăn đã lau mồ hôi, lau bàn rồi lau dép.", text: "XOẸT 1. Lau mồ hôi 2. Lau bàn 3. Lau... dép Khăn đó nãy chú lau mồ hôi, lau bàn, lau cả dép... Thì dép chú cũng sạch!" },
  { src: withBasePath("/thot/pages/07.webp"), alt: "Nhìn từ trên xuống: chú thái dưa leo ngay trên chiếc thớt vừa chặt gà sống.", text: "CỘP CỘP Món tiếp theo: gỏi dưa leo. Vẫn chiếc thớt đó, vẫn con dao đó. Gỏi mát ruột, lên bàn liền! Dưa leo ăn sống: không còn lần nấu nào để diệt vi khuẩn dính vào." },
  { src: withBasePath("/thot/pages/08.webp"), alt: "Phóng to mặt thớt: cả nhà vi khuẩn xách va li dọn sang dưa leo.", text: "Thứ mà mắt chú Tám không nhìn thấy... Anh em ơi, dọn nhà qua dưa leo! Có dao chở, khỏe re! Mấy cái rãnh này ấm cúng ghê." },
  { src: withBasePath("/thot/pages/09.webp"), alt: "Mắt Bống bốc lửa. Bống lao tới giật đĩa gỏi và hét dừng lại.", text: "DỪNG LẠIIII! Gỏi của chú! (quay chậm)" },
  { src: withBasePath("/thot/pages/10.webp"), alt: "Bống đưa ra ba chiếc thớt ba màu cho ba loại thực phẩm. Chú Tám kêu chỉ có hai tay.", text: "Thịt sống gà, heo, cá Rau củ rửa, cắt Đồ ăn ngay chín, gỏi, trái cây Mỗi loại một thớt ạ. Dao cũng vậy! Ba cái lận? Chú có hai tay thôi! Thì mỗi lần chú cầm một cái! Màu thớt là quy ước riêng của bếp này" },
  { src: withBasePath("/thot/pages/11.webp"), alt: "Chị Hạnh báo mười phút nữa đoàn kiểm tra tới. Chú Tám sốc đến đánh rơi vá.", text: "còn 10 phút 10 phút nữa có đoàn kiểm tra nha! HẢ?! KENG!" },
  { src: withBasePath("/thot/pages/12.webp"), alt: "Chú Tám dán giấy ba màu lên thớt cũ để làm thớt ba trong một.", text: "XÈO... XẸT Kế hoạch khẩn cấp: giấy màu và băng keo. Thớt BA TRONG MỘT. Chú đúng là thiên tài! Chú ơi... Bên dưới vẫn là một chiếc thớt, một lớp vi khuẩn." },
  { src: withBasePath("/thot/pages/13.webp"), alt: "Đúng mười phút sau, trưởng đoàn nhấc thớt lên, giấy màu bong ra lủng lẳng.", text: "KT BỘP Đúng 10 phút sau... Thớt nhà mình... đang thay da hả anh? Dạ... nó đang tuổi lớn." },
  { src: withBasePath("/thot/pages/14.webp"), alt: "Trưởng đoàn giải thích phải có dụng cụ riêng. Chú Tám cúi đầu nhận lỗi.", text: "KT Thịt sống một bộ, đồ ăn ngay một bộ. Giấy dán không tính! Tôi sai rồi. Tôi xin làm lại. Luật ATTP 2010, khoản 1 Điều 29: có dụng cụ, đồ chứa đựng riêng cho thực phẩm sống và thực phẩm chín." },
  { src: withBasePath("/thot/pages/15.webp"), alt: "Đĩa gỏi bị bỏ vào thùng. Thớt, dao được cọ rửa lại.", text: "Đĩa gỏi bị bỏ. Thớt, dao, bàn được rửa lại. Tiếc đĩa gỏi quá... Khách đau bụng còn tiếc hơn chú ơi." },
  { src: withBasePath("/thot/pages/16.webp"), alt: "Chú Tám rửa tay đầy bọt trong bồn. Bống cầm đồng hồ bắt đếm đủ hai mươi giây, và dặn đừng rửa gà sống.", text: "20 giây CHÀ CHÀ Xà phòng, chà đủ 20 giây. Chú đếm đi! Một... hai... ba... bảy... mười... HAI MƯƠI! Bống dặn thêm: gà sống đừng rửa dưới vòi, nước bắn mang vi khuẩn đi khắp nơi." },
  { src: withBasePath("/thot/pages/17.webp"), alt: "Chiếc thớt cũ được đóng khung treo tường, nghỉ hưu trong danh dự.", text: "NGHỈ HƯU TRONG DANH DỰ Thớt mòn, nhiều rãnh sâu khó rửa thì nên thay. 10 năm bên nhau... em đi nghỉ nhé. BỘP BỘP" },
  { src: withBasePath("/thot/pages/18.webp"), alt: "Chú Tám lại định chặt gà sống trên thớt trắng, cả bếp hét lên.", text: "KT Rồi! Thớt mới bóng loáng, mình chặt gà thôi! CHÚ TÁMMMM! (Thớt trắng là của đồ ĂN NGAY!)" },
  { src: withBasePath("/thot/pages/19.webp"), alt: "Sổ tay của Bống: năm điều nhớ để tránh nhiễm chéo.", text: "SỔ TAY CỦA BỐNG 1 Thịt, cá sống dùng thớt, dao riêng; đồ ăn ngay, kể cả gỏi, dùng bộ khác. 2 Xong đồ sống: rửa tay bằng xà phòng đủ 20 giây, rửa thớt và dao. 3 Đừng rửa gà sống dưới vòi: nước bắn mang vi khuẩn đi xa. 4 Khăn lau phải sạch, thay thường xuyên; đừng vắt vai lau mọi thứ. 5 Thớt mòn, rãnh sâu thì thay. Giấy màu không cứu được! Thớt sạch không phải là thớt trông sạch. Tham khảo: Luật ATTP 55/2010/QH12; WHO — Năm chìa khóa an toàn thực phẩm; khuyến cáo USDA." },
];
