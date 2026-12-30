/**
 * Tiếng giấy tối giản bằng WebAudio (tuỳ chọn, mặc định tắt):
 * một vệt nhiễu lọc băng tần quét nhẹ như giấy trượt + tiếng “thịch” rất khẽ khi bìa đóng.
 * Không cần file âm thanh, không gọi mạng.
 */

export interface PaperSound {
  playSwish(strength?: number, heavy?: boolean): void;
  dispose(): void;
}

export function createPaperSound(): PaperSound {
  let ctx: AudioContext | null = null;
  let noise: AudioBuffer | null = null;

  const ensure = (): AudioContext | null => {
    if (typeof window === "undefined") return null;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!ctx) {
      try {
        ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
    if (!noise) {
      const len = Math.floor(ctx.sampleRate * 0.7);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let seed = 97531;
      for (let i = 0; i < len; i++) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        data[i] = (seed / 0xffffffff) * 2 - 1;
      }
      noise = buf;
    }
    return ctx;
  };

  const playSwish = (strength = 1, heavy = false) => {
    const c = ensure();
    if (!c || !noise) return;
    try {
      const now = c.currentTime;
      const dur = heavy ? 0.62 : 0.42;
      const src = c.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = heavy ? 0.7 : 1.1;
      filter.frequency.setValueAtTime(heavy ? 340 : 720, now);
      filter.frequency.exponentialRampToValueAtTime(heavy ? 180 : 1450, now + dur * 0.55);
      filter.frequency.exponentialRampToValueAtTime(heavy ? 130 : 520, now + dur);
      const gain = c.createGain();
      const peak = Math.min(0.16, 0.095 * strength) * (heavy ? 1.15 : 1);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.045);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filter).connect(gain).connect(c.destination);
      src.start(now);
      src.stop(now + dur + 0.03);

      if (heavy) {
        // Tiếng bìa cứng chạm bàn.
        const osc = c.createOscillator();
        const g2 = c.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(120, now + dur * 0.72);
        osc.frequency.exponentialRampToValueAtTime(64, now + dur * 0.72 + 0.12);
        g2.gain.setValueAtTime(0.0001, now + dur * 0.72);
        g2.gain.exponentialRampToValueAtTime(0.07, now + dur * 0.72 + 0.015);
        g2.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.72 + 0.22);
        osc.connect(g2).connect(c.destination);
        osc.start(now + dur * 0.72);
        osc.stop(now + dur * 0.72 + 0.25);
      }
    } catch {
      /* thiết bị không cho phát — bỏ qua */
    }
  };

  const dispose = () => {
    try {
      void ctx?.close();
    } catch {
      /* bỏ qua */
    }
    ctx = null;
    noise = null;
  };

  return { playSwish, dispose };
}
