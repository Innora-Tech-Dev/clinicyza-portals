/**
 * Browser time-zone helpers (Intl only) — same approach as clinicyza-server/lib/domain/timezone.js.
 * Used for the "patients in Madrid see these slots as…" preview; the server stays the source of truth.
 */
const fmt = new Map();
const formatter = (timeZone) => {
  if (!fmt.has(timeZone)) {
    fmt.set(timeZone, new Intl.DateTimeFormat("en-GB", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }));
  }
  return fmt.get(timeZone);
};

export function wallParts(instant, timeZone) {
  const p = Object.fromEntries(formatter(timeZone).formatToParts(new Date(instant)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

function offsetMinutes(ms, timeZone) {
  const p = Object.fromEntries(formatter(timeZone).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(ms / 60000) * 60000) / 60000);
}

/** Instant when `timeZone` clocks show `date` + "HH:mm". Null in the spring-forward gap. */
export function zonedToUtc(date, hhmm, timeZone) {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = hhmm.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, h, min);
  for (const off of [offsetMinutes(guess, timeZone), offsetMinutes(guess - 3 * 3600000, timeZone), offsetMinutes(guess + 3 * 3600000, timeZone)]) {
    const t = guess - off * 60000;
    const w = wallParts(t, timeZone);
    if (w.date === date && w.minutes === (h * 60 + min) % 1440) return new Date(t);
  }
  return null;
}

/** A range in the doctor's zone shown in another zone: "09:00–13:00" → "08:00–12:00". */
export function convertRange(date, range, fromZone, toZone) {
  const start = zonedToUtc(date, range.start, fromZone);
  const end = range.end === "24:00" ? zonedToUtc(addDays(date, 1), "00:00", fromZone) : zonedToUtc(date, range.end, fromZone);
  if (!start || !end) return `${range.start}–${range.end}`;
  return `${wallParts(start, toZone).time}–${wallParts(end, toZone).time === "00:00" ? "24:00" : wallParts(end, toZone).time}`;
}

export function addDays(date, n) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Next date (YYYY-MM-DD, today included) that falls on ISO weekday n (1 = Mon). */
export function nextWeekday(n, from = new Date()) {
  const today = from.toISOString().slice(0, 10);
  const wd = new Date(`${today}T12:00:00Z`).getUTCDay() || 7;
  return addDays(today, (n - wd + 7) % 7);
}

export const zoneAbbr = (timeZone, at = new Date()) =>
  new Intl.DateTimeFormat("en-GB", { timeZone, timeZoneName: "short" }).formatToParts(at).find((p) => p.type === "timeZoneName")?.value ?? "";
