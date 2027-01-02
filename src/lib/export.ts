/**
 * Xuất hồ sơ "Ước mơ" — PNG 9:16 và in A4.
 * - Phát hiện WebView trong ứng dụng Việt Nam (Zalo, Facebook, TikTok, Instagram...).
 * - Chụp bằng modern-screenshot trên bản clone phẳng cố định 1080×1920 ngoài màn hình
 *   (không dùng display:none), scale = 1 để canvas không phình theo devicePixelRatio
 *   (nguyên nhân Safari iOS trả ảnh trắng), sau `await document.fonts.ready`
 *   và một lượt chụp "làm nóng" cho Safari.
 * - Không thể phát hiện bằng code việc <a download> hay window.print() bị WebView chặn,
 *   nên UI luôn hiện preview ảnh trên mobile/in-app browser để lưu tay.
 * - Mọi lỗi đều trả về null để UI hiển thị trạng thái thử lại.
 */

export function detectInAppBrowser(userAgent?: string): boolean {
  const ua = (
    userAgent ??
    (typeof navigator !== "undefined" ? navigator.userAgent : "")
  ).toLowerCase();
  if (!ua) return false;
  return (
    ua.includes("zalo") ||
    ua.includes("fban") ||
    ua.includes("fbios") ||
    ua.includes("facebook") ||
    ua.includes("tiktok") ||
    ua.includes("musical_ly") ||
    ua.includes("instagram") ||
    ua.includes("line/") ||
    ua.includes("micromessenger") ||
    ua.includes("lazada") ||
    ua.includes("shopee")
  );
}

export function isIosSafari(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent.toLowerCase();
  const isIos = /iphone|ipad|ipod/.test(ua);
  const isCriOs = ua.includes("crios");
  return isIos && !isCriOs;
}

export interface PosterCaptureResult {
  ok: boolean;
  dataUrl: string | null;
  reason?: string;
}

export interface PosterCaptureSize {
  width: number;
  height: number;
}

/**
 * Chuẩn bị bản clone phẳng ở khổ đích từ node poster gốc.
 * Clone nằm trong một host trong suốt (opacity 0) để không nhấp nháy trên màn hình,
 * nhưng bản thân clone phải giữ position static/left auto: modern-screenshot chụp lại
 * chính clone này trong foreignObject, nếu để position fixed + left âm thì ảnh xuất ra
 * sẽ trống trơn (chỉ còn nền).
 */
function prepareFlatClone(
  source: HTMLElement,
  size: PosterCaptureSize,
): { clone: HTMLElement; host: HTMLElement } {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText =
    "position:fixed;left:0;top:0;width:0;height:0;overflow:hidden;opacity:0;pointer-events:none;z-index:-1;";

  const clone = source.cloneNode(true) as HTMLElement;
  // Đổi tiền tố mọi id trong bản clone và ánh xạ lại tham chiếu url(#id)/href="#id"
  // để bản chụp foreignObject không bị trùng id với DOM gốc.
  const idMap = new Map<string, string>();
  source.querySelectorAll("[id]").forEach((el) => {
    if (el.id) idMap.set(el.id, `poster-clone-${el.id}`);
  });
  clone.querySelectorAll("[id]").forEach((el) => {
    const mapped = idMap.get(el.id);
    if (mapped) el.id = mapped;
  });
  const remapRefs = (value: string): string => {
    let out = value;
    for (const [oldId, newId] of idMap) {
      out = out.replaceAll(`#${oldId})`, `#${newId})`);
      out = out.replaceAll(`#${oldId}"`, `#${newId}"`);
      out = out.replaceAll(`#${oldId}'`, `#${newId}'`);
    }
    return out;
  };
  clone.querySelectorAll("*").forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      if (attr.value.includes("#")) {
        const next = remapRefs(attr.value);
        if (next !== attr.value) el.setAttribute(attr.name, next);
      }
    }
  });
  clone.setAttribute("data-poster-clone", "true");
  clone.style.width = `${size.width}px`;
  clone.style.minHeight = `${size.height}px`;
  clone.style.height = `${size.height}px`;
  clone.style.maxHeight = `${size.height}px`;
  clone.style.transform = "none";
  clone.style.filter = "none";
  clone.style.mixBlendMode = "normal";
  clone.style.opacity = "1";
  clone.style.visibility = "visible";
  // Giữ position relative trên chính gốc để các khung/đinh góc absolute bên trong
  // vẫn bám đúng tờ poster khi modern-screenshot dựng lại trong foreignObject.
  clone.style.position = "relative";
  clone.style.left = "auto";
  clone.style.top = "auto";
  clone.style.zIndex = "auto";
  clone.style.background = "#FAF7F2";
  clone.style.borderRadius = "0";
  clone.style.boxShadow = "none";

  host.appendChild(clone);
  return { clone, host };
}

