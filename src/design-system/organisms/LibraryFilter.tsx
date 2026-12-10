import { Fragment, useEffect, useRef, useState } from "react";
import { Button } from "../atoms/Button";
import { Checkbox } from "../atoms/Checkbox";
import { Icon } from "../atoms/Icon";
import { Link } from "../atoms/Link";
import { CheckboxBase } from "../atoms/CheckboxBase";
import { SearchField } from "../atoms/SearchField";
import { Popover } from "../molecules/Popover";
import { SegmentedControl } from "../molecules/SegmentedControl";
import { ShiftPill, type ShiftColor } from "../molecules/ShiftPill";

export interface TreeItem { key: string; label: string; /** shift: starting letters + working hours → pill */ shift?: { code: string; time: string; color?: ShiftColor } }
export interface TreeGroup { key: string; label: string; items: TreeItem[] }
export interface TreeLocation { key: string; label: string; groups: TreeGroup[] }
type TreeNode = TreeLocation | TreeGroup | TreeItem;

export interface LibraryFilterValue {
  /** ticked keys of both trees (shifts / employees) */
  selected: string[];
  /** ticked frequencies ("daily" …) */
  freq: string[];
  /** ticked states ("active" / "paused") — optional: not every host has it */
  state?: string[];
}

export interface LibraryFilterProps {
  shifts: TreeLocation[];
  employees: TreeLocation[];
  frequencies: { id: string; label: string }[];
  /** Status tab (Aktiv / Pausiert) — left out when not given */
  states?: { id: string; label: string }[];
  value: LibraryFilterValue;
  /** "Anwenden" */
  onApply: (value: LibraryFilterValue) => void;
}

/** every key at or below a node (the node itself first) */
const below = (n: TreeNode): string[] =>
  "groups" in n ? [n.key, ...n.groups.flatMap(below)] : "items" in n ? [n.key, ...n.items.map((i) => i.key)] : [n.key];
const isLeaf = (k: string) => k.startsWith("shift:") || k.startsWith("emp:");

/** group / location keys are ticked exactly when everything below them is ticked */
function normalize(sel: Set<string>, tree: TreeLocation[]) {
  for (const l of tree) {
    for (const g of l.groups) (g.items.every((i) => sel.has(i.key)) ? sel.add(g.key) : sel.delete(g.key));
    (l.groups.every((g) => sel.has(g.key)) ? sel.add(l.key) : sel.delete(l.key));
  }
  return sel;
}

/** search: lower case, accents / umlauts ignored — one character per character, so a match can be highlighted in the original text */
const fold = (s: string) => [...s].map((c) => c.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("de").slice(0, 1) || c).join("");

