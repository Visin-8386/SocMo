"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

interface MaskRevealProps {
  lines: string[];
  /** Chỉ số dòng được in nghiêng + nhấn màu cam (dòng kết của tiêu đề). */
  accentIndex?: number;
  accentClassName?: string;
  className?: string;
  lineClassName?: string;
  /** true: kích hoạt khi cuộn tới (whileInView) · false: chạy ngay khi mount (hero). */
  inView?: boolean;
  delay?: number;
}

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Reveal chữ theo từng dòng từ baseline.
 * Wrapper overflow-hidden bắt buộc đệm dọc py-[0.1em] -my-[0.1em]
 * để không cắt đỉnh dấu tiếng Việt (Ắ, Ố, Ớ, Ứ, Đ...) trên mọi hệ điều hành.
 */
export function MaskReveal({
  lines,
  accentIndex,
  accentClassName = "text-accent italic",
  className,
  lineClassName,
  inView = false,
  delay = 0,
}: MaskRevealProps) {
  return (
    <span className={cn("block", className)}>
      {lines.map((line, index) => {
        const transition = {
          duration: 0.85,
          ease: EASE,
          delay: delay + index * 0.1,
        };
        return (
          <span
            key={`${line}-${index}`}
            className="block overflow-hidden py-[0.12em] -my-[0.12em]"
          >
            {inView ? (
              <motion.span
                className={cn(
                  "block will-change-transform",
                  index === accentIndex && accentClassName,
                  lineClassName,
                )}
                initial={{ y: "110%" }}
                whileInView={{ y: "0%" }}
                viewport={{ once: true, margin: "-12% 0px" }}
                transition={transition}
              >
                {line}
              </motion.span>
            ) : (
              // Hero: CSS keyframes thuần — chữ không chờ hydration, vẫn hiện khi JS lỗi.
              <span
                className={cn(
                  "mask-reveal-line block",
                  index === accentIndex && accentClassName,
                  lineClassName,
                )}
                style={{ animationDelay: `${delay + index * 0.1}s` }}
              >
                {line}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
