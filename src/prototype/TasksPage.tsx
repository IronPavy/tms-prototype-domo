import { useEffect, useMemo, useRef, useState } from "react";
import {
  Button, DateRangePicker, Icon, EmptyTasks, LibraryDetails, FilterPill, LibraryFilter, LibraryFilterChips, LibraryList, PageHeader, RowSelectBox, ScrollTopButton, SearchField, SegmentedControl, TabBar, TaskListByDay,
  type LibraryFilterValue, type TaskRowData,
} from "@/design-system";
import { TODAY, dueDateKey, dueSortKey, statsForRange, taskInScope, taskGroupsForRange, type StatKey } from "./data";
import { FREQUENCIES, LIBRARY_STATES, buildTree, libraryRuns, libraryTasks, matchesLibraryFilter, runLabel } from "./library";
import { ScopeFilters, usePeriod, useScope } from "./scope";
import { useTasks, withCreatedTasks } from "./tasksStore";
import { DRAFT_FREQUENCIES, draftRow } from "./drafts";


const TYPES = [
  { id: "all", label: "Alle" },
  { id: "one-time", label: "Einmalig" },
  { id: "recurring", label: "Wiederkehrend" },
];
const DUE_OPTIONS = [
  { id: "all", label: "Alle" },
  { id: "with", label: "Mit Fälligkeit" },
  { id: "without", label: "Ohne Fälligkeit" },
];
/** tasks per page of the endless list (the live app loads 15 at a time) */
const PAGE = 15;

const VIEWS: { id: string; label: string; icon: "unordered_list" | "grid" | "cal"; disabled?: boolean; hint?: string }[] = [
  { id: "list", label: "Liste", icon: "unordered_list" },
  // Cards and Calendar are introduced later: greyed out, tooltip says so
  { id: "cards", label: "Karten", icon: "grid", disabled: true, hint: "Demnächst verfügbar" },
  { id: "calendar", label: "Kalender", icon: "cal", disabled: true, hint: "Demnächst verfügbar" },
];

/* Aufgaben Management › Tasks — header, tabs and the filter / toolbar rows.
   Status pills use the same numbers, labels, icons and tones as the Dashboard KPI cards. */
