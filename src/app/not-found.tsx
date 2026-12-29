import Link from "next/link";
import { ArrowRight, Compass } from "lucide-react";
import { Island } from "@/components/journey/sky/Island";

/** Trang 404 cũng nằm trong thế giới đảo nổi để không có trang nào lệch tông. */
export default function NotFound() {
  return (
    <section className="sky-world" aria-labelledby="not-found-title">
      <div className="mx-auto flex min-h-[min(72svh,620px)] max-w-wide flex-col items-center justify-center gap-6 px-4 py-14 text-center">
        <div className="w-[min(240px,55vw)]" aria-hidden="true">
          <Island theme="sa-mac" />
        </div>
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/85 px-4 py-1.5 text-xs font-bold text-[#1b78c2] shadow-sm">
            <Compass size={15} aria-hidden="true" /> Lạc đảo rồi nha
          </p>
          <h1 id="not-found-title" className="island-banner-title mt-4">
            404 · Không tìm thấy hòn đảo này
          </h1>
          <p className="mx-auto mt-3 max-w-[48ch] rounded-2xl border-2 border-white/90 bg-white/80 px-5 py-3 text-sm font-semibold text-[#164a74]">
            Đường dẫn này không tồn tại hoặc đã được chuyển đi. Cùng quay về bản đồ 5 hòn đảo nhé!
          </p>
        </div>
        <Link href="/" className="sky-cta" style={{ marginTop: 0 }}>
          Về đảo chính
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
