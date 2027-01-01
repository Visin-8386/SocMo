import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileCheck2, Mail, ShieldCheck } from "lucide-react";
import { CONTACT_EMAIL, CONTENT_VERIFIED_AT, formatVerifiedDate } from "@/lib/content-meta";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Về nội dung & đính chính — Viết lên ước mơ",
    description:
      "Nguồn tham khảo, ngày kiểm chứng, quy trình duyệt nội dung và cách báo lỗi/đính chính của website hướng nghiệp Viết lên ước mơ.",
    path: "/ve-noi-dung",
  }),
};

const SOURCES = [
  {
    name: "Luật Giáo dục nghề nghiệp số 124/2025/QH15 (hiệu lực từ 01/01/2026)",
    url: "https://congbao.chinhphu.vn/van-ban/luat-so-124-2025-qh15-468685.htm",
    note: "Bậc trung học nghề; tuyển sinh trung cấp với người hoàn thành THCS đến hết 31/12/2030, trừ ngành sức khỏe.",
  },
  {
    name: "Thông tư 79/2026/TT-BGDĐT — Quy chế đào tạo giáo dục nghề nghiệp",
    url: "https://vanban.chinhphu.vn/?pageid=27160&docid=219646",
    note: "Chương trình trung học nghề 3 năm; khối lượng tối thiểu 90 tín chỉ (bậc 3) hoặc 100 tín chỉ (bậc 4).",
  },
  {
    name: "Bộ luật Lao động 2019 — Điều 61 khoản 4 và Chương XI",
    url: "https://luatvietnam.vn/lao-dong/bo-luat-lao-dong-2019-so-45-2019-qh14-179015-d1.html",
    note: "Người học nghề, tập nghề phải đủ 14 tuổi và đủ sức khỏe; người chưa đủ 18 tuổi là lao động chưa thành niên.",
  },
  {
    name: "WHO — Five keys to safer food",
    url: "https://www.who.int/activities/promoting-safe-food-handling/five-key-to-safer-food",
    note: "Giữ sạch; tách sống – chín; nấu chín kỹ (phần trong đạt khoảng 70°C); giữ nóng trên 60°C, giữ lạnh dưới 5°C; dùng nước và nguyên liệu an toàn.",
  },
  {
    name: "USDA FSIS — Safe Temperature Chart",
    url: "https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/safe-temperature-chart",
    note: "Thịt nguyên miếng 63°C và nghỉ 3 phút; thịt xay/nhồi 71°C; gia cầm 74°C.",
  },
  {
    name: "Quyết định 1246/QĐ-BYT (2017) — Bộ Y tế",
    url: "https://luatvietnam.vn/y-te/quyet-dinh-1246-qd-byt-bo-y-te-113551-d1.html",
    note: "Lưu mẫu thức ăn ở 2–8°C, ít nhất 24 giờ (bếp ăn tập thể từ 30 suất). 2–8°C là chuẩn lưu mẫu, khác với chuẩn giữ lạnh món ăn dưới 5°C.",
  },
] as const;