// `onNavigate` (in-app navigation) is passed by PrototypePage; unused since the breadcrumb was removed
export default function TasksPage(_props: { onNavigate?: (id: string) => void }) {
  const pageRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState("status");
  // period: `null` = "Alle Tage" (default, no date filter) · shared with the Dashboard
  const { period, setPeriod, range, pendingStatus, setPendingStatus } = usePeriod();
  // search: `draft` is what is typed, `query` the applied search (Enter, at least 3 characters)
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [tooShort, setTooShort] = useState(false);
  const [type, setType] = useState("all");
  const [dueFilter, setDueFilter] = useState("all");
  // the chosen view is remembered (default: list)
  const [view, setViewState] = useState(() => { try { return localStorage.getItem("aufgaben-view") ?? "list"; } catch { return "list"; } });
  const setView = (v: string) => { setViewState(v); try { localStorage.setItem("aufgaben-view", v); } catch { /* storage blocked */ } };
  // Library and Drafts have no Calendar view (a draft has no due day); fall back to List if it was selected
  const listTab = tab === "status" || tab === "action"; // Status and Handlungsbedarf share the list
  const isAction = tab === "action";
  const views = listTab ? VIEWS : VIEWS.filter((v) => v.id !== "calendar");
  // Status tab: all three views can be chosen (tooltips "Liste" / "Karten" / "Kalender"); elsewhere Karten / Kalender stay greyed out
  const filterRowViews: typeof VIEWS = tab === "status" ? views.map(({ hint: _hint, disabled: _disabled, ...v }) => v) : views;
  const libLike = tab === "library" || tab === "drafts"; // Bibliothek + Entwürfe share the toolbar (search · Filter · view switch) and the row layout
  const tabViews = libLike ? views : filterRowViews;
  const shownView = tabViews.some((v) => v.id === view && !v.disabled) ? view : "list";

  // Aufgaben filters by group only (no Location dropdown here), so a location picked on the Dashboard does not apply
  const fullScope = useScope();
  const scope = useMemo(() => ({ ...fullScope, locations: [] }), [fullScope]);
  const { created, createdStats, drafts, openNewTask, deleteDrafts, openDetail, withEdits, withEditsList, taskAction, deleteTasks, setPaused } = useTasks();

  // Bibliothek: every template ever created · filter by shift / employee / frequency / Aktiv–Pausiert (applied with "Anwenden")
  const [libFilter, setLibFilter] = useState<LibraryFilterValue>({ selected: [], freq: [], state: [] });
  const libTree = useMemo(() => ({ shifts: buildTree("shift"), employees: buildTree("employee") }), []);
  // Bibliothek: the opened (expanded) template · "In Status anzeigen" = Status filtered to the tasks of one template (chip, × removes it)
  const [openLib, setOpenLib] = useState<string | null>(null);
  const [tplFilter, setTplFilter] = useState<string | null>(null);
  const libBase = withEditsList(useMemo(() => libraryTasks(), [])).filter((t) => taskInScope(scope, t));
  const stats = statsForRange(range, scope, createdStats);
  const statuses = stats.filter((s) => s.key !== "all");
  // coming from a Dashboard KPI card: only that status is selected (Total / none = all); read once, then cleared
  const [active, setActive] = useState<Set<StatKey>>(() => new Set(pendingStatus && pendingStatus !== "all" ? [pendingStatus] : statuses.map((s) => s.key)));
  useEffect(() => { if (pendingStatus) setPendingStatus(null); }, [pendingStatus, setPendingStatus]);
  const toggle = (k: StatKey) => setActive((a) => { const n = new Set(a); n.has(k) ? n.delete(k) : n.add(k); return n; });
  const all = stats.find((s) => s.key === "all")!.value;

  // search: lower case, accents and umlauts ignored ("muller" finds "Müller")
  const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").toLocaleLowerCase("de");
  const q = norm(query.trim());
  const searchMatch = (t: TaskRowData) =>
    !q || [t.title, t.person, t.doneBy ?? "", t.team, ...t.tags, t.description ?? ""].some((s) => norm(s).includes(q));
  const applySearch = () => {
    const v = draft.trim();
    if (!v) { setQuery(""); setTooShort(false); return; }
    if (v.length < 3) { setTooShort(true); return; }
    setTooShort(false);
    setQuery(v);
  };
  const clearSearch = () => { setDraft(""); setQuery(""); setTooShort(false); };
  const libSel = useMemo(() => new Set(libFilter.selected), [libFilter]);
  const libFreq = useMemo(() => new Set(libFilter.freq), [libFilter]);
  const libState = useMemo(() => new Set(libFilter.state ?? []), [libFilter]);
  // Bibliothek: search (title, tags, receiver …) AND the applied filter
  const libTasks = libBase.filter((t) => searchMatch(t) && matchesLibraryFilter(t, libSel, libFreq, libState));
  const libFiltered = !!q || libFilter.selected.length > 0 || libFilter.freq.length > 0 || (libFilter.state?.length ?? 0) > 0;
  // Entwürfe: the same search + filter (Schicht · Mitarbeiter · Häufigkeit incl. Einmalig — no Status tab); a draft without receiver stays in every group scope
  const [draftFilter, setDraftFilter] = useState<LibraryFilterValue>({ selected: [], freq: [] });
  const draftBase = useMemo(() => drafts.map(draftRow), [drafts]).filter((t) => !t.person || taskInScope(scope, t));
  const draftSel = useMemo(() => new Set(draftFilter.selected), [draftFilter]);
  const draftFreq = useMemo(() => new Set(draftFilter.freq), [draftFilter]);
  const draftTasks = draftBase.filter((t) => searchMatch(t) && matchesLibraryFilter(t, draftSel, draftFreq));
  const draftFiltered = !!q || draftFilter.selected.length > 0 || draftFilter.freq.length > 0;
  const resetAll = () => { setLibFilter({ selected: [], freq: [], state: [] }); setDraftFilter({ selected: [], freq: [] }); setActive(new Set(statuses.map((s) => s.key))); setType("all"); setDueFilter("all"); setTplFilter(null); clearSearch(); };

  // list: status pills · type · due · search applied to every group
  const matches = (t: TaskRowData) =>
    (isAction ? t.status === "overdue" : active.has(t.status)) &&
    taskInScope(scope, t) &&
    (dueFilter === "all" || (dueFilter === "with" && !t.noDue) || (dueFilter === "without" && !!t.noDue)) &&
    (type === "all" || (type === "one-time" && !t.recurring) || (type === "recurring" && !!t.recurring)) &&
    (!tplFilter || t.title === tplFilter) &&
    searchMatch(t);
  const allGroups = withEdits(withCreatedTasks(taskGroupsForRange(range), created));
  const groups = allGroups.map((g) => ({ ...g, tasks: g.tasks.filter(matches) }));
  const noResults = groups.every((g) => !g.tasks.length);
  // list view: pinned section Ohne Fälligkeit + days oldest → newest (overdue tasks sit on their own day; Handlungsbedarf lists only those)
  const dayGroups = groups.filter((g) => g.date);
  const noDueTasks = groups.find((g) => g.kind === "nodue")?.tasks ?? [];
  const listDays = dayGroups.map((g) => ({ id: g.id, date: g.date!, label: g.label, tasks: [...g.tasks].sort((a, b) => dueSortKey(b).localeCompare(dueSortKey(a)) || a.title.localeCompare(b.title, "de")) }));
  const filtered = !!q || type !== "all" || dueFilter !== "all" || !!tplFilter;
  // any filter differs from the start: search, type, due, or not all status pills selected
  const filtersActive = filtered || (!isAction && active.size < statuses.length);
  // Vorherige / Nächste in the detail walk the tasks in the order the current view shows them
  const listOrder = [...(!isAction && dueFilter !== "with" ? noDueTasks : []), ...[...listDays].reverse().flatMap((d) => d.tasks)];
  const groupOrder = groups.flatMap((g) => g.tasks);

  // endless list, like the live app: the first PAGE tasks, then the next page while scrolling to the end
  const [shown, setShown] = useState(PAGE);
  const listKey = [tab, [...active].join(), type, dueFilter, query, tplFilter, JSON.stringify(period), JSON.stringify(scope), shownView].join("|");
  // any filter change (Bibliothek filter included) leaves the selection mode
  useEffect(() => { setShown(PAGE); setSelected([]); setSelectMode(false); }, [listKey, libFilter, draftFilter]);
  const loadRef = useRef<HTMLDivElement>(null);
  // Bibliothek pages the same way (15 templates, then the next 15 while scrolling)
  const rows = tab === "drafts" ? draftTasks : libTasks; // Bibliothek / Entwürfe rows after search + filter
  const more = shown < (libLike ? rows.length : listOrder.length);
  const libShown = rows.slice(0, shown);
  useEffect(() => {
    const el = loadRef.current;
    if (!el || !more) return;
    // the loading row came into view (any scroll container) → next page after a short "network" delay
    let t: ReturnType<typeof setTimeout> | undefined;
    const check = () => { if (!t && el.getBoundingClientRect().top < window.innerHeight + 100) t = setTimeout(() => { t = undefined; setShown((n) => n + PAGE); }, 600); };
    document.addEventListener("scroll", check, true);
    window.addEventListener("resize", check);
    check();
    return () => { document.removeEventListener("scroll", check, true); window.removeEventListener("resize", check); if (t) clearTimeout(t); };
  }, [more, shown]);
  // the loaded part, in display order: Ohne Fälligkeit first, then the days newest first (TaskListByDay lists days newest first)
  let budget = shown;
  const noDueShown = (!isAction && dueFilter !== "with" ? noDueTasks : []).slice(0, Math.max(0, budget)); budget -= noDueShown.length;
  const daysShown = [...listDays].reverse().map((d) => { const tasks = d.tasks.slice(0, Math.max(0, budget)); budget -= tasks.length; return { ...d, tasks, total: d.tasks.length }; }).reverse();

  // bulk delete — normal list: delete icon per row; a click starts the selection mode with that row ticked.
  // Selection mode: checkboxes on the rows and day headers, "Alle geladenen auswählen" + actions at the top right. Done tasks (with
  // proof) are never ticked; "select all" only covers what is loaded, a day checkbox loads the rest of that day first.
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const deletable = (t: TaskRowData) => t.status !== "done";
  const exitSelect = () => { setSelectMode(false); setSelected([]); };
  const loadedTasks = [...noDueShown, ...[...daysShown].reverse().flatMap((d) => d.tasks)];
  const loadedFree = loadedTasks.filter(deletable);
  const selectedTasks = listOrder.filter((t) => selected.includes(t.id));
  const toggleIds = (ids: string[], on: boolean) => setSelected((s) => (on ? [...new Set([...s, ...ids])] : s.filter((x) => !ids.includes(x))));
  const stateOf = (ids: string[]) => { const n = ids.filter((i) => selected.includes(i)).length; return n === 0 ? "none" as const : n === ids.length ? "all" as const : "some" as const; };
  const allState = stateOf(loadedFree.map((t) => t.id));
  const rowSelect = (t: TaskRowData) => ({
    trash: !selectMode,
    checked: selected.includes(t.id),
    disabled: !deletable(t),
    disabledHint: "Erledigte Aufgaben mit Nachweis können nicht gelöscht werden",
    onChange: () => {
      if (!selectMode) { setSelectMode(true); setSelected([t.id]); return; }
      toggleIds([t.id], !selected.includes(t.id));
    },
  });
  // Bibliothek: the same selection mode — delete icon per template, then checkboxes; every template can be deleted, all are shown at once
  const libSelected = rows.filter((t) => selected.includes(t.id));
  const libAllState = stateOf(libShown.map((t) => t.id));
  const libRowSelect = (t: TaskRowData) => ({
    trash: !selectMode,
    checked: selected.includes(t.id),
    onChange: () => {
      if (!selectMode) { setSelectMode(true); setSelected([t.id]); return; }
      toggleIds([t.id], !selected.includes(t.id));
    },
  });
  const selectDay = (dayId: string) => {
    if (!selectMode) return null;
    const full = dayId === "nodue" ? noDueTasks : listDays.find((d) => d.id === dayId)?.tasks ?? [];
    const ids = full.filter(deletable).map((t) => t.id);
    if (!ids.length) return null;
    const state = stateOf(ids);
    return {
      state,
      onChange: () => {
        if (state !== "all") {
          // a partly loaded day: load the rest of it first, then tick all of it
          const last = Math.max(...full.map((t) => listOrder.indexOf(t)));
          setShown((n) => Math.max(n, last + 1));
        }
        toggleIds(ids, state !== "all");
      },
    };
  };
  useEffect(() => {
    if (!selectMode) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector("[role=dialog]")) exitSelect(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selectMode]);
  // number of overdue tasks (with a due date) in the period — badge of the Handlungsbedarf tab
  const actionCount = allGroups.flatMap((g) => g.tasks).filter((t) => t.status === "overdue" && !t.noDue && taskInScope(scope, t) && searchMatch(t)).length;
  // with an applied search the status chips and the Status tab count only the tasks that match the search text
  // pill counts = the real list with every filter except the status pills (groups, period, Typ, Fälligkeit, search),
  // so "Alle" with all pills on equals the Status tab counter
  const found = allGroups.flatMap((g) => g.tasks).filter((t) =>
    taskInScope(scope, t) && searchMatch(t) &&
    (dueFilter === "all" || (dueFilter === "with" && !t.noDue) || (dueFilter === "without" && !!t.noDue)) &&
    (type === "all" || (type === "one-time" && !t.recurring) || (type === "recurring" && !!t.recurring)) &&
    (!tplFilter || t.title === tplFilter));
  const countOf = (key: StatKey, _fallback: number) => found.filter((t) => t.status === key).length;
  // Status tab counter: what the list shows with all filters (pills, Typ, Fälligkeit, search, groups, period), each task once
  const statusCount = active.size === 0 ? 0 : new Set(listOrder.map((t) => t.id)).size;
  const shownQuery = query.trim().length > 40 ? `${query.trim().slice(0, 40)}…` : query.trim();

  return (
    <div ref={pageRef} className="flex flex-col gap-[var(--sp-space-6x)] p-[var(--sp-space-6x)]">
      {/* above the fixed toolbar, so the date picker panel is never covered while scrolling */}
      <div className="relative z-30">
        <PageHeader
          title="Aufgaben"
          primaryAction={<Button variant="primary" icon="plus" label="Neue Aufgabe" onClick={() => openNewTask()} />}
          actions={
            <>
              <ScopeFilters groupsOnly />
              <DateRangePicker value={period} onChange={setPeriod} today={TODAY} maxDate={TODAY} allowAll dateOnly />
            </>
          }
        />
      </div>

      <div className="flex flex-col gap-[var(--sp-space-4x)]">
        <TabBar
          label="Aufgabenansichten"
          value={tab}
          onChange={setTab}
          tabs={[
            // Status (default) · Handlungsbedarf · Bibliothek · Entwürfe
            // Status = tasks the list shows with every current filter, each task once
            { id: "status", label: "Status", count: statusCount },
            // overdue tasks with a due date in the period — red badge
            { id: "action", label: "Handlungsbedarf", count: actionCount, countTone: "error" },
            { id: "library", label: "Bibliothek", count: libBase.length },
            // red tint while there are drafts, grey at 0
            { id: "drafts", label: "Entwürfe", count: drafts.length },
          ]}
        />
      </div>

      {/* fixed while scrolling: Status = filters · view switch · search; Bibliothek = search · Filter · view switch in one row; Entwürfe: none yet (own story) */}
      {(listTab || libLike) && (
      <div className="sticky top-0 z-20 -mx-[var(--sp-space-6x)] -mt-[var(--sp-space-4x)] px-[var(--sp-space-6x)] py-[var(--sp-space-3x)] flex flex-col gap-[var(--sp-space-4x)] bg-sp-surface-default shadow-[0_1px_0_var(--sp-border-line)]">
        {/* status filter (toggles, all on by default) · type · view — Status + Handlungsbedarf only */}
        {listTab && (
        <div className="flex flex-wrap items-center gap-x-[var(--sp-space-3x)] gap-y-[var(--sp-space-2x)]">
          {/* status pills belong to the Status tab only — Library and Drafts have none */}
          {tab === "status" && (
          <div className="flex flex-wrap items-center gap-[var(--sp-space-2x)]">
            <span className="sp-text-medium text-sp-text">Filter ({active.size}):</span>
            {/* "Alle" switches every status on */}
            <FilterPill
              tone="default"
              label="Alle"
              count={found.length}
              solid
              selected={active.size === statuses.length}
              onClick={() => setActive(new Set(statuses.map((s) => s.key)))}
            />
            {statuses.map((s) => (
              <FilterPill
                key={s.key}
                tone={s.tone}
                icon={s.icon}
                label={s.label}
                count={countOf(s.key, s.value)}
                selected={active.has(s.key)}
                onClick={() => toggle(s.key)}
              />
            ))}
          </div>
          )}
          {/* Typ + Fälligkeit only where the task list is (Status, Handlungsbedarf) — not in Bibliothek / Entwürfe */}
          {listTab && (<>
          <div className="flex items-center gap-[var(--sp-space-1x)]">
            <span className="sp-text-medium text-sp-text-label">Typ</span>
            <SegmentedControl label="Aufgabentyp" options={TYPES} value={type} onChange={setType} />
          </div>
          <div className="flex items-center gap-[var(--sp-space-1x)]">
            <span className="sp-text-medium text-sp-text-label">Fälligkeit</span>
            <SegmentedControl label="Fälligkeit" options={DUE_OPTIONS} value={dueFilter} onChange={setDueFilter} />
          </div>
          </>)}
          {/* view switch at the right end of the filter row (Status, Handlungsbedarf) */}
          <div className="ml-auto">
            <SegmentedControl label="Ansicht" iconOnly options={filterRowViews} value={shownView} onChange={setView} />
          </div>
        </div>
        )}

        {/* search (shrinks) */}
        <div className="flex flex-wrap items-start gap-x-[var(--sp-space-3x)] gap-y-[var(--sp-space-1x)]">
          {/* search field with its hint directly below it */}
          <div className="flex flex-col gap-[var(--sp-space-1x)] w-full min-w-[200px] max-w-[300px]">
          <SearchField
            value={draft}
            onChange={(v) => { setDraft(v); setTooShort(false); if (!v) setQuery(""); }}
            onEnter={applySearch}
            onClear={clearSearch}
            maxLength={40}
            clearLabel="Suche zurücksetzen"
            placeholder={tab === "drafts" ? "Entwürfe durchsuchen" : "Aufgaben durchsuchen"}
            className="w-full"
          />
          {tooShort && <span role="alert" className="sp-text-small text-sp-danger-on-surface">Bitte mindestens 3 Zeichen eingeben und Enter drücken.</span>}
          </div>
          {/* "In Status anzeigen" from the Bibliothek: the tasks of one template — chip like the Bibliothek filter chips, × shows all again */}
          {listTab && tplFilter && (
            <span className="self-center inline-flex items-center h-6 pl-[var(--sp-space-2x)] pr-[var(--sp-space-1x)] gap-[var(--sp-space-1x)] rounded-[var(--sp-radius-pill)] bg-sp-neutral-fill-light border border-solid border-sp-neutral-border-light sp-text-small-medium text-sp-text whitespace-nowrap">
              Vorlage: {tplFilter}
              <button type="button" aria-label="Vorlagenfilter entfernen" onClick={() => setTplFilter(null)} className="flex p-0 border-0 bg-transparent cursor-pointer rounded-[var(--sp-radius-pill)] outline-none focus-visible:shadow-[var(--sp-focus-brand)]">
                <Icon name="close" size={12} color="var(--sp-icon)" />
              </button>
            </span>
          )}
          {/* Bibliothek: Filter button right of the search, view switch at the right end */}
          {libLike && (<>
            {tab === "drafts"
              ? <LibraryFilter key="drafts" shifts={libTree.shifts} employees={libTree.employees} frequencies={DRAFT_FREQUENCIES} value={draftFilter} onApply={setDraftFilter} />
              : <LibraryFilter key="library" shifts={libTree.shifts} employees={libTree.employees} frequencies={FREQUENCIES} states={LIBRARY_STATES} value={libFilter} onApply={setLibFilter} />}
            {/* while selecting, the selection toolbar takes the place of the view switch (like Status) */}
            {selectMode && shownView === "list" ? (
              <div role="toolbar" aria-label="Auswahl" className="ml-auto flex flex-wrap items-center gap-[var(--sp-space-3x)]">
                <span className="inline-flex items-center pr-[var(--sp-space-2x)]">
                  <RowSelectBox checked={libAllState === "all"} partial={libAllState === "some"} onChange={() => toggleIds(libShown.map((t) => t.id), libAllState !== "all")} label="Alle geladenen auswählen" />
                  <span className="sp-text-medium text-sp-text whitespace-nowrap tabular-nums">Alle geladenen auswählen ({libShown.length})</span>
                </span>
                <span aria-hidden className="w-px h-6 bg-sp-border-line" />
                <span className="sp-text-medium text-sp-text whitespace-nowrap tabular-nums">{libSelected.length} ausgewählt</span>
                <Button variant="secondary" label="Abbrechen" onClick={exitSelect} />
                <Button variant="primary" danger icon="delete" label={`${libSelected.length} löschen`} disabled={!libSelected.length} onClick={() => (tab === "drafts" ? deleteDrafts(libSelected.map((t) => t.id), exitSelect) : deleteTasks(libSelected, exitSelect))} />
              </div>
            ) : (
              <div className="ml-auto">
                <SegmentedControl label="Ansicht" iconOnly options={tabViews} value={shownView} onChange={setView} />
              </div>
            )}
          </>)}
          {/* selection mode (bulk delete): select all loaded · count · Abbrechen · red delete — right end of the search row */}
          {selectMode && listTab && shownView === "list" && (
            <div role="toolbar" aria-label="Auswahl" className="ml-auto flex flex-wrap items-center gap-[var(--sp-space-3x)]">
              <span className="inline-flex items-center pr-[var(--sp-space-2x)]">
                <RowSelectBox checked={allState === "all"} partial={allState === "some"} onChange={() => toggleIds(loadedFree.map((t) => t.id), allState !== "all")} label="Alle geladenen auswählen" />
                <span className="sp-text-medium text-sp-text whitespace-nowrap tabular-nums">Alle geladenen auswählen ({loadedFree.length})</span>
              </span>
              <span aria-hidden className="w-px h-6 bg-sp-border-line" />
              <span className="sp-text-medium text-sp-text whitespace-nowrap tabular-nums">{selected.length} ausgewählt</span>
              <Button variant="secondary" label="Abbrechen" onClick={exitSelect} />
              <Button variant="primary" danger icon="delete" label={`${selected.length} löschen`} disabled={!selected.length} onClick={() => deleteTasks(selectedTasks, exitSelect)} />
            </div>
          )}
        </div>
        {/* Bibliothek: the applied filter as chips (× removes one) · "n von m Vorlagen" · Alle zurücksetzen — only while a filter is applied */}
        {tab === "drafts" && (
          <LibraryFilterChips
            shifts={libTree.shifts}
            employees={libTree.employees}
            frequencies={DRAFT_FREQUENCIES}
            value={draftFilter}
            onChange={setDraftFilter}
            shown={draftTasks.length}
            total={draftBase.length}
            noun="Entwürfen"
          />
        )}
        {tab === "library" && (
          <LibraryFilterChips
            shifts={libTree.shifts}
            employees={libTree.employees}
            frequencies={FREQUENCIES}
            states={LIBRARY_STATES}
            value={libFilter}
            onChange={setLibFilter}
            shown={libTasks.length}
            total={libBase.length}
          />
        )}
      </div>
      )}

      {tab === "status" && active.size === 0 ? (
        /* every filter switched off: ask to pick one, or reset them all */
        <div className="flex justify-center py-[var(--sp-space-6x)]">
          <EmptyTasks
            text="Wählen Sie einen der Filter aus."
            action={<Button variant="primary" label="Zurücksetzen" onClick={() => setActive(new Set(statuses.map((s) => s.key)))} />}
          />
        </div>
      ) : listTab && noResults ? (
        /* nothing matches the search / filters: say so and offer a reset of search + filters */
        <div className="flex justify-center py-[var(--sp-space-6x)]">
          <EmptyTasks
            title={isAction && !filtered ? "Kein Handlungsbedarf" : undefined}
            text={q ? `Keine Aufgaben für „${shownQuery}“ gefunden.` : isAction && !filtered ? "Es gibt keine überfälligen Aufgaben." : "Keine Aufgaben gefunden."}
            action={filtered || (!isAction && active.size < statuses.length) ? <Button variant="primary" label="Zurücksetzen" onClick={resetAll} /> : undefined}
          />
        </div>
      ) : listTab && shownView === "list" ? (
        <TaskListByDay
          overdue={null}
          noDue={!isAction && dueFilter !== "with" ? noDueShown : null}
          noDueTotal={noDueTasks.length}
          days={daysShown}
          today={TODAY}
          onOpen={(t) => openDetail(t, listOrder)}
          select={rowSelect}
          selectDay={selectDay}
          footer={more && (
            <div ref={loadRef} className="flex items-center justify-center gap-[var(--sp-space-2x)] p-[var(--sp-space-4x)] sp-text-standard text-sp-text-label">
              <Icon name="refresh" color="var(--sp-icon)" />Weitere Aufgaben werden geladen …
            </div>
          )}
        />
      ) : listTab && (shownView === "cards" || shownView === "calendar") ? (
        /* Karten / Kalender: only the switch is shown for now — the views come with their own user stories.
           Two empty states: on arrival (no filter active) · with active filters / search → "Zurücksetzen" resets them */
        <div className="flex justify-center py-[var(--sp-space-6x)]">
          <EmptyTasks
            title={shownView === "cards" ? "Kartenansicht" : "Kalenderansicht"}
            text={!filtersActive ? "Keine Aufgaben gefunden." : q ? `Keine Aufgaben für „${shownQuery}“ gefunden.` : "Keine Aufgaben für die gewählten Filter gefunden."}
            action={filtersActive ? <Button variant="primary" label="Zurücksetzen" onClick={resetAll} /> : undefined}
          />
        </div>
      ) : tab === "drafts" && shownView === "cards" && draftTasks.length ? (
        /* Drafts as cards — same grid as the task cards (max 4 per row, min 300px) */
        <div
          className="grid gap-[var(--sp-space-4x)]"
          style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, max(300px, calc((100% - 3 * var(--sp-space-4x)) / 4))), 1fr))" }}
        >
          {draftTasks.map((d) => (
            <article key={d.id} className="flex flex-col gap-[var(--sp-space-4x)] p-[var(--sp-space-4x)] bg-sp-surface-raised border border-solid border-sp-border-line rounded-[var(--sp-radius-3x)]">
              <div className="flex flex-col gap-[var(--sp-space-1x)] min-w-0">
                <span className="sp-text-medium text-sp-text truncate">{d.title}</span>
                <span className="sp-text-small text-sp-text-label truncate">{d.person || "—"}</span>
                <span className="sp-text-small text-sp-text-label truncate">{[d.schedule, `Erstellt ${d.createdAt}`].filter(Boolean).join(" · ")}</span>
              </div>
              <div className="flex items-center justify-between gap-[var(--sp-space-2x)] mt-auto">
                <Button variant="primary" icon="edit" label="Fortsetzen" onClick={() => openNewTask(d.id)} />
                <Button variant="tertiary" icon="delete" label="Löschen" onClick={() => deleteDrafts([d.id])} />
              </div>
            </article>
          ))}
        </div>
      ) : tab === "drafts" ? (
        /* Entwürfe — the Bibliothek / Status row layout: no caret, "Erstellt …" on the schedule line, missing info = "—"; a row click continues the draft */
        <LibraryList
          tasks={libShown}
          caret={false}
          noun="Entwurf"
          actions={["continue", "copy"]}
          meta={(t) => `Erstellt ${t.createdAt}`}
          onOpen={(t) => openNewTask(t.id)}
          onAction={(a, t) => {
            if (a === "copy") { const d = drafts.find((x) => x.id === t.id); if (d) openNewTask(undefined, { ...d.values, title: `${d.values.title} (Kopie)` }); }
            else openNewTask(t.id);
          }}
          select={libRowSelect}
          footer={more && (
            <div ref={loadRef} className="flex items-center justify-center gap-[var(--sp-space-2x)] p-[var(--sp-space-4x)] sp-text-standard text-sp-text-label">
              <Icon name="refresh" color="var(--sp-icon)" />Weitere Entwürfe werden geladen …
            </div>
          )}
          empty={
            <EmptyTasks
              title="Keine Entwürfe"
              text={q ? `Keine Entwürfe für „${shownQuery}“ gefunden.` : draftFiltered ? "Keine Entwürfe für die gewählten Filter gefunden." : "Gespeicherte Entwürfe erscheinen hier."}
              action={draftFiltered ? <Button variant="primary" label="Zurücksetzen" onClick={resetAll} /> : undefined}
            />
          }
        />
      ) : (
        /* Bibliothek — all task templates, with the three-dot menu on every row */
        <LibraryList
          tasks={libShown}
          onOpen={(t) => setOpenLib((o) => (o === t.id ? null : t.id))}
          openId={openLib}
          renderDetails={(t) => {
            const runs = libraryRuns(t);
            const n = (s: TaskRowData["status"]) => runs.filter((r) => r.status === s).length;
            const done = n("done"), missed = n("missed"), overdue = n("overdue");
            const onTime = runs.filter((r) => r.status === "done" && !(r as { late?: boolean }).late).length;
            const stats = runs.length
              ? [`${done} von ${runs.length} erledigt`, missed && `${missed} verpasst`, overdue && `${overdue} überfällig`, done && `${Math.round((onTime / done) * 100)} % pünktlich`].filter(Boolean).join(" · ")
              : undefined;
            return (
              <LibraryDetails
                task={t}
                runs={runs.map((r) => ({ id: r.id, label: runLabel(r), status: r.status }))}
                stats={stats}
                onOpenRun={(i) => openDetail(runs[i], runs)}
                onEdit={() => taskAction("edit", t)}
                onShowInStatus={() => {
                  setTplFilter(t.title); setActive(new Set(statuses.map((s) => s.key))); setType("all"); setDueFilter("all"); clearSearch(); setPeriod(null); setTab("status");
                }}
              />
            );
          }}
          select={libRowSelect}
          onAction={taskAction}
          onPause={setPaused}
          footer={more && (
            <div ref={loadRef} className="flex items-center justify-center gap-[var(--sp-space-2x)] p-[var(--sp-space-4x)] sp-text-standard text-sp-text-label">
              <Icon name="refresh" color="var(--sp-icon)" />Weitere Vorlagen werden geladen …
            </div>
          )}
          empty={
            <EmptyTasks
              title="Keine Vorlagen"
              text={q ? `Keine Vorlagen für „${shownQuery}“ gefunden.` : "Keine Vorlagen gefunden."}
              action={libFiltered ? <Button variant="primary" label="Zurücksetzen" onClick={resetAll} /> : undefined}
            />
          }
        />
      )}
<ScrollTopButton anchorRef={pageRef} />
    </div>
  );
}
