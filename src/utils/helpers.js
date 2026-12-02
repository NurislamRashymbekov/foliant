export const esc = (s = '') =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const date = (s) => (s ? new Date(s + 'T12:00:00').toLocaleDateString('ru-RU') : '—');
export const money = (n) => `${Number(n || 0).toLocaleString('ru-RU')} сом`;
export const today = () => new Date().toISOString().slice(0, 10);
export const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
export const uid = () =>
  globalThis.crypto?.randomUUID?.() ||
  Date.now().toString(36) + Math.random().toString(36).slice(2);
export const readFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
export const safeUrl = (url = '') =>
  /^(https?:\/\/|data:image\/(png|jpeg|webp|gif);base64,|data:application\/pdf;base64,|\/[^/]|blob:)/i.test(
    url,
  )
    ? esc(url)
    : '';

// Storage may be disabled in embedded previews. Keep the current tab usable.
const memory = new Map(),
  failed = new Set();
export const storage = {
  getItem(k) {
    if (failed.has(k)) return memory.get(k) ?? null;
    try {
      return localStorage.getItem(k);
    } catch {
      return memory.get(k) ?? null;
    }
  },
  setItem(k, v) {
    memory.set(k, String(v));
    try {
      localStorage.setItem(k, v);
      failed.delete(k);
    } catch {
      failed.add(k);
    }
  },
  removeItem(k) {
    memory.delete(k);
    try {
      localStorage.removeItem(k);
      failed.delete(k);
    } catch {
      failed.add(k);
    }
  },
};
