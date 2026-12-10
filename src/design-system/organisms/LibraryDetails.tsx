import type { ReactNode } from "react";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { Link } from "../atoms/Link";
import { PriorityIndicator } from "../molecules/PriorityIndicator";
import { RunHistory, type RunItem } from "../molecules/RunHistory";
import { ShiftPill } from "../molecules/ShiftPill";
import { SOLUTION, type TaskRowData } from "../molecules/TaskRow";

export interface LibraryDetailsProps {
  task: TaskRowData;
  /** every task the template sent out, oldest first */
  runs: RunItem[];
  /** "41 von 43 erledigt · 2 verpasst · 90 % pünktlich" */
  stats?: string;
  onOpenRun?: (index: number) => void;
  onEdit?: () => void;
  onShowInStatus?: () => void;
}

const Section = ({ title, end, children }: { title: string; end?: ReactNode; children: ReactNode }) => (
  <div className="flex flex-col gap-[var(--sp-space-2x)] min-w-0">
    <div className="flex items-baseline justify-between gap-[var(--sp-space-2x)]">
      <span className="sp-text-medium text-sp-text">{title}</span>
      {end}
    </div>
    {children}
  </div>
);

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-[136px_minmax(0,1fr)] gap-x-[var(--sp-space-4x)] items-start">
    <span className="sp-text-standard text-sp-text-label">{label}</span>
    <span className="sp-text-standard text-sp-text min-w-0">{children}</span>
  </div>
);

/** The opened Bibliothek row — content of the SP3 "Details Item" (Planar Styling: card filled; content indented 6x under the label,
    like the disclosure content slot). Three columns:
    how the task is solved (numbered subtasks with their proof icon, or "Erledigt per" + solution) and the description ·
    Details (Zuständig, Standort, Wiederholung, Nächste Fälligkeit, Priorität, Erstellt, Kategorien — no approval in the MVP) ·
    Letzte Ausführungen (`RunHistory`: every run as a square, click opens that task) + stats + "Aufgabe bearbeiten" · "In Status anzeigen". */
export function LibraryDetails({ task, runs, stats, onOpenRun, onEdit, onShowInStatus }: LibraryDetailsProps) {
  const subs = task.subtaskItems ?? [];
  const sol = SOLUTION[task.proof];
  const r = task.receiver;
  const name = r?.kind === "shift" ? task.person.split(" · ")[0] : task.person;
  const where = [task.location, r?.kind === "team" ? null : task.team].filter(Boolean).join(" · ");
  const paused = !!task.paused && !!task.recurring;

  return (
    <div className="grid grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_minmax(0,1.15fr)] gap-[var(--sp-space-8x)]">
      {/* how it is solved + description */}
      <div className="flex flex-col gap-[var(--sp-space-4x)] min-w-0">
        {subs.length ? (
          <Section title={`${subs.length} Unteraufgaben`}>
            <ol className="m-0 p-0 list-none bg-sp-surface-raised border border-solid border-sp-border-line rounded-[var(--sp-radius-2x)] overflow-hidden">
              {subs.map((s, i) => (
                <li key={s.id} className={`flex items-center gap-[var(--sp-space-3x)] h-10 px-[var(--sp-space-3x)] ${i ? "border-0 border-t border-solid border-sp-neutral-fill-light" : ""}`}>
                  <span className="w-4 text-right sp-text-small-medium text-sp-text-label tabular-nums">{i + 1}</span>
                  <span className="flex-1 min-w-0 truncate sp-text-standard text-sp-text">{s.title}</span>
                  <Icon name={SOLUTION[s.proof ?? "check"].icon} color="var(--sp-icon)" />
                </li>
              ))}
            </ol>
          </Section>
        ) : (
          <Section title="Erledigt per">
            <div className="flex items-center gap-[var(--sp-space-3x)] p-[var(--sp-space-3x)] bg-sp-surface-raised border border-solid border-sp-border-line rounded-[var(--sp-radius-2x)]">
              <span className="flex-1 sp-text-standard text-sp-text">{sol.label}</span>
              <Icon name={sol.icon} size={24} color="var(--sp-icon)" />
            </div>
          </Section>
        )}
        {task.description && (
          <Section title="Beschreibung">
            <p className="m-0 sp-text-body-standard text-sp-text">{task.description}</p>
          </Section>
        )}
      </div>

      {/* facts */}
      <Section title="Details">
        <Row label="Zuständig">
          <span className="inline-flex items-center gap-[var(--sp-space-1x)]">
            {r?.kind === "shift" && r.code && <ShiftPill code={r.code} color={r.color} />}
            {name}
          </span>
        </Row>
        {where && <Row label="Standort">{where}</Row>}
        <Row label="Wiederholung">{task.schedule}</Row>
        <Row label="Nächste Fälligkeit">{paused ? "Pausiert" : task.noDue ? "Ohne Fälligkeit" : `${task.due.date}, ${task.due.time}`}</Row>
        <Row label="Priorität">
          {task.high ? <span className="inline-flex items-center gap-[var(--sp-space-1x)]">Hoch <PriorityIndicator /></span> : "Normal"}
        </Row>
        {(task.createdBy || task.createdAt) && <Row label="Erstellt">{[task.createdBy, task.createdAt].filter(Boolean).join(" · ")}</Row>}
        {!!task.tags.length && (
          <Row label="Kategorien">
            <span className="flex flex-wrap gap-[var(--sp-space-1x)]">
              {task.tags.map((t) => (
                <span key={t} className="px-[var(--sp-space-2x)] rounded-[var(--sp-radius-1x)] bg-sp-neutral-fill-light border border-solid border-sp-neutral-border-light sp-text-small-medium text-sp-text">{t}</span>
              ))}
            </span>
          </Row>
        )}
      </Section>

      {/* runs */}
      <Section title="Letzte Ausführungen" end={runs.length ? <span className="sp-text-small text-sp-text-label tabular-nums">{runs.length} {runs.length === 1 ? "Ausführung" : "Ausführungen"}</span> : undefined}>
        <RunHistory runs={runs} onOpen={onOpenRun} empty={task.recurring ? "Noch keine Ausführungen." : `Noch nicht ausgeführt – fällig am ${task.due.date}, ${task.due.time}.`} />
        {stats && <span className="sp-text-standard text-sp-text">{stats}</span>}
        <div className="flex flex-wrap items-center gap-[var(--sp-space-4x)] mt-[var(--sp-space-2x)]">
          <Button variant="secondary" icon="edit" label="Aufgabe bearbeiten" onClick={onEdit} />
          {!!runs.length && (
            <Link role="button" tabIndex={0} onClick={onShowInStatus} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onShowInStatus?.(); } }}>
              In Status anzeigen
            </Link>
          )}
        </div>
      </Section>
    </div>
  );
}