export default function VeNoiDungPage() {
  return (
    <section className="sky-chapter island-theme-quan-an scroll-mt-20 bg-paper text-ink">
      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-5 lg:px-8 lg:py-16">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 font-mono text-[12px] uppercase tracking-[0.12em] text-accent-deep underline underline-offset-2"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          Về trang chủ
        </Link>

        <p className="mt-8 font-mono text-[12px] uppercase tracking-[0.12em] text-accent-deep">
          Viết lên ước mơ · Thông tin biên soạn
        </p>
        <h1 className="mt-3 font-display text-[clamp(2rem,6vw,3rem)] font-medium leading-[1.1] text-ink">
          Về nội dung &amp; <span className="italic text-accent">đính chính</span>
        </h1>
        <p className="mt-4 max-w-[62ch] text-[15px] leading-relaxed text-ink-muted sm:text-base">
          Đây là phần ghi chú về cách nội dung của website được biên soạn, đối chiếu
          nguồn và tiếp nhận báo lỗi. Nội dung mang tính tham khảo hướng nghiệp cho học
          sinh lớp 9, không thay thế tư vấn trực tiếp của giáo viên hay chuyên gia.
        </p>

        <div className="mt-10 rounded-3xl border border-hairline bg-white/80 p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-display text-xl font-medium">
            <FileCheck2 className="h-5 w-5 text-accent" strokeWidth={1.5} aria-hidden="true" />
            Nội dung được biên soạn thế nào?
          </h2>
          <ul className="mt-4 space-y-3 text-[15px] leading-relaxed text-ink-muted">
            <li>
              Nội dung Chủ đề 01 — Đầu bếp được biên soạn cho dự án giáo dục{" "}
              <strong className="font-medium text-ink">Viết lên ước mơ</strong>, gồm 5
              chặng trải nghiệm, truyện tranh ngắn và mini-game mô phỏng.
            </li>
            <li>
              Các thông tin pháp lý (lộ trình học, độ tuổi học nghề), nhiệt độ an toàn
              thực phẩm và ghi chú lưu mẫu đều có nguồn tham khảo kèm theo. Ngày kiểm
              chứng gần nhất:{" "}
              <strong className="font-medium text-ink">
                {formatVerifiedDate(CONTENT_VERIFIED_AT)}
              </strong>
              .
            </li>
            <li>
              Những mục còn gắn nhãn{" "}
              <strong className="font-medium text-ink">“Cần giáo viên/phụ huynh duyệt”</strong>{" "}
              cần được đối chiếu lại với văn bản gốc trước khi dùng chính thức trong lớp
              học hoặc khi phát hành bản mới.
            </li>
            <li>
              Website không có tài khoản, không quảng cáo và không lưu dữ liệu học sinh
              lên máy chủ; tiến trình chỉ nằm trong trình duyệt của em.
            </li>
          </ul>
        </div>

        <div className="mt-8 rounded-3xl border border-hairline bg-white/80 p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-display text-xl font-medium">
            <ShieldCheck className="h-5 w-5 text-accent" strokeWidth={1.5} aria-hidden="true" />
            Nguồn tham khảo chính
          </h2>
          <ul className="mt-4 space-y-4">
            {SOURCES.map((source) => (
              <li key={source.name} className="text-[14.5px] leading-relaxed">
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="font-medium text-accent-deep underline underline-offset-2"
                >
                  {source.name}
                </a>
                <p className="mt-1 text-ink-muted">{source.note}</p>
              </li>
            ))}
          </ul>
          <p className="mt-5 rounded-2xl bg-linen px-4 py-3 text-[13.5px] leading-relaxed text-ink-muted">
            Mini-game Trạm Kiểm Duyệt Cửa Bếp có 10 món tình huống; bản tóm tắt trong dữ
            liệu hồ sơ gồm 5 món tiêu biểu (Phở Bò Tái, Cơm Tấm Sườn Bì Chả, Bánh Mì Thịt
            Nướng, Bún Chả Hà Nội, Gỏi Cuốn Tôm Thịt). Các món trong game là tình huống mô
            phỏng để luyện quan sát, không phải công thức chế biến hay hướng dẫn bảo quản
            đầy đủ.
          </p>
        </div>

        <div className="mt-8 rounded-3xl border border-dashed border-accent/50 bg-[#FDECE6]/60 p-6 sm:p-8">
          <h2 className="flex items-center gap-2 font-display text-xl font-medium">
            <Mail className="h-5 w-5 text-accent" strokeWidth={1.5} aria-hidden="true" />
            Báo lỗi &amp; đính chính
          </h2>
          {CONTACT_EMAIL ? (
            <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
              Nếu thấy chi tiết cần sửa (ngày hiệu lực, mốc nhiệt độ, số liệu, lỗi chính
              tả…), em hoặc thầy cô vui lòng gửi về{" "}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-medium text-accent-deep underline underline-offset-2"
              >
                {CONTACT_EMAIL}
              </a>
              , ghi rõ tên mục và nguồn đối chiếu để nhóm biên soạn kiểm tra lại.
            </p>
          ) : (
            <>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-muted">
                Hiện website chưa có email liên hệ chính thức. Nếu thầy cô hoặc các em
                thấy chi tiết cần sửa (ngày hiệu lực, mốc nhiệt độ, số liệu, lỗi chính
                tả…), vui lòng báo trực tiếp cho người phụ trách chương trình để nội dung
                được kiểm tra và cập nhật.
              </p>
              <p className="mt-3 text-[14.5px] leading-relaxed text-ink-muted">
                Khi gửi báo lỗi, vui lòng ghi rõ tên mục, nội dung đang hiển thị và nguồn
                đối chiếu (văn bản luật, hướng dẫn của WHO/USDA hoặc tài liệu của trường).
              </p>
            </>
          )}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-sm font-medium text-paper"
          >
            Khám phá hành trình
          </Link>
          <Link
            href="/muc-03-ban-do-tuong-lai"
            className="inline-flex min-h-11 items-center rounded-full border border-control px-5 text-sm font-medium text-ink"
          >
            Xem bản đồ tương lai
          </Link>
        </div>
      </div>
    </section>
  );
}
