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
              <span>4 môi trường làm việc trên 4 hòn đảo</span>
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

/** 4 hòn đảo nhỏ nối bằng đường đứt nét — 4 môi trường làm việc. */
function WorldOfKitchensArt() {
  const places = [
    { theme: "quan-an" as const, label: "Nhà hàng cao cấp", style: { left: "2%", top: "2%", width: "38%", zIndex: 2 } },
    { theme: "keo-ngot" as const, label: "Tiệm bánh", style: { right: "2%", top: "0%", width: "36%", zIndex: 2 } },
    { theme: "mua-thu" as const, label: "Bếp trường học", style: { left: "10%", bottom: "2%", width: "37%", zIndex: 3 } },
    { theme: "bien" as const, label: "Kinh doanh ẩm thực", style: { right: "8%", bottom: "0%", width: "38%", zIndex: 3 } },
  ];

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }} aria-hidden="true">
      <svg viewBox="0 0 300 170" preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <path d="M85 55 Q150 20 215 50 M85 125 Q150 155 215 125 M80 60 Q60 95 85 120 M220 55 Q245 95 220 120" stroke="#ffffff" strokeWidth="3" strokeDasharray="6 7" fill="none" opacity="0.85" />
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

/** Thớt gỗ + cà chua + dao + đồng hồ 00:60. */
function CuttingBoardArt() {
  return (
    <svg viewBox="0 0 320 175" aria-hidden="true">
      {/* Bóng */}
      <ellipse cx="160" cy="158" rx="112" ry="10" fill="#1d6aa0" opacity="0.12" />
      {/* Thớt gỗ */}
      <rect x="42" y="62" width="212" height="86" rx="16" fill="#d99b59" stroke="#a9662c" strokeWidth="4" />
      <rect x="50" y="70" width="196" height="70" rx="11" fill="#e9b97a" />
      <path d="M58 88 Q130 82 236 90 M58 122 Q150 128 236 118" stroke="#c88946" strokeWidth="2" fill="none" opacity="0.55" />
      <circle cx="236" cy="105" r="6" fill="#a9662c" />
      {/* Cà chua */}
      <circle cx="106" cy="112" r="16" fill="#ef5343" stroke="#b83022" strokeWidth="2" />
      <circle cx="106" cy="112" r="10" fill="#ff7b67" />
      <circle cx="132" cy="118" r="13" fill="#e94736" stroke="#b83022" strokeWidth="2" />
      <path d="M100 98 l6 5 l6 -5" stroke="#4f9d2f" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* Rau */}
      <path d="M206 106 q14 -22 28 -4 q-10 16 -28 4 Z" fill="#67c13b" stroke="#3f9222" strokeWidth="2" />
      <path d="M212 108 q10 -12 18 -2" stroke="#a6e274" strokeWidth="2" fill="none" />
      {/* Dao */}
      <g transform="rotate(-24 168 104)">
        <path d="M142 96 L206 96 L210 108 L142 108 Z" fill="#dce8f0" stroke="#8ba7ba" strokeWidth="2" />
        <rect x="206" y="98" width="44" height="10" rx="5" fill="#3d4f5f" />
        <circle cx="214" cy="103" r="1.8" fill="#c9d7e2" />
      </g>
      {/* Đồng hồ 00:60 */}
      <g transform="translate(160 30)">
        <rect x="-48" y="-18" width="96" height="34" rx="17" fill="#8b4a18" stroke="#ffffff" strokeWidth="3" />
        <circle cx="-27" cy="-1" r="11" fill="#ffd45e" stroke="#8b4a18" strokeWidth="2" />
        <path d="M-27 -7 L-27 -1 L-22 1" stroke="#8b4a18" strokeWidth="2" strokeLinecap="round" fill="none" />
        <text x="12" y="6" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="700" fontFamily="sans-serif">00:60</text>
      </g>
      {/* Bong bóng lời sóc */}
      <g transform="translate(248 132)">
        <rect x="-62" y="-17" width="122" height="28" rx="14" fill="#ffffff" opacity="0.96" />
        <path d="M-52 10 L-62 18 L-45 11 Z" fill="#ffffff" opacity="0.96" />
        <text x="0" y="1" textAnchor="middle" fill="#1b577f" fontSize="10.5" fontWeight="700" fontFamily="sans-serif">Cắt nguyên liệu thật đều nhé!</text>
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
