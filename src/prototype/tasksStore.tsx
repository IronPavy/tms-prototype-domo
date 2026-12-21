import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { FORMS } from "./formsData";
import { Button, Modal, NewTaskModal, TaskDetailModal, Toast, type TaskAction, dueClock, emptyTask, scheduleLabel, type HistoryEntry, type NewTaskValues, type SubFile, type TaskGroup, type TaskRowData } from "@/design-system";
import { addDays, sameDay, startOfDay } from "@/design-system/utils/date";
import { ALL_SCOPE, TODAY, assignment, taskGroups, compareDue, recipientIds, recipientsForScope, resolveRecipient, type CreatedStat } from "./data";
import { useScope } from "./scope";
import type { Draft } from "./drafts";
import { toInputDate, type DueSettings } from "@/design-system/utils/due";

export interface CreatedTask { task: TaskRowData; day: Date }
export type { Draft } from "./drafts";

const PUBLISHED_FORMS = FORMS.filter((f) => f.published).map((f) => ({ id: f.id, name: f.name }));

interface TasksStore {
  created: CreatedTask[];
  /** created tasks as KPI input */
  createdStats: CreatedStat[];
  drafts: Draft[];
  /** `preset` = values to start a new task with (e.g. a form as solution type) */
  openNewTask: (draftId?: string, preset?: Partial<NewTaskValues>) => void;
  deleteDraft: (id: string) => void;
  /** asks first ("Entwurf löschen?"), then deletes with an undo toast */
  deleteDrafts: (ids: string[], onDeleted?: () => void) => void;
  /** open the task detail modal (centred); `list` = the tasks of the view it was opened from, in display order (Vorherige / Nächste) */
  openDetail: (task: TaskRowData, list?: TaskRowData[]) => void;
  /** apply edits made in the detail modal to the groups of the Tasks page */
  withEdits: (groups: TaskGroup[]) => TaskGroup[];
  /** edits + deletions applied to a flat list (Bibliothek) */
  withEditsList: (tasks: TaskRowData[]) => TaskRowData[];
  /** three-dot menu of a list row: copy (new task from this one) · edit · delete (asks first) */
  taskAction: (action: TaskAction, task: TaskRowData) => void;
  /** bulk delete (asks first, undo in the toast) — `onDeleted` runs after confirming (clear the selection) */
  deleteTasks: (tasks: TaskRowData[], onDeleted?: () => void) => void;
  /** Bibliothek switch: pause / activate a recurring template at once (no dialog) — toast with "Rückgängig" */
  setPaused: (task: TaskRowData, paused: boolean) => void;
  /** recipients as names, for the Drafts list */
  recipientNames: (ids: string[]) => string;
}

const Ctx = createContext<TasksStore | null>(null);
export const useTasks = () => useContext(Ctx)!;

