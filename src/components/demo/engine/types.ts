export interface CinemaSeam {
  fromP: number;
  toP: number;
  peakOpacity: number;
}

export type CinemaMode = "article" | "cinema";

export type CinemaTierName = "hd" | "md" | "sm";

/** Môi trường rút gọn để chọn chế độ/tier — tách khỏi DOM để test được. */
export interface TierEnv {
  reducedMotion: boolean;
  saveData: boolean;
  /** navigator.connection.effectiveType nếu có. */
  effectiveType?: string;
  coarsePointer: boolean;
  viewportWidth: number;
  /** window.devicePixelRatio (mặc định 1 nếu không đọc được). */
  deviceScaleFactor: number;
}
