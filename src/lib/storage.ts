/**
 * Safe storage wrapper.
 * Bọc try/catch toàn bộ truy cập localStorage/sessionStorage và rơi xuống
 * bộ nhớ tạm (in-memory) khi trình duyệt khóa storage (Safari Private Mode,
 * WebView Zalo/Facebook/TikTok...). Không bao giờ throw ra ngoài.
 */

const memoryStore = new Map<string, string>();
const memorySession = new Map<string, string>();

function isStorageAvailable(kind: "local" | "session"): boolean {
  try {
    const storage = kind === "local" ? window.localStorage : window.sessionStorage;
    const testKey = "__vnuc_storage_test__";
    storage.setItem(testKey, "1");
    storage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

let localAvailable: boolean | null = null;
let sessionAvailable: boolean | null = null;

function getLocalStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  if (localAvailable === null) localAvailable = isStorageAvailable("local");
  return localAvailable ? window.localStorage : null;
}

function getSessionStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  if (sessionAvailable === null) sessionAvailable = isStorageAvailable("session");
  return sessionAvailable ? window.sessionStorage : null;
}

export function safeGetItem(key: string): string | null {
  try {
    const storage = getLocalStorage();
    if (storage) return storage.getItem(key);
  } catch {
    /* rơi xuống bộ nhớ tạm */
  }
  return memoryStore.get(key) ?? null;
}

export function safeSetItem(key: string, value: string): void {
  memoryStore.set(key, value);
  try {
    getLocalStorage()?.setItem(key, value);
  } catch {
    /* im lặng an toàn — dữ liệu vẫn nằm trong bộ nhớ tạm */
  }
}

export function safeRemoveItem(key: string): void {
  memoryStore.delete(key);
  try {
    getLocalStorage()?.removeItem(key);
  } catch {
    /* bỏ qua */
  }
}

export function safeSessionGetItem(key: string): string | null {
  try {
    const storage = getSessionStorage();
    if (storage) return storage.getItem(key);
  } catch {
    /* rơi xuống bộ nhớ tạm */
  }
  return memorySession.get(key) ?? null;
}

export function safeSessionSetItem(key: string, value: string): void {
  memorySession.set(key, value);
  try {
    getSessionStorage()?.setItem(key, value);
  } catch {
    /* bỏ qua */
  }
}

export function safeSessionRemoveItem(key: string): void {
  memorySession.delete(key);
  try {
    getSessionStorage()?.removeItem(key);
  } catch {
    /* bỏ qua */
  }
}

export function storageBackedByMemory(key?: string): boolean {
  if (typeof window === "undefined") return true;
  if (getLocalStorage()) return false;
  return key ? memoryStore.has(key) : true;
}
