interface EditorialArtProps {
  /** Khóa cảnh minh họa: fine-dining | bakery | school | eatery | kitchen */
  scene: string;
  className?: string;
}

const INK = "#4A4238";
const ACCENT = "#C85A0A";
const HERB = "#256B28";
const HONEY = "#B96A0A";

/**
 * Minh họa editorial nét mảnh theo từng bối cảnh (thay khung ảnh trống).
 * Vẽ bằng SVG thuần, giữ chỗ đúng tỷ lệ khung — khi có ảnh chụp thật (.webp)
 * sẽ được ưu tiên hiển thị qua prop `src` của EditorialImageSlot.
 */
export function EditorialArt({ scene, className }: EditorialArtProps) {
  const common = {
    viewBox: "0 0 400 250",
    preserveAspectRatio: "xMidYMid slice" as const,
    className: className ?? "absolute inset-0 h-full w-full",
    fill: "none",
    stroke: INK,
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (scene) {
    case "fine-dining":
      return (
        <svg {...common}>
          <circle cx="200" cy="96" r="58" fill="#FFF7E8" stroke="none" opacity="0.75" />
          {/* Chuông đậy món (cloche) */}
          <path d="M118 168 C118 112 156 82 200 82 C244 82 282 112 282 168" fill="#FFFFFF" fillOpacity="0.65" />
          <circle cx="200" cy="74" r="7" fill={ACCENT} stroke="none" />
          <path d="M104 168 L296 168" strokeWidth="2.6" />
          <path d="M92 182 L308 182" stroke={HONEY} />
          {/* Ly rượu hai bên */}
          <path d="M72 108 L72 142 C72 156 96 156 96 142 L96 108" />
          <path d="M84 156 L84 178 M68 178 L100 178" />
          <path d="M72 124 L96 124" stroke={ACCENT} strokeWidth="1.6" />
          <path d="M304 108 L304 142 C304 156 328 156 328 142 L328 108" />
          <path d="M316 156 L316 178 M300 178 L332 178" />
          <path d="M304 124 L328 124" stroke={ACCENT} strokeWidth="1.6" />
          {/* Hơi nóng */}
          <path d="M176 62 C170 52 182 46 176 36" stroke={ACCENT} strokeWidth="1.6" />
          <path d="M224 62 C218 52 230 46 224 36" stroke={ACCENT} strokeWidth="1.6" />
          {/* Dao nĩa */}
          <path d="M56 196 L56 224 M50 196 L50 210 M62 196 L62 210" strokeWidth="1.6" />
        </svg>
      );
    case "bakery":
      return (
        <svg {...common}>
          <circle cx="306" cy="64" r="34" fill="#FFF1D6" stroke="none" opacity="0.8" />
          {/* Ổ bánh trên khay */}
          <ellipse cx="200" cy="190" rx="128" ry="14" fill="#FFFFFF" fillOpacity="0.6" />
          <path d="M116 178 C116 132 160 108 200 108 C240 108 284 132 284 178 Z" fill="#F3D9AC" fillOpacity="0.75" />
          <path d="M150 138 L176 156 M192 128 L218 148 M236 134 L258 152" stroke={HONEY} strokeWidth="2.4" />
          {/* Cây lúa mì */}
          <path d="M84 186 L84 96" />
          <path d="M84 112 C70 104 66 90 70 78 M84 112 C98 104 102 90 98 78 M84 134 C70 126 66 112 70 100 M84 134 C98 126 102 112 98 100" stroke={HERB} strokeWidth="1.7" />
          <path d="M84 96 C78 86 84 76 84 66 C84 76 90 86 84 96" fill={HONEY} fillOpacity="0.35" />
          {/* Bánh sừng bò bên phải */}
          <path d="M288 168 C300 140 332 140 344 168 C362 158 376 174 366 190 C352 212 280 212 266 190 C256 174 270 158 288 168 Z" fill="#F0C98A" fillOpacity="0.7" stroke={HONEY} />
          {/* Tay cán bột */}
          <path d="M262 92 L338 92" strokeWidth="3" />
          <circle cx="256" cy="92" r="6" fill={ACCENT} stroke="none" />
          <circle cx="344" cy="92" r="6" fill={ACCENT} stroke="none" />
        </svg>
      );
    case "school":
      return (
        <svg {...common}>
          {/* Khay cơm trường học */}
          <rect x="86" y="126" width="228" height="74" rx="18" fill="#FFFFFF" fillOpacity="0.65" />
          <rect x="100" y="140" width="88" height="46" rx="10" fill="#FBEED3" fillOpacity="0.8" />
          <rect x="202" y="140" width="98" height="46" rx="10" fill="#EAF0E4" fillOpacity="0.8" />
          <circle cx="128" cy="158" r="9" fill={ACCENT} stroke="none" opacity="0.85" />
          <circle cx="152" cy="170" r="7" fill={HONEY} stroke="none" opacity="0.85" />
          <path d="M216 172 C230 152 258 152 272 172 C258 184 230 184 216 172 Z" fill={HERB} fillOpacity="0.3" stroke={HERB} strokeWidth="1.6" />
          {/* Hộp sữa */}
          <path d="M330 96 L330 186 L362 186 L362 96 Z" fill="#FFFFFF" fillOpacity="0.75" />
          <path d="M330 96 L346 78 L362 96" fill="#FDECE6" />
          <path d="M346 78 L346 96" />
          <rect x="338" y="128" width="16" height="22" rx="3" fill={ACCENT} stroke="none" opacity="0.9" />
          {/* Quả táo */}
          <circle cx="70" cy="168" r="20" fill="#FDECE6" stroke={ACCENT} strokeWidth="1.7" />
          <path d="M70 148 C70 140 76 136 82 134" stroke={HERB} strokeWidth="1.7" />
          <path d="M82 134 C90 130 96 136 94 142 C88 146 82 142 82 134 Z" fill={HERB} fillOpacity="0.4" stroke={HERB} strokeWidth="1.4" />
          {/* Muỗng trên khay */}
          <ellipse cx="246" cy="158" rx="9" ry="6" transform="rotate(-24 246 158)" strokeWidth="1.6" />
          <path d="M252 164 L282 182" strokeWidth="1.6" />
        </svg>
      );
    case "eatery":
      return (
        <svg {...common}>
          {/* Dây đèn lồng */}
          <path d="M40 52 C140 84 260 84 360 52" stroke={HONEY} strokeWidth="1.7" />
          <circle cx="112" cy="74" r="13" fill="#FDECE6" stroke={ACCENT} strokeWidth="1.7" />
          <circle cx="200" cy="82" r="15" fill="#FEF3DC" stroke={HONEY} strokeWidth="1.7" />
          <circle cx="288" cy="74" r="13" fill="#FDECE6" stroke={ACCENT} strokeWidth="1.7" />
          <path d="M112 61 L112 54 M200 67 L200 58 M288 61 L288 54" strokeWidth="1.5" />
          {/* Tô lớn bốc khói */}
          <path d="M104 138 L296 138 C290 188 252 212 200 212 C148 212 110 188 104 138 Z" fill="#FFFFFF" fillOpacity="0.7" />
          <path d="M104 138 L296 138" strokeWidth="2.6" />
          <path d="M150 126 C142 114 158 106 150 92 M200 122 C192 110 208 102 200 88 M250 126 C242 114 258 106 250 92" stroke={ACCENT} strokeWidth="1.8" />
          {/* Đũa + muỗng */}
          <path d="M246 118 L306 62 M262 124 L318 76" stroke={HONEY} strokeWidth="2.2" />
          <ellipse cx="128" cy="108" rx="11" ry="7" transform="rotate(-32 128 108)" strokeWidth="1.7" />
          <path d="M136 116 L116 142" strokeWidth="1.7" />
          {/* Rau thơm trên mặt tô */}
          <path d="M168 140 C176 132 190 132 196 140 M214 140 C222 132 236 132 242 140" stroke={HERB} strokeWidth="1.8" />
          <path d="M112 228 L288 228" stroke={HONEY} strokeWidth="2" />
        </svg>
      );
    case "kitchen":
      return (
        <svg {...common} viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice">
          <circle cx="200" cy="150" r="86" fill="#FFF7E8" stroke="none" opacity="0.7" />
          {/* Thanh treo dụng cụ */}
          <path d="M70 92 L330 92" strokeWidth="3" />
          <path d="M104 92 L104 108 M200 92 L200 108 M296 92 L296 108" strokeWidth="2" />
          {/* Muỗng */}
          <path d="M104 108 L104 176" strokeWidth="2.2" />
          <ellipse cx="104" cy="196" rx="16" ry="22" fill="#FFFFFF" fillOpacity="0.6" />
          {/* Vá */}
          <path d="M200 108 L200 182" strokeWidth="2.2" />
          <path d="M176 182 C176 212 224 212 224 182 Z" fill="#FDECE6" fillOpacity="0.7" />
          {/* Dao bếp */}
          <path d="M296 108 L296 176" stroke={HONEY} strokeWidth="3" />
          <path d="M296 176 C296 214 312 232 330 238 L296 238 Z" fill="#EDEAE2" fillOpacity="0.85" />
          {/* Thớt + cà rốt/cà chua */}
          <rect x="112" y="300" width="176" height="120" rx="52" fill="#F3D9AC" fillOpacity="0.45" stroke={HONEY} strokeWidth="2" />
          <path d="M176 392 C168 356 190 330 214 322 C238 330 256 356 246 392 C232 404 190 404 176 392 Z" fill="#FDECE6" stroke={ACCENT} strokeWidth="1.8" />
          <path d="M214 322 C214 308 224 300 236 298" stroke={HERB} strokeWidth="2" />
          <path d="M236 298 C248 292 258 302 252 312 C244 318 234 310 236 298 Z" fill={HERB} fillOpacity="0.35" stroke={HERB} strokeWidth="1.6" />
          {/* Nồi bốc khói dưới cùng */}
          <path d="M120 462 L280 462 L268 500 L132 500 Z" fill="#FFFFFF" fillOpacity="0.55" />
          <path d="M168 448 C160 436 176 428 168 414 M216 448 C208 436 224 428 216 414" stroke={ACCENT} strokeWidth="2" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="200" cy="125" r="44" fill="#FFF7E8" stroke="none" opacity="0.7" />
          <path d="M150 160 C150 120 174 104 200 104 C226 104 250 120 250 160" fill="#FFFFFF" fillOpacity="0.6" />
          <path d="M138 160 L262 160 M150 176 L250 176" />
          <circle cx="200" cy="96" r="6" fill={ACCENT} stroke="none" />
        </svg>
      );
  }
}
