/** ISO-week id computed in Asia/Bangkok (UTC+7, no DST). Week = Mon 00:00 → Sun 23:59 Bangkok time. */
const BKK_OFFSET_MS = 7 * 60 * 60 * 1000;

function bangkokParts(date: Date) {
  const shifted = new Date(date.getTime() + BKK_OFFSET_MS);
  return { y: shifted.getUTCFullYear(), m: shifted.getUTCMonth(), d: shifted.getUTCDate(), dow: shifted.getUTCDay() };
}

export function getWeekId(date: Date = new Date()): string {
  const { y, m, d, dow } = bangkokParts(date);
  // Work on a "Bangkok calendar date" in UTC space.
  const day = new Date(Date.UTC(y, m, d));
  const isoDow = dow === 0 ? 7 : dow; // Mon=1..Sun=7
  day.setUTCDate(day.getUTCDate() + 4 - isoDow); // Thursday of this week
  const isoYear = day.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const week = Math.ceil(((day.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${isoYear}-W${String(week).padStart(2, '0')}`;
}

/** Bangkok Monday 00:00 and Sunday 23:59:59 for the week containing `date`, returned as UTC Dates. */
export function getWeekRange(date: Date = new Date()): { start: Date; end: Date } {
  const { y, m, d, dow } = bangkokParts(date);
  const isoDow = dow === 0 ? 7 : dow;
  const mondayBkkMidnightUtc = Date.UTC(y, m, d - (isoDow - 1)) - BKK_OFFSET_MS;
  return { start: new Date(mondayBkkMidnightUtc), end: new Date(mondayBkkMidnightUtc + 7 * 86400000 - 1000) };
}

export function formatWeekRangeTh(date: Date = new Date()): string {
  const { start, end } = getWeekRange(date);
  const fmt = (x: Date) => x.toLocaleDateString('th-TH', { day: 'numeric', month: 'short', timeZone: 'Asia/Bangkok' });
  return `${fmt(start)} – ${fmt(end)}`;
}
