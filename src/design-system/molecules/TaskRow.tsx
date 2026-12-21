import { Icon, type IconName } from "../atoms/Icon";
import { StatusChip } from "../atoms/StatusChip";
import { DueDateChip } from "./DueDateChip";
import { PriorityIndicator } from "./PriorityIndicator";
import { RowDeleteButton } from "./RowDeleteButton";
import { RowSelectBox } from "./RowSelectBox";
import type { TaskAction } from "./TaskRowMenu";
import { TextHint } from "./TextHint";
import { IconHint } from "./IconHint";
import type { Tone } from "../utils/tones";
import { ShiftPill, type ShiftColor } from "./ShiftPill";

/** missed = a recurring instance that was overdue when its next instance was generated — closed like done, but not completed */
export type TaskStatus = "done" | "missed" | "open" | "overdue";
/** solution type — how the task is completed */
export type TaskProof = "check" | "photo" | "attachment";

/** a file the employee attached to a task or subtask (photo or document) */
export interface TaskFile {
  id: string;
  name: string;
  /** bytes */
  size: number;
  kind: "image" | "pdf" | "other";
  url: string;
  /** who attached it + when ("25.10.26, 14:20") */
  by: string;
  at: string;
}

export interface SubtaskItem { id: string; title: string; done?: boolean; /** how it is solved (default check) */ proof?: "check" | "photo" | "attachment"; /** files of a done photo / attachment subtask (one or more) */ files?: TaskFile[] }

export interface TaskRowData {
  id: string;
  title: string;
  high?: boolean;
  /** recurring tasks show the repeat icon before the schedule text */
  recurring?: boolean;
  /** "Daily 06:30" · "Weekly · Mon 22:30" · "One-time" */
  schedule: string;
  tags: string[];
  person: string;
  /** shift / team under the name, "Morning shift · Kitchen" */
  team: string;
  /** more employees assigned besides `person` — shown as a "+N" pill, hover lists their names */
  others?: { name: string; sub?: string }[];
  /** shifts the task is assigned to — the first is shown under the name as a pill + name, the rest as "+N" with a tooltip */
  shifts?: { name: string; group: string; code: string; color?: ShiftColor }[];
  /** location (Cards view header) */
  location?: string;
  /** sub-steps of the task — shown in the DueDateChip on cards */
  subtasks?: number;
  /** the sub-steps themselves (task detail) — `subtasks` is their count */
  subtaskItems?: SubtaskItem[];
  /** creator + creation timestamp ("12.12.24, 17:15 Uhr") — card footer */
  createdBy?: string;
  createdAt?: string;
  /** solution type "Formular": the form's name (only without subtasks) */
  form?: string;
  /** due date + time → DueDateChip */
  due: { date: string; time: string };
  /** task description (searchable) */
  description?: string;
  /** who completed the task (done tasks, searchable) */
  doneBy?: string;
  /** task without a due date — no chip, never listed under a day (own section "Ohne Fälligkeit") */
  noDue?: boolean;
  /** completion time for done tasks — "done 06:37" under the chip */
  doneAt?: string;
  /** missed: when the system closed it ("27.11.26, 06:30") = the start time of the next instance of the series
      (also when that instance is never created, e.g. the template is paused) */
  missedAt?: string;
  /** done after its due time (it was overdue, then completed before the next instance started) — "Verspätet erledigt" */
  doneLate?: boolean;
  proof: TaskProof;
  /** Bibliothek entry (template): the detail shows no status / due date */
  library?: boolean;
  /** Bibliothek: recurring template switched off ("Pausiert") — creates no new tasks until switched on again */
  paused?: boolean;
  /** how often a template repeats */
  frequency?: "daily" | "weekly" | "monthly" | "yearly" | "once";
  /** who the task goes to: a person, a shift (name · group · location) or a whole group */
  receiver?: { kind: "person" | "shift" | "team"; id: string; group: string; locationId: string; /** shift: starting letters + working hours */ code?: string; time?: string; color?: ShiftColor };
  /** files the employee attached (attachment / camera tasks) */
  files?: TaskFile[];
  status: TaskStatus;
  comments?: number;
}

/** same labels / icons / tones as the Dashboard KPI cards */
export const TASK_STATUS: Record<TaskStatus, { label: string; icon: IconName; tone: Tone }> = {
  done: { label: "Erledigt", icon: "check", tone: "success" },
  missed: { label: "Verpasst", icon: "close_circle", tone: "warning" },
  open: { label: "Offen", icon: "folder", tone: "info" },
  overdue: { label: "Überfällig", icon: "warning", tone: "error" },
};

