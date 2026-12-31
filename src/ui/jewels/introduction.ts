const key = 'poe2planner.jewels.intro.1.0.1';

export function firstVisit() {
  try { return !window.localStorage.getItem(key); } catch { return true; }
}

export function rememberVisit() {
  try { window.localStorage.setItem(key, 'seen'); } catch { /* Private browsing can block storage. */ }
}
