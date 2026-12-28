"use client";

import { MonitorSmartphone, X } from "lucide-react";

interface SharedDeviceBannerProps {
  visible: boolean;
  /** Tên học sinh đã lưu (nếu có) để nhắc đúng người trên máy dùng chung. */
  studentName?: string;
  onStartNewSession: () => void;
  onDismiss: () => void;
}

/**
 * Nhắc nhẹ trên máy dùng chung lớp học: chỉ hiện khi phát hiện dữ liệu
 * phiên học sinh trước đã lưu. Không che màn hình, không chặn thao tác.
 */
export function SharedDeviceBanner({
  visible,
  studentName,
  onStartNewSession,
  onDismiss,
}: SharedDeviceBannerProps) {
  if (!visible) return null;

  return (
    <div className="relative z-40 border-b border-hairline bg-[#FEF3DC] text-ink">
      <div className="mx-auto flex w-full max-w-wide flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 sm:px-5 lg:px-8">
        <p className="flex min-w-0 flex-1 items-center gap-2 text-[13px] leading-snug sm:text-sm">
          <MonitorSmartphone className="h-4 w-4 shrink-0 text-honey" strokeWidth={1.5} aria-hidden="true" />
          <span>
            Đang mở hồ sơ đã lưu{studentName ? ` của ${studentName}` : ""} — Tiếp tục, hay bắt đầu phiên mới?
          </span>
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onStartNewSession}
            className="min-h-11 rounded-full bg-ink px-4 font-mono text-[11px] uppercase tracking-[0.12em] text-paper transition-transform active:scale-[0.98]"
          >
            Phiên mới
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tiếp tục với dữ liệu đã lưu"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-hairline bg-paper text-ink-muted transition-transform active:scale-[0.98]"
          >
            <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
