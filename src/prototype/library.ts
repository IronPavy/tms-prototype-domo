import type { ShiftColor, TaskRowData, TreeLocation } from "@/design-system";
import { LOCATIONS, PEOPLE, SHIFTS, SUBTASK_NAMES, TODAY } from "./data";

/** Bibliothek = every task template that was ever created (not a day's occurrence). */
export type Frequency = "daily" | "weekly" | "monthly" | "yearly" | "once";

export const FREQUENCIES: { id: Exclude<Frequency, "once">; label: string }[] = [
  { id: "daily", label: "Täglich" },
  { id: "weekly", label: "Wöchentlich" },
  { id: "monthly", label: "Monatlich" },
  { id: "yearly", label: "Jährlich" },
];
export const FREQ_LABEL: Record<Frequency, string> = { daily: "Täglich", weekly: "Wöchentlich", monthly: "Monatlich", yearly: "Jährlich", once: "Einmalig" };

/* ─── filter tree: Standort → Gruppe → Schicht / Mitarbeiter ─── */

/** keys — shifts tree: `loc:<id>` · `grp:<loc>:<group>` · `shift:<id>`; employees tree: `eloc:<id>` · `egrp:<loc>:<group>` · `emp:<id>` */
export function buildTree(kind: "shift" | "employee"): TreeLocation[] {
  const p = kind === "shift" ? "" : "e";
  return LOCATIONS.map((l) => {
    const entries = kind === "shift"
      ? SHIFTS.filter((s) => s.location === l.id).map((s) => ({ group: s.group, item: { key: `shift:${s.id}`, label: s.label, shift: { code: s.code, time: s.time, color: s.color } } }))
      : PEOPLE.filter((x) => x.location === l.id).map((x) => ({ group: x.team, item: { key: `emp:${x.id}`, label: x.label } }));
    const groups = [...new Set(entries.map((e) => e.group))].sort((a, b) => a.localeCompare(b, "de"));
    return {
      key: `${p}loc:${l.id}`, label: l.label,
      groups: groups.map((g) => ({ key: `${p}grp:${l.id}:${g}`, label: g, items: entries.filter((e) => e.group === g).map((e) => e.item) })),
    };
  }).filter((l) => l.groups.length);
}

/* ─── the templates ─── */

type Recv = ["person", string] | ["shift", string] | ["team", string, string]; // team: location id, group
interface LibDef {
  key: string; title: string; freq: Frequency; when: string; recv: Recv; proof: TaskRowData["proof"];
  tags: string[]; high?: boolean; description: string; subtasks?: number; by: string; created: string;
  /** one-time template: its due date + time */
  once?: string; onceTime?: string;
  /** recurring template switched off ("Pausiert") — e.g. summer-only tasks in December */
  paused?: boolean;
  /** which SUBTASK_NAMES list the subtasks take their names from */
  subKey?: string;
}

