/**
 * Renderer canvas cho khung phim: vẽ 1:1 theo kích thước nguồn của tier
 * (CSS lo phần phóng to). Không còn lớp ambient phụ — poster/canvas đã phủ kín
 * nên nền ambient chỉ tốn thêm một lần downscale + composite mỗi vài khung.
 */
export interface CinemaRenderer {
  setSourceSize(width: number, height: number): void;
  /** Trả false nếu nguồn chưa vẽ được (chưa giải mã xong) để engine thử lại sau.
   *  `alpha` < 1 dùng cho hòa khung phân số khi cuộn chậm. */
  draw(source: CanvasImageSource, alpha?: number): boolean;
  destroy(): void;
}

export function createRenderer(canvas: HTMLCanvasElement): CinemaRenderer | null {
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
  } catch {
    ctx = null;
  }
  if (!ctx) return null;
  const mainCtx = ctx;

  return {
    setSourceSize(width: number, height: number) {
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
    },
    draw(source: CanvasImageSource, alpha = 1): boolean {
      try {
        mainCtx.globalAlpha = alpha;
        mainCtx.drawImage(source, 0, 0, canvas.width, canvas.height);
        mainCtx.globalAlpha = 1;
        return true;
      } catch {
        // Nguồn chưa giải mã xong — engine không đánh dấu đã vẽ, sẽ thử lại ở nhịp sau.
        mainCtx.globalAlpha = 1;
        return false;
      }
    },
    destroy() {
      // Không cần giải phóng đặc biệt; canvas thuộc về React
    },
  };
}