/** solution type → Sophis icon (same set as the task cards) */
export const SOLUTION: Record<TaskProof, { label: string; icon: IconName }> = {
  check: { label: "Abhaken", icon: "check_circle" },
  photo: { label: "Kamera", icon: "camera" },
  attachment: { label: "Anhang", icon: "attachment" },
};

/** grid shared by the rows (and any header) — task · assignee · due · subtasks · solution */
export const TASK_GRID = "grid grid-cols-[minmax(220px,1fr)_minmax(180px,240px)_172px_56px_minmax(8px,32px)_1px_32px_32px] items-center gap-x-[var(--sp-space-4x)]";

export const STATUS_ICON: Record<TaskStatus, IconName> = { done: "check", missed: "close_circle", open: "folder", overdue: "warning" };

/** The due-date pill of a task: status colour + status icon (check · folder · warning) — open = blue, overdue = red, done = green; text is never red;
    tooltip with the status in words (done: "Erledigt am … von …"). Used by the list row and the task detail. */
export function TaskDueChip({ task }: { task: TaskRowData }) {
  const st = TASK_STATUS[task.status];
  const tip = task.status === "done" && task.doneAt && task.doneBy
    ? `${task.doneLate ? "Verspätet erledigt" : "Erledigt"} am ${task.due.date}, ${task.doneAt} von ${task.doneBy}`
    : task.status === "missed" && task.missedAt
    ? `Verpasst – automatisch geschlossen am ${task.missedAt}`
    : st.label;
  return (
    <IconHint label={tip} className="rounded-[var(--sp-radius-2x)] focus-visible:shadow-[var(--sp-focus-brand)]">
      <DueDateChip date={task.due.date} time={task.due.time} tone={st.tone} icon={STATUS_ICON[task.status]} />
    </IconHint>
  );
}

/** "+N" pill for more employees / shifts than fit under the name — hover shows who the others are */
function MorePill({ names }: { names: string[] }) {
  return (
    <IconHint label={names.join(", ")} className="rounded-[var(--sp-radius-2x)] focus-visible:shadow-[var(--sp-focus-brand)]">
      <StatusChip tone="default" label={`+${names.length}`} />
    </IconHint>
  );
}

/** up to 3 label tags (each cut at 30 characters, full name as tooltip when cut); more → one "+N" pill, hover shows the hidden tags */
export function Tags({ tags }: { tags: string[] }) {
  const cut = (s: string) => (s.length > 30 ? `${s.slice(0, 30).trimEnd()}…` : s);
  const more = tags.slice(3);
  return (
    <>
      {tags.slice(0, 3).map((t) => (
        <span key={t} title={t.length > 30 ? t : undefined} className="inline-flex"><StatusChip tone="default" label={cut(t)} /></span>
      ))}
      {!!more.length && (
        <IconHint label={more.join(", ")}className="rounded-[var(--sp-radius-2x)] focus-visible:shadow-[var(--sp-focus-brand)]">
          <StatusChip tone="default" label={`+${more.length}`} />
        </IconHint>
      )}
    </>
  );
}

/** One task in the list — Sophi's Pet 3 "Row" (478:2811) built from "Table Cell"s, Density=Default:
    fixed height 76 · padding-inline 4x · rows separated by a light 1px neutral/fill/light line · hover / pressed overlay ·
    overdue = 4px red bar on the left edge, missed = the same bar in warning (orange).
    Cells: title (Medium, one line, "…" + tooltip) + PriorityIndicator / schedule (repeat icon + Small label) + up to 2 label chips (+N) ·
    Colored Avatar + name (30 characters) / shift or group (Small label) ·
    DueDateChip: status colour + status icon (check · folder · warning), tooltip with the status in words
    (done: "Erledigt am … von …") · subtasks "2/5" with tooltip · solution type icon (20px) with Tooltip. */
/** selection checkbox at the end of the row (bulk delete) — replaces the delete icon */
export interface RowSelect { checked: boolean; onChange: () => void; disabled?: boolean; disabledHint?: string; /** normal list: delete icon that starts the selection mode */ trash?: boolean }

