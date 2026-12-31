"use client";

import { useRef, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { ShieldCheck, Sparkles, X } from "lucide-react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { hasStudentName } from "@/types/career";
import { sound } from "@/lib/sound";

const NAME_MAX_LENGTH = 40;

interface StudentNamePromptProps {
  initialName: string;
  onSubmit: (name: string) => void;
  onClose: () => void;
}

/**
 * Bước bắt buộc trước khi mở Hồ sơ ước mơ: học sinh nhập Tên & Lớp để in lên chứng chỉ.
 * Component được mount lại mỗi lần mở nên state nhập luôn sạch — không cần effect đồng bộ.
 * Dữ liệu chỉ lưu trên thiết bị này; có thể đóng để quay lại nhập sau.
 */
export function StudentNamePrompt({
  initialName,
  onSubmit,
  onClose,
}: StudentNamePromptProps) {
  const [name, setName] = useState(() =>
    hasStudentName(initialName) ? initialName.trim() : "",
  );
  const [touched, setTouched] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const trapRef = useFocusTrap<HTMLDivElement>({
    active: true,
    onEscape: onClose,
    initialFocusRef: inputRef,
  });

  const trimmed = name.trim();
  const valid = trimmed.length > 0 && hasStudentName(trimmed);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);
    if (!valid) {
      inputRef.current?.focus();
      return;
    }
    sound.paperRustle();
    onSubmit(trimmed);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-6">
      <motion.button
        type="button"
        aria-label="Đóng ô nhập tên"
        className="absolute inset-0 bg-espresso/70"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-name-title"
        aria-describedby="student-name-desc"
        tabIndex={-1}
        className="relative w-full max-w-[440px] rounded-[28px] bg-linen p-5 text-ink shadow-2xl outline-none sm:p-7"
        style={{ maxHeight: "100dvh", overflowY: "auto" }}
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.12em] text-accent-deep">
              <Sparkles className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              Trước khi tạo chứng chỉ
            </p>
            <h2
              id="student-name-title"
              className="mt-2 font-display text-[24px] font-medium leading-tight sm:text-[28px]"
            >
              Em tên gì để ghi lên hồ sơ?
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng ô nhập tên"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-control bg-paper transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent"
          >
            <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>

        <p id="student-name-desc" className="mt-2.5 text-sm leading-relaxed text-ink-muted">
          Nhập tên (và lớp nếu em muốn), rồi bấm tạo hồ sơ. Tên này sẽ in trên tờ chứng chỉ
          Hồ sơ ước mơ.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label htmlFor="certificate-student-name" className="text-[15px] font-medium text-ink">
              Tên &amp; Lớp <span className="text-accent" aria-hidden="true">*</span>
            </label>
            <span className="font-mono text-[12px] text-ink-faint" aria-live="polite">
              {name.length}/{NAME_MAX_LENGTH}
            </span>
          </div>
          <input
            ref={inputRef}
            id="certificate-student-name"
            type="text"
            value={name}
            maxLength={NAME_MAX_LENGTH}
            autoComplete="name"
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-required="true"
            aria-invalid={touched && !valid}
            aria-describedby={touched && !valid ? "certificate-name-error" : undefined}
            placeholder="VD: Minh An · 9A2"
            className="mt-1.5 w-full rounded-2xl border border-control bg-paper px-4 py-3.5 text-base text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
          />
          {touched && !valid ? (
            <p id="certificate-name-error" role="alert" className="mt-2 text-[13px] text-accent-deep">
              Em hãy ghi tên vào ô trên để tạo chứng chỉ nhé.
            </p>
          ) : null}

          <p className="mt-3 flex items-start gap-1.5 text-[12.5px] leading-snug text-ink-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-herb" strokeWidth={1.5} aria-hidden="true" />
            Tên chỉ lưu trên chính thiết bị này, không gửi lên máy chủ.
          </p>

          <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[52px] items-center justify-center rounded-full border border-control bg-paper px-6 text-sm font-medium text-ink transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-ink"
            >
              Để sau
            </button>
            <button
              type="submit"
              disabled={!valid}
              className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-accent px-6 text-[15px] font-medium text-paper transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover"
            >
              <Sparkles className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              Lưu tên &amp; tạo chứng chỉ
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
