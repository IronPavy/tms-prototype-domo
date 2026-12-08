import { Fragment, type ReactNode } from "react";
import { StatusChip } from "../atoms/StatusChip";
import { EmptyState } from "../molecules/EmptyState";
import { TaskRow, type RowSelect, type TaskRowData } from "../molecules/TaskRow";
import { RowSelectBox, type CheckState } from "../molecules/RowSelectBox";
import type { TaskAction } from "../molecules/TaskRowMenu";
import { sameDay } from "../utils/date";

export interface DayGroup {
  id: string;
  date: Date;
  /** "Do 08.10." */
  label: string;
  /** already in display order (due time, then title) */
  tasks: TaskRowData[];
  /** number of tasks of the day when only part of them is loaded (endless list) — default tasks.length */
  total?: number;
}

export interface TaskListByDayProps {
  /** pinned section 1 — overdue tasks (the section is not shown at all when there are none) */
  overdue: TaskRowData[] | null;
  /** pinned section 2 — tasks without a due date; null = hidden */
  noDue: TaskRowData[] | null;
  /** all tasks without a due date when only part of them is loaded — the header count */
  noDueTotal?: number;
  /** every day of the period, oldest → newest */
  days: DayGroup[];
  today: Date;
  onOpen?: (task: TaskRowData) => void;
  /** three-dot menu of a row */
  onAction?: (action: TaskAction, task: TaskRowData) => void;
  /** selection checkbox per row instead of the delete icon (bulk delete) */
  select?: (task: TaskRowData) => RowSelect;
  /** selection mode: checkbox at the right end of a day header (above the row checkboxes) — null = no checkbox for that day */
  selectDay?: (dayId: string) => { state: CheckState; onChange: () => void } | null;
  /** under the last day — e.g. the "loading more" row of the endless list */
  footer?: ReactNode;
}

const ROWS_CARD = "overflow-x-auto bg-sp-surface-raised rounded-[var(--sp-radius-3x)]";

/** List view grouped by day — pinned sections "Überfällig" and "Ohne Fälligkeit" first, then the days newest → oldest.
    · day header: label (Roboto Medium) · "HEUTE" Badge Notification on today · count = neutral Badge Chip (full number of the day)
    · only days that have tasks are shown (no empty days, no "Keine Aufgaben")
    · all days of the period are listed newest first — the last selected day on top, the first selected day at the bottom (no folding)
    · the host may pass only the loaded part of an endless list + a `footer` ("Weitere Aufgaben werden geladen …")
    · `select` puts a selection checkbox at the end of every row instead of the delete icon (bulk delete)
    Cards = SP3 "Card" Filled (surface/raised, radius 3x); empty pinned sections use the SP3 Empty State (Small). */
export function TaskListByDay({ overdue, noDue, days, today, onOpen, onAction, select, footer, noDueTotal, selectDay }: TaskListByDayProps) {
  // days without tasks are never shown (filters / search leave only what has data)
  // newest day first: period 1.10.–27.10. lists 27.10., 26.10., 25.10. … 1.10.
  const filled = days.filter((d) => d.tasks.length).reverse();

  const Header = ({ children, tone = "default", count, badge, dayId }: { children: ReactNode; tone?: "default" | "error"; count: number; badge?: string; dayId?: string }) => {
    const sel = dayId ? selectDay?.(dayId) : null;
    return (
    <h3 className={`flex items-center gap-[var(--sp-space-2x)] m-0 pl-[var(--sp-space-1x)] ${sel ? "pr-[calc(var(--sp-space-4x)*2+var(--sp-space-8x))]" : "pr-[var(--sp-space-1x)]"}`}>
      <span className={`sp-text-medium ${tone === "error" ? "text-sp-danger-on-surface" : "text-sp-text-title"}`}>{children}</span>
      {badge && (
        <span className="inline-flex items-center h-5 px-[var(--tms-space-6px)] rounded-[var(--sp-radius-2x)] bg-sp-brand-fill-normal border border-solid border-sp-brand-border-dark sp-text-small-medium text-sp-brand-on-normal">{badge}</span>
      )}
      <StatusChip tone={tone} label={String(count)} />
      {sel && (
        <span className="ml-auto">
          <RowSelectBox checked={sel.state === "all"} partial={sel.state === "some"} onChange={sel.onChange} label={`Alle Aufgaben von „${children}“ auswählen`} />
        </span>
      )}
    </h3>
    );
  };

  const rowsOf = (tasks: TaskRowData[]) => (
    <div className="min-w-[1000px]">
      {tasks.map((t, i) => (
        <Fragment key={t.id}>
          {i > 0 && <hr className="m-0 mx-[var(--sp-space-4x)] border-0 border-t border-solid border-sp-neutral-fill-light" />}
          <TaskRow task={t} onOpen={() => onOpen?.(t)} onAction={onAction && ((a) => onAction(a, t))} select={select?.(t)} />
        </Fragment>
      ))}
    </div>
  );

  const pinned = (title: string, tone: "default" | "error", tasks: TaskRowData[], emptyTitle: string, icon: "check" | "cal", total?: number) => (
    <section aria-label={title} className="flex flex-col gap-[var(--sp-space-2x)]">
      <Header tone={tone} count={total ?? tasks.length} dayId={tone === "default" ? "nodue" : undefined}>{title}</Header>
      <div className={ROWS_CARD}>
        {tasks.length ? rowsOf(tasks) : <div className="flex justify-center py-[var(--sp-space-2x)]"><EmptyState icon={icon} title={emptyTitle} /></div>}
      </div>
    </section>
  );

  const day = (d: DayGroup) => {
    return (
      <section key={d.id} aria-label={d.label} className="flex flex-col gap-[var(--sp-space-2x)]">
        <Header count={d.total ?? d.tasks.length} dayId={d.id} badge={sameDay(d.date, today) ? "HEUTE" : undefined}>{d.label}</Header>
        <div className={ROWS_CARD}>
          {rowsOf(d.tasks)}
        </div>
      </section>
    );
  };

  return (
    <div className="flex flex-col gap-[var(--sp-space-4x)]">
      {!!overdue?.length && pinned("Überfällig", "error", overdue, "Keine überfälligen Aufgaben", "check")}
      {!!noDue?.length && pinned("Ohne Fälligkeit", "default", noDue, "Keine Aufgaben ohne Fälligkeit", "cal", noDueTotal)}

      {filled.map(day)}
      {footer}
    </div>
  );
}
