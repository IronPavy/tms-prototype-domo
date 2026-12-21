import { useRef, useState } from "react";
import { Tooltip } from "../atoms/Tooltip";
import { TONES, cssVar } from "../utils/tones";
import { TASK_STATUS, type TaskStatus } from "./TaskRow";

export interface RunItem {
  id: string;
  /** "Mo, 31.08.26" — tooltip + accessible name */
  label: string;
  status: TaskStatus;
  /** done after its due time — the tooltip says "Erledigt (verspätet)" */
  late?: boolean;
}

export interface RunHistoryProps {
  /** oldest first */
  runs: RunItem[];
  /** a square was clicked → open that task */
  onOpen?: (index: number) => void;
  /** shown when there are no runs yet */
  empty?: string;
}

const LEGEND: TaskStatus[] = ["done", "overdue", "missed", "open"];

/** "Letzte Ausführungen" of a Bibliothek template: one 12px square per task the template sent out, in its status colour
    (TASK_STATUS tones: Erledigt success · Überfällig danger · Verpasst warning · Offen info), oldest → newest, wrapping into as many
    rows as needed — every run is shown. Colour legend above the squares. Hover / focus = SP3 Tooltip "date · status"; click = open that task.
    Dates of the first and last run underneath. Not an SP3 component — built from tokens (square = radius 1x, gap 1x). */
export function RunHistory({ runs, onOpen, empty = "Noch keine Ausführungen." }: RunHistoryProps) {
  const box = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ i: number; x: number; y: number } | null>(null);
  if (!runs.length) return <p className="m-0 sp-text-standard text-sp-text-label">{empty}</p>;

  const show = (i: number, el: HTMLElement) => {
    const b = box.current!.getBoundingClientRect(), r = el.getBoundingClientRect();
    setTip({ i, x: r.left - b.left + r.width / 2, y: r.top - b.top });
  };
  const run = tip && runs[tip.i];
  return (
    <div className="flex flex-col gap-[var(--sp-space-2x)]">
      {/* colour legend above the squares */}
      <div className="flex flex-wrap gap-x-[var(--sp-space-3x)] gap-y-[var(--sp-space-1x)] sp-text-small text-sp-text-label">
        {LEGEND.map((s) => (
          <span key={s} className="inline-flex items-center gap-[var(--sp-space-1x)]">
            <span aria-hidden className="size-2 rounded-[var(--sp-radius-1x)]" style={{ background: cssVar(TONES[TASK_STATUS[s].tone].accent) }} />
            {TASK_STATUS[s].label}
          </span>
        ))}
      </div>
      <div ref={box} className="relative flex flex-wrap gap-[var(--sp-space-1x)]" onMouseLeave={() => setTip(null)}>
        {runs.map((r, i) => {
          const st = TASK_STATUS[r.status];
          return (
            <button
              key={r.id}
              type="button"
              aria-label={`${r.label} · ${st.label}${r.late ? " (verspätet)" : ""} – Aufgabe öffnen`}
              onClick={() => onOpen?.(i)}
              onMouseEnter={(e) => show(i, e.currentTarget)}
              onFocus={(e) => show(i, e.currentTarget)}
              onBlur={() => setTip(null)}
              className="size-3 p-0 border-0 rounded-[var(--sp-radius-1x)] cursor-pointer outline-none hover:scale-125 transition-transform focus-visible:shadow-[var(--sp-focus-brand)]"
              style={{ background: cssVar(TONES[st.tone].accent) }}
            />
          );
        })}
        {run && tip && (
          <Tooltip className="absolute z-10 -translate-x-1/2 -translate-y-full" style={{ left: tip.x, top: tip.y - 4 }}>
            {run.label} · {TASK_STATUS[run.status].label}{run.late ? " (verspätet)" : ""}
          </Tooltip>
        )}
      </div>
      <div className="flex justify-between sp-text-small text-sp-text-label tabular-nums">
        <span>{runs[0].label.split(", ")[1]}</span>
        {runs.length > 1 && <span>{runs[runs.length - 1].label.split(", ")[1]}</span>}
      </div>
    </div>
  );
}
