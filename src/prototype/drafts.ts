import type { NewTaskValues, TaskRowData } from "@/design-system";
import type { DueSettings } from "@/design-system/utils/due";
import { LOCATIONS, PEOPLE, SHIFTS, TODAY } from "./data";

/** Entwürfe: a task that was started in the New task dialog and saved as a draft. Only the title is required —
    everything else may still be missing (no receiver, no date, …). */
export interface Draft {
  id: string;
  values: NewTaskValues;
  savedAt: string;
  /** "09.12.26, 14:30" — shown on the row under the title */
  createdAt: string;
  /** false = no date picked yet (Fällig "—") */
  dueSet?: boolean;
  tags?: string[];
}

/** Häufigkeit tab of the Entwürfe filter — a draft can also be one-time */
export const DRAFT_FREQUENCIES: { id: NonNullable<TaskRowData["frequency"]>; label: string }[] = [
  { id: "once", label: "Einmalig" },
  { id: "daily", label: "Täglich" },
  { id: "weekly", label: "Wöchentlich" },
  { id: "monthly", label: "Monatlich" },
  { id: "yearly", label: "Jährlich" },
];

const pad = (n: number) => String(n).padStart(2, "0");
const ddmmyy = (d: Date) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}`;
const iso = (s: string) => new Date(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
const WD = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];
const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const FREQ: Record<DueSettings["repeat"], NonNullable<TaskRowData["frequency"]>> = { none: "once", daily: "daily", weekly: "weekly", monthly: "monthly", yearly: "yearly" };

const clock = (d: DueSettings) => (d.timeMode === "time" ? d.time : d.timeMode === "range" ? `${d.from}–${d.to}` : "ganztägig");

/** "Täglich · 07:00", "Wöchentlich · Mo 10:00", "Monatlich · 31. des Monats 18:00", "Jährlich · 15. Juli", "Einmalig" */
function schedule(d: DueSettings) {
  const s = iso(d.start);
  if (d.repeat === "none") return "Einmalig";
  if (d.repeat === "daily") return `Täglich · ${clock(d)}`;
  if (d.repeat === "weekly") { const i = Math.max(0, (d.weeks[0] ?? []).findIndex(Boolean)); return `Wöchentlich · ${WD[i]} ${clock(d)}`; }
  if (d.repeat === "monthly") return `Monatlich · ${s.getDate()}. des Monats ${clock(d)}`;
  return `Jährlich · ${s.getDate()}. ${MONTHS[s.getMonth()]}`;
}

/** the first date the draft would be due on, from today (or its start day) on */
function nextDue(d: DueSettings) {
  const t = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());
  const s = iso(d.start);
  let x = s > t ? s : t;
  if (d.repeat === "weekly") {
    const days = d.weeks[0] ?? [];
    for (let k = 0; k < 7; k++) { const c = new Date(x.getFullYear(), x.getMonth(), x.getDate() + k); if (days[(c.getDay() + 6) % 7]) { x = c; break; } }
  }
  if (d.repeat === "monthly") { x = new Date(x.getFullYear(), x.getMonth(), s.getDate()); if (x < t || x < s) x = new Date(x.getFullYear(), x.getMonth() + 1, s.getDate()); }
  if (d.repeat === "yearly") { x = new Date(x.getFullYear(), s.getMonth(), s.getDate()); if (x < t) x = new Date(x.getFullYear() + 1, s.getMonth(), s.getDate()); }
  if (d.repeat === "none") x = s;
  return { date: ddmmyy(x), time: d.timeMode === "range" ? d.from : d.timeMode === "allday" ? "" : d.time };
}

const locLabel = (id: string) => LOCATIONS.find((l) => l.id === id)?.label ?? id;

/** a draft as a Bibliothek-style row (same columns as Status / Bibliothek). Several people: the first name + "+n". */
export function draftRow(d: Draft): TaskRowData {
  const v = d.values;
  const ids = v.recipients;
  let person = "", team = "", location = "", receiver: TaskRowData["receiver"];
  const first = ids[0];
  const p = PEOPLE.find((x) => x.id === first);
  const s = SHIFTS.find((x) => x.id === first);
  if (p) { person = p.label; team = p.team; location = locLabel(p.location); receiver = { kind: "person", id: p.id, group: p.team, locationId: p.location }; }
  else if (s) { person = s.label; team = s.group; location = locLabel(s.location); receiver = { kind: "shift", id: s.id, group: s.group, locationId: s.location, code: s.code, time: s.time, color: s.color }; }
  if (ids.length > 1) person = `${receiver?.kind === "shift" ? s!.name : person} +${ids.length - 1}`;
  const named = v.subtasks.map((title, i) => ({ title: title.trim(), proof: v.subtaskProofs?.[i] ?? ("check" as const) })).filter((x) => x.title);
  const dueSet = d.dueSet !== false;
  return {
    id: d.id, title: v.title || "Ohne Titel", high: v.priority, tags: d.tags ?? [], proof: v.proof,
    form: v.form && !named.length ? v.form.name : undefined,
    person, team, location, receiver,
    frequency: dueSet ? FREQ[v.due.repeat] : undefined,
    recurring: dueSet && v.due.repeat !== "none",
    schedule: dueSet ? schedule(v.due) : "",
    noDue: !dueSet,
    due: dueSet ? nextDue(v.due) : { date: "", time: "" },
    description: v.description, createdAt: d.createdAt,
    subtasks: named.length || undefined,
    subtaskItems: named.length ? named.map((x, i) => ({ id: `${d.id}-s${i}`, title: x.title, proof: x.proof })) : undefined,
    status: "open",
  } satisfies TaskRowData;
}
