/**
 * Chất liệu & texture thủ tục cho sân khấu “bàn bếp tối” và vật thể sách.
 * Không tải ảnh ngoài — mọi vân gỗ, vải, cạnh giấy đều vẽ bằng canvas lúc chạy.
 */
import * as THREE from "three";

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function makeCanvas(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  return ctx ? { canvas, ctx } : null;
}

function canvasTexture(canvas: HTMLCanvasElement, anisotropy: number, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Mặt bàn gỗ tối màu, vân ngang chạy dọc bàn, ít bóng để không tranh mắt khỏi sách. */
export function createWoodTextures(anisotropy: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 1024;
  const made = makeCanvas(size, size);
  if (!made) {
    const fallback = new THREE.DataTexture(new Uint8Array([46, 30, 20, 255]), 1, 1);
    fallback.needsUpdate = true;
    return { map: fallback as unknown as THREE.CanvasTexture, bump: fallback as unknown as THREE.CanvasTexture };
  }
  const { canvas, ctx } = made;
  const rand = rng(90210);
  // Nền gỗ nâu espresso ấm.
  const base = ctx.createLinearGradient(0, 0, 0, size);
  base.addColorStop(0, "#2b1b12");
  base.addColorStop(0.5, "#352216");
  base.addColorStop(1, "#22140d");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // 4 tấm ván ngang.
  const planks = 4;
  for (let p = 0; p < planks; p++) {
    const y0 = (p / planks) * size;
    const ph = size / planks;
    ctx.fillStyle = p % 2 === 0 ? "rgba(20,11,6,0.16)" : "rgba(255,196,130,0.045)";
    ctx.fillRect(0, y0, size, ph);
    // Khe ván.
    ctx.fillStyle = "rgba(8,4,2,0.6)";
    ctx.fillRect(0, y0, size, 3);
    ctx.fillStyle = "rgba(255,205,150,0.06)";
    ctx.fillRect(0, y0 + 3, size, 2);
  }

  // Thớ gỗ: các đường lượn dài theo chiều ngang, lệch nhẹ theo trục dọc.
  const grainCanvas = document.createElement("canvas");
  grainCanvas.width = size;
  grainCanvas.height = size;
  const gctx = grainCanvas.getContext("2d");
  if (gctx) {
    gctx.fillStyle = "#808080";
    gctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 420; i++) {
      const y = rand() * size;
      const amp = 2 + rand() * 9;
      const freq = 0.003 + rand() * 0.012;
      const phase = rand() * Math.PI * 2;
      const dark = rand() < 0.58;
      const alpha = 0.05 + rand() * 0.16;
      gctx.strokeStyle = dark ? `rgba(12,6,3,${alpha})` : `rgba(255,206,150,${alpha * 0.65})`;
      gctx.lineWidth = 0.6 + rand() * 2.4;
      gctx.beginPath();
      for (let x = 0; x <= size; x += 24) {
        const yy = y + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 3 + phase) * amp * 0.2;
        if (x === 0) gctx.moveTo(x, yy);
        else gctx.lineTo(x, yy);
      }
      gctx.stroke();
      // Vân gỗ cũng vẽ đè lên bản đồ màu.
      ctx.strokeStyle = gctx.strokeStyle;
      ctx.lineWidth = gctx.lineWidth;
      ctx.beginPath();
      for (let x = 0; x <= size; x += 24) {
        const yy = y + Math.sin(x * freq + phase) * amp + Math.sin(x * freq * 3 + phase) * amp * 0.2;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Vài mắt gỗ mờ.
    for (let k = 0; k < 5; k++) {
      const kx = rand() * size;
      const ky = rand() * size;
      for (let r = 22; r > 4; r -= 4) {
        gctx.strokeStyle = `rgba(20,10,5,${0.12 + (22 - r) * 0.015})`;
        gctx.lineWidth = 2;
        gctx.beginPath();
        gctx.ellipse(kx, ky, r * 1.7, r * 0.55, 0.15, 0, Math.PI * 2);
        gctx.stroke();
        ctx.strokeStyle = gctx.strokeStyle;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(kx, ky, r * 1.7, r * 0.55, 0.15, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  // Vignette nhẹ trên mặt bàn (vân tối dần ở rìa texture).
  const vig = ctx.createRadialGradient(size / 2, size / 2, size * 0.2, size / 2, size / 2, size * 0.75);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.28)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);

  const map = canvasTexture(canvas, anisotropy, true);
  const bump = canvasTexture(grainCanvas, anisotropy, false);
  return { map, bump };
}

/** Khăn lót / runner vải dệt tối màu dưới cuốn sách. */
export function createLinenTexture(anisotropy: number): THREE.CanvasTexture | null {
  const size = 512;
  const made = makeCanvas(size, size);
  if (!made) return null;
  const { canvas, ctx } = made;
  const rand = rng(4477);
  // Nền xanh rêu than — ấm và trầm để bìa terracotta nổi bật.
  ctx.fillStyle = "#1f3330";
  ctx.fillRect(0, 0, size, size);
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, "rgba(94,130,120,0.16)");
  grad.addColorStop(0.5, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Sợi dọc + sợi ngang đan chéo.
  const step = 8;
  for (let i = 0; i < size; i += step) {
    const a = 0.05 + rand() * 0.09;
    ctx.strokeStyle = `rgba(235,228,205,${a})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.strokeStyle = `rgba(6,14,12,${0.12 + rand() * 0.08})`;
    ctx.beginPath();
    ctx.moveTo(0, i + 3);
    ctx.lineTo(size, i + 3);
    ctx.stroke();
  }
  // Nếp gấp vải rất nhẹ.
  for (let i = 0; i < 14; i++) {
    const x = rand() * size;
    const g = ctx.createLinearGradient(x - 30, 0, x + 30, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.5, rand() < 0.5 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.10)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - 30, 0, 60, size);
  }
  const tex = canvasTexture(canvas, anisotropy, true);
  return tex;
}

/** Cạnh giấy của tập trang: các vạch kem mảnh xếp lớp. */
export function createPageEdgeTexture(anisotropy: number): THREE.CanvasTexture | null {
  const made = makeCanvas(64, 256);
  if (!made) return null;
  const { canvas, ctx } = made;
  const rand = rng(881);
  ctx.fillStyle = "#e9dcc2";
  ctx.fillRect(0, 0, 64, 256);
  for (let y = 0; y < 256; y += 3) {
    const tone = 205 + Math.floor(rand() * 34);
    ctx.fillStyle = `rgb(${tone + 12}, ${tone + 2}, ${tone - 22})`;
    ctx.fillRect(0, y, 64, 2);
    ctx.fillStyle = `rgba(92, 70, 42, ${0.16 + rand() * 0.14})`;
    ctx.fillRect(0, y + 2, 64, 1);
  }
  // Hai đầu tối nhẹ (bóng kẹp giữa các tờ).
  const g = ctx.createLinearGradient(0, 0, 64, 0);
  g.addColorStop(0, "rgba(52,34,16,0.45)");
  g.addColorStop(0.12, "rgba(52,34,16,0)");
  g.addColorStop(0.88, "rgba(52,34,16,0)");
  g.addColorStop(1, "rgba(52,34,16,0.45)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  const tex = canvasTexture(canvas, anisotropy, true);
  tex.repeat.set(1, 1);
  return tex;
}

/** Vân vải bookcloth cho bìa cứng (bump map xám, lặp lại). */
export function createClothTexture(anisotropy: number): THREE.CanvasTexture | null {
  const size = 256;
  const made = makeCanvas(size, size);
  if (!made) return null;
  const { canvas, ctx } = made;
  const rand = rng(5511);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const warp = (x / 2 + y / 2) % 2 === 0;
      const v = warp ? 112 + rand() * 26 : 148 + rand() * 26;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = canvasTexture(canvas, anisotropy, false);
  tex.repeat.set(5, 6.5);
  return tex;
}

/** Quầng bóng tiếp xúc mềm dưới sách (mặt phẳng gradient đen trong suốt). */
export function createContactShadowTexture(): THREE.CanvasTexture | null {
  const made = makeCanvas(256, 256);
  if (!made) return null;
  const { canvas, ctx } = made;
  const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 126);
  g.addColorStop(0, "rgba(0,0,0,0.72)");
  g.addColorStop(0.55, "rgba(0,0,0,0.42)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Chất liệu giấy in cho trang sách (nhám, phản xạ thấp, hơi ấm). */
export function createPageMaterial(map?: THREE.Texture | null): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.0,
    envMapIntensity: 0.25,
  });
  if (map) mat.map = map;
  return mat;
}
