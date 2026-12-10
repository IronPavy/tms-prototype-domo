import { Icon } from "../atoms/Icon";
import { Switch } from "../atoms/Switch";
import { DueDateChip } from "./DueDateChip";
import { IconHint } from "./IconHint";
import { PriorityIndicator } from "./PriorityIndicator";
import { ShiftPill } from "./ShiftPill";
import { RowSelectBox } from "./RowSelectBox";
import { SOLUTION, Tags, type RowSelect, type TaskRowData } from "./TaskRow";
import { TaskRowMenu, type TaskAction } from "./TaskRowMenu";
import { TextHint } from "./TextHint";

/** grid of a Bibliothek row: task · receiver · due · solution / subtasks · Aktiv switch · divider · menu · delete icon */
export const LIBRARY_GRID = "grid grid-cols-[minmax(220px,1fr)_minmax(180px,240px)_172px_56px_96px_minmax(8px,32px)_1px_32px_32px] items-center gap-x-[var(--sp-space-4x)]";

/** The receiver of a template, like the assignee on Status: the receiver's name on top (person name · shift = ShiftPill + shift name ·
    group = "Gruppe X"), below it in small label text where it belongs: group · location (a group: only the location). No shift hours. */
export function Receiver({ task }: { task: TaskRowData }) {
  const r = task.receiver;
  // a shift is stored as "Frühschicht · Shop" — the name is the first part, the group goes to the line below
  const name = r?.kind === "shift" ? task.person.split(" · ")[0] : task.person;
  const sub = [r?.kind === "team" ? null : task.team, task.location].filter(Boolean).join(" · ");
  return (
    <span className="flex flex-col gap-[var(--sp-space-1x)] min-w-0">
      <span className="flex items-center gap-[var(--sp-space-1x)] min-w-0">
        {r?.kind === "shift" && r.code && <ShiftPill code={r.code} color={r.color} />}
        <TextHint text={name} max={30} className="sp-text-standard text-sp-text" />
      </span>
      {sub && <TextHint text={sub} className="sp-text-small text-sp-text-label" />}
    </span>
  );
}

/** One template in the Bibliothek — the Status row (same grid, 76px, fonts): title + PriorityIndicator / repeat icon + schedule + tags ·
    receiver (name / group · location) · next due date as a neutral DueDateChip (a template has no status; "—" without one) ·
    solution icon / subtask count "0/n" · SP3 Switch "Aktiv" / "Pausiert" (recurring templates only — a one-time template leaves the slot empty) ·
    divider · three-dot menu with copy · edit · delete icon (like Status: starts the selection mode; `select`) or the selection checkbox.
    Paused: the data cells fade, Fällig shows "Pausiert" (no next due date); switch, menu and delete stay fully visible. */
