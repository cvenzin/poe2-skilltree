// React inline styles use the same inherited tokens as the component stylesheets.
export const palette = {
  panelBg: 'var(--ui-panel-bg)',
  panelBgSolid: 'var(--ui-panel-bg-solid)',
  headerBg: 'var(--ui-header-bg)',
  border: 'var(--ui-border)',
  divider: 'var(--ui-divider)',
  rune: 'var(--ui-rune)',
  runeDark: 'var(--ui-rune-dark)',
  textTitle: 'var(--ui-text-title)',
  textPrimary: 'var(--ui-text-primary)',
  textStat: 'var(--ui-text-stat)',
  textMetal: 'var(--ui-text-metal)',
  textMuted: 'var(--ui-text-muted)',
  dangerBg: 'var(--ui-danger-bg)',
  dangerBorder: 'var(--ui-danger-border)',
  dangerText: 'var(--ui-danger-text)',
  successBg: 'var(--ui-success-bg)',
  successBorder: 'var(--ui-success-border)',
  successText: 'var(--ui-success-text)',
} as const;

export const fontDisplay = 'var(--ui-display-font)';
export const fontBody = 'var(--ui-body-font)';
export const panelShadow = 'var(--ui-panel-shadow)';