function Highlight({ text, q }: { text: string; q: string }) {
  const i = q ? fold(text).indexOf(q) : -1;
  if (i < 0) return <>{text}</>;
  return <>{text.slice(0, i)}<mark className="bg-sp-warning-fill-light text-sp-text rounded-[var(--sp-radius-1x)]">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

/** Standort → Gruppe → Schicht / Mitarbeiter as ONE indented list (no cards, one scroll area). Starts with the branches that hold
    ticked items open — or, with nothing ticked, the first Standort and its first Gruppe. A search shows only the matching branches,
    all open, with the match highlighted (a matching Standort / Gruppe keeps everything below it). */
function Tree({ tree, sel, q, raw, onToggle }: { tree: TreeLocation[]; sel: Set<string>; q: string; /** the search as typed */ raw: string; onToggle: (node: TreeNode, tree: TreeLocation[]) => void }) {
  const [opened, setOpened] = useState<Set<string>>(() => {
    const ticked = tree.flatMap((l) => l.groups.filter((g) => g.items.some((i) => sel.has(i.key))).flatMap((g) => [l.key, g.key]));
    return new Set(ticked.length ? ticked : [tree[0]?.key, tree[0]?.groups[0]?.key].filter(Boolean) as string[]);
  });
  const flip = (k: string) => setOpened((o) => { const n = new Set(o); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const hit = (n: TreeNode) => !q || fold(n.label).includes(q);

  // what the search leaves: a matching node keeps everything below it, otherwise only its matching children
  const shown = tree.flatMap((l) => {
    if (hit(l)) return [l];
    const groups = l.groups.flatMap((g) => (hit(g) ? [g] : g.items.some(hit) ? [{ ...g, items: g.items.filter(hit) }] : []));
    return groups.length ? [{ ...l, groups }] : [];
  });
  if (!shown.length) {
    return <p className="m-0 py-[var(--sp-space-4x)] text-center sp-text-standard text-sp-text-label">Keine Treffer für „{raw}“.</p>;
  }

  const row = (n: TreeNode, level: 0 | 1 | 2, children?: React.ReactNode, first?: boolean) => {
    const checked = sel.has(n.key);
    const partial = !checked && below(n).some((k) => k !== n.key && sel.has(k));
    const expandable = level < 2;
    const isOpen = expandable && (!!q || opened.has(n.key));
    const shift = "shift" in n ? n.shift : undefined;
    return (
      <Fragment key={n.key}>
        <li className={`list-none ${level === 0 && !first ? "border-0 border-t border-solid border-sp-neutral-fill-light" : ""}`}>
          <div className="flex items-center pr-[var(--sp-space-1x)]" style={{ paddingLeft: `calc(${level} * var(--sp-space-6x))` }}>
            {/* only the checkbox selects */}
            <button
              type="button"
              role="checkbox"
              aria-checked={partial ? "mixed" : checked}
              aria-label={`${n.label} auswählen`}
              onClick={() => onToggle(n, tree)}
              className="flex items-center justify-center shrink-0 size-8 p-0 border-0 bg-transparent rounded-[var(--sp-radius-2x)] cursor-pointer sp-interactive outline-none focus-visible:shadow-[var(--sp-focus-brand)]"
            >
              <CheckboxBase checked={checked} partial={partial} />
            </button>
            {/* the rest of the row folds / unfolds (a leaf row ticks instead) */}
            <button
              type="button"
              aria-label={expandable ? `${n.label} ${isOpen ? "einklappen" : "aufklappen"}` : undefined}
              aria-expanded={expandable ? isOpen : undefined}
              onClick={() => (expandable ? !q && flip(n.key) : onToggle(n, tree))}
              className="flex items-center flex-1 min-w-0 h-8 gap-[var(--sp-space-2x)] px-[var(--sp-space-1x)] border-0 bg-transparent rounded-[var(--sp-radius-2x)] text-left cursor-pointer sp-interactive outline-none focus-visible:shadow-[var(--sp-focus-brand)]"
            >
              {shift ? <ShiftPill code={shift.code} color={shift.color} /> : <Icon name={level === 0 ? "marker" : level === 1 ? "user_group" : "user"} color="var(--sp-icon)" />}
              <span className={`truncate ${level === 0 ? "sp-text-medium" : "sp-text-standard"} text-sp-text`}><Highlight text={n.label} q={q} /></span>
              <span className="flex-1" />
              {shift && <span className="shrink-0 sp-text-small text-sp-text-label tabular-nums">{shift.time}</span>}
              {expandable && <Icon name="expanded" color="var(--sp-icon)" className={isOpen ? "rotate-180" : "-rotate-90"} />}
            </button>
          </div>
        </li>
        {isOpen && children}
      </Fragment>
    );
  };
  return (
    <ul className="m-0 p-0 flex flex-col">
      {shown.map((l, i) => row(l, 0, l.groups.map((g) => row(g, 1, g.items.map((it) => row(it, 2)))), i === 0))}
    </ul>
  );
}

/** Bibliothek filter: a "Filter" button ("Filter (n)" + filled funnel when something is applied) that opens a panel "Filtern nach":
    tabs Schicht · Mitarbeiter · Häufigkeit · Status (Aktiv / Pausiert, when `states` is given), each with the number of ticked items. Schicht / Mitarbeiter: a search field and
    Standort → Gruppe → Schicht / Mitarbeiter in one scroll area; any level can be ticked (a parent ticks everything below it,
    partly ticked = tri-state). Häufigkeit: Täglich · Wöchentlich · Monatlich · Jährlich.
    Nothing changes until "Anwenden" (greyed out until something changed); "Abbrechen" (or Esc / click outside) discards,
    "Zurücksetzen" clears all tabs. */
export function LibraryFilter({ shifts, employees, frequencies, states, value, onApply }: LibraryFilterProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("shift");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [freq, setFreq] = useState<Set<string>>(new Set());
  const [state, setState] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const btn = useRef<HTMLSpanElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // the number of ticked leaves (shifts / employees) + frequencies + states
  const count = (v: LibraryFilterValue) => v.selected.filter(isLeaf).length + v.freq.length + (v.state?.length ?? 0);
  const applied = count(value);

  const show = () => { setSel(new Set(value.selected)); setFreq(new Set(value.freq)); setState(new Set(value.state ?? [])); setTab("shift"); setSearch(""); setOpen(true); };

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!btn.current?.contains(e.target as Node) && !panel.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const toggle = (node: TreeNode, tree: TreeLocation[]) => {
    setSel((s) => {
      const n = new Set(s);
      const keys = below(node);
      if (n.has(node.key)) keys.forEach((k) => n.delete(k)); else keys.forEach((k) => n.add(k));
      return normalize(n, tree);
    });
  };
  const draft: LibraryFilterValue = { selected: [...sel], freq: [...freq], state: [...state] };
  // "Anwenden" only when the panel differs from what is applied
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((k) => b.includes(k));
  const changed = !same(draft.selected.filter(isLeaf), value.selected.filter(isLeaf)) || !same(draft.freq, value.freq) || !same(draft.state ?? [], value.state ?? []);
  const shiftCount = [...sel].filter((k) => k.startsWith("shift:")).length;
  const empCount = [...sel].filter((k) => k.startsWith("emp:")).length;
  const q = fold(search.trim());

  return (
    <div
      className="relative"
      onKeyDown={(e) => { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); btn.current?.querySelector("button")?.focus(); } }}
    >
      <span ref={btn} className="inline-flex">
      <Button
        variant="secondary"
        icon={applied ? "filter_filled" : "filter"}
        label={applied ? `Filter (${applied})` : "Filter"}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : show())}
      />
      </span>
      <Popover
        anchorRef={btn}
        panelRef={panel}
        open={open}
        minWidth={520}
        maxWidth={540}
        role="dialog"
        aria-label="Bibliothek filtern"
        className="flex flex-col bg-sp-surface-raised rounded-[var(--sp-radius-3x)] shadow-[var(--sp-shadow-m)] border border-solid border-sp-border-line"
      >
        <div className="flex flex-col gap-[var(--sp-space-3x)] px-[var(--sp-space-4x)] pt-[var(--sp-space-4x)] pb-[var(--sp-space-3x)]">
          <span className="sp-text-medium text-sp-text">Filtern nach</span>
          <div>
          <SegmentedControl
            fullWidth
            label="Filterart"
            value={tab}
            onChange={(t) => { setTab(t); setSearch(""); }}
            options={[
              { id: "shift", label: "Schicht", icon: "user_clock", count: shiftCount },
              { id: "employee", label: "Mitarbeiter", icon: "user", count: empCount },
              { id: "freq", label: "Häufigkeit", icon: "repeat", count: freq.size },
              ...(states ? [{ id: "state", label: "Status", icon: "play" as const, count: state.size }] : []),
            ]}
          />
          </div>
          {(tab === "shift" || tab === "employee") && (
            <SearchField
              value={search}
              onChange={setSearch}
              onClear={() => setSearch("")}
              maxLength={40}
              clearLabel="Suche zurücksetzen"
              placeholder={tab === "shift" ? "Schicht, Gruppe oder Standort suchen" : "Mitarbeiter, Gruppe oder Standort suchen"}
            />
          )}
        </div>
        {/* the one scroll area of the panel */}
        <div className="h-[320px] overflow-y-auto px-[var(--sp-space-3x)] py-[var(--sp-space-2x)] border-0 border-t border-solid border-sp-neutral-fill-light">
          {tab === "shift" && <Tree key="shift" tree={shifts} sel={sel} q={q} raw={search.trim()} onToggle={toggle} />}
          {tab === "employee" && <Tree key="employee" tree={employees} sel={sel} q={q} raw={search.trim()} onToggle={toggle} />}
          {(tab === "freq" || tab === "state") && (
            <ul className="m-0 p-0 flex flex-col">
              {(tab === "freq" ? frequencies : states ?? []).map((f) => {
                const [set, put] = tab === "freq" ? [freq, setFreq] as const : [state, setState] as const;
                return (
                  <li key={f.id} className="list-none">
                    <Checkbox
                      checked={set.has(f.id)}
                      label={f.label}
                      onChange={() => put((s) => { const n = new Set(s); n.has(f.id) ? n.delete(f.id) : n.add(f.id); return n; })}
                    />
                  </li>
                );
              })}
              {tab === "state" && (
                <li className="list-none pt-[var(--sp-space-2x)] sp-text-small text-sp-text-label">Einmalige Vorlagen haben keinen Status und werden dann ausgeblendet.</li>
              )}
            </ul>
          )}
        </div>
        <div className="flex items-center gap-[var(--sp-space-2x)] px-[var(--sp-space-4x)] py-[var(--sp-space-3x)] border-0 border-t border-solid border-sp-border-line">
          <Button variant="tertiary" label="Zurücksetzen" onClick={() => { setSel(new Set()); setFreq(new Set()); setState(new Set()); }} disabled={!sel.size && !freq.size && !state.size} />
          <span className="flex-1" />
          <Button variant="secondary" label="Abbrechen" onClick={() => setOpen(false)} />
          <Button variant="primary" label="Anwenden" disabled={!changed} onClick={() => { onApply(draft); setOpen(false); }} />
        </div>
      </Popover>
    </div>
  );
}