const pad = (n: number) => String(n).padStart(2, "0");
const stamp = (d: Date) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${String(d.getFullYear()).slice(2)}, ${pad(d.getHours())}:${pad(d.getMinutes())} Uhr`;
const ME = "Michael Potsch";

/** created-at text without "Uhr" — "09.12.26, 14:30" */
const at = (daysAgo: number, hh: number, mm: number) => { const d = addDays(startOfDay(TODAY), -daysAgo); d.setHours(hh, mm); return stamp(d).replace(" Uhr", ""); };
/** due settings for a seed draft: repeat · start (days from today) · time; weekly = the ticked weekdays (0 = Mo) */
const due = (repeat: DueSettings["repeat"], startIn: number, time: string, weekdays: number[] = [0], timeMode: DueSettings["timeMode"] = "time"): DueSettings => ({
  repeat, start: toInputDate(addDays(startOfDay(TODAY), startIn)), end: "",
  days: Array(7).fill(true), weeks: [Array.from({ length: 7 }, (_, i) => weekdays.includes(i))],
  timeMode, time, from: time, to: time,
});
const seedDraft = (id: string, created: [number, number, number], v: Partial<NewTaskValues>, extra: { dueSet?: boolean; tags?: string[] } = {}): Draft => ({
  id, createdAt: at(...created), savedAt: at(...created), values: { ...emptyTask(TODAY), ...v }, ...extra,
});
/** 15 drafts covering every case: one-time / daily / weekly / monthly / yearly / no date · person / shift / several people / nobody ·
    check / photo / file / form / subtasks · high priority · description + attachments. Newest first. */
const SEED_DRAFTS: Draft[] = [
  seedDraft("d1", [0, 14, 30], { title: "Notausgänge prüfen", recipients: ["s6"], proof: "check", due: due("none", 2, "09:00") }, { tags: ["Sicherheit"] }),
  seedDraft("d2", [0, 11, 5], { title: "Kassensturz Wochenende", recipients: ["s5"], proof: "attachment", priority: true, due: due("daily", 0, "22:00") }, { tags: ["Kasse"] }),
  seedDraft("d3", [1, 16, 40], { title: "Allergene der Speisekarte prüfen", recipients: [], proof: "photo", priority: true, due: due("weekly", 0, "10:00", [0]) }, { tags: ["HACCP"] }),
  seedDraft("d4", [1, 9, 12], { title: "Hygieneschulung planen", recipients: ["s1"], proof: "attachment", description: "Termin mit dem Schulungsanbieter abstimmen und alle Mitarbeitenden der Küche einladen." }, { dueSet: false, tags: ["Schulung"] }),
  seedDraft("d5", [2, 13, 20], { title: "Lieferantenrechnungen ablegen", recipients: ["p3", "p1", "p4"], proof: "attachment", due: due("monthly", 21, "18:00") }, { tags: ["Büro"] }),
  seedDraft("d6", [3, 17, 45], { title: "Terrasse grundreinigen", recipients: ["p6"], proof: "check", subtasks: ["Boden kehren", "Tische abwischen", "Stühle reinigen", "Sonnenschirme prüfen"], subtaskProofs: ["check", "check", "check", "photo"], due: due("weekly", 0, "08:00", [5]) }, { tags: ["Reinigung"] }),
  seedDraft("d7", [4, 10, 30], { title: "Gästefeedback erfassen", recipients: ["p11"], proof: "check", form: { id: "f4", name: "Schadensmeldung" }, due: due("daily", 0, "15:00") }, { tags: ["Service"] }),
  seedDraft("d8", [5, 8, 55], { title: "Grundreinigung Küche (Sommerpause)", recipients: ["s9"], proof: "photo", due: due("yearly", 217, "06:00") }, { tags: ["Reinigung", "HACCP"] }),
  seedDraft("d9", [6, 19, 10], { title: "Inventur Weinkeller", recipients: ["p12"], proof: "attachment", due: due("none", 20, "20:00") }, { tags: ["Inventur"] }),
  seedDraft("d10", [7, 7, 50], { title: "Kühlraum-Temperatur kontrollieren", recipients: ["s2"], proof: "check", form: { id: "f1", name: "Kühlraum-Temperatur prüfen" }, due: due("daily", 0, "18:00") }, { tags: ["HACCP"] }),
  seedDraft("d11", [8, 12, 15], { title: "Neue Kaffeesorte vorstellen", recipients: ["p7", "p13"], proof: "check" }, { dueSet: false }),
  seedDraft("d12", [10, 15, 0], { title: "Fensterreinigung Gastraum", recipients: ["p10"], proof: "photo", due: due("monthly", 5, "07:00") }, { tags: ["Reinigung"] }),
  seedDraft("d13", [12, 9, 40], { title: "Schichtübergabe dokumentieren", recipients: ["s3"], proof: "check", subtasks: ["Kasse übergeben", "Bestand notieren", "Besonderheiten eintragen"], subtaskProofs: ["check", "attachment", "check"], due: due("weekly", 0, "14:00", [0, 2, 4]) }, { tags: ["Kasse", "Service"] }),
  seedDraft("d14", [15, 11, 25], { title: "Brandschutzordnung aushängen", recipients: ["p14"], proof: "photo", priority: true, attachments: ["Brandschutzordnung_2027.pdf"], description: "Neue Brandschutzordnung ausdrucken und an allen Ausgängen aushängen. Foto vom Aushang machen.", due: due("none", 6, "", [0], "allday") }, { tags: ["Sicherheit"] }),
  seedDraft("d15", [20, 16, 5], { title: "Jahresgespräche vorbereiten", recipients: [], proof: "check" }, { dueSet: false, tags: ["Personal"] }),
];

/** Task row from the modal values — due in the past = overdue, else open */
function buildTask(v: NewTaskValues, id: string): CreatedTask {
  const dd = v.due;
  const due = new Date(`${dd.start}T${dueClock(dd)}`);
  const day = startOfDay(due);
  const now = new Date();
  const named = v.subtasks.map((title, i) => ({ title: title.trim(), proof: v.subtaskProofs?.[i] })).filter((s) => s.title);
  const subtasks = named.length;
  const subtaskItems = named.map((s, i) => ({ id: `${id}-s${i}`, title: s.title, proof: s.proof === "photo" || s.proof === "attachment" ? s.proof : ("check" as const) }));
  return {
    day,
    task: {
      id, title: v.title.trim(), high: v.priority, recurring: dd.repeat !== "none", schedule: scheduleLabel(dd), tags: [],
      ...assignment(v.recipients),
      subtasks: subtasks || undefined, subtaskItems: subtasks ? subtaskItems : undefined, description: v.description.trim() || undefined, createdBy: ME, createdAt: stamp(now),
      due: { date: `${pad(due.getDate())}.${pad(due.getMonth() + 1)}.${String(due.getFullYear()).slice(2)}`, time: dd.timeMode === "allday" ? "ganztägig" : dd.timeMode === "range" ? `${dd.from}–${dd.to}` : dd.time },
      proof: v.proof, status: due < now ? "overdue" : "open", comments: undefined,
    },
  };
}

/** New task form values of an existing task (Edit task) */
function valuesFromTask(t: TaskRowData): NewTaskValues {
  const base = emptyTask(TODAY);
  const [d, m, y] = t.due.date.split(".").map(Number);
  const repeat = !t.recurring ? "none" : t.schedule.startsWith("Täglich") ? "daily" : t.schedule.startsWith("Wöchentlich") ? "weekly" : t.schedule.startsWith("Monatlich") ? "monthly" : "yearly";
  const clock = /^\d{2}:\d{2}$/.test(t.due.time) ? t.due.time : "17:00";
  return {
    ...base,
    recipients: recipientIds(t),
    title: t.title,
    description: t.description ?? "",
    due: { ...base.due, repeat, start: `${2000 + y}-${pad(m)}-${pad(d)}`, timeMode: /ganz|all day/i.test(t.due.time) ? "allday" : "time", time: clock },
    subtasks: (t.subtaskItems ?? []).map((x) => x.title),
    proof: t.proof,
    priority: !!t.high,
  };
}

/** Put the created tasks into the groups of the Tasks page: overdue → "Overdue – still open", else the day of their due date. */
export function withCreatedTasks(groups: TaskGroup[], created: CreatedTask[]): TaskGroup[] {
  const out = groups.map((g) => ({ ...g, tasks: [...g.tasks] }));
  for (const { task, day } of created) {
    let g = task.status === "overdue" ? out.find((x) => x.kind === "overdue") : out.find((x) => x.date && sameDay(x.date, day));
    if (!g && task.status === "overdue") {
      g = { id: "overdue", label: "Overdue – still open", kind: "overdue", tasks: [] };
      out.unshift(g);
    }
    g?.tasks.push(task);
  }
  out.forEach((g) => { if (g.kind !== "overdue") g.tasks.sort(compareDue); });
  return out;
}

/** Holds created tasks + drafts and renders the New task modal and its toast. `onView` opens the Tasks page. */
export function TasksProvider({ children, onView }: { children: ReactNode; onView: () => void }) {
  const scope = useScope();
  const [created, setCreated] = useState<CreatedTask[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>(SEED_DRAFTS);
  const [modal, setModal] = useState<{ draftId?: string; copy?: NewTaskValues } | null>(null);
  const [deleted, setDeleted] = useState<string[]>([]);
  /** titles of deleted Bibliothek templates — their open + overdue tasks go with them; done + missed tasks stay (history, reports) */
  const [deletedTemplates, setDeletedTemplates] = useState<string[]>([]);
  const gone = (t: TaskRowData) => deleted.includes(t.id) || (!t.library && (t.status === "open" || t.status === "overdue") && deletedTemplates.includes(t.title));
  const [confirmDrafts, setConfirmDrafts] = useState<{ ids: string[]; onDeleted?: () => void } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ tasks: TaskRowData[]; onDeleted?: () => void } | null>(null);
  const [toast, setToast] = useState<{ id: string; message: string; undo?: () => void; noView?: boolean } | null>(null);
  const [counter, setCounter] = useState(1);
  // task detail modal
  const [detail, setDetail] = useState<TaskRowData | null>(null);
  const [detailList, setDetailList] = useState<TaskRowData[]>([]);
  const [editing, setEditing] = useState(false);
  /** edit opened from the list menu (not from the detail) — closing it returns to the list */
  const [editFromList, setEditFromList] = useState(false);
  const [subState, setSubState] = useState<Record<string, Record<string, { done: boolean; files?: SubFile[] }>>>({});
  const [events, setEvents] = useState<Record<string, HistoryEntry[]>>({});
  const [edits, setEdits] = useState<Record<string, Partial<TaskRowData>>>({});

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const draft = modal?.draftId ? drafts.find((d) => d.id === modal.draftId) : undefined;

  const store = useMemo<TasksStore>(() => ({
    created,
    createdStats: created.map((c) => ({ status: c.task.status, location: c.task.location, groups: taskGroups(c.task), day: c.day })),
    drafts,
    openNewTask: (draftId, preset) => setModal(preset ? { copy: { ...emptyTask(TODAY), ...preset } } : { draftId }),
    deleteDraft: (id) => setDrafts((d) => d.filter((x) => x.id !== id)),
    deleteDrafts: (ids, onDeleted) => { if (ids.length) setConfirmDrafts({ ids, onDeleted }); },
    openDetail: (task, list = []) => { setEditing(false); setEditFromList(false); setDetailList(list); setDetail(task); },
    taskAction: (action, task) => {
      if (action === "copy") setModal({ copy: { ...valuesFromTask({ ...task, ...edits[task.id] }), title: `${(edits[task.id]?.title ?? task.title)} (Kopie)` } });
      else if (action === "edit") { setDetail(task); setEditFromList(true); setEditing(true); }
      else setConfirmDelete({ tasks: [task] });
    },
    deleteTasks: (tasks, onDeleted) => { if (tasks.length) setConfirmDelete({ tasks, onDeleted }); },
    setPaused: (task, paused) => {
      const apply = (p: boolean) => setEdits((e) => ({ ...e, [task.id]: { ...e[task.id], paused: p } }));
      apply(paused);
      setToast({
        id: `pause-${task.id}-${paused}-${Date.now()}`,
        message: `Vorlage „${task.title}“ ${paused ? "pausiert" : "aktiviert"}.`,
        noView: true,
        undo: () => { apply(!paused); setToast(null); },
      });
    },
    withEditsList: (tasks) => tasks.filter((t) => !gone(t)).map((t) => (edits[t.id] ? { ...t, ...edits[t.id] } : t)),
    withEdits: (groups) => groups.map((g) => ({
      ...g,
      tasks: g.tasks.filter((t0) => !gone(t0)).map((t0) => {
        const t = edits[t0.id] ? { ...t0, ...edits[t0.id] } : t0;
        // ticked subtasks (task detail) show live in the row as "2/5"
        const st = subState[t.id];
        return st && t.subtaskItems ? { ...t, subtaskItems: t.subtaskItems.map((s) => ({ ...s, done: st[s.id]?.done ?? s.done })) } : t;
      }),
    })),
    recipientNames: (ids) => ids.flatMap((i) => resolveRecipient(i)?.label ?? []).join(", "),
  }), [created, drafts, edits, subState, deleted, deletedTemplates]);

  const send = (v: NewTaskValues) => {
    // every selected employee gets a task of their own; the selected shifts share one task
    const people = v.recipients.filter((i) => resolveRecipient(i)?.kind === "person");
    const shifts = v.recipients.filter((i) => resolveRecipient(i)?.kind === "shift");
    const sets = [...people.map((p) => [p]), ...(shifts.length ? [shifts] : [])];
    const built = (sets.length ? sets : [v.recipients]).map((r, i) => buildTask({ ...v, recipients: r }, `new-${counter}-${i}`));
    const ids = built.map((b) => b.task.id);
    setCounter((c) => c + 1);
    setCreated((c) => [...c, ...built]);
    if (modal?.draftId) setDrafts((d) => d.filter((x) => x.id !== modal.draftId));
    setModal(null);
    const title = built[0].task.title;
    setToast({
      id: ids[0],
      message: built.length > 1 ? `${built.length} Aufgaben „${title}“ erstellt – eine pro Empfänger.` : `Task “${title}” created.`,
      undo: () => { setCreated((c) => c.filter((x) => !ids.includes(x.task.id))); setToast(null); },
    });
  };
  const saveDraft = (v: NewTaskValues) => {
    const id = modal?.draftId ?? `d-${Date.now()}`;
    const prev = drafts.find((x) => x.id === id);
    const now = stamp(new Date()).replace(" Uhr", "");
    const next: Draft = { id, values: v, savedAt: now, createdAt: prev?.createdAt ?? now, tags: prev?.tags };
    setDrafts((d) => (d.some((x) => x.id === id) ? d.map((x) => (x.id === id ? next : x)) : [next, ...d]));
    setModal(null);
    setToast({ id, message: "Draft saved." });
  };

  const cur = detail ? { ...detail, ...edits[detail.id] } : null;
  // neighbours in the list the detail was opened from
  const at = cur ? detailList.findIndex((t) => t.id === cur.id) : -1;
  const prevTask = at > 0 ? detailList[at - 1] : undefined;
  const nextTask = at >= 0 && at < detailList.length - 1 ? detailList[at + 1] : undefined;
  const doneIds = cur ? (cur.subtaskItems ?? []).filter((x) => subState[cur.id]?.[x.id]?.done ?? x.done).map((x) => x.id) : [];
  const subFiles: Record<string, SubFile[]> = {};
  Object.entries(cur ? subState[cur.id] ?? {} : {}).forEach(([k, v]) => { if (v.files?.length) subFiles[k] = v.files; });

  /** one subtask changes state (check toggled / file added / file removed) + a history entry */
  const setSub = (id: string, done: boolean, files?: SubFile[], added?: SubFile[]) => {
    if (!cur) return;
    const title = cur.subtaskItems?.find((x) => x.id === id)?.title ?? "";
    setSubState((m) => ({ ...m, [cur.id]: { ...m[cur.id], [id]: { done, files } } }));
    const names = files && files.length > 1 ? `${files.length} Dateien` : files?.[0]?.name;
    const text = done ? (added ? `Unteraufgabe „${title}“ – ${added.length > 1 ? `${added.length} Dateien` : "Datei"} hinzugefügt: ${added.map((f) => f.name).join(", ")}` : names ? `Unteraufgabe „${title}“ erledigt – ${names}` : `Unteraufgabe „${title}“ erledigt`) : `Unteraufgabe „${title}“ wieder geöffnet`;
    setEvents((m) => ({ ...m, [cur.id]: [...(m[cur.id] ?? []), { id: `e-${Date.now()}`, title: text, meta: stamp(new Date()), state: done ? "done" : "pending" }] }));
  };
  const toggleSubtask = (id: string) => setSub(id, !doneIds.includes(id));
  const addSubtaskFiles = (id: string, list: File[]) => {
    const fresh: SubFile[] = list.map((f) => ({ name: f.name, size: f.size, kind: f.type.startsWith("image/") ? "image" : f.type === "application/pdf" ? "pdf" : "other", url: URL.createObjectURL(f) }));
    const had = subState[cur?.id ?? ""]?.[id]?.files ?? [];
    setSub(id, true, [...had, ...fresh], had.length > 0 || doneIds.includes(id) ? fresh : undefined);
  };
  const saveEdit = (v: NewTaskValues) => {
    if (!cur) return;
    const [y, m, d] = v.due.start.split("-");
    const old = cur.subtaskItems ?? [];
    const items = v.subtasks.filter((x) => x.trim()).map((title, i) => ({ id: old.find((o) => o.title === title)?.id ?? `${cur.id}-e${i}`, title }));
    setEdits((e) => ({
      ...e,
      [cur.id]: {
        ...e[cur.id],
        title: v.title.trim(), description: v.description.trim() || undefined, high: v.priority, proof: v.proof,
        ...(v.recipients.length ? (({ person, team, others, shifts }) => ({ person, team, others, shifts }))(assignment(v.recipients)) : {}),
        recurring: v.due.repeat !== "none", schedule: scheduleLabel(v.due),
        due: { date: `${d}.${m}.${y.slice(2)}`, time: v.due.timeMode === "allday" ? "ganztägig" : v.due.timeMode === "range" ? `${v.due.from}–${v.due.to}` : v.due.time },
        subtasks: items.length || undefined, subtaskItems: items.length ? items : undefined,
      },
    }));
    setEditing(false);
    if (editFromList) setDetail(null);
    setToast({ id: `edit-${cur.id}`, message: "Task updated." });
  };

  // recipients inside the page scope (a continued draft keeps everyone it already picked)
  const options = recipientsForScope(draft ? ALL_SCOPE : scope);

  return (
    <Ctx.Provider value={store}>
      {children}
      {modal && (
        <NewTaskModal
          key={modal.draftId ?? (modal.copy ? "copy" : "new")}
          recipients={options}
          initial={draft?.values ?? modal.copy ?? emptyTask(TODAY)}
          isDraft={!!draft}
          onSend={send}
          onSaveDraft={saveDraft}
          onClose={() => setModal(null)}
          forms={PUBLISHED_FORMS}
        />
      )}
      {cur && !editing && (
        <TaskDetailModal
          key={cur.id}
          task={cur}
          subtaskDone={doneIds}
          subtaskFiles={subFiles}
          onToggleSubtask={toggleSubtask}
          onAddSubtaskFiles={addSubtaskFiles}
          extraHistory={events[cur.id]}
          onPrev={prevTask ? () => setDetail(prevTask) : undefined}
          onNext={nextTask ? () => setDetail(nextTask) : undefined}
          position={at >= 0 ? { index: at + 1, total: detailList.length } : undefined}
          onClose={() => setDetail(null)}
        />
      )}
      {cur && editing && (
        <NewTaskModal
          key={`edit-${cur.id}`}
          mode="edit"
          recipients={recipientsForScope(ALL_SCOPE)}
          initial={valuesFromTask(cur)}
          onSend={saveEdit}
          onSaveDraft={() => {}}
          onClose={() => { setEditing(false); if (editFromList) setDetail(null); }}
        />
      )}
      {confirmDrafts && (() => {
        const list = drafts.filter((d) => confirmDrafts.ids.includes(d.id));
        const one = list.length === 1 ? list[0] : null;
        const close = () => setConfirmDrafts(null);
        return (
          <Modal
            title={one ? "Entwurf löschen?" : `${list.length} Entwürfe löschen?`}
            titleSize="h3"
            width={440}
            onClose={close}
            footer={
              <>
                <Button variant="tertiary" label="Abbrechen" onClick={close} />
                <Button
                  variant="primary"
                  danger
                  icon="delete"
                  label="Löschen"
                  onClick={() => {
                    const before = drafts;
                    setDrafts((d) => d.filter((x) => !confirmDrafts.ids.includes(x.id)));
                    confirmDrafts.onDeleted?.();
                    close();
                    setToast({
                      id: `deldraft-${confirmDrafts.ids.join("-")}`,
                      message: one ? `Entwurf „${one.values.title}“ gelöscht.` : `${list.length} Entwürfe gelöscht.`,
                      noView: true,
                      undo: () => { setDrafts(before); setToast(null); },
                    });
                  }}
                />
              </>
            }
          >
            <p className="m-0 sp-text-body-standard text-sp-text">
              {one ? `Möchten Sie den Entwurf „${one.values.title}“ wirklich löschen?` : `Möchten Sie die ${list.length} ausgewählten Entwürfe wirklich löschen?`} Direkt danach können Sie das Löschen noch rückgängig machen.
            </p>
          </Modal>
        );
      })()}
      {confirmDelete && (() => {
        const list = confirmDelete.tasks;
        const one = list.length === 1 ? list[0] : null;
        const recurring = list.some((t) => t.recurring && !t.library);
        // Bibliothek: templates are deleted together with their open + overdue tasks; done + missed tasks stay
        const lib = list.every((t) => t.library);
        const close = () => setConfirmDelete(null);
        return (
          <Modal
            title={lib ? (one ? "Vorlage löschen?" : `${list.length} Vorlagen löschen?`) : one ? "Aufgabe löschen?" : `${list.length} Aufgaben löschen?`}
            titleSize="h3"
            width={440}
            onClose={close}
            footer={
              <>
                <Button variant="tertiary" label="Abbrechen" onClick={close} />
                <Button
                  variant="primary"
                  danger
                  icon="delete"
                  label="Löschen"
                  onClick={() => {
                    const ids = list.map((t) => t.id);
                    const titles = lib ? list.map((t) => t.title) : [];
                    setDeleted((d) => [...d, ...ids]);
                    if (titles.length) setDeletedTemplates((d) => [...d, ...titles]);
                    confirmDelete.onDeleted?.();
                    close();
                    setToast({
                      id: `del-${ids.join("-")}`,
                      message: lib
                        ? (one ? `Vorlage „${one.title}“ gelöscht.` : `${list.length} Vorlagen gelöscht.`)
                        : one ? `Aufgabe „${one.title}“ gelöscht.` : `${list.length} Aufgaben gelöscht.`,
                      noView: true,
                      undo: () => {
                        setDeleted((d) => d.filter((x) => !ids.includes(x)));
                        if (titles.length) setDeletedTemplates((d) => d.filter((x) => !titles.includes(x)));
                        setToast(null);
                      },
                    });
                  }}
                />
              </>
            }
          >
            {lib ? (
            <p className="m-0 sp-text-body-standard text-sp-text">
              {one ? `Möchten Sie die Vorlage „${one.title}“ wirklich löschen? Sie wird` : `Möchten Sie die ${list.length} ausgewählten Vorlagen wirklich löschen? Sie werden`} aus
              der Bibliothek entfernt. Offene und überfällige Aufgaben {one ? "dieser Vorlage" : "dieser Vorlagen"} werden ebenfalls gelöscht –
              erledigte und verpasste Aufgaben bleiben für die Auswertung erhalten. Direkt danach können Sie das Löschen noch rückgängig machen.
            </p>
            ) : (
            <p className="m-0 sp-text-body-standard text-sp-text">
              {one ? `Möchten Sie die Aufgabe „${one.title}“ wirklich löschen? Sie wird` : `Möchten Sie die ${list.length} ausgewählten Aufgaben wirklich löschen? Sie werden`} aus der Liste entfernt
              {list.some((t) => t.status === "done") ? " – einschließlich der abgegebenen Nachweise" : ""}.
              {recurring && !one ? " Wiederkehrende Aufgaben werden nur für den ausgewählten Tag gelöscht – die Vorlage in der Bibliothek bleibt." : ""}
              {recurring && one ? " Die Aufgabe wird nur für diesen Tag gelöscht – die Vorlage in der Bibliothek bleibt." : ""}
              {" "}Direkt danach können Sie das Löschen noch rückgängig machen.
            </p>
            )}
          </Modal>
        );
      })()}
      {toast && (
        <div className="fixed bottom-[var(--sp-space-6x)] left-1/2 -translate-x-1/2 z-[60]">
          <Toast
            message={toast.message}
            onClose={() => setToast(null)}
            actions={toast.undo
              ? [...(toast.noView ? [] : [{ label: "Anzeigen", onClick: () => { onView(); setToast(null); } }]), { label: "Rückgängig", onClick: toast.undo }]
              : undefined}
          />
        </div>
      )}
    </Ctx.Provider>
  );
}
