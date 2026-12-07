"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { App, DatePicker, Input, InputNumber, Modal, Switch } from "antd";
import dayjs from "dayjs";
import { WEEKDAYS, hoursLabel } from "@/components/shared/availability/WeeklyAvailability";
import { TIME_ZONES } from "@/components/admin-portal/catalogue/catalogueOptions";
import { convertRange, nextWeekday, zoneAbbr } from "@/lib/timezone";
import { getAvailability, previewAvailability, saveAvailability } from "@/services/doctor";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Icon from "@/ui-components/icons/Icon";
import Segmented from "@/ui-components/inputs/Segmented";
import SelectField from "@/ui-components/inputs/SelectField";
import styles from "./schedule.module.css";

const LENGTHS = [10, 15, 20, 30];
const BUFFERS = [0, 5, 10, 15].map((v) => ({ value: v, label: v ? `${v} min` : "No buffer" }));
const PREVIEW_CITIES = [
  { value: "Europe/Madrid", label: "Madrid" },
  { value: "Europe/Lisbon", label: "Lisbon" },
  { value: "Europe/London", label: "London" },
  { value: "Europe/Helsinki", label: "Helsinki" },
  { value: "Europe/Athens", label: "Athens" },
  { value: "Atlantic/Canary", label: "Canary Islands" },
  { value: "Europe/Rome", label: "Rome" },
];
const toMin = (t) => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : NaN);
const minutesOf = (weekly) => weekly.reduce((sum, d) => sum + d.ranges.reduce((s, r) => s + Math.max(0, toMin(r.end) - toMin(r.start) || 0), 0), 0);
const rangeError = (r) => (!r.start || !r.end ? "Add both times" : toMin(r.end) <= toMin(r.start) ? "End must be after start" : null);
const fmtDay = (date, opts) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...opts });
const strip = (a) => ({ timezone: a.timezone, weekly: a.weekly, slotMinutes: a.slotMinutes, bufferMinutes: a.bufferMinutes, dailyCap: a.dailyCap, exceptions: a.exceptions.map(({ from, to, note }) => ({ from, to, note })) });