const DEFS: LibDef[] = [
  { key: "l1", title: "Shop öffnen & Kasse einrichten", freq: "daily", when: "05:30", recv: ["shift", "s3"], proof: "check", tags: ["Kasse", "Service"], by: "Michael Potsch", created: "12.01.26, 09:10",
    description: "Shop aufschließen, Kasse mit Wechselgeld einrichten, Kaffeemaschine und Backstation einschalten." },
  { key: "l2", title: "Kassenabschluss (Z-Bon)", freq: "daily", when: "22:00", recv: ["shift", "s5"], proof: "attachment", tags: ["Kasse"], high: true, by: "Anna Müller", created: "12.01.26, 09:25",
    description: "Tagesabschluss der Kasse erstellen und den Z-Bon hochladen. Kassendifferenzen sofort melden." },
  { key: "l3", title: "Zapfsäulen & Tankplatz kontrollieren", freq: "daily", when: "06:30", recv: ["shift", "s6"], proof: "photo", tags: ["Sicherheit", "Reinigung"], high: true, by: "Michael Potsch", created: "14.01.26, 08:40",
    description: "Zapfsäulen, Tankplatz und Ölbinder kontrollieren und ein Foto der Zapfsäulen machen." },
  { key: "l4", title: "Kühlhaus-Temperatur prüfen – morgens", freq: "daily", when: "06:30", recv: ["shift", "s1"], proof: "attachment", tags: ["HACCP"], high: true, by: "Kristina Barac", created: "20.01.26, 10:05",
    description: "Temperatur im Kühlhaus messen und das Protokoll hochladen. Abweichungen über 7 °C sofort melden." },
  { key: "l5", title: "Terrasse öffnen", freq: "daily", when: "10:30", recv: ["shift", "s7"], proof: "check", tags: ["Service"], paused: true, by: "Kristina Barac", created: "03.02.26, 11:30",
    description: "Terrasse aufschließen, Tische und Stühle stellen, Sonnenschirme öffnen und Heizpilze prüfen." },
  { key: "l6", title: "Milchlieferung: Lieferschein ablegen", freq: "daily", when: "07:00", recv: ["person", "p3"], proof: "attachment", tags: ["Wareneingang"], by: "Anna Müller", created: "10.02.26, 15:20",
    description: "Milchlieferung kontrollieren (Kühlkette) und den Lieferschein ablegen." },
  { key: "l7", title: "Kaffeemaschine entkalken", freq: "weekly", when: "Mo 22:30", recv: ["person", "p6"], proof: "check", tags: ["Reinigung", "HACCP", "Pflicht", "Wartung", "Technik"], subtasks: 5, by: "Michael Potsch", created: "17.02.26, 16:45",
    description: "Kaffeemaschine entkalken, Brühgruppe reinigen und einen Probelauf durchführen." },
  { key: "l8", title: "Frittieröl prüfen (Testprotokoll)", freq: "weekly", when: "Fr 14:30", recv: ["person", "p4"], proof: "attachment", tags: ["HACCP"], by: "Anna Müller", created: "24.02.26, 08:15",
    description: "Ölqualität der Fritteusen messen und das Testprotokoll hochladen." },
  { key: "l9", title: "Wochenend-Grundreinigung Restaurant", freq: "weekly", when: "So 06:15", recv: ["team", "muenchen", "Reinigung"], proof: "check", tags: ["Reinigung", "HACCP"], subtasks: 5, by: "Kristina Barac", created: "02.03.26, 12:00",
    description: "Gastraum und Küche gründlich reinigen, mit Fotos und Reinigungsnachweis dokumentieren." },
  { key: "l10", title: "Getränke-Inventur Bar", freq: "monthly", when: "letzter Tag 22:00", recv: ["person", "p3"], proof: "attachment", tags: ["Inventur"], by: "Michael Potsch", created: "09.03.26, 17:30",
    description: "Bestand an der Bar zählen und die Inventurliste hochladen." },
  { key: "l11", title: "Feuerlöscher-Prüfung", freq: "monthly", when: "1. des Monats 09:00", recv: ["team", "frankfurt", "Reinigung"], proof: "photo", tags: ["Sicherheit"], by: "Anna Müller", created: "16.03.26, 09:50",
    description: "Alle Feuerlöscher auf Plombe und Prüfplakette kontrollieren und ein Foto der Plakette machen." },
  { key: "l12", title: "Monatliche Grundreinigung Lager", freq: "monthly", when: "15. des Monats 15:00", recv: ["shift", "s8"], proof: "photo", tags: ["Reinigung"], by: "Kristina Barac", created: "23.03.26, 13:10",
    description: "Lagerraum aufräumen, Regale beschriften und abgelaufene Ware aussortieren. Foto vom aufgeräumten Lager." },
  { key: "l13", title: "Hygieneschulung: Teilnahmebescheinigung hochladen", freq: "yearly", when: "1. März", recv: ["team", "hamburg", "Küche"], proof: "attachment", tags: ["Schulung"], by: "Michael Potsch", created: "30.03.26, 10:00",
    description: "Hygieneschulung abschließen und die Teilnahmebescheinigung hochladen." },
  { key: "l14", title: "Notfallplan aktualisieren", freq: "yearly", when: "1. Januar", recv: ["person", "p2"], proof: "attachment", tags: ["Schulung", "Sicherheit"], high: true, by: "Anna Müller", created: "06.04.26, 14:35",
    description: "Notfallplan auf Aktualität prüfen, Kontaktliste erneuern und den neuen Plan hochladen." },
  { key: "l15", title: "Speisekarte Herbst aktualisieren", freq: "once", when: "ohne Wiederholung", recv: ["person", "p7"], proof: "attachment", tags: ["Service"], once: "15.12.26", onceTime: "10:00", by: "Kristina Barac", created: "13.04.26, 11:05",
    description: "Speisekarte für den Herbst aktualisieren und neue Preise eintragen. Entwurf hochladen." },
  { key: "l16", title: "Einweisung Fluchtwege: Unterschriftenliste", freq: "once", when: "ohne Wiederholung", recv: ["shift", "s7"], proof: "attachment", tags: ["Schulung"], once: "12.12.26", onceTime: "14:00", by: "Michael Potsch", created: "20.04.26, 16:00",
    description: "Mitarbeitende über Fluchtwege und Sammelplätze einweisen und die Unterschriftenliste hochladen." },
  { key: "l17", title: "Kühlhaus-Temperatur prüfen – abends", freq: "daily", when: "18:00", recv: ["shift", "s2"], proof: "attachment", tags: ["HACCP"], high: true, by: "Kristina Barac", created: "27.04.26, 09:15",
    description: "Temperatur im Kühlhaus vor Schichtende messen und das Protokoll hochladen. Abweichungen über 7 °C sofort melden." },
  { key: "l18", title: "Toiletten-Check Gastraum", freq: "daily", when: "12:00", recv: ["shift", "s4"], proof: "check", tags: ["Reinigung"], subtasks: 4, subKey: "wcf", by: "Anna Müller", created: "04.05.26, 10:40",
    description: "Toiletten im Gastraum kontrollieren, Verbrauchsmaterial auffüllen und reinigen." },
  { key: "l19", title: "Kaffeestation vorbereiten", freq: "daily", when: "06:00", recv: ["shift", "s9"], proof: "check", tags: ["Service"], subtasks: 3, subKey: "caf", by: "Michael Potsch", created: "11.05.26, 07:55",
    description: "Kaffeemaschine einschalten und spülen, Bohnen und Milch auffüllen, Tassen vorwärmen." },
  { key: "l20", title: "Eismaschine reinigen", freq: "daily", when: "21:30", recv: ["person", "p13"], proof: "photo", tags: ["Reinigung", "HACCP"], paused: true, by: "Kristina Barac", created: "18.05.26, 14:20",
    description: "Eismaschine leeren, zerlegen, reinigen und desinfizieren. Foto der gereinigten Maschine. Nur in der Eissaison." },
  { key: "l21", title: "Biergarten auf- und abbauen", freq: "daily", when: "11:00", recv: ["team", "hamburg", "Service"], proof: "check", tags: ["Service"], paused: true, by: "Anna Müller", created: "25.05.26, 12:05",
    description: "Biergarten-Garnituren aufstellen, abends wieder einräumen und abschließen. Nur bei Biergarten-Betrieb." },
  { key: "l22", title: "Fritteuse: Öl wechseln", freq: "weekly", when: "Mi 15:00", recv: ["person", "p1"], proof: "check", tags: ["HACCP", "Küche"], subtasks: 4, subKey: "dcf", by: "Kristina Barac", created: "01.06.26, 09:30",
    description: "Altes Öl ablassen, Becken reinigen, frisches Öl einfüllen und den Wechsel dokumentieren." },
  { key: "l23", title: "Leergut sortieren & Abholung", freq: "weekly", when: "Di 08:00", recv: ["person", "p5"], proof: "photo", tags: ["Wareneingang"], by: "Michael Potsch", created: "08.06.26, 16:10",
    description: "Leergut nach Lieferant sortieren und für die Abholung bereitstellen. Foto der bereitgestellten Kisten." },
  { key: "l24", title: "Dienstplan nächste Woche aushängen", freq: "weekly", when: "Do 16:00", recv: ["person", "p11"], proof: "attachment", tags: ["Organisation"], by: "Anna Müller", created: "15.06.26, 11:45",
    description: "Dienstplan der nächsten Woche ausdrucken, im Pausenraum aushängen und als PDF hochladen." },
  { key: "l25", title: "Lüftungsfilter Küche reinigen", freq: "monthly", when: "1. des Monats 14:00", recv: ["team", "muenchen", "Küche"], proof: "photo", tags: ["Wartung", "Technik"], by: "Michael Potsch", created: "22.06.26, 13:00",
    description: "Fettfilter der Abzugshaube ausbauen, in der Spülmaschine reinigen und wieder einsetzen. Foto der sauberen Filter." },
  { key: "l26", title: "Schädlingskontrolle dokumentieren", freq: "monthly", when: "letzter Tag 10:00", recv: ["person", "p9"], proof: "attachment", tags: ["HACCP"], high: true, by: "Kristina Barac", created: "29.06.26, 08:25",
    description: "Köderstationen kontrollieren und das Kontrollprotokoll des Dienstleisters hochladen." },
  { key: "l27", title: "Erste-Hilfe-Kasten prüfen", freq: "monthly", when: "10. des Monats 09:00", recv: ["shift", "s6"], proof: "check", tags: ["Sicherheit"], by: "Anna Müller", created: "06.07.26, 10:10",
    description: "Inhalt des Erste-Hilfe-Kastens auf Vollständigkeit und Ablaufdaten prüfen, Fehlendes nachbestellen." },
  { key: "l28", title: "Heizungsanlage warten lassen", freq: "yearly", when: "1. Oktober", recv: ["person", "p14"], proof: "attachment", tags: ["Wartung", "Technik"], by: "Michael Potsch", created: "13.07.26, 15:30",
    description: "Wartungstermin mit dem Heizungsbauer vereinbaren und das Wartungsprotokoll hochladen." },
  { key: "l29", title: "Sommerkarte Eis aktualisieren", freq: "yearly", when: "1. Mai", recv: ["person", "p7"], proof: "attachment", tags: ["Service"], paused: true, by: "Kristina Barac", created: "20.07.26, 09:05",
    description: "Eiskarte für die Sommersaison mit neuen Sorten und Preisen aktualisieren und den Entwurf hochladen." },
  { key: "l30", title: "Weihnachtsdeko aufhängen", freq: "once", when: "ohne Wiederholung", recv: ["team", "frankfurt", "Shop"], proof: "photo", tags: ["Service"], once: "14.12.26", onceTime: "15:00", by: "Anna Müller", created: "02.11.26, 10:20",
    description: "Weihnachtsdekoration im Shop und an den Zapfsäulen aufhängen. Foto vom dekorierten Shop." },
  { key: "l31", title: "Inventur Jahresende", freq: "once", when: "ohne Wiederholung", recv: ["shift", "s5"], proof: "attachment", tags: ["Inventur"], once: "31.12.26", onceTime: "08:00", by: "Michael Potsch", created: "16.11.26, 14:45",
    description: "Gesamten Warenbestand im Shop zählen und die Inventurliste hochladen." },
];

