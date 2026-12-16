export const STORAGE_KEY = "maalsi-english-qcm-v1";
export function defaultState() { return { stats: {}, bestExam: null, theme: "light" }; }
export function loadState(storage) {
  try {
    const parsed = JSON.parse((storage ?? globalThis.localStorage).getItem(STORAGE_KEY));
    return { ...defaultState(), ...(parsed || {}) };
  } catch { return defaultState(); }
}
export function saveState(appState, storage) {
  try { (storage ?? globalThis.localStorage).setItem(STORAGE_KEY, JSON.stringify(appState)); } catch {}
}