/** Doctor › Practice › Schedule & availability (Doctor p.32). */
export default function ScheduleMain() {
  const { message } = App.useApp();
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [city, setCity] = useState("Europe/Madrid");
  const [addingOff, setAddingOff] = useState(false);

  const load = useCallback(
    () =>
      getAvailability()
        .then((a) => {
          const clean = strip(a);
          setSaved(clean);
          setDraft(structuredClone(clean));
          setError(null);
        })
        .catch((e) => setError(e.message)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  const dirty = useMemo(() => saved && draft && JSON.stringify(saved) !== JSON.stringify(draft), [saved, draft]);
  const invalid = draft?.weekly.some((d) => d.ranges.some(rangeError));

  // Week preview from the server's slot generator, using the unsaved rules
  const previewKey = draft && !invalid ? JSON.stringify(draft) : null;
  const [preview, setPreview] = useState({ key: null, data: null });
  useEffect(() => {
    if (!previewKey) return undefined;
    let cancelled = false;
    const t = setTimeout(() => {
      previewAvailability({ days: 7, rules: JSON.parse(previewKey) })
        .then((data) => !cancelled && setPreview({ key: previewKey, data }))
        .catch(() => {});
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [previewKey]);

  if (error) return <ErrorState title="Couldn't load your schedule" description={error} onRetry={load} />;
  if (!draft) return <SkeletonLines lines={10} />;

  const day = (n) => draft.weekly.find((d) => d.weekday === n);
  const setWeekly = (n, ranges) =>
    setDraft((d) => ({ ...d, weekly: [...d.weekly.filter((w) => w.weekday !== n), ...(ranges ? [{ weekday: n, ranges }] : [])].sort((a, b) => a.weekday - b.weekday) }));
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));

  const save = async () => {
    setSaving(true);
    setErrors({});
    try {
      const result = await saveAvailability(draft);
      const clean = strip(result);
      setSaved(clean);
      setDraft(structuredClone(clean));
      message.success(result.outsideNewHours ? `Saved — ${result.outsideNewHours} booking(s) now fall outside your hours and need rescheduling` : "Availability saved — patients see the new times right away");
    } catch (e) {
      if (e.details?.length) {
        setErrors(Object.fromEntries(e.details.map((x) => [x.field, x.message])));
        message.error(e.details[0].message);
      } else message.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const refDate = nextWeekday(1);
  const cityName = PREVIEW_CITIES.find((c) => c.value === city)?.label ?? city;
  const firstDays = draft.weekly.filter((d) => d.ranges.length).slice(0, 2);

  return (
    <div className={styles.page}>
      <div className={styles.grid}>
        <section className={styles.card} aria-labelledby="weekly-title">
          <div className={styles.cardHead}>
            <h2 id="weekly-title">Weekly availability</h2>
            <span className={styles.pill}>{hoursLabel(minutesOf(draft.weekly))}</span>
          </div>
          {WEEKDAYS.map((w) => {
            const d = day(w.n);
            const on = Boolean(d);
            return (
              <div key={w.n} className={styles.dayRow}>
                <Switch
                  checked={on}
                  aria-label={`${w.long} ${on ? "available" : "unavailable"}`}
                  onChange={(v) => setWeekly(w.n, v ? [{ start: "09:00", end: "13:00" }] : null)}
                />
                <strong className={styles.dayName}>{w.short}</strong>
                {on ? (
                  <div className={styles.ranges}>
                    {d.ranges.map((r, i) => {
                      const problem = rangeError(r) || errors[`weekly.${draft.weekly.indexOf(d)}.ranges.${i}`];
                      return (
                        <span key={i} className={`${styles.range} ${problem ? styles.rangeBad : ""}`} title={problem ?? undefined}>
                          <input type="time" step={300} value={r.start} aria-label={`${w.long} range ${i + 1} start`} onChange={(e) => setWeekly(w.n, d.ranges.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)))} />
                          <span aria-hidden="true">–</span>
                          <input type="time" step={300} value={r.end} aria-label={`${w.long} range ${i + 1} end`} onChange={(e) => setWeekly(w.n, d.ranges.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)))} />
                          <button type="button" className={styles.x} aria-label={`Remove ${w.long} range ${i + 1}`} onClick={() => setWeekly(w.n, d.ranges.length > 1 ? d.ranges.filter((_, j) => j !== i) : null)}>
                            <Icon name="x" size={14} />
                          </button>
                          {problem && <span className={styles.rangeError} role="alert">{problem}</span>}
                        </span>
                      );
                    })}
                    {d.ranges.length < 6 && (
                      <button type="button" className={styles.addRange} onClick={() => setWeekly(w.n, [...d.ranges, { start: d.ranges.at(-1)?.end ?? "14:00", end: "18:00" }])}>
                        + Add range
                      </button>
                    )}
                  </div>
                ) : (
                  <span className={styles.muted}>Unavailable</span>
                )}
              </div>
            );
          })}
          <p className={styles.hint}>Overlapping ranges are merged. Times are in {draft.timezone}.</p>
        </section>

        <div className={styles.side}>
          <section className={styles.card} aria-labelledby="rules-title">
            <h2 id="rules-title">Booking rules</h2>
            <p className={styles.label}>Consultation length</p>
            <Segmented block value={draft.slotMinutes} onChange={(v) => set("slotMinutes", v)} options={LENGTHS.map((v) => ({ value: v, label: v === 30 ? "30 min" : String(v) }))} />
            <div className={styles.pair}>
              <div>
                <label className={styles.label} htmlFor="sc-buffer">Buffer between sessions</label>
                <SelectField id="sc-buffer" value={draft.bufferMinutes} onChange={(v) => set("bufferMinutes", v)} options={BUFFERS.some((b) => b.value === draft.bufferMinutes) ? BUFFERS : [...BUFFERS, { value: draft.bufferMinutes, label: `${draft.bufferMinutes} min` }]} />
              </div>
              <div>
                <label className={styles.label} htmlFor="sc-cap">Max consultations / day</label>
                <InputNumber id="sc-cap" value={draft.dailyCap} onChange={(v) => set("dailyCap", v ?? 0)} min={0} max={60} style={{ width: "100%" }} />
              </div>
            </div>
            <p className={styles.hint}>0 = no daily limit. Services can be longer than your slot length.</p>
          </section>

          <section className={styles.card} aria-labelledby="tz-title">
            <h2 id="tz-title">Timezone</h2>
            <SelectField aria-label="Your time zone" value={draft.timezone} onChange={(v) => set("timezone", v)} options={TIME_ZONES.some((z) => z.value === draft.timezone) ? TIME_ZONES.map((z) => ({ ...z, label: `${z.label} · ${zoneAbbr(z.value)}` })) : [{ value: draft.timezone, label: draft.timezone }, ...TIME_ZONES]} showSearch />
            <div className={styles.tzPreview}>
              <p>
                Patients in{" "}
                <select aria-label="Preview city" value={city} onChange={(e) => setCity(e.target.value)} className={styles.citySelect}>
                  {PREVIEW_CITIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>{" "}
                see these slots as…
              </p>
              {firstDays.length ? (
                firstDays.map((d) => {
                  const w = WEEKDAYS.find((x) => x.n === d.weekday);
                  const date = nextWeekday(d.weekday);
                  return (
                    <p key={d.weekday} className={styles.tzLine}>
                      <strong>{w.short}</strong> {d.ranges.map((r) => convertRange(date, r, draft.timezone, city)).join(" · ")}
                      {zoneAbbr(draft.timezone) === zoneAbbr(city) ? ` (same time, ${zoneAbbr(city)})` : ` (${zoneAbbr(city)})`}
                    </p>
                  );
                })
              ) : (
                <p className={styles.muted}>Add weekly hours to see the preview.</p>
              )}
              <p className={styles.tzSmall}>
                {PREVIEW_CITIES.filter((c) => c.value !== city && c.value !== draft.timezone)
                  .slice(0, 2)
                  .map((c) => `${c.label}: ${firstDays[0] ? firstDays[0].ranges.map((r) => convertRange(refDate, r, draft.timezone, c.value)).join(", ") : "—"}`)
                  .join(" · ")}
              </p>
            </div>
          </section>

          <section className={styles.card} aria-labelledby="exc-title">
            <div className={styles.cardHead}>
              <h2 id="exc-title">Exceptions</h2>
              <Button size="sm" iconLeft="plus" onClick={() => setAddingOff(true)}>
                Add days off
              </Button>
            </div>
            <MonthCalendar exceptions={draft.exceptions} />
            {draft.exceptions.length ? (
              <ul className={styles.excList}>
                {draft.exceptions.map((e, i) => (
                  <li key={`${e.from}-${i}`}>
                    <strong className="tabular">{e.from === e.to ? fmtDay(e.from, { day: "numeric", month: "short" }) : `${fmtDay(e.from, { day: "numeric", month: "short" })} – ${fmtDay(e.to, { day: "numeric", month: "short" })}`}</strong>
                    <span>{e.note || "Day off"}</span>
                    <button type="button" className={styles.x} aria-label={`Remove days off from ${e.from}`} onClick={() => set("exceptions", draft.exceptions.filter((_, j) => j !== i))}>
                      <Icon name="x" size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.hint}>No days off planned.</p>
            )}
          </section>
        </div>
      </div>

      <WeekPreview data={preview.key === previewKey ? preview.data : null} timezone={draft.timezone} />

      {(dirty || saving) && (
        <div className={styles.saveBar} role="region" aria-label="Unsaved changes">
          <span>
            <i className={styles.saveDot} aria-hidden="true" /> Unsaved changes{invalid ? " · fix the highlighted times" : ""}
          </span>
          <span className={styles.saveActions}>
            <Button size="sm" variant="secondary" onClick={() => { setDraft(structuredClone(saved)); setErrors({}); }} disabled={saving}>
              Discard
            </Button>
            <Button size="sm" onClick={save} loading={saving} disabled={invalid}>
              Save availability
            </Button>
          </span>
        </div>
      )}

      <AddDaysOff
        open={addingOff}
        onClose={() => setAddingOff(false)}
        onAdd={(e) => {
          set("exceptions", [...draft.exceptions, e].sort((a, b) => a.from.localeCompare(b.from)));
          setAddingOff(false);
        }}
      />
    </div>
  );
}

function MonthCalendar({ exceptions }) {
  const [month, setMonth] = useState(() => dayjs().startOf("month"));
  const offDays = new Set();
  for (const e of exceptions) {
    for (let d = dayjs(e.from), n = 0; !d.isAfter(dayjs(e.to)) && n < 400; d = d.add(1, "day"), n++) offDays.add(d.format("YYYY-MM-DD"));
  }
  const first = month.day() || 7; // 1 = Mon
  const cells = [...Array(first - 1).fill(null), ...Array.from({ length: month.daysInMonth() }, (_, i) => month.add(i, "day"))];
  const today = dayjs().format("YYYY-MM-DD");
  return (
    <div className={styles.month}>
      <div className={styles.monthHead}>
        <button type="button" className={styles.x} aria-label="Previous month" onClick={() => setMonth((m) => m.subtract(1, "month"))}>
          <Icon name="left" size={16} />
        </button>
        <strong>{month.format("MMMM YYYY")}</strong>
        <button type="button" className={styles.x} aria-label="Next month" onClick={() => setMonth((m) => m.add(1, "month"))}>
          <Icon name="right" size={16} />
        </button>
      </div>
      <div className={styles.monthGrid} role="grid" aria-label={`Days off in ${month.format("MMMM YYYY")}`}>
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span key={i} className={styles.monthDow} aria-hidden="true">{d}</span>
        ))}
        {cells.map((d, i) =>
          d ? (
            <span key={i} role="gridcell" aria-label={`${d.format("D MMMM")}${offDays.has(d.format("YYYY-MM-DD")) ? ", day off" : ""}`} className={`${styles.monthDay} ${offDays.has(d.format("YYYY-MM-DD")) ? styles.monthOff : ""} ${d.format("YYYY-MM-DD") === today ? styles.monthToday : ""}`}>
              {d.date()}
            </span>
          ) : (
            <span key={i} aria-hidden="true" />
          ),
        )}
      </div>
    </div>
  );
}

function AddDaysOff({ open, onClose, onAdd }) {
  const [range, setRange] = useState(null);
  const [note, setNote] = useState("");
  const close = () => {
    setRange(null);
    setNote("");
    onClose();
  };
  return (
    <Modal
      open={open}
      title="Add days off"
      onCancel={close}
      footer={
        <span className={styles.saveActions}>
          <Button size="sm" variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={!range?.[0]}
            onClick={() => {
              onAdd({ from: range[0].format("YYYY-MM-DD"), to: (range[1] ?? range[0]).format("YYYY-MM-DD"), note: note.trim() });
              setRange(null);
              setNote("");
            }}
          >
            Add
          </Button>
        </span>
      }
    >
      <label className={styles.label} htmlFor="off-range">Days</label>
      <DatePicker.RangePicker id="off-range" value={range} onChange={setRange} format="D MMM YYYY" style={{ width: "100%" }} disabledDate={(d) => d.isBefore(dayjs().startOf("day"))} />
      <p className={styles.hint}>For a single day, pick the same date twice.</p>
      <label className={styles.label} htmlFor="off-note">Note (only you and admins see it)</label>
      <Input id="off-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder="Christmas holiday" />
      <p className={styles.hint}>Existing bookings on these days aren&apos;t cancelled automatically.</p>
    </Modal>
  );
}

/** "Week of …" — free slots from the server's slot generator with your unsaved changes. Bookings appear here from M6. */
function WeekPreview({ data, timezone }) {
  return (
    <section className={styles.card} aria-labelledby="week-title">
      <div className={styles.cardHead}>
        <h2 id="week-title">{data ? `Next 7 days from ${fmtDay(data.from, { day: "numeric", month: "short" })}` : "Next 7 days"}</h2>
        <span className={styles.legend}>
          <i className={styles.legendFree} aria-hidden="true" /> Available <i className={styles.legendBooked} aria-hidden="true" /> Booked
        </span>
      </div>
      {!data ? (
        <SkeletonLines lines={4} />
      ) : (
        <div className={styles.week}>
          {Array.from({ length: data.days }, (_, i) => {
            const date = dayjs(data.from).add(i, "day").format("YYYY-MM-DD");
            const slots = data.slots.find((d) => d.date === date)?.slots ?? [];
            return (
              <div key={date} className={styles.weekDay}>
                <p className={styles.weekHead}>{fmtDay(date, { weekday: "short", day: "numeric" }).toUpperCase()}</p>
                {slots.length ? (
                  slots.map((s) => (
                    <span key={s.start} className={`${styles.weekSlot} tabular`}>{s.time}</span>
                  ))
                ) : (
                  <span className={styles.muted}>—</span>
                )}
              </div>
            );
          })}
        </div>
      )}
      <p className={styles.hint}>Times in {timezone}. Slots already within the minimum booking notice aren&apos;t shown.</p>
    </section>
  );
}