export function TaskRow({ task, onOpen, onAction, select }: { task: TaskRowData; onOpen?: () => void; onAction?: (action: TaskAction) => void; select?: RowSelect }) {
  const st = TASK_STATUS[task.status];
  const sol = SOLUTION[task.proof];
  const subs = task.subtaskItems ?? [];
  const subsDone = subs.filter((s) => s.done).length;
  /** assigned to shifts only — no employee name above the shift pill */
  const shiftOnly = !!task.shifts?.length && task.person === task.shifts[0].name;
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === "Enter") onOpen?.(); }}
      className={`${TASK_GRID} relative h-[76px] px-[var(--sp-space-4x)] cursor-pointer outline-none sp-interactive focus-visible:shadow-[var(--sp-focus-brand)] ${select?.checked && !select.trash ? "bg-sp-selected" : ""}`}
    >
      {(task.status === "overdue" || task.status === "missed") && (
        <span aria-hidden className={`absolute left-0 inset-y-0 w-1 ${task.status === "overdue" ? "bg-sp-danger-fill-normal" : "bg-sp-warning-fill-normal"}`} />
      )}

      {/* task */}
      <span className="flex flex-col gap-[var(--sp-space-1x)] min-w-0">
        <span className="flex items-center gap-[var(--sp-space-2x)] min-w-0">
          <TextHint text={task.title} className="sp-text-medium text-sp-text" />
          {task.high && <PriorityIndicator />}
        </span>
        <span className="flex items-center gap-[var(--sp-space-2x)] min-w-0">
          <span className="flex items-center gap-[var(--sp-space-1x)] shrink-0 sp-text-small text-sp-text-label">
            {task.recurring && <Icon name="repeat" color="var(--sp-icon)" />}
            {task.schedule}
          </span>
          <Tags tags={task.tags} />
        </span>
      </span>

      {/* assignee */}
      <span className="flex flex-col gap-[var(--sp-space-1x)] min-w-0">
        {!shiftOnly && (
          <span className="flex items-center gap-[var(--sp-space-1x)] min-w-0">
            <TextHint text={task.person} max={30} className="sp-text-standard text-sp-text" />
            {!!task.others?.length && <MorePill names={task.others.map((o) => o.name)} />}
          </span>
        )}
        {/* group · location of the employee, small label under the name */}
        {!shiftOnly && (task.team || task.location) && (
          <TextHint text={[task.team, task.location].filter(Boolean).join(" · ")} className="sp-text-small text-sp-text-label" />
        )}
        {task.shifts?.length ? (
          <span className="flex items-center gap-[var(--sp-space-1x)] min-w-0">
            <ShiftPill code={task.shifts[0].code} color={task.shifts[0].color} />
            <TextHint text={task.shifts[0].name} className="sp-text-small text-sp-text-label" />
            {task.shifts.length > 1 && <MorePill names={task.shifts.slice(1).map((s) => `${s.name} · ${s.group}`)} />}
          </span>
        ) : null}
      </span>

      {/* due — pill in the status colour with the status icon; tooltip = status in words; done after the due time → "Verspätet erledigt" below */}
      <span className="flex flex-col items-start gap-[var(--sp-space-1x)]">
        {task.noDue ? (
          <span className="sp-text-standard text-sp-text-placeholder" aria-label="Ohne Fälligkeit">—</span>
        ) : (
          <TaskDueChip task={task} />
        )}
        {task.status === "done" && task.doneLate && (
          <span className="inline-flex items-center gap-[var(--sp-space-1x)] sp-text-small text-sp-warning-on-surface whitespace-nowrap">
            <Icon name="clock" color="var(--sp-warning-on-surface)" />Verspätet erledigt
          </span>
        )}
      </span>

      {/* last column, one under another: solution type icon · subtask count "0/4" (left-aligned) */}
      <span className="flex flex-col items-start justify-center gap-[var(--sp-space-1x)]">
        {!subs.length && (
          <IconHint
            label={sol.label}
            className="size-8 rounded-[var(--sp-radius-2x)] focus-visible:shadow-[var(--sp-focus-brand)]"
          >
            <Icon name={sol.icon} size={20} color="var(--sp-icon)" />
          </IconHint>
        )}
        {!!subs.length && (
          <IconHint label={`${subsDone} von ${subs.length} Unteraufgaben erledigt`} className="rounded-[var(--sp-radius-2x)] focus-visible:shadow-[var(--sp-focus-brand)]">
            <span className="sp-text-small text-sp-text-label tabular-nums">{subsDone}/{subs.length}</span>
          </IconHint>
        )}
      </span>

      {/* divider: the delete icon is set apart from the data */}
      <span aria-hidden />
      <span aria-hidden className="w-px h-8 bg-sp-border-line" />

      {/* selection checkbox (bulk delete) — or the delete icon (red on hover, tooltip, the host asks for confirmation) */}
      {select ? (
        <RowSelectBox checked={select.checked} onChange={select.onChange} disabled={select.disabled} disabledHint={select.disabledHint} trash={select.trash} label={select.trash ? `Aufgabe „${task.title}“ löschen` : `Aufgabe „${task.title}“ auswählen`} />
      ) : onAction ? <RowDeleteButton title={task.title} onClick={() => onAction("delete")} /> : <span />}
      {/* empty slot = where the Bibliothek row has its three-dot menu, so both lists keep the same column positions */}
      <span aria-hidden />
    </div>
  );
}