export function LibraryRow({ task, onOpen, onAction, select, onPause, open, caret = true, meta, noun = "Vorlage", actions = ["copy", "edit"] }: {
  task: TaskRowData; onOpen?: () => void; onAction?: (a: TaskAction) => void; select?: RowSelect;
  /** caret at the start (the row expands) — Entwürfe have none (a row click continues the draft) */
  caret?: boolean;
  /** extra text on the schedule line, after the schedule ("Erstellt 09.12.26, 14:30") */
  meta?: string;
  /** "Vorlage" / "Entwurf" — delete hint and labels */
  noun?: string;
  /** entries of the three-dot menu */
  actions?: TaskAction[];
  /** expanded (SP3 Details Item Open=true: caret up, row in the DataGrid Row "Selected" fill) — the host renders the content below */
  open?: boolean;
  /** the switch: `true` = pause, `false` = activate */
  onPause?: (paused: boolean) => void;
}) {
  const sol = SOLUTION[task.proof];
  const subs = task.subtaskItems ?? [];
  const paused = !!task.paused && !!task.recurring;
  const fade = paused ? "opacity-50" : "";
  return (
    <div
      role="button"
      tabIndex={0}
      aria-expanded={open}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === "Enter") onOpen?.(); }}
      className={`${LIBRARY_GRID} relative h-[76px] px-[var(--sp-space-4x)] cursor-pointer outline-none sp-interactive focus-visible:shadow-[var(--sp-focus-brand)] ${(select?.checked && !select.trash) || open ? "bg-sp-selected" : ""}`}
    >
      <span className="flex items-center gap-[var(--sp-space-2x)] min-w-0">
      {/* SP3 Details Item caret (16px, start): down = closed, up = open */}
      {caret && <Icon name="expanded" color="var(--sp-icon)" className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />}
      <span className={`flex flex-col gap-[var(--sp-space-1x)] min-w-0 ${fade}`}>
        <span className="flex items-center gap-[var(--sp-space-2x)] min-w-0">
          <TextHint text={task.title} className="sp-text-medium text-sp-text" />
          {task.high && <PriorityIndicator />}
        </span>
        <span className="flex items-center gap-[var(--sp-space-2x)] min-w-0">
          {/* the schedule (+ "Erstellt …") may shorten with "…" on narrow screens — it never runs into the receiver column */}
          <span className={`flex items-center gap-[var(--sp-space-1x)] min-w-0 sp-text-small text-sp-text-label ${meta ? "" : "shrink-0"}`}>
            {task.recurring && <Icon name="repeat" color="var(--sp-icon)" />}
            <span className="truncate">{[task.schedule, meta].filter(Boolean).join(" · ")}</span>
          </span>
          <Tags tags={task.tags} />
        </span>
      </span>
      </span>

      {/* a draft may have no receiver yet: "—" */}
      <span className={`flex min-w-0 ${fade}`}>{task.person ? <Receiver task={task} /> : <span className="sp-text-standard text-sp-text-placeholder" aria-label="Kein Empfänger">—</span>}</span>

      {/* next due date of the template — neutral, a template has no status; a paused template has none */}
      <span className={`flex ${fade}`}>
        {paused ? (
          <span className="sp-text-standard text-sp-text-label">Pausiert</span>
        ) : task.noDue ? (
          <span className="sp-text-standard text-sp-text-placeholder" aria-label="Ohne Fälligkeit">—</span>
        ) : (
          <IconHint label="Nächste Fälligkeit" className="rounded-[var(--sp-radius-2x)] focus-visible:shadow-[var(--sp-focus-brand)]">
            <DueDateChip date={task.due.date} time={task.due.time} />
          </IconHint>
        )}
      </span>

      <span className={`flex flex-col items-start justify-center gap-[var(--sp-space-1x)] ${fade}`}>
        {!subs.length && task.form ? (
          <IconHint label={`Formular: ${task.form}`} className="size-8 rounded-[var(--sp-radius-2x)] focus-visible:shadow-[var(--sp-focus-brand)]">
            <Icon name="form" size={20} color="var(--sp-icon)" />
          </IconHint>
        ) : !subs.length ? (
          <IconHint label={sol.label} className="size-8 rounded-[var(--sp-radius-2x)] focus-visible:shadow-[var(--sp-focus-brand)]">
            <Icon name={sol.icon} size={20} color="var(--sp-icon)" />
          </IconHint>
        ) : (
          <IconHint label={`${subs.length} Unteraufgaben`} className="rounded-[var(--sp-radius-2x)] focus-visible:shadow-[var(--sp-focus-brand)]">
            {/* "0/5" like on Status — a template has nothing done yet */}
            <span className="sp-text-small text-sp-text-label tabular-nums">0/{subs.length}</span>
          </IconHint>
        )}
      </span>

      {/* Aktiv / Pausiert — only recurring templates (a one-time task runs once, nothing to pause); the click doesn't open the detail */}
      {task.recurring && onPause ? (
        <span className="flex" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          <Switch checked={!paused} onChange={(on) => onPause(!on)} label={paused ? "Pausiert" : "Aktiv"} />
        </span>
      ) : <span />}

      {/* divider: the actions are set apart from the data, like on Status */}
      <span aria-hidden />
      <span aria-hidden className="w-px h-8 bg-sp-border-line" />

      {/* three-dot menu first, then the delete icon at the right end */}
      {onAction ? <TaskRowMenu task={task} actions={actions} onAction={onAction} /> : <span />}
      {/* delete icon (starts the selection mode) / selection checkbox */}
      {select ? (
        <RowSelectBox
          checked={select.checked}
          onChange={select.onChange}
          trash={select.trash}
          trashHint={`${noun} löschen`}
          label={select.trash ? `${noun} „${task.title}“ löschen` : `${noun} „${task.title}“ auswählen`}
        />
      ) : <span />}
    </div>
  );
}