/** Status tab of the Bibliothek filter */
export const LIBRARY_STATES: { id: "active" | "paused"; label: string }[] = [
  { id: "active", label: "Aktiv" },
  { id: "paused", label: "Pausiert" },
];

const pad = (n: number) => String(n).padStart(2, "0");
const label = (id: string) => LOCATIONS.find((l) => l.id === id)?.label ?? id;

const ddmmyy = (d: Date) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}`;
const WEEKDAY: Record<string, number> = { So: 0, Mo: 1, Di: 2, Mi: 3, Do: 4, Fr: 5, Sa: 6 };
const MONTH: Record<string, number> = { Januar: 0, Februar: 1, März: 2, April: 3, Mai: 4, Juni: 5, Juli: 6, August: 7, September: 8, Oktober: 9, November: 10, Dezember: 11 };
/** next due date of a template from today on, read from its schedule ("Mo 22:30", "15. des Monats 15:00", "letzter Tag 22:00", "1. März" …);
    one-time templates use `once` (a fixed date); time defaults to 09:00 */
function nextDue(d: LibDef): { date: string; time: string } {
  const time = d.when.match(/\d{2}:\d{2}/)?.[0] ?? "09:00";
  const t = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());
  const at = (y: number, m: number, day: number) => new Date(y, m, day);
  let next = t;
  if (d.freq === "once") return { date: d.once ?? ddmmyy(t), time: d.onceTime ?? "09:00" };
  if (d.freq === "weekly") { const wd = WEEKDAY[d.when.slice(0, 2)] ?? 1; next = at(t.getFullYear(), t.getMonth(), t.getDate() + ((wd - t.getDay() + 7) % 7)); }
  if (d.freq === "monthly") {
    const last = /letzter Tag/.test(d.when);
    const day = last ? 0 : Number(d.when.match(/^(\d+)\./)?.[1] ?? 1);
    next = last ? at(t.getFullYear(), t.getMonth() + 1, 0) : at(t.getFullYear(), t.getMonth(), day);
    if (next < t) next = last ? at(t.getFullYear(), t.getMonth() + 2, 0) : at(t.getFullYear(), t.getMonth() + 1, day);
  }
  if (d.freq === "yearly") {
    const [, day, month] = d.when.match(/^(\d+)\. (\S+)/) ?? [];
    next = at(t.getFullYear(), MONTH[month] ?? 0, Number(day ?? 1));
    if (next < t) next = at(t.getFullYear() + 1, MONTH[month] ?? 0, Number(day ?? 1));
  }
  return { date: ddmmyy(next), time };
}

/** library entries as TaskRowData (library = true: the detail shows no status / due date) */
export function libraryTasks(): TaskRowData[] {
  return DEFS.map((d) => {
    let name = "", group = "", locationId = "", id = "", code: string | undefined, time: string | undefined, color: ShiftColor | undefined;
    let kind: "person" | "shift" | "team" = d.recv[0];
    if (d.recv[0] === "person") { const p = PEOPLE.find((x) => x.id === d.recv[1])!; name = p.label; group = p.team; locationId = p.location; id = p.id; }
    else if (d.recv[0] === "shift") { const s = SHIFTS.find((x) => x.id === d.recv[1])!; name = s.label; group = s.group; locationId = s.location; id = s.id; code = s.code; time = s.time; color = s.color; }
    else { locationId = d.recv[1]; group = d.recv[2]; name = `Gruppe ${group}`; id = `${locationId}:${group}`; kind = "team"; }
    const names = SUBTASK_NAMES[d.subKey ?? (d.key === "l7" ? "ccm" : "wgr")];
    const subtaskItems = d.subtasks ? Array.from({ length: d.subtasks }, (_, i) => ({ id: `${d.key}-s${i}`, title: names?.[i]?.[0] ?? `Schritt ${i + 1}`, proof: names?.[i]?.[1] ?? ("check" as const) })) : undefined;
    return {
      id: `lib-${d.key}`, title: d.title, high: d.high, tags: d.tags, proof: d.proof,
      person: name, team: group, location: label(locationId),
      receiver: { kind, id, group, locationId, code, time, color },
      library: true, frequency: d.freq, paused: d.freq !== "once" && !!d.paused,
      recurring: d.freq !== "once", schedule: d.freq === "once" ? "Einmalig" : `${FREQ_LABEL[d.freq]} · ${d.when}`,
      description: d.description, createdBy: d.by, createdAt: d.created, subtasks: d.subtasks, subtaskItems,
      due: nextDue(d),
      status: "open",
    } satisfies TaskRowData;
  });
}

/** keys of a library task in the filter tree */
/** shift / employee selection + frequencies + Aktiv / Pausiert → does the template pass? (empty selection = no filter;
    one-time templates have no Aktiv / Pausiert state, so a Status choice leaves them out) */
export function matchesLibraryFilter(t: TaskRowData, sel: ReadonlySet<string>, freq: ReadonlySet<string>, state: ReadonlySet<string> = new Set()) {
  if (freq.size && !(t.frequency && freq.has(t.frequency))) return false;
  if (state.size && (!t.recurring || !state.has(t.paused ? "paused" : "active"))) return false;
  const people = [...sel].some((k) => /^(shift|emp):/.test(k));
  if (!people) return true;
  const r = t.receiver;
  if (!r) return false;
  if (r.kind === "shift") return sel.has(`shift:${r.id}`);
  if (r.kind === "person") return sel.has(`emp:${r.id}`);
  return sel.has(`grp:${r.locationId}:${r.group}`) || sel.has(`egrp:${r.locationId}:${r.group}`);
}

/* ─── runs: every task a template has sent out so far (the "Letzte Ausführungen" squares) ─── */

const DEF_BY_ID = new Map(DEFS.map((d) => [`lib-${d.key}`, d]));
const WEEKDAY_LONG = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
/** "12.01.26, 09:10" → Date (day only) */
const parseDay = (s: string) => { const [d, m, y] = s.slice(0, 8).split(".").map(Number); return new Date(2000 + y, m - 1, d); };
/** small stable hash → the same mock statuses on every reload */
const hash = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  // finalizer (murmur3) — spreads sequential keys evenly
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
/** paused templates stopped this many days ago (no runs after that) */
const PAUSED_DAYS_AGO = 70;

/** the days a template was due on, from the day after it was created up to today (or the day it was paused) */
function runDays(d: LibDef): Date[] {
  const t0 = new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());
  const end = d.paused ? new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() - PAUSED_DAYS_AGO) : t0;
  const start = parseDay(d.created);
  const days: Date[] = [];
  if (d.freq === "once") {
    const [dd, mm, yy] = (d.once ?? "").split(".").map(Number);
    const day = new Date(2000 + yy, mm - 1, dd);
    return day <= end ? [day] : [];
  }
  for (let x = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1); x <= end; x = new Date(x.getFullYear(), x.getMonth(), x.getDate() + 1)) {
    const ok =
      d.freq === "daily" ? true
      : d.freq === "weekly" ? x.getDay() === (WEEKDAY[d.when.slice(0, 2)] ?? 1)
      : d.freq === "monthly" ? (/letzter Tag/.test(d.when) ? new Date(x.getFullYear(), x.getMonth(), x.getDate() + 1).getDate() === 1 : x.getDate() === Number(d.when.match(/^(\d+)\./)?.[1] ?? 1))
      : (() => { const [, day, month] = d.when.match(/^(\d+)\. (\S+)/) ?? []; return x.getDate() === Number(day) && x.getMonth() === (MONTH[month] ?? 0); })();
    if (ok) days.push(x);
  }
  return days;
}

/** who did the work: the person, the person on the shift, or someone of the group */
function worker(d: LibDef): string {
  if (d.recv[0] === "person") return PEOPLE.find((p) => p.id === d.recv[1])?.label ?? "";
  if (d.recv[0] === "shift") return SHIFTS.find((s) => s.id === d.recv[1])?.person ?? "";
  const [, loc, group] = d.recv;
  return PEOPLE.find((p) => p.location === loc && p.team === group)?.label ?? `Gruppe ${group}`;
}

/** the start the schedule planned after `day` (used when no run follows — a paused template) */
function plannedNext(d: LibDef, day: Date): Date {
  const y = day.getFullYear(), m = day.getMonth(), x = day.getDate();
  if (d.freq === "daily") return new Date(y, m, x + 1);
  if (d.freq === "weekly") return new Date(y, m, x + 7);
  if (d.freq === "monthly") return /letzter Tag/.test(d.when) ? new Date(y, m + 2, 0) : new Date(y, m + 1, x);
  return new Date(y + 1, m, x);
}

/** every task the template sent out, oldest first, as task rows (open the task detail like any task).
    Mock: mostly done, a few missed (closed by the system at the next run), the newest past one sometimes overdue, today's open. */
export function libraryRuns(t: TaskRowData): TaskRowData[] {
  const d = DEF_BY_ID.get(t.id);
  if (!d) return [];
  const time = d.freq === "once" ? (d.onceTime ?? "09:00") : (d.when.match(/\d{2}:\d{2}/)?.[0] ?? "09:00");
  const days = runDays(d);
  const today = ddmmyy(TODAY);
  const by = worker(d);
  return days.map((day, i) => {
    const h = hash(`${d.key}-${i}`);
    const isToday = ddmmyy(day) === today;
    const newestPast = i === days.length - (days.length && ddmmyy(days[days.length - 1]) === today ? 2 : 1);
    // one-time tasks are never missed (they stay overdue); a recurring run is missed at the start of the next run —
    // for the last run before a pause that is the next PLANNED start, even though that run is never created
    const once = d.freq === "once";
    const next = days[i + 1] ?? (d.paused && !once ? plannedNext(d, day) : undefined);
    const [hh, mm] = time.split(":").map(Number);
    /** has the next run (or its planned start) begun? — until then an unfinished run stays overdue */
    const nextStarted = !!next && new Date(next.getFullYear(), next.getMonth(), next.getDate(), hh, mm) <= TODAY;
    const status: TaskRowData["status"] = isToday ? "open"
      : newestPast && h < 0.25 && !once && !d.paused ? "overdue"
      : h < 0.04 ? (!once && nextStarted ? "missed" : "overdue")
      : "done";
    const late = h > 0.93;
    const doneMin = hh * 60 + mm + (late ? 75 + Math.round(h * 60) : -15 + Math.round(h * 12));
    const doneAt = `${pad(Math.floor(doneMin / 60) % 24)}:${pad(doneMin % 60)}`;
    return {
      ...t,
      id: `${t.id}-run-${i}`,
      library: false,
      paused: false,
      status,
      due: { date: ddmmyy(day), time },
      doneAt: status === "done" ? doneAt : undefined,
      doneBy: status === "done" ? by : undefined,
      missedAt: status === "missed" && next ? `${ddmmyy(next)}, ${time}` : undefined,
      doneLate: status === "done" && late,
    };
  });
}

/** "Mo, 31.08.26" */
export const runLabel = (r: TaskRowData) => {
  const [dd, mm, yy] = r.due.date.split(".").map(Number);
  return `${WEEKDAY_LONG[new Date(2000 + yy, mm - 1, dd).getDay()]}, ${r.due.date}`;
};
