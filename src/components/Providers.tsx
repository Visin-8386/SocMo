"use client";

import { useEffect } from "react";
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
  // Đăng ký service worker offline chỉ ở bản production (dev giữ nguyên để
  // không cache lẫn các bản sửa đang làm; lỗi đăng ký thì bỏ qua lặng).
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker
        .register(withBasePath("/sw.js"), { updateViaCache: "none" })
        .then((registration) => {
          // Kiểm tra bản worker mới mỗi lần quay lại tab để tránh kẹt bản cache cũ sau deploy.
          const checkUpdate = () => {
            if (document.visibilityState === "visible") {
              registration.update().catch(() => {});
            }
          };
          document.addEventListener("visibilitychange", checkUpdate);
          registration.update().catch(() => {});
        })
        .catch(() => {
          /* offline là lớp dự phòng — lỗi thì trang vẫn chạy bình thường */
        });
    };
    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
      return () => window.removeEventListener("load", register);
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <JourneyShell>{children}</JourneyShell>
    </MotionConfig>
  );
}
