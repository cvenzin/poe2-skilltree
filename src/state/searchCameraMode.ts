export const cameraModes = {
  automatic: 'Automatic',
  selection: 'Focus on selection',
  manual: 'Manual',
} as const;
export type SearchCameraMode = keyof typeof cameraModes;
const key = 'poe2-tree:search-camera';

export function readSearchCameraMode(): SearchCameraMode {
  try {
    const mode = globalThis.window?.localStorage.getItem(key);
    if (mode === 'manual' || mode === 'selection') return mode;
  } catch { /* Storage may be unavailable. */ }
  return 'automatic';
}

export function saveSearchCameraMode(mode: SearchCameraMode) {
  try { globalThis.window?.localStorage.setItem(key, mode); } catch { /* Still applies for this session. */ }
}
