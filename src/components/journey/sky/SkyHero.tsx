"use client";

import { ChefHat, Gamepad2, Star, Sparkles, ArrowRight, Clock3, MonitorSmartphone, Layers } from "lucide-react";
import Link from "next/link";
import { Island } from "./Island";
import { Island3D } from "./Island3D";
import { SkyBackdrop } from "./SkyBackdrop";
import { SocMascot3D } from "@/components/mascot/SocMascot3D";
import { sound } from "@/lib/sound";

interface SkyHeroProps {
  startRoute: string;
  completedCount: number;
}

/** Hero "Chef Journey" + 3 thẻ tính năng theo phong cách đảo nổi. */
export function SkyHero({ startRoute, completedCount }: SkyHeroProps) {
  return (
    <section className="sky-world" aria-label="Trang mở đầu hành trình đầu bếp">
      <SkyBackdrop />

      <div className="sky-hero">
        <div className="sky-hero-grid">
          {/* Cột trái: logo, tiêu đề, bảng gỗ, CTA */}
          <div>
            <div className="sky-logo-lockup" aria-label="Chef Journey — Hành trình đầu bếp">
              <svg className="sky-logo-hat" viewBox="0 0 64 64" aria-hidden="true">
                <path d="M15 34 C6 34 4 22 12 18 C12 8 26 4 32 12 C40 4 54 8 52 18 C60 22 58 34 49 34 Z" fill="#ffffff" stroke="#8b4513" strokeWidth="3" />
                <rect x="16" y="33" width="32" height="14" rx="5" fill="#fff3df" stroke="#8b4513" strokeWidth="3" />
                <path d="M24 40 L40 40" stroke="#e4750b" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              <span className="sky-logo-word">
                Chef
                <span>Journey</span>
              </span>
            </div>

            <h1 className="sky-hero-title">
              <span className="sky-title-line1">Hành trình trở thành</span>
              <span className="sky-title-line2">
                ĐẦU BẾP
                <svg className="sky-title-hat" viewBox="0 0 64 64" aria-hidden="true">
                  <path d="M15 34 C6 34 4 22 12 18 C12 8 26 4 32 12 C40 4 54 8 52 18 C60 22 58 34 49 34 Z" fill="#ffffff" stroke="#245b8c" strokeWidth="3" />
                  <rect x="16" y="33" width="32" height="14" rx="5" fill="#fff3df" stroke="#245b8c" strokeWidth="3" />
                </svg>
              </span>
            </h1>

            <div className="sky-wood-banner">
              <span className="sky-wood-strong">Khám phá · Trải nghiệm · Định hướng</span>
              <span className="sky-wood-sub">Cùng Sóc Mơ chinh phục ước mơ của bạn! ❤️</span>
            </div>

            <div>
              <Link
                href={startRoute}
                onClick={() => sound.paperRustle()}
                className="sky-cta"
              >
                <span className="sky-cta-play" aria-hidden="true">
                  <svg width="14" height="16" viewBox="0 0 14 16" fill="currentColor">
                    <path d="M1 1.5 L13 8 L1 14.5 Z" />
                  </svg>
                </span>
                Bắt đầu ngay
              </Link>
            </div>

            <ul className="sky-hero-meta" aria-label="Thông tin hành trình">
              <li className="sky-pill"><Layers size={14} aria-hidden="true" /> 5 chặng</li>
              <li className="sky-pill"><Clock3 size={14} aria-hidden="true" /> 30–45 phút</li>
              <li className="sky-pill"><MonitorSmartphone size={14} aria-hidden="true" /> Điện thoại · Máy chiếu lớp</li>
              <li className="sky-pill"><Sparkles size={14} aria-hidden="true" /> {completedCount}/5 chặng đã xong</li>
            </ul>
          </div>

          {/* Cột phải: đảo chính có Sóc 3D + lâu đài + thẻ "Bạn sẽ được" */}
          <div className="sky-stage">
            <span className="sky-stage-badge" aria-hidden="true">
              <ChefHat size={16} /> Sóc Mơ đầu bếp
            </span>

            <div className="sky-stage-castle" aria-hidden="true">
              <Island theme="mua-dong" />
            </div>

            <div className="sky-stage-main">
              <div className="sky-stage-mascot">
                <SocMascot3D size={320} autoWave decorative label="" />
              </div>
              <Island3D
                theme="quan-an"
                label="Hòn đảo 3D Quán ăn cổ tích nơi Sóc Mơ đứng chào bạn — kéo để xoay"
              />
            </div>

            <aside className="sky-benefits" aria-label="Bạn sẽ được gì trong hành trình">
              <p className="sky-benefits-title">Bạn sẽ được:</p>
              <ul className="sky-benefits-list">
                <li>
                  <span className="sky-benefit-icon" aria-hidden="true"><ChefHat size={17} /></span>
                  <span>Tìm hiểu về nghề đầu bếp</span>
                </li>
                <li>
                  <span className="sky-benefit-icon" aria-hidden="true"><Gamepad2 size={17} /></span>
                  <span>Thử thách kỹ năng qua mini-game</span>
                </li>
                <li>
                  <span className="sky-benefit-icon" aria-hidden="true"><Star size={17} /></span>
                  <span>Khám phá lộ trình học tập &amp; nghề nghiệp</span>
                </li>
              </ul>
            </aside>
          </div>
        </div>

        {/* 3 thẻ tính năng dưới hero */}
        <div className="sky-features">
          <Link href="/muc-02-kham-pha" className="sky-card" onClick={() => sound.paperRustle()}>
            <span className="sky-card-ribbon"><span aria-hidden="true">📍</span> Khám phá thế giới nghề bếp</span>
            <div className="sky-card-art">
              <WorldOfKitchensArt />
            </div>
            <span className="sky-card-foot">
              <span>5 chặng hành trình trên 5 hòn đảo</span>
              <span className="sky-card-arrow" aria-hidden="true"><ArrowRight size={16} /></span>
            </span>
          </Link>

          <Link href="/muc-02-kham-pha#thepass" className="sky-card" onClick={() => sound.paperRustle()}>
            <span className="sky-card-ribbon"><span aria-hidden="true">🎮</span> Thử thách làm đầu bếp</span>
            <div className="sky-card-art">
              <CuttingBoardArt />
            </div>
            <span className="sky-card-foot">
              <span>Soi lỗi món ăn · có tính giờ 00:60</span>
              <span className="sky-card-arrow" aria-hidden="true"><ArrowRight size={16} /></span>
            </span>
          </Link>

          <Link href="/muc-01-hieu-minh" className="sky-card" onClick={() => sound.paperRustle()}>
            <span className="sky-card-ribbon"><span aria-hidden="true">💡</span> Khám phá tương lai</span>
            <div className="sky-card-art">
              <FutureBubbleArt />
            </div>
            <span className="sky-card-foot">
              <span>Trắc nghiệm tính cách &amp; vẽ bản đồ ước mơ</span>
              <span className="sky-card-arrow" aria-hidden="true"><ArrowRight size={16} /></span>
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}

/** 5 hòn đảo nhỏ nối bằng đường đứt nét — 5 chặng hành trình. */
function WorldOfKitchensArt() {
  const places = [
    { theme: "anh-dao" as const, label: "Hiểu mình", style: { left: "0%", top: "0%", width: "31%", zIndex: 2 } },
    { theme: "quan-an" as const, label: "Khám phá", style: { left: "34%", top: "16%", width: "33%", zIndex: 3 } },
    { theme: "sa-mac" as const, label: "Bản đồ tương lai", style: { right: "0%", top: "0%", width: "31%", zIndex: 2 } },
    { theme: "mua-thu" as const, label: "Hành trang", style: { left: "10%", bottom: "-2%", width: "32%", zIndex: 4 } },
    { theme: "keo-ngot" as const, label: "Hành động", style: { right: "9%", bottom: "-2%", width: "32%", zIndex: 4 } },
  ];

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }} aria-hidden="true">
      <svg viewBox="0 0 300 170" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <path d="M55 48 Q78 36 102 56 M128 78 Q150 96 172 86 M198 52 Q222 36 246 48 M72 132 Q112 150 150 140 M180 140 Q218 148 240 128" stroke="#ffffff" strokeWidth="3" strokeDasharray="6 7" fill="none" opacity="0.85" />
      </svg>
      {places.map((p) => (
        <div key={p.label} style={{ position: "absolute", ...p.style }}>
          <Island theme={p.theme} />
          <span
            style={{
              position: "absolute",
              left: "50%",
              bottom: "-4px",
              transform: "translateX(-50%)",
              whiteSpace: "nowrap",
              padding: "2px 7px",
              borderRadius: "999px",
              background: "rgba(255,255,255,.94)",
              color: "#1b577f",
              fontSize: "9.5px",
              fontWeight: 700,
              boxShadow: "0 2px 5px rgba(24,79,118,.15)",
            }}
          >
            {p.label}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Thớt gỗ + cà chua, rau củ, dao bếp và đồng hồ 00:60 — minh hoạ cho thử thách đầu bếp. */
function CuttingBoardArt() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <radialGradient id="cb-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cb-board-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8d49c" />
          <stop offset="100%" stopColor="#e3a75c" />
        </linearGradient>
        <linearGradient id="cb-board-side" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b06a2c" />
          <stop offset="100%" stopColor="#8a4b1a" />
        </linearGradient>
        <linearGradient id="cb-tomato" x1="0.2" y1="0.1" x2="0.8" y2="0.95">
          <stop offset="0%" stopColor="#ff8272" />
          <stop offset="55%" stopColor="#ef4a3c" />
          <stop offset="100%" stopColor="#c92c22" />
        </linearGradient>
        <linearGradient id="cb-carrot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffb85a" />
          <stop offset="100%" stopColor="#ef8a1f" />
        </linearGradient>
        <linearGradient id="cb-blade" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#dbe8f2" />
          <stop offset="100%" stopColor="#a9bfd2" />
        </linearGradient>
        <linearGradient id="cb-handle" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4a4f5c" />
          <stop offset="100%" stopColor="#23262e" />
        </linearGradient>
        <linearGradient id="cb-timer" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a85d20" />
          <stop offset="100%" stopColor="#7c3e0f" />
        </linearGradient>
      </defs>

      {/* Quầng sáng + bóng đổ dưới thớt */}
      <circle cx="162" cy="92" r="88" fill="url(#cb-glow)" />
      <ellipse cx="160" cy="158" rx="118" ry="10" fill="#1d6aa0" opacity="0.14" />

      {/* Thớt gỗ */}
      <g transform="rotate(-3 160 112)">
        {/* Thành thớt (độ dày) */}
        <rect x="40" y="82" width="242" height="74" rx="20" fill="url(#cb-board-side)" />
        {/* Mặt thớt */}
        <rect x="40" y="74" width="242" height="76" rx="20" fill="url(#cb-board-top)" stroke="#b9742f" strokeWidth="2" />
        {/* Viền sáng mép trên */}
        <rect x="48" y="78" width="226" height="9" rx="4.5" fill="#ffffff" opacity="0.35" />
        {/* Vân gỗ */}
        <path d="M54 94 Q118 87 196 95 T264 92" stroke="#c98a45" strokeWidth="2" fill="none" opacity="0.5" strokeLinecap="round" />
        <path d="M56 130 Q126 138 206 128 T262 130" stroke="#c98a45" strokeWidth="2" fill="none" opacity="0.45" strokeLinecap="round" />
        {/* Lỗ treo thớt */}
        <circle cx="258" cy="120" r="6.5" fill="#6f3a12" />
        <circle cx="258" cy="120" r="6.5" fill="none" stroke="#f8d49c" strokeWidth="1.5" opacity="0.4" />
      </g>

      {/* Lá rau thơm sau cà chua */}
      <path d="M132 92 C142 78 158 82 152 96 C146 106 134 104 132 92 Z" fill="#5bbf3a" stroke="#3c8e24" strokeWidth="1.8" />
      <path d="M137 93 Q144 88 149 90" stroke="#9fe37a" strokeWidth="1.8" fill="none" strokeLinecap="round" />

      {/* Cà chua chín */}
      <circle cx="111" cy="108" r="21" fill="url(#cb-tomato)" stroke="#a8291f" strokeWidth="2" />
      <ellipse cx="103" cy="100" rx="6.5" ry="3.6" fill="#ffffff" opacity="0.45" transform="rotate(-28 103 100)" />
      <path d="M111 88 l3 6 6 -3 -4 6 6 3 -7 1 -1 6 -3 -6 -6 3 4 -6 -6 -3 7 -1 Z" fill="#4fae3f" stroke="#2f7d27" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M111 87 q2 -5 5 -6" stroke="#2f7d27" strokeWidth="2.2" fill="none" strokeLinecap="round" />

      {/* Lát cà rốt */}
      <g>
        <circle cx="150" cy="124" r="9" fill="url(#cb-carrot)" stroke="#d97616" strokeWidth="1.8" />
        <circle cx="150" cy="124" r="4.6" fill="none" stroke="#ffe0a8" strokeWidth="1.6" />
        <circle cx="166" cy="134" r="7" fill="url(#cb-carrot)" stroke="#d97616" strokeWidth="1.6" />
        <circle cx="166" cy="134" r="3.4" fill="none" stroke="#ffe0a8" strokeWidth="1.4" />
        <circle cx="178" cy="86" r="8" fill="url(#cb-carrot)" stroke="#d97616" strokeWidth="1.6" />
        <circle cx="178" cy="86" r="3.8" fill="none" stroke="#ffe0a8" strokeWidth="1.4" />
      </g>

      {/* Lát dưa chuột */}
      <g>
        <circle cx="222" cy="122" r="13" fill="#3f9a2f" />
        <circle cx="222" cy="122" r="10" fill="#b9e588" />
        <g stroke="#6faa45" strokeWidth="1.6" strokeLinecap="round">
          <path d="M217 122 h10 M222 117 v10 M218.5 118.5 l7 7 M225.5 118.5 l-7 7" />
        </g>
        <circle cx="197" cy="138" r="9" fill="#3f9a2f" />
        <circle cx="197" cy="138" r="6.8" fill="#b9e588" />
        <path d="M193.5 138 h7 M197 134.5 v7" stroke="#6faa45" strokeWidth="1.3" strokeLinecap="round" />
      </g>

      {/* Vệt chuyển động của dao */}
      <path d="M118 86 Q158 64 206 74" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.75" />
      <path d="M132 74 Q160 58 190 62" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.5" />

      {/* Dao bếp */}
      <g transform="translate(142 108) rotate(-24) scale(0.92)">
        {/* Lưỡi dao */}
        <path d="M0 0 L94 -6 L94 14 Q50 21 0 13 Z" fill="url(#cb-blade)" stroke="#7f99af" strokeWidth="2" strokeLinejoin="round" />
        <path d="M4 12 Q50 19 94 12" stroke="#ffffff" strokeWidth="2" fill="none" opacity="0.85" strokeLinecap="round" />
        {/* Chốt dao */}
        <rect x="92" y="-8" width="8" height="24" rx="3" fill="#9aa9b8" stroke="#7f8f9f" strokeWidth="1.2" />
        {/* Cán dao */}
        <rect x="99" y="-6" width="50" height="19" rx="8" fill="url(#cb-handle)" stroke="#161920" strokeWidth="1.5" />
        <circle cx="112" cy="3.5" r="2.2" fill="#cfd8e3" />
        <circle cx="130" cy="3.5" r="2.2" fill="#cfd8e3" />
      </g>

      {/* Điểm sáng khi cắt */}
      <path d="M132 104 l3.2 -8 3.2 8 8 3.2 -8 3.2 -3.2 8 -3.2 -8 -8 -3.2 Z" fill="#fff6c9" stroke="#ffd45e" strokeWidth="1.4" strokeLinejoin="round" />
      {/* Lấp lánh */}
      <path d="M276 84 l2.2 -5.2 2.2 5.2 5.2 2.2 -5.2 2.2 -2.2 5.2 -2.2 -5.2 -5.2 -2.2 Z" fill="#ffffff" opacity="0.9" />
      <path d="M68 60 l1.6 -3.8 1.6 3.8 3.8 1.6 -3.8 1.6 -1.6 3.8 -1.6 -3.8 -3.8 -1.6 Z" fill="#ffffff" opacity="0.8" />

      {/* Đồng hồ tính giờ 00:60 */}
      <g transform="translate(22 18)">
        <rect x="0" y="3" width="100" height="34" rx="17" fill="#5c2c08" opacity="0.25" />
        <rect x="0" y="0" width="100" height="34" rx="17" fill="url(#cb-timer)" stroke="#ffffff" strokeWidth="2.5" />
        <circle cx="20" cy="17" r="10.5" fill="#ffd45e" stroke="#7c3e0f" strokeWidth="2" />
        <path d="M20 11.5 V17 L24.5 19.5" stroke="#7c3e0f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <text x="62" y="22" textAnchor="middle" fill="#ffffff" fontSize="15" fontWeight="800" fontFamily="Nunito, system-ui, sans-serif" letterSpacing="0.5">00:60</text>
      </g>
    </svg>
  );
}

/** Sóc đầu bếp + bong bóng kết quả tính cách. */
function FutureBubbleArt() {
  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }} aria-hidden="true">
      <div style={{ position: "absolute", left: "2%", bottom: "2%", width: "50%" }}>
        <Island theme="anh-dao" />
      </div>
      <div style={{ position: "absolute", left: "9%", top: "6%", width: "92px", height: "100px" }}>
        <ColorfulSoc />
      </div>
      <div
        style={{
          position: "absolute",
          right: "4%",
          top: "8%",
          width: "56%",
          padding: "10px 12px",
          borderRadius: "18px",
          background: "#fffdf7",
          border: "2px solid #d6ecff",
          boxShadow: "0 6px 14px rgba(24,79,118,.14)",
          color: "#1b4b70",
          fontSize: "12px",
          fontWeight: 700,
          lineHeight: 1.35,
        }}
      >
        Bạn rất phù hợp với nghề <span style={{ color: "#e4750b" }}>Đầu bếp!</span>
        <div style={{ marginTop: "6px", fontSize: "10px", fontWeight: 500, color: "#4c7898" }}>
          Cùng khám phá con đường của riêng em nhé!
        </div>
      </div>
      <span
        style={{
          position: "absolute",
          right: "12%",
          bottom: "6%",
          padding: "6px 14px",
          borderRadius: "999px",
          background: "linear-gradient(180deg,#ffc94f,#f58a1f)",
          border: "2px solid #ffffff",
          boxShadow: "0 3px 0 #c25d06",
          color: "#3a1c04",
          fontSize: "11.5px",
          fontWeight: 700,
        }}
      >
        Xem chi tiết →
      </span>
    </div>
  );
}

