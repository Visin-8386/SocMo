/**
 * Renderer canvas cho khung phim: vẽ 1:1 theo kích thước nguồn của tier
 * (CSS lo phần phóng to), kèm canvas phụ 64×36 làm nền ambient.
 */
export interface CinemaRenderer {
  setSourceSize(width: number, height: number): void;
  draw(source: CanvasImageSource): void;
  drawAmbient(source: CanvasImageSource): void;
  destroy(): void;
}

export function createRenderer(
  canvas: HTMLCanvasElement,
  ambient: HTMLCanvasElement | null,
): CinemaRenderer | null {
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
  } catch {
    ctx = null;
  }
  if (!ctx) return null;
  const mainCtx = ctx;

  let ambCtx: CanvasRenderingContext2D | null = null;
  if (ambient) {
    try {
      ambCtx = ambient.getContext("2d");
    } catch {
      ambCtx = null;
    }
  }

  return {
    setSourceSize(width: number, height: number) {
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
    },
    draw(source: CanvasImageSource) {
      try {
        mainCtx.drawImage(source, 0, 0, canvas.width, canvas.height);
      } catch {
        // Nguồn chưa giải mã xong (hiếm) — bỏ qua lần vẽ này, lần sau sẽ thử lại
      }
    },
    drawAmbient(source: CanvasImageSource) {
      if (!ambCtx || !ambient) return;
      try {
        // Tối màu ngay trên canvas 64×36 (đen + alpha 0,42 ≈ brightness 0,42):
        // rẻ hơn nhiều so với filter blur/brightness toàn màn hình mỗi khung,
        // và ảnh 64×36 kéo giãn bilinear vốn đã đủ mượt làm nền.
        ambCtx.globalAlpha = 1;
        ambCtx.fillStyle = "#000";
        ambCtx.fillRect(0, 0, ambient.width, ambient.height);
        ambCtx.globalAlpha = 0.42;
        ambCtx.drawImage(source, 0, 0, ambient.width, ambient.height);
        ambCtx.globalAlpha = 1;
      } catch {
        ambCtx.globalAlpha = 1;
      }
    },
    destroy() {
      // Không cần giải phóng đặc biệt; canvas thuộc về React
    },
  };
}
