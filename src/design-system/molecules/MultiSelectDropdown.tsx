import { useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "../atoms/Icon";
import { CheckboxBase } from "../atoms/CheckboxBase";
import { SearchField } from "../atoms/SearchField";
import { Popover } from "./Popover";
import { ScrollArea } from "./ScrollArea";
import { TextHint } from "./TextHint";

export interface MultiSelectOption { id: string; label: string }

export interface MultiSelectDropdownProps {
  /** accessible name of the dropdown, "Location" */
  label: string;
  /** 16px leading icon */
  icon: IconName;
  options: MultiSelectOption[];
  /** selected ids — empty = nothing ticked = nothing narrowed down (the page shows all) */
  value: string[];
  onChange: (value: string[]) => void;
  /** placeholder shown while nothing is ticked, "Alle Standorte" */
  allLabel: string;
  /** SP3 Search in the menu header: filters the rows live (case, accents and umlauts ignored) */
  searchable?: boolean;
  /** placeholder of the search field */
  searchPlaceholder?: string;
  /** text when the search finds nothing */
  noResults?: string;
  className?: string;
}

/** search: lower case, accents / umlauts ignored */
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("de");

/** Compact multi-select dropdown for the page header (Gruppen / Standort).
    Field = SP3 "Select" (Density=Default, Multiselect): 32px · padding-inline 2x · gap 1x · radius 2x · form-control background + 1px form-control-border-color;
    fixed 200px (`--tms-dropdown-width`, the open menu has the same width; long names end with "…" + tooltip). Leading 16px icon (header filters).
    Nothing ticked = Placeholder=true: "Alle Gruppen" in Standard/Italic, placeholder colour — the page shows everything. Ticked = first pick in
    Standard/Medium + Badge Pill Neutral "+N" for the others + clear (close) icon; expand icon in icon colour. There is no "All" row.
    Menu = SP3 "Dropdown Item Container": 1px border (line), radius 2x, no padding, no shadow · "Toolbar Top" slot = SP3 Search
    (`searchable`, padding 2x, line below) · Content = "Dropdown Item"s full width: 32px, padding 2x, gap 2x, .Checkbox Base 16px +
    label Standard text; hover / pressed overlays; selected = `selected` overlay, ticked box, label Medium text-selected.
    Height `--tms-dropdown-min-height` … `--tms-dropdown-max-height`: the rows scroll, the search stays on top. Stays open while ticking; closes on Esc / outside click. */
export function MultiSelectDropdown({
  label, icon, options, value, onChange, allLabel, searchable = false, searchPlaceholder = "Suchen", noResults = "Keine Treffer", className = "",
}: MultiSelectDropdownProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) { setSearch(""); return; }
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node) && !panelRef.current?.contains(e.target as Node)) {
        setOpen(false);
        if (e instanceof KeyboardEvent) btnRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  // the search field takes the focus when the menu opens
  useEffect(() => {
    if (open && searchable) requestAnimationFrame(() => panelRef.current?.querySelector("input")?.focus());
  }, [open, searchable]);

  // in the order they were ticked — the field shows the first pick
  const picked = value.flatMap((id) => options.find((o) => o.id === id) ?? []);
  const text = picked.length ? picked[0].label : allLabel;
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  const q = fold(search.trim());
  const shown = q ? options.filter((o) => fold(o.label).includes(q)) : options;

  return (
    <div ref={ref} className={`relative ${className}`}>
      {/* SP3 Select field: the whole box opens the menu, the clear icon empties the selection */}
      <div
        ref={fieldRef}
        onClick={(e) => { if (e.target === e.currentTarget) setOpen((o) => !o); }}
        className="cursor-pointer flex items-center gap-[var(--sp-space-1x)] h-8 w-[var(--tms-dropdown-width)] px-[var(--sp-space-2x)] bg-sp-form-control-background-color border border-solid border-sp-form-control-border-color rounded-[var(--sp-radius-2x)] sp-interactive focus-within:shadow-[var(--sp-focus-brand)]"
      >
        <button
          ref={btnRef}
          type="button"
          aria-label={`${label}: ${text}${picked.length > 1 ? ` +${picked.length - 1}` : ""}`}
          aria-haspopup="true"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="flex flex-1 min-w-0 items-center gap-[var(--sp-space-1x)] h-full p-0 border-0 bg-transparent cursor-pointer outline-none"
        >
          <Icon name={icon} color="var(--sp-icon)" />
          <TextHint
            text={text}
            className={`flex-1 min-w-0 text-left whitespace-nowrap ${picked.length ? "sp-text-medium text-sp-text" : "sp-text-italic text-sp-text-placeholder"}`}
          />
          {picked.length > 1 && (
            // SP3 Badge Pill, Variant=Neutral
            <span className="shrink-0 inline-flex items-center h-5 px-[var(--tms-space-6px)] rounded-[var(--sp-radius-pill)] bg-sp-neutral-fill-light border border-solid border-sp-neutral-border-light sp-text-small-medium text-sp-neutral-on-light">
              +{picked.length - 1}
            </span>
          )}
        </button>
        {picked.length > 0 && (
          <button
            type="button"
            aria-label={`${label}: Auswahl löschen`}
            onClick={() => onChange([])}
            className="flex shrink-0 p-0 border-0 bg-transparent cursor-pointer rounded-[var(--sp-radius-1x)] outline-none focus-visible:shadow-[var(--sp-focus-brand)]"
          >
            <Icon name="close" color="var(--sp-icon)" />
          </button>
        )}
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={() => setOpen((o) => !o)}
          className="flex shrink-0 p-0 border-0 bg-transparent cursor-pointer"
        >
          <Icon name="expanded" color="var(--sp-icon)" />
        </button>
      </div>

      <Popover
        open={open}
        anchorRef={fieldRef}
        panelRef={panelRef}
        matchWidth
        minWidth={200}
        maxWidth={200}
        role="group"
        aria-label={label}
        className="flex flex-col overflow-hidden min-h-[var(--tms-dropdown-min-height)] max-h-[var(--tms-dropdown-max-height)] bg-sp-form-control-background-color border border-solid border-sp-border-line rounded-[var(--sp-radius-2x)]"
      >
        {searchable && (
          // Toolbar Top slot
          <div className="shrink-0 p-[var(--sp-space-2x)] border-0 border-b border-solid border-sp-border-line">
            <SearchField value={search} onChange={setSearch} placeholder={searchPlaceholder} clearLabel="Suche löschen" />
          </div>
        )}
        {/* SP3 Scrollbar as an overlay — the rows keep the full width */}
        <ScrollArea label={label} className="flex-1 min-h-0 flex flex-col" contentClassName="flex-1 min-h-0">
        <div role="menu" aria-label={label} className="flex flex-col min-h-full">
          {shown.map((o) => {
            const on = value.includes(o.id);
            return (
              <button
                key={o.id}
                type="button"
                role="menuitemcheckbox"
                aria-checked={on}
                onClick={() => toggle(o.id)}
                className={`flex items-center shrink-0 w-full h-8 p-[var(--sp-space-2x)] gap-[var(--sp-space-2x)] border-0 text-left cursor-pointer outline-none sp-interactive focus-visible:shadow-[var(--sp-focus-brand)] ${on ? "bg-sp-selected" : "bg-sp-form-control-background-color"}`}
              >
                <CheckboxBase checked={on} />
                <TextHint text={o.label} className={`flex-1 min-w-0 ${on ? "sp-text-medium text-sp-text-selected" : "sp-text-standard text-sp-text"}`} />
              </button>
            );
          })}
          {!shown.length && (
            // the SP3 Empty State (64px graphic) doesn't fit a 160px menu — its title text alone
            <p role="status" className="flex-1 flex items-center justify-center m-0 p-[var(--sp-space-2x)] text-center sp-text-standard text-sp-text-label">{noResults}</p>
          )}
        </div>
        </ScrollArea>
      </Popover>
    </div>
  );
}
