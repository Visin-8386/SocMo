/**
 * Web Audio API thuần — âm thanh tổng hợp nhẹ, không tải MP3.
 * Mặc định TẮT. AudioContext chỉ khởi tạo ở lần tương tác đầu tiên của người
 * dùng (tránh bị Safari iOS chặn autoplay). Mọi lỗi đều im lặng an toàn.
 */
import { safeGetItem, safeSetItem } from "./storage";

const SOUND_KEY = "viet-len-uoc-mo:sound:v1";

let ctx: AudioContext | null = null;
let enabledCache: boolean | null = null;
let masterGain: GainNode | null = null;

type WindowWithWebkitAudio = Window & {
  webkitAudioContext?: typeof AudioContext;
};

function readEnabled(): boolean {
  if (enabledCache !== null) return enabledCache;
  try {
    enabledCache = safeGetItem(SOUND_KEY) === "on";
  } catch {
    enabledCache = false;
  }
  return enabledCache;
}

export function isSoundEnabled(): boolean {
  return readEnabled();
}

export function setSoundEnabled(value: boolean): void {
  enabledCache = value;
  try {
    safeSetItem(SOUND_KEY, value ? "on" : "off");
  } catch {
    /* bỏ qua */
  }
  if (value) ensureContext();
}

function ensureContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) {
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => undefined);
    }
    return ctx;
  }
  try {
    const Ctor =
      window.AudioContext ??
      (window as WindowWithWebkitAudio).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.5;
    masterGain.connect(ctx.destination);
    return ctx;
  } catch {
    return null;
  }
}

/** Gọi trong handler của lần chạm/click đầu tiên khi người dùng bật tiếng. */
export function unlockSound(): void {
  ensureContext();
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType,
  peak: number,
  delay = 0,
  slideTo?: number,
): void {
  const audio = ensureContext();
  if (!audio || !masterGain) return;
  try {
    const t0 = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(slideTo, 1), t0 + duration);
    }
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  } catch {
    /* im lặng an toàn trong WebView không hỗ trợ */
  }
}

function noiseBurst(duration: number, peak: number, filterFreq: number, delay = 0): void {
  const audio = ensureContext();
  if (!audio || !masterGain) return;
  try {
    const t0 = audio.currentTime + delay;
    const bufferSize = Math.max(1, Math.floor(audio.sampleRate * duration));
    const buffer = audio.createBuffer(1, bufferSize, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(peak, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    source.start(t0);
  } catch {
    /* bỏ qua */
  }
}

export const sound = {
  isEnabled: isSoundEnabled,
  setEnabled: setSoundEnabled,
  unlock: unlockSound,
  /** Tiếng giấy sột soạt khi chuyển chương / mở ngăn kéo. */
  paperRustle(): void {
    if (!readEnabled()) return;
    noiseBurst(0.22, 0.12, 1800);
    noiseBurst(0.14, 0.07, 3200, 0.05);
  },
  /** Tick rất nhẹ khi chọn đáp án / pill. */
  softTick(): void {
    if (!readEnabled()) return;
    tone(880, 0.07, "sine", 0.08);
  },
  /** Tiếng đóng dấu "ĐẠT!" trầm ấm. */
  stampThud(): void {
    if (!readEnabled()) return;
    tone(140, 0.16, "sine", 0.32, 0, 55);
    noiseBurst(0.08, 0.14, 700);
  },
  /** Chuông nhỏ khi trả món đúng — dấu The Pass. */
  passBell(): void {
    if (!readEnabled()) return;
    tone(1174.66, 0.28, "sine", 0.12);
    tone(1567.98, 0.34, "sine", 0.08, 0.09);
  },
};
