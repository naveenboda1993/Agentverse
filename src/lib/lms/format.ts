/** Client-safe formatting helpers (no server imports). */
export function formatMinutes(total: number): string {
  if (!total) return "";
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m} min`;
}

export function percent(done: number, total: number): number {
  return total ? Math.min(100, Math.round((done / total) * 100)) : 0;
}

export function formatBytes(n: number | null | undefined): string {
  if (!n) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
