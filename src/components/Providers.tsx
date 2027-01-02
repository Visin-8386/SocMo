"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { MotionConfig } from "motion/react";
import type { PropsWithChildren } from "react";
import { JourneyShell } from "@/components/layout/JourneyShell";
import { withBasePath } from "@/lib/base-path";

/**
 * Providers client: MotionConfig reducedMotion="user" + khung hành trình dùng chung
 * (Header, Sổ tay, Poster, state tiến trình) cho mọi trang.
 * layout.tsx giữ là Server Component; MotionConfig chỉ tắt animation
 * transform/layout — marquee/curtain/smooth-scroll tự xử lý bằng CSS media query.
 */
export function Providers({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const registeredRef = useRef(false);

  // Đăng ký service worker offline chỉ ở bản production (dev giữ nguyên để
  // không cache lẫn các bản sửa đang làm; lỗi đăng ký thì bỏ qua lặng).
  // Trên trang chủ (~1,8 MB khung phim mở đầu) trì hoãn 2,5 s để SW không
  // tranh băng thông với phim; các tuyến chặng đăng ký ngay như cũ.
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    let checkUpdate: (() => void) | null = null;
    const register = () => {
      if (registeredRef.current) return;
      registeredRef.current = true;
      navigator.serviceWorker
        .register(withBasePath("/sw.js"), { updateViaCache: "none" })
        .then((registration) => {
          // Kiểm tra bản worker mới mỗi lần quay lại tab để tránh kẹt bản cache cũ sau deploy.
          checkUpdate = () => {
            if (document.visibilityState === "visible") {
              registration.update().catch(() => {});
            }
          };
          document.addEventListener("visibilitychange", checkUpdate);
          registration.update().catch(() => {});
        })
        .catch(() => {
          /* offline là lớp dự phòng — lỗi thì trang vẫn chạy bình thường */
          registeredRef.current = false;
        });
    };
    const timer = window.setTimeout(() => {
      if (document.readyState === "complete") {
        register();
      } else {
        window.addEventListener("load", register, { once: true });
      }
    }, pathname === "/" ? 2500 : 0);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("load", register);
      if (checkUpdate) document.removeEventListener("visibilitychange", checkUpdate);
    };
  }, [pathname]);

  return (
    <MotionConfig reducedMotion="user">
      <JourneyShell>{children}</JourneyShell>
    </MotionConfig>
  );
}