/**
 * Chụp phần tử poster thành ảnh PNG ở khổ đích (mặc định dọc 9:16 1080×1920,
 * ngang 16:9 truyền { width: 1920, height: 1080 }).
 * Node gốc giữ nguyên; bản clone bị loại bỏ ngay sau khi chụp.
 */
export async function capturePosterPng(
  source: HTMLElement,
  size: PosterCaptureSize = { width: 1080, height: 1920 },
): Promise<PosterCaptureResult> {
  let clone: HTMLElement | null = null;
  let host: HTMLElement | null = null;
  try {
    const { domToPng } = await import("modern-screenshot");

    if (typeof document !== "undefined" && document.fonts?.ready) {
      await document.fonts.ready;
    }

    const prepared = prepareFlatClone(source, size);
    clone = prepared.clone;
    host = prepared.host;
    document.body.appendChild(host);
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => resolve()),
    );

    const options = {
      width: size.width,
      height: size.height,
      scale: 1,
      backgroundColor: "#FAF7F2",
    } as const;

    // Lượt chụp "làm nóng": Safari iOS thường trả ảnh trống ở lượt đầu
    // khi font/cache chưa sẵn sàng, các lượt sau mới ổn định.
    try {
      await domToPng(clone, options);
    } catch {
      /* lượt nóng lỗi không chặn lượt chụp thật */
    }

    const dataUrl = await domToPng(clone, options);
    return { ok: true, dataUrl };
  } catch (error) {
    return {
      ok: false,
      dataUrl: null,
      reason: error instanceof Error ? error.message : "capture-failed",
    };
  } finally {
    host?.remove();
  }
}

/** Tải ảnh xuống — trả false nếu trình duyệt/WebView chặn thuộc tính download. */
export function triggerImageDownload(dataUrl: string, filename: string): boolean {
  try {
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch {
    return false;
  }
}

export function dataUrlToPngFile(dataUrl: string, filename: string): File | null {
  try {
    const [header, payload] = dataUrl.split(",");
    if (!payload) return null;
    const mime = /data:(.*?);/.exec(header)?.[1] ?? "image/png";
    const binary = atob(payload);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new File([bytes], filename, { type: mime });
  } catch {
    return null;
  }
}

export function canSharePng(file: File | null): boolean {
  if (!file || typeof navigator === "undefined") return false;
  try {
    if (typeof navigator.canShare !== "function") return false;
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/**
 * Chia sẻ file PNG qua Web Share API.
 * Quan trọng: phải gọi ngay trong sự kiện chạm của người dùng với file đã tạo sẵn,
 * nếu tạo ảnh async trước rồi mới share sẽ mất user activation trên iOS Safari.
 */
export async function sharePngFile(file: File): Promise<boolean> {
  try {
    if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
      return false;
    }
    await navigator.share({
      files: [file],
      title: "Hồ sơ ước mơ của tôi",
      text: "Hành trình hướng nghiệp — Viết lên ước mơ",
    });
    return true;
  } catch {
    // Người dùng tự huỷ chia sẻ (AbortError) hoặc trình duyệt từ chối — coi là không thành công để UI giữ ảnh preview.
    return false;
  }
}

/** In A4 — CSS @media print trong globals.css chỉ hiển thị vùng #print-root. */
export function printDreamPosterA4(): boolean {
  try {
    window.print();
    return true;
  } catch {
    return false;
  }
}
