interface MascotSocMoProps {
  /** run: trên thanh tiến độ · chef: đội mũ đầu bếp · stamp: con dấu tròn · plain */
  variant?: "run" | "chef" | "stamp" | "plain";
  size?: number;
  className?: string;
  title?: string;
}

/**
 * Sóc Mơ nét mực SVG tối giản, stroke 1.5 theo currentColor.
 * Chỉ xuất hiện trên Header tiến độ, điểm xuyết nội dung và con dấu Poster
 * — tuyệt đối không phải floating mascot cố định góc màn hình.
 */
export function MascotSocMo({
  variant = "plain",
  size = 40,
  className,
  title = "Sóc Mơ",
}: MascotSocMoProps) {
  const shared = {
    width: size,
    height: size,
    viewBox: "0 0 64 64",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    role: "img" as const,
    "aria-label": title,
  };

  if (variant === "stamp") {
    return (
      <svg {...shared} viewBox="0 0 80 80">
        <title>{title}</title>
        <circle cx="40" cy="40" r="36" />
        <circle cx="40" cy="40" r="29" strokeDasharray="2.5 3" />
        {/* Đầu sóc tối giản trong dấu */}
        <circle cx="40" cy="42" r="12" />
        <path d="M31 34 L28 25 L36 31" />
        <path d="M49 34 L52 25 L44 31" />
        <circle cx="36" cy="41" r="1" fill="currentColor" stroke="none" />
        <circle cx="44" cy="41" r="1" fill="currentColor" stroke="none" />
        <path d="M37 47 Q40 49.5 43 47" />
        {/* Mũ đầu bếp */}
        <path d="M30 32 C26 24 34 20 37 24 C39 18 48 20 48 26 C52 26 52 32 46 32" />
        <path d="M32 32 L48 32" />
      </svg>
    );
  }

  return (
    <svg {...shared}>
      <title>{title}</title>
      {/* Đuôi cong lớn — silhouette nhận diện */}
      <path d="M41 55 C55 53 61 39 53 27 C48 19 39 21 40 29 C41 35 47 35 48 30" />
      {/* Thân */}
      <path d="M21 55 C21 45 25 41 32 41 C39 41 43 45 43 55" />
      <path d="M27 55 C27 49 29 46 32 46 C35 46 37 49 37 55" />
      {/* Tai */}
      <path d="M23 22 L20 13 L28 18" />
      <path d="M41 22 L44 13 L36 18" />
      {/* Đầu */}
      <circle cx="32" cy="29" r="11" />
      <circle cx="28" cy="28" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="36" cy="28" r="1.1" fill="currentColor" stroke="none" />
      <path d="M29.5 33.5 Q32 35.5 34.5 33.5" />
      <path d="M32 30.5 L32 32.5" />
      {variant === "chef" ? (
        <>
          {/* Mũ đầu bếp: cụm mây phồng + vành */}
          <path d="M22 19 C17 11 26 6 30 11 C32 4 42 5 42 12 C47 10 50 17 43 19" />
          <path d="M21 19 L44 19" />
        </>
      ) : (
        <path d="M26 19 C29 15 35 15 38 19" strokeDasharray="2 2.5" />
      )}
    </svg>
  );
}
