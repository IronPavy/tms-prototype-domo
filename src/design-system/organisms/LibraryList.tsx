import { Fragment, type ReactNode } from "react";
import { EmptyTasks } from "../molecules/EmptyTasks";
import { LibraryRow } from "../molecules/LibraryRow";
import type { RowSelect, TaskRowData } from "../molecules/TaskRow";
import type { TaskAction } from "../molecules/TaskRowMenu";

export interface LibraryListProps {
  tasks: TaskRowData[];
  onOpen?: (task: TaskRowData) => void;
  onAction?: (action: TaskAction, task: TaskRowData) => void;
  /** shown when `tasks` is empty (host adds a reset button) */
  empty?: React.ReactNode;
  /** bulk delete: delete icon per row, or the selection checkbox while selecting (like Status) */
  select?: (task: TaskRowData) => RowSelect;
  /** Aktiv switch of a recurring template: `true` = pause, `false` = activate */
  onPause?: (task: TaskRowData, paused: boolean) => void;
  /** the opened (expanded) template — its content from `renderDetails` shows under its row */
  openId?: string | null;
  renderDetails?: (task: TaskRowData) => ReactNode;
  /** endless list: the host passes only the loaded templates + this row ("Weitere Vorlagen werden geladen …") */
  footer?: ReactNode;
  /** row options — Entwürfe: no caret, "Erstellt …" on the schedule line, noun "Entwurf", menu Fortsetzen · Kopieren */
  caret?: boolean;
  meta?: (task: TaskRowData) => string | undefined;
  noun?: string;
  actions?: TaskAction[];
}

/** Bibliothek: every task template ever created, one SP3 "Card" Filled (surface/raised, radius 3x) with 76px rows separated by a light line.
    A row click opens / closes it (SP3 Details Item behaviour): the content sits under the row in "card filled", indented to the title. 
    Scrolls horizontally below ~960px. */
export function LibraryList({ tasks, onOpen, onAction, empty, select, onPause, openId, renderDetails, footer, caret, meta, noun, actions }: LibraryListProps) {
  if (!tasks.length) return <div className="flex justify-center py-[var(--sp-space-6x)]">{empty ?? <EmptyTasks />}</div>;
  return (
    <div className="overflow-x-auto bg-sp-surface-raised rounded-[var(--sp-radius-3x)]">
      {/* same min width as the Status list (TaskListByDay) — columns stay in the same place when switching tabs */}
      <div className="min-w-[1000px]">
        {tasks.map((t, i) => (
          <Fragment key={t.id}>
            {i > 0 && <hr className="m-0 mx-[var(--sp-space-4x)] border-0 border-t border-solid border-sp-neutral-fill-light" />}
            <LibraryRow task={t} open={openId === t.id} onOpen={() => onOpen?.(t)} onAction={onAction && ((a) => onAction(a, t))} select={select?.(t)} onPause={onPause && ((p) => onPause(t, p))} caret={caret} meta={meta?.(t)} noun={noun} actions={actions} />
            {openId === t.id && renderDetails && (
              <div className="bg-[var(--sp-card-filled)] border-0 border-t border-solid border-sp-border-line pt-[var(--sp-space-4x)] pb-[var(--sp-space-6x)] pr-[var(--sp-space-4x)] pl-[calc(var(--sp-space-4x)+var(--sp-space-6x))]">
                {renderDetails(t)}
              </div>
            )}
          </Fragment>
        ))}
        {footer}
      </div>
    </div>
  );
}
