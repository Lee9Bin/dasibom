import type { Crowd } from "./types";

const dayMs = 86_400_000;
const kst = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit"
});

// A region query may include several attractions. Compare days at one site only.
export function forecastDays(items: Crowd[], now = new Date()) {
  const start = Date.parse(kst.format(now) + "T00:00:00Z");
  const days = new Map<string, Crowd>();
  let target: string | undefined;
  for (const item of items) {
    const { baseYmd: day, cnctrRate: rate } = item;
    const name = item.tAtsNm?.trim();
    if (!name || !/^\d{8}$/.test(day) || rate == null || !String(rate).trim()
        || !Number.isFinite(Number(rate)) || Number(rate) < 0) continue;
    const iso = day.slice(0,4) + "-" + day.slice(4,6) + "-" + day.slice(6);
    const date = Date.parse(iso + "T00:00:00Z");
    if (!Number.isFinite(date) || date < start || date >= start + 30 * dayMs
        || !new Date(date).toISOString().startsWith(iso)) continue;
    target ??= name;
    if (name === target && !days.has(day)) days.set(day, item);
  }
  const forecasts = [...days.values()].sort((a,b) => a.baseYmd.localeCompare(b.baseYmd));
  const quietDays = [...forecasts].sort((a,b) => Number(a.cnctrRate) - Number(b.cnctrRate)).slice(0,3);
  return { target, forecasts, quietDays };
}