/** the applied filter as one chip per ticked shift / person — a ticked Standort or Gruppe lists exactly the shifts / people in it
    (nothing from other Standorte). A name that exists more than once gets " · <Gruppe>", and " · <Standort>" if that is still not unique. */
function appliedChips(value: LibraryFilterValue, trees: TreeLocation[][], frequencies: { id: string; label: string }[], states: { id: string; label: string }[] = []) {
  const sel = new Set(value.selected);
  const chips: { key: string; label: string; node?: TreeNode; tree?: TreeLocation[] }[] = [];
  for (const tree of trees) {
    const all = tree.flatMap((l) => l.groups.flatMap((g) => g.items.map((i) => ({ name: i.label, group: g.label }))));
    const count = (f: (x: (typeof all)[number]) => boolean) => all.filter(f).length;
    for (const l of tree) {
      for (const g of l.groups) {
        for (const i of g.items) {
          if (!sel.has(i.key)) continue;
          // shift labels may already carry the Gruppe ("Frühschicht · Küche") — never repeat it
          const withGroup = i.label.endsWith(g.label) ? i.label : `${i.label} · ${g.label}`;
          const label = count((x) => x.name === i.label) === 1 ? i.label
            : count((x) => x.name === i.label && x.group === g.label) === 1 && withGroup !== i.label ? withGroup
            : `${withGroup} · ${l.label}`;
          chips.push({ key: i.key, label, node: i, tree });
        }
      }
    }
  }
  for (const f of frequencies) if (value.freq.includes(f.id)) chips.push({ key: `freq:${f.id}`, label: f.label });
  for (const st of states) if (value.state?.includes(st.id)) chips.push({ key: `state:${st.id}`, label: st.label });
  return chips;
}

