"use client";

import { useSyncExternalStore } from "react";

function subscribe(onStoreChange: () => void): () => void {
  // Kiểm tra mỗi phút để tự cập nhật khi sang ngày mới mà không cần effect/setState.
  const timer = window.setInterval(onStoreChange, 60_000);
  return () => window.clearInterval(timer);
}

function getSnapshot(): string {
  const now = new Date();
  return `Ngày ${now.getDate()} tháng ${now.getMonth() + 1} năm ${now.getFullYear()}`;
}

/** SSR/prerender luôn trả chuỗi rỗng → client hydrate khớp hoàn toàn, sau đó cập nhật ngày thật. */
function getServerSnapshot(): string {
  return "";
}

export function useTodayDateLine(): string {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
