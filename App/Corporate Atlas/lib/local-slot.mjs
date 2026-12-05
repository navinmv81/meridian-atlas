// local-slot.mjs — MA-DEC-OPS.JOBS (ASSESS.OPS §6, §3). The scheduled slot a launchd fire belongs to.
//
// launchd's StartCalendarInterval fires in LOCAL wall-clock time, and meridian-ops' lateness.js builds a
// launchd job's expected slots the same way (registry intended_schedule: kind launchd_calendar,
// tz Europe/London, local entries). A runner must therefore label its run with the latest LOCAL slot at or
// before the fire, converted to UTC — not with fixed UTC hours, which go stale at every clock change
// (the boost's 73 false job_missed cases after 25 Oct 2026).
//
// Same DST-correct conversion as App/Ops/src/lateness.js (tzOffsetMs / zonedToUtc). Copied, not imported:
// a runner in App/Corporate Atlas never imports from App/Ops (domain boundary). The test checks both agree.
//
//   latestLocalSlot(now, { tz: 'Europe/London', entries: [{ hour: 11, minute: 50 }, { hour: 17, minute: 50 }] })
//     → '2026-12-01T11:50Z' for a fire at 2026-12-01T11:50:05Z (GMT), '2026-10-12T10:50Z' at 10:50:05Z (BST)
//   entries may carry `weekday` (launchd: 0 or 7 = Sunday), matched against the LOCAL date.
// Returns the slot key in lateness.js slotKey() form (YYYY-MM-DDTHH:MMZ), or null if none within 8 days.

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

export function tzOffsetMs(tz, ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
  return asUtc - Math.floor(ms / 1000) * 1000;
}

export function zonedToUtc(tz, y, mo, d, h, mi) {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let t = guess - tzOffsetMs(tz, guess);
  t = guess - tzOffsetMs(tz, t);
  return t;
}

export const slotKey = ms => new Date(ms).toISOString().slice(0, 16) + 'Z';

export function latestLocalSlot(now, { tz = 'Europe/London', entries = [] } = {}) {
  const nowMs = now instanceof Date ? now.getTime() : Number(now);
  let best = null;
  // Local calendar dates from today back 8 days (covers a weekly entry plus a DST day).
  const local = new Date(nowMs + tzOffsetMs(tz, nowMs));
  for (let back = 0; back <= 8; back++) {
    const d = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - back));
    for (const e of entries) {
      if (e.weekday !== undefined && e.weekday !== null && d.getUTCDay() !== e.weekday % 7) continue;
      const t = zonedToUtc(tz, d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), e.hour, e.minute || 0);
      if (t <= nowMs && (best === null || t > best)) best = t;
    }
    if (best !== null && back >= 1) break;   // a later local date always holds the later slot
  }
  return best === null ? null : slotKey(best);
}
