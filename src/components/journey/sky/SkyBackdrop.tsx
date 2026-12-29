"use client";

import { withBasePath } from "@/lib/base-path";

/** Nền trời: mây mềm, bóng bay và hai hòn đảo 3D xa — thuần trang trí. */
export function SkyBackdrop() {
  return (
    <div className="sky-backdrop" aria-hidden="true">
      {/* Mây trái trên */}
      <svg className="sky-cloud-a" viewBox="0 0 360 130">
        <defs>
          <linearGradient id="cloudA" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#d8f1ff" stopOpacity="0.85" />
          </linearGradient>
        </defs>
        <path
          d="M42 108 C12 108 0 88 12 70 C20 56 38 54 50 58 C56 28 86 12 116 24 C132 4 172 2 192 24 C218 12 250 30 252 58 C280 54 306 72 302 92 C300 106 284 110 266 110 Z"
          fill="url(#cloudA)"
        />
      </svg>

      {/* Mây phải trên */}
      <svg className="sky-cloud-b" viewBox="0 0 320 120">
        <path
          d="M34 100 C10 100 0 84 10 68 C18 54 34 52 48 56 C56 28 84 16 110 28 C128 8 164 10 180 32 C206 22 236 38 238 62 C266 58 290 74 286 90 C282 102 266 104 248 104 Z"
          fill="#ffffff"
          opacity="0.92"
        />
      </svg>

      {/* Mây dưới trái */}
      <svg className="sky-cloud-c" viewBox="0 0 420 140">
        <path
          d="M40 122 C10 122 0 100 14 82 C24 66 44 64 60 70 C70 36 104 20 136 34 C156 10 198 10 218 36 C246 22 282 40 286 68 C316 60 346 78 342 98 C338 116 318 122 296 122 Z"
          fill="#ffffff"
          opacity="0.96"
        />
      </svg>

      {/* Mây dưới phải */}
      <svg className="sky-cloud-d" viewBox="0 0 300 110">
        <path
          d="M30 94 C8 94 0 78 10 64 C20 50 36 50 50 54 C58 28 86 16 112 28 C132 10 166 14 180 36 C208 26 236 44 238 66 C264 62 286 76 282 90 C278 100 260 96 244 96 Z"
          fill="#ffffff"
          opacity="0.9"
        />
      </svg>

      {/* Bóng bay khí nóng */}
      <svg className="sky-balloon" viewBox="0 0 68 100">
        <path d="M34 4 C16 4 6 18 6 34 C6 52 22 62 28 72 L40 72 C46 62 62 52 62 34 C62 18 52 4 34 4 Z" fill="#ff9d42" stroke="#c46313" strokeWidth="2" />
        <path d="M34 4 C26 14 22 26 22 40 C22 54 28 64 30 72 L38 72 C40 64 46 54 46 40 C46 26 42 14 34 4 Z" fill="#ffd45e" />
        <path d="M34 4 C31 16 30 28 30 42 C30 56 32 64 33 72 L35 72 C36 64 38 56 38 42 C38 28 37 16 34 4 Z" fill="#ff6b5e" />
        <line x1="28" y1="72" x2="26" y2="80" stroke="#8b4d1c" strokeWidth="1.5" />
        <line x1="40" y1="72" x2="42" y2="80" stroke="#8b4d1c" strokeWidth="1.5" />
        <rect x="25" y="80" width="18" height="12" rx="3" fill="#b9723c" stroke="#7c4424" strokeWidth="1.5" />
      </svg>

      {/* Đảo 3D xa */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="sky-far-island sky-far-island-1" src={withBasePath("/islands/bien.webp")} alt="" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="sky-far-island sky-far-island-2" src={withBasePath("/islands/keo-ngot.webp")} alt="" />
    </div>
  );
}
