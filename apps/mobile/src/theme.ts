/** Brand colours, matching the website (src/app/globals.css). */
export const colors = {
  deep: "#0a3d91",
  azure: "#4a90e2",
  dark: "#071a33",
  ink: "#0b1b33",
  muted: "#4b5c78",
  mist: "#f4f7fc",
  line: "#e3e9f4",
  white: "#ffffff",
  danger: "#c62828",
  success: "#1b7f3b",
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

/** Content never stretches wider than this on tablets. */
export const MAX_CONTENT_WIDTH = 860;

/** Width at which lists switch to two columns (tablets, landscape phones). */
export const TWO_COLUMN_WIDTH = 700;
