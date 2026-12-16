export const STORAGE_KEY = "maalsi-english-qcm-v1";
export function defaultState() { return { stats: {}, bestExam: null, theme: "light" }; }
export function loadState(storage, key = STORAGE_KEY) {
  try {
    const parsed = JSON.parse((storage ?? globalThis.localStorage).getItem(key));
    return { ...defaultState(), ...(parsed || {}) };
  } catch { return defaultState(); }
}
export function saveState(appState, storage, key = STORAGE_KEY) {
  try { (storage ?? globalThis.localStorage).setItem(key, JSON.stringify(appState)); return true; } catch { return false; }
}

export const PROGRAM_PREF_KEY = "maalsi-english-selected-program-v1";
export function storageKeyFor(programId) {
  return programId === "maalsi-a4-2026" ? STORAGE_KEY : STORAGE_KEY + ":" + programId;
}
export function loadSelectedProgram(programs, storage) {
  try {
    const id = (storage ?? globalThis.localStorage).getItem(PROGRAM_PREF_KEY);
    return programs.find(program=>program.id===id) || programs[0];
  } catch { return programs[0]; }
}
export function saveSelectedProgram(programId, storage) {
  try { (storage ?? globalThis.localStorage).setItem(PROGRAM_PREF_KEY, programId); } catch {}
}
