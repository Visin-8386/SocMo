"use client";

import { useId, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
  /** z-index tùy chọn để xếp trên Drawer/Modal cha (mặc định 130). */
  zClassName?: string;
}

/**
 * Hộp xác nhận dùng chung cho toàn site — thay thế window.confirm bị cấm.
 * Focus trap + Escape + trả focus về nút mở, đúng chuẩn dialog.
 */
export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  cancelLabel = "Huỷ bỏ",
  onConfirm,
  onClose,
  zClassName = "z-[130]",
}: ConfirmDialogProps) {
  const titleId = useId();
  const bodyId = useId();
  const cancelRef = useRef<HTMLButtonElement | null>(null);
  // Mặc định焦点 vào nút Huỷ (an toàn cho thao tác phá hủy), không vào nút nền mờ.
  const trapRef = useFocusTrap<HTMLDivElement>({
    active: open,
    onEscape: onClose,
    initialFocusRef: cancelRef,
  });

  return (
    <AnimatePresence>
      {open ? (
        <div className={cn("fixed inset-0", zClassName)}>
          <motion.button
            type="button"
            aria-label="Đóng hộp xác nhận"
            className="absolute inset-0 bg-espresso/65"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <div className="pointer-events-none absolute inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <motion.div
                ref={trapRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={bodyId}
                tabIndex={-1}
                className="pointer-events-auto w-full max-w-md rounded-3xl border border-hairline bg-paper p-6 text-ink shadow-2xl outline-none"
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.98 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                <h2 id={titleId} className="font-display text-xl font-medium leading-tight">
                  {title}
                </h2>
                <p id={bodyId} className="mt-3 text-[15px] leading-relaxed text-ink-muted">
                  {body}
                </p>
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={onConfirm}
                    className="min-h-12 flex-1 rounded-full bg-accent px-5 font-medium text-paper transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-hover"
                  >
                    {confirmLabel}
                  </button>
                  <button
                    ref={cancelRef}
                    type="button"
                    onClick={onClose}
                    className="min-h-12 flex-1 rounded-full border border-control px-5 font-medium text-ink transition-transform active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-ink"
                  >
                    {cancelLabel}
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