/** Sóc đầu bếp màu sắc (phiên bản SVG nhỏ, cùng tông với Sóc Mơ 3D). */
function ColorfulSoc() {
  return (
    <svg viewBox="0 0 100 110" width="100%" height="100%" aria-hidden="true">
      {/* Đuôi */}
      <path d="M68 74 C90 62 96 84 80 96 C70 103 58 98 60 88 Z" fill="#e9802b" stroke="#b95a13" strokeWidth="2" />
      {/* Tai */}
      <path d="M24 36 L18 16 L38 28 Z" fill="#f29943" stroke="#b95a13" strokeWidth="2" />
      <path d="M76 36 L82 16 L62 28 Z" fill="#f29943" stroke="#b95a13" strokeWidth="2" />
      <path d="M26 32 L23 22 L34 29 Z" fill="#ffd2b0" />
      <path d="M74 32 L77 22 L66 29 Z" fill="#ffd2b0" />
      {/* Mũ bếp */}
      <path d="M34 26 C24 26 22 14 30 10 C30 2 44 0 50 6 C56 0 70 2 70 10 C78 14 76 26 66 26 Z" fill="#ffffff" stroke="#8b4513" strokeWidth="2" />
      <rect x="34" y="24" width="32" height="10" rx="4" fill="#fff3df" stroke="#8b4513" strokeWidth="2" />
      {/* Đầu */}
      <ellipse cx="50" cy="52" rx="30" ry="26" fill="#f29943" stroke="#b95a13" strokeWidth="2" />
      <ellipse cx="50" cy="60" rx="20" ry="15" fill="#ffead4" />
      {/* Mắt */}
      <circle cx="39" cy="49" r="6.5" fill="#2d1b10" />
      <circle cx="61" cy="49" r="6.5" fill="#2d1b10" />
      <circle cx="41" cy="47" r="2.2" fill="#ffffff" />
      <circle cx="63" cy="47" r="2.2" fill="#ffffff" />
      {/* Mũi & cười */}
      <ellipse cx="50" cy="57" rx="3.5" ry="2.5" fill="#5a2c12" />
      <path d="M44 62 Q50 68 56 62" stroke="#5a2c12" strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* Khăn đỏ */}
      <path d="M36 76 L50 82 L64 76 L60 70 L50 75 L40 70 Z" fill="#ef4d43" />
      {/* Thân & tay */}
      <ellipse cx="50" cy="88" rx="20" ry="17" fill="#fff8eb" stroke="#d6b489" strokeWidth="2" />
      <circle cx="30" cy="88" r="6" fill="#f29943" stroke="#b95a13" strokeWidth="1.5" />
      <circle cx="70" cy="88" r="6" fill="#f29943" stroke="#b95a13" strokeWidth="1.5" />
    </svg>
  );
}