/** chips shown before "+n weitere" */
const CHIP_LIMIT = 8;

export interface LibraryFilterChipsProps {
  shifts: TreeLocation[];
  employees: TreeLocation[];
  frequencies: { id: string; label: string }[];
  states?: { id: string; label: string }[];
  value: LibraryFilterValue;
  onChange: (value: LibraryFilterValue) => void;
  /** plural for "2 von 16 Vorlagen" (default) / "Entwürfen" */
  noun?: string;
  /** "2 von 16 Vorlagen" */
  shown: number;
  total: number;
}

/** Row under the Bibliothek toolbar while a filter is applied: "n von m Vorlagen" | one chip per choice (× removes it at once) · "Alle zurücksetzen".
    Chips = SP3 chip look; "Alle zurücksetzen" = SP3 Link (neutral light fill + border, Small Medium, close 12). Nothing is rendered without an applied filter. */
export function LibraryFilterChips({ shifts, employees, frequencies, states, value, onChange, shown, total, noun = "Vorlagen" }: LibraryFilterChipsProps) {
  const chips = appliedChips(value, [shifts, employees], frequencies, states);
  // a whole Standort can mean many chips: the first CHIP_LIMIT, then "+n weitere" shows the rest ("Weniger anzeigen" folds them again)
  const [all, setAll] = useState(false);
  if (!chips.length) return null;
  const hidden = all ? 0 : Math.max(0, chips.length - CHIP_LIMIT);
  const visible = hidden ? chips.slice(0, CHIP_LIMIT) : chips;
  const remove = (c: (typeof chips)[number]) => {
    if (!c.node || !c.tree) {
      onChange({ ...value, freq: value.freq.filter((f) => `freq:${f}` !== c.key), state: value.state?.filter((st) => `state:${st}` !== c.key) });
      return;
    }
    const sel = new Set(value.selected);
    below(c.node).forEach((k) => sel.delete(k));
    onChange({ ...value, selected: [...normalize(sel, c.tree)] });
  };
  return (
    <div role="group" aria-label="Aktive Filter" className="flex flex-wrap items-center gap-x-[var(--sp-space-3x)] gap-y-[var(--sp-space-2x)] w-full">
      <span className="sp-text-standard text-sp-text-label tabular-nums whitespace-nowrap">{shown} von {total} {noun}</span>
      <span aria-hidden className="w-px h-4 bg-sp-border-line" />
      {visible.map((c) => (
        <span key={c.key} className="inline-flex items-center h-6 pl-[var(--sp-space-2x)] pr-[var(--sp-space-1x)] gap-[var(--sp-space-1x)] rounded-[var(--sp-radius-pill)] bg-sp-neutral-fill-light border border-solid border-sp-neutral-border-light sp-text-small-medium text-sp-text whitespace-nowrap">
          {c.label}
          <button
            type="button"
            aria-label={`${c.label} entfernen`}
            onClick={() => remove(c)}
            className="flex p-0 border-0 bg-transparent cursor-pointer rounded-[var(--sp-radius-pill)] outline-none focus-visible:shadow-[var(--sp-focus-brand)]"
          >
            <Icon name="close" size={12} color="var(--sp-icon)" />
          </button>
        </span>
      ))}
      {(hidden > 0 || (all && chips.length > CHIP_LIMIT)) && (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll((a) => !a)}
          className="inline-flex items-center h-6 px-[var(--sp-space-2x)] rounded-[var(--sp-radius-pill)] bg-transparent border border-solid border-sp-neutral-border-light sp-text-small-medium text-sp-text cursor-pointer whitespace-nowrap tabular-nums outline-none sp-interactive focus-visible:shadow-[var(--sp-focus-brand)]"
        >
          {hidden > 0 ? `+${hidden} weitere` : "Weniger anzeigen"}
        </button>
      )}
      <Link role="button" tabIndex={0} onClick={() => onChange({ selected: [], freq: [], state: [] })} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onChange({ selected: [], freq: [], state: [] }); } }}>
        Alle zurücksetzen
      </Link>
    </div>
  );
}
