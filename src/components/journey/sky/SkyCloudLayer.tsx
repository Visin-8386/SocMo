"use client";

/** Lớp mây nền cố định cho toàn bộ các trang trong khung hành trình. */
export function SkyCloudLayer() {
  return (
    <div className="sky-cloud-layer" aria-hidden="true">
      <svg viewBox="0 0 300 110" style={{ top: "12%", left: "-6%", width: "min(260px, 30vw)" }}>
        <path d="M30 94 C8 94 0 78 10 64 C20 50 36 50 50 54 C58 28 86 16 112 28 C132 10 166 14 180 36 C208 26 236 44 238 66 C264 62 286 76 282 90 C278 100 260 96 244 96 Z" fill="#ffffff" />
      </svg>
      <svg viewBox="0 0 300 110" style={{ top: "44%", right: "-8%", width: "min(240px, 28vw)" }}>
        <path d="M30 94 C8 94 0 78 10 64 C20 50 36 50 50 54 C58 28 86 16 112 28 C132 10 166 14 180 36 C208 26 236 44 238 66 C264 62 286 76 282 90 C278 100 260 96 244 96 Z" fill="#ffffff" />
      </svg>
      <svg viewBox="0 0 300 110" style={{ left: "4%", width: "min(280px, 32vw)" }}>
        <path d="M30 94 C8 94 0 78 10 64 C20 50 36 50 50 54 C58 28 86 16 112 28 C132 10 166 14 180 36 C208 26 236 44 238 66 C264 62 286 76 282 90 C278 100 260 96 244 96 Z" fill="#ffffff" />
      </svg>
    </div>
  );
}
