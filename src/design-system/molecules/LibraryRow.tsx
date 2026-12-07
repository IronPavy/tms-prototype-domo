import { Icon } from "../atoms/Icon";
import { DueDateChip } from "./DueDateChip";
import { IconHint } from "./IconHint";
import { PriorityIndicator } from "./PriorityIndicator";
import { ShiftPill } from "./ShiftPill";
import { SOLUTION, Tags, type TaskRowData } from "./TaskRow";
import { TaskRowMenu, type TaskAction } from "./TaskRowMenu";
import { TextHint } from "./TextHint";

/** grid of a Bibliothek row — same columns as the Status list (TASK_GRID): task · receiver · due · solution / subtasks · divider · menu */
export const LIBRARY_GRID = "grid grid-cols-[minmax(220px,1fr)_minmax(180px,240px)_172px_56px_minmax(8px,32px)_1px_32px] items-center gap-x-[var(--sp-space-4x)]";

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
    solution icon / subtask count "0/n" · divider · three-dot menu with copy · edit · delete. */
export function LibraryRow({ task, onOpen, onAction }: { task: TaskRowData; onOpen?: () => void; onAction?: (a: TaskAction) => void }) {
  const sol = SOLUTION[task.proof];
  const subs = task.subtaskItems ?? [];
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === "Enter") onOpen?.(); }}
      className={`${LIBRARY_GRID} relative h-[76px] px-[var(--sp-space-4x)] cursor-pointer outline-none sp-interactive focus-visible:shadow-[var(--sp-focus-brand)]`}
    >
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

      <Receiver task={task} />

      {/* next due date of the template — neutral, a template has no status */}
      <span className="flex">
        {task.noDue ? (
          <span className="sp-text-standard text-sp-text-placeholder" aria-label="Ohne Fälligkeit">—</span>
        ) : (
          <IconHint label="Nächste Fälligkeit" className="rounded-[var(--sp-radius-2x)] focus-visible:shadow-[var(--sp-focus-brand)]">
            <DueDateChip date={task.due.date} time={task.due.time} />
          </IconHint>
        )}
      </span>

      <span className="flex flex-col items-start justify-center gap-[var(--sp-space-1x)]">
        {!subs.length ? (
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

      {/* divider: the menu is set apart from the data, like the delete icon on Status */}
      <span aria-hidden />
      <span aria-hidden className="w-px h-8 bg-sp-border-line" />

      {onAction ? <TaskRowMenu task={task} actions={["copy", "edit", "delete"]} onAction={onAction} /> : <span />}
    </div>
  );
}
