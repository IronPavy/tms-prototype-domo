# Aufgaben Management — Prototype

Vite + React 18 + TypeScript + Tailwind v4 + react-router 7. Font: Roboto (Google Fonts).

- Dev server: `npm run dev` → http://localhost:5174 (launch config `aufgaben-management`)
- Type check: `npm run typecheck`
- `@/` aliases `src/`

## Structure
- `src/prototype/` — prototype screens (`PrototypePage.tsx` = `/`), mock data in `data.ts`
- `src/styleguide/StyleguidePage.tsx` — `/styleguide`: all tokens (read live from CSS), icon browser, components + states
- `src/design-system/` — tokens, icons and components, exported via `index.ts`
- `src/Router.tsx` — routes
- `scripts/figma/` — generators for tokens and icons (see below)

## Design system: Sophi's Pet 3 (work by it)
- **Library:** "Sophis Pet 3" — https://www.figma.com/design/uoppu4TRLnHVEDl5ZlQs7B (viewer access; read with the Figma MCP —
  `get_metadata`, `get_screenshot`, read-only `use_figma` scripts). One page per component (Button, Badge, Card, Input,
  Radio & Segmented Control, Tab Group, Side Menu, Dropdown, Tooltip, …).
- **Icons:** "Sophis Icons (Copy)" — https://www.figma.com/design/PF9u5lmE0g1sVuTt1JtLKa (627 icons, 24px grid)
- **Screens:** "Foundation of the new TMS view" — `DsEpcoyPN2RAr5ABENsL4t`, page "Pavo". Still on SP2 in Figma:
  SP3 isn't a library that file can use yet (see `docs/sp3-migration.md`).
- SP2 ("Sophi's Pet - Q2-2024 (Copy)", sG9MLVjkS6KIEPHeYm0SOA) is retired — don't use it for new work.

Rule: before building anything, look for the matching SP3 component (its page in the SP3 file) and use its tokens + states.
Build a component only when a screen needs it.

### Tokens
- `sophis-pet.css` — GENERATED from `scripts/figma/sp3-tokens.json` (export of the SP3 Theme, Sizes, Density, text + effect styles):
  `node scripts/figma/gen-tokens.mjs scripts/figma/sp3-tokens.json src/design-system/sophis-pet.css`.
  Re-export the JSON with a read-only `use_figma` script on the SP3 file when the library changes.
- Naming `--sp-<figma path>`: `brand/fill/normal` → `--sp-brand-fill-normal`, `text styles/label` → `--sp-text-label`,
  `border (line)` → `--sp-border-line`, `Spacing & Size/3x` → `--sp-space-3x` (4px steps), `Border Radius/2x` → `--sp-radius-2x`.
  Variants: `brand · neutral · info · success · warning · danger · new · ai` × `fill|border` `dark|normal|light` + `on/dark|normal|light|surface`.
  Colours are Tailwind utilities (`bg-sp-surface-raised`, `text-sp-text-label`, `border-sp-border-line`).
  Text styles as classes: `.sp-text-standard|medium|bold|italic|body-standard|small|small-medium|…`, `.sp-title-h1|h2|h3`.
  Effects: `--sp-focus-brand|warning|danger|ai`, `--sp-shadow-m`. Light theme on `:root`, dark on `[data-theme="dark"]`.
- Hover / pressed = SP3 overlays: add class `sp-interactive` (layers `--sp-hover` 7% / `--sp-active` 11% over any fill).
- `tms.css` — ONLY values SP3 doesn't define (`--tms-*`): raw 2/5/6px paddings, header search bg, help / promo, layout widths.
- Never hard-code hex/px values in components — use `--sp-*`, or add a `--tms-*` token with a comment.

### Icons
- `assets/sophis-icons/*.svg` — the whole library, file name = Figma icon name. `atoms/iconNames.ts` (GENERATED) types them.
- `<Icon name size={12|16|24|48} color? />` — CSS mask, colour from any token. Never hand-draw icons.
- Re-generate when Figma changes: export each section node of the icon file as SVG (`download_assets`,
  format svg) + `get_metadata` of page `0:1`, then `node scripts/figma/split-icons.mjs <metadata.json> <sectionDir> <outDir>`
  and regenerate `iconNames.ts`.

### Components
(Node ids below are SP2 history; the SP3 component each one now follows is in `docs/sp3-migration.md` → Components.
 `utils/tones.ts` maps tones to SP3 variants: default→neutral, error→danger.)
- atoms: `Icon`, `ProductLogo`, `TmsLogo`,
  `Button` (library "Button" 37:48 — primary / secondary / tertiary, icon, dropdown, hover, pressed, focus, disabled)
- molecules: `HeaderButton` (library "Header Button" 318:146 / "Menu Button" 13607:16093 — normal, hover, pressed, active, disabled),
  `SidebarNavItem` (library "Sidebar Navigation Item" 49:52 — level 0/1, normal, hover, pressed, open, selected, disabled, promo tones),
  `PageHeader` (Title/H1 Page Title + actions slot)
- organisms: `HeaderNavbar`, `SidebarNavigation` (data-driven `NavSection[]`, expand/collapse),
  `CalendarWeek` (library "Calendar" Type=Week 3002:5848 + "Calendar / Day" states 388:145),
  `WeekPicker` (‹ field › — "Header Date Spinner" 864:2326 structure in "Input Dropdown Datepicker Textfield" style, opens CalendarWeek),
  `CalendarRange` (library "Calendar" Type=Range 884:2259 — 1st click = single day, 2nd click = range, hover preview),
  `DateRangePicker` (‹ field › + popover: preset Menu List — Today … This year — and CalendarRange; ‹ › step by day/week/month/length),
- molecules (cont.): `MultiSelectDropdown` (field = SP3 "Select" Multiselect: 32px, gap 1x, placeholder Standard/Italic, first pick Medium + Badge Pill Neutral "+N" + clear × · menu = SP3 "Dropdown Item Container" (Sophis Pet 3 copy `SpNzotvvAMobmJaJDxFYDT`, page Dropdown 3088:38749): 1px line border, radius 2x, no padding/shadow, "Toolbar Top" = SP3 Search (`searchable`, live, accents ignored, "Keine Gruppen gefunden"), full-width "Dropdown Item"s 32px · padding 2x · gap 2x with atom `CheckboxBase` (SP3 ".Checkbox Base": 16px box, radius 1x, checked = brand fill + white check, `partial` = Tristate bar 8×2, `disabled` = 35% — used by EVERY checkbox: `Checkbox`, `RowSelectBox`, `RecipientSelect`, `LibraryFilter`, Formulare "Pflichtfeld"; never the `checkbox…` icons, which sit on a 24px grid with padding) · selected overlay + Medium text-selected; rows in the overlay `ScrollArea`; height `--tms-dropdown-min-height` 160 … `--tms-dropdown-max-height` 320; no "All" row: nothing ticked = "Alle Gruppen" / "Alle Standorte" and the page shows everything) — used for the header Gruppen + Standort filters: `prototype/scope.tsx` (`ScopeProvider`, `ScopeFilters`, `useScope`), model in `prototype/data.ts`: `ORG_GROUPS` = 14 groups (teams; id = name, each with its locations — Küche / Service / Shop / Reinigung carry the mock tasks, the rest are made up for a long searchable list), `LOCATIONS`, `inScope(scope, location, groups)` / `taskInScope` / `taskGroups` / `groupOfPerson`; Standort offers the locations of the picked groups. The scope filters every Dashboard and Tasks data source and is shared between the two pages
- forms: atoms `TextField` (single/multi-line), `Switch`; molecules `FormField` (label/required/error), `Modal` (portal, focus trap, Esc), `RecipientSelect` (chips field + attached popover with SP3 tabs People / Teams / Shifts: people grouped by team, Teams with "N people" + "All teams" select-all, Shifts from the duty roster; footer "N selected · Done"; data `PEOPLE` / `SHIFTS` / `recipientsForScope` in `prototype/data.ts`), `Toast`; organism `NewTaskModal` (Figma "submarine task new" 83:1854, English labels: Recipient*, Title*, Description + attachments, Due date / Subtasks / Solution type inline panels, Switches, Summary, Cancel · Save as draft · Send, discard confirmation). `prototype/tasksStore.tsx` = created tasks + drafts + toast (Undo/View); created tasks appear in Tasks and the KPI counts, drafts in the Drafts tab (Continue / Delete). Both "New task" buttons open it.
- sizing: min / max width + height of the submarine components = `--tms-*` tokens in `tms.css`, table + Figma settings in `docs/submarine-sizing.md`; dropdown panels use `molecules/Popover.tsx` (portal, fixed, flips, never adds a scrollbar to a dialog) — SelectField, DateField, RecipientSelect, MultiSelectDropdown and the Solution type menu all use it.
- due date: organism `DueDateModal` ("Set date and time", opened from the New task dialog's Due date button, arrow = back; series No repetition (Quick planning: date + calendar) / Daily / Weekly (week rows, Add week) / Monthly / Yearly, Start + End "no end", time: one time · range · all day; Save disabled while invalid) with atoms `Checkbox`, `Radio`, molecules `SelectField`, `DateField`, `Modal` props `onBack`/`subtitle`, `CalendarRange single`; logic + labels in `utils/due.ts` (`DueSettings`, `dueLabel`, `scheduleLabel`, `dueErrors`). `NewTaskValues.due` holds it.
- molecules (cont.): `MenuListItem` (library "Menu List Item" 253:10863 — normal, hover, pressed, selected + check, disabled)
- `utils/datePresets.ts` — DATE_PRESETS, matchPreset, shiftRange
- atoms (cont.): `StatusChip` (library "Status Chip & Filter Pill" 13689:7110, Type=status chip), `Link` (library "Link" 383:157),
  `Tooltip` (library "Tooltip" 256:11369, Position=top · normal/error/warning · tail = exported Figma shape · align center/start/end)
- molecules (cont.): `Panel` (Card Tile contrast + H3 header), `AttentionRow` (tone tile · title · meta · secondary Button — no status chip; status = tile hover hint),
  `ScrollArea` (library "Scrollbar" 2303:4485 as overlay — native bar hidden; 8→20px on hover, thumb 50/65/80%, drag + track click)
- organisms (cont.): `AttentionList` (Divider-separated rows, empty state; optional `limit` adds a "+N more" Link), `DonutChart`, `BarChart`
  (stacked done / not done, dashed planned bars for upcoming buckets, today outline, left y-axis with nice ticks, library Tooltip on hover/focus) — charts are not in the library,
  built from tokens: segments = notification accents, empty = basics/slider-background
- atoms (cont.): `ProgressBar` (library "Progress Bar" 21744:2489 — 6px, slider-background track, primary fill, tone = accent),
  `StatusDot` (8px, tone accent / slider-background — not in the library)
- molecules (cont.): `ShiftTaskRow` (dot · time · title · person/done time, or "Late" in warning text),
  `SubmissionRow` (form tile info/error · title · person · time · Status Chip OK/Deviation)
- organisms (cont.): `ShiftGroup` (collapsible box: app-background header + ProgressBar + done/total; Divider rows), `SubmissionList`
- molecules (cont.): `DateTile` (day number Large Medium + weekday Extra Small, framed; `highlight` = next day),
  `UpcomingRow` (DateTile · title · optional ProgressBar "n of m done" · meta · recurrence + repeat icon)
- organisms (cont.): `UpcomingList` (grouped by day: tile once per day, Divider only between days),
  `TeamBreakdown` (legend = filter toggles with totals on top · per team name + "n of m done" · stacked bar · % done;
  `activeKey` fades other segments, Tooltip on segment hover)
- atoms (cont.): `FilterPill` (library Status Chip Type=filter pill as toggle — on = tone, off = default), `SearchField` (library "Search", 32px circular)
- molecules (cont.): `Breadcrumb` (library "Breadcrumb" Inline), `SegmentedControl` (library "Segmented Control" — selected primary/standard),
  `PageHeader` now takes `breadcrumb` + `description`
- organisms (cont.): `TabBar` (library "Tabs Item" Style=tertiary, count = Status Chip, arrow-key navigation)
- SP3 shell: `SidebarNavigation` = SP3 "Side Menu" (search, folders + indent guide), `HeaderNavbar` = SP3 "Header";
  `EmptyState` (molecule) = SP3 "Empty State" — use it for every empty list / placeholder.
- Task list: `Avatar` (SP3 Colored Avatar, initials) · `TaskRow` (SP3 Row + Table Cells: task · assignee · due · proof · status · comments,
  `TASK_GRID` columns; due column = `DueDateChip` in the status colour; high priority = `PriorityIndicator` "!" with danger Tooltip) · `TaskList` (day groups in SP3 Cards). `TASK_STATUS` = same labels/icons/tones as KPI cards.
- `TaskCard` / `TaskCardGrid` (organisms, max 4 cards per row) = the first Task Card (reference project) on SP3: header "Assigned to",
  H3 title + PriorityIndicator, DueDateChip (+ subtasks) + schedule icon with Tooltip (`IconHint`), footer creator + created-at (old MetaRow), solution-type icon top-right (none when the task has subtasks), more_vert menu;
  SP3 Card states (hover Shadow M, selected). Due date shown as "08.10.26, 06:30".
- `TaskCalendar` (organism) = week rows of 7 day columns (SP3 Cards; today = selected header + brand border; days outside the
  period faded; no overdue strip); `CalendarTaskItem` = time in status-coloured Badge Chip · Medium title · assignee (person / group icon).
- `DueDateChip` (molecule) = the "DateChip" of the first Task Card (reference project) rebuilt as SP3 Badge Chip + calendar icon.
- `utils/tones.ts` — ONE tone map (bg / fg / border / accent) for KPI cards, chips, rows and charts
  `StatCard` (library "Card Tile" 1821:3346, Contrast=Yes + Status Chip colour tones)
- templates: `AppShell` — header + sidebar + content slot (`children`); menu button toggles sidebar
- `utils/date.ts` — ISO week helpers (Monday first)

## Screens
- `src/prototype/PrototypePage.tsx` maps sidebar ids → pages (`PAGES`). Add new screens there.
- `DashboardPage.tsx` (Aufgaben Management › Übersicht): PageHeader + Standort/Gruppen filters + DateRangePicker + "Neue Aufgabe" + 5 StatCards
  (Alle Aufgaben=default (sum of statuses), Erledigt=success, Offen=info, Überfällig=error, Verpasst=warning (the "Waiting for approval" status is out of the MVP — to be added in about a month); frosty-blue stroke → tone stroke + shadow/small on hover). A KPI click opens Aufgaben with only that status selected (`pendingStatus` in `scope.tsx`). Mock numbers in `data.ts` (`statsForRange`).
  Below: Panel "Kritische Aufgaben" (critical tasks; all items in a ScrollArea that fills the row height, no "+N more"; AttentionList, `ATTENTION_ITEMS`, each linked to a KPI via `kpi`) + Panel "Completion"
  (DonutChart + BarChart, `completionSeries` per day/week/month). One `filter` state is shared by KPI cards, donut legend and list.
  Third row: Panel "Today" (`TODAY_SHIFTS` → ShiftGroups) + Panel "Latest form submissions" (`SUBMISSIONS` → SubmissionList),
  both 400px ScrollAreas, header Links "All of today" / "Reports".
  Fourth row: Panel "By team" (`teamsForRange(range)` — the KPI done/overdue split across teams, so it always
  adds up to the cards; lowest share first; segments = `TEAM_SEGMENTS` taken from the cards; joins the shared `filter`)
  + Panel "Coming up" (`UPCOMING` → UpcomingList; ScrollArea fills the row height at xl, max 360px stacked).

- `TasksPage.tsx` (Aufgaben Management › Aufgaben): H1 + Gruppen filter (`ScopeFilters groupsOnly`) + DateRangePicker + "Neue Aufgabe" (primary)
  · TabBar Status (default) · Handlungsbedarf · Bibliothek · Entwürfe (user story "Tabs + counters", Dec 3; Handlungsbedarf was hidden for that story and is back since Dec 8, tab id `action`, red count = overdue tasks).
    Counters (`TabBar` shows 0–999, then "999+"): Status = unique tasks the list shows with every filter (`statusCount`); Bibliothek = all plans
    (no active/paused/ended state yet — comes with the Bibliothek story); Entwürfe = drafts, always grey (Dec 10).
    Status pill counts are the real list counts (all filters except the pills), so "Alle" = the Status counter — the Dashboard KPI numbers are still synthetic and differ.
  · sticky toolbar on **Status**, **Bibliothek** and **Entwürfe** (Bibliothek + Entwürfe = one row: search · `LibraryFilter` · view switch)
    (stays on top while scrolling, floating `ScrollTopButton`): row 1 = "Filter (n):" + "Alle" pill + status FilterPills (same labels/icons/tones/numbers
  as the KPI cards, all on by default; Status tab only) · Typ (Alle / Einmalig / Wiederkehrend) · Fälligkeit (Alle / Mit / Ohne Fälligkeit) (both Status + Handlungsbedarf only, not Bibliothek / Entwürfe) · view switch (icon-only, right);
  row 2 = SearchField (applies on Enter, min. 3 characters — hint "Bitte mindestens 3 Zeichen …" below the field, max 40, ignores case/accents/umlauts) + selection toolbar.
  · List = `TaskListByDay`: pinned "Ohne Fälligkeit" section, then one Card per day, newest day first (TODAY badge); endless list, 15 tasks per page (`PAGE`)
  with a "Weitere Aufgaben werden geladen …" row. Groups come from `taskGroupsForRange(range)` in data.ts, filtered by pills, Typ, Fälligkeit and search.
  · Empty states (`EmptyTasks`): all pills off → "Wählen Sie einen der Filter aus." + Zurücksetzen; no match → "Keine Aufgaben (für „…“) gefunden." + Zurücksetzen.
  Pages get `go(id)` from `PAGES` in PrototypePage for in-app navigation.
- **View switch Liste / Karten / Kalender** (user story, Nov 26): `VIEWS` in TasksPage, choice remembered in `localStorage` (`aufgaben-view`).
  Status tab: all three selectable; Karten / Kalender currently show only an EmptyState placeholder ("Kartenansicht" / "Kalenderansicht") — the real views
  (`TaskCardGrid` / `TaskCalendar` exist in the design system) come with their own user stories. Other tabs: Karten / Kalender greyed out with tooltip "Demnächst verfügbar";
  Bibliothek / Entwürfe have no Kalender; Entwürfe in Karten = draft cards (max 4 per row).
- **Bulk delete** (Liste view, Status + Handlungsbedarf): every row has a delete icon; clicking it starts selection mode with that row ticked.
  Then checkboxes on rows and day headers (`RowSelectBox`, tri-state; a partly loaded day loads the rest first), toolbar right of the search:
  "Alle geladenen auswählen (n)" · "n ausgewählt" · Abbrechen · red "n löschen" (`deleteTasks` in tasksStore, with confirmation). Done tasks (with proof)
  can't be selected (tooltip). Esc or any filter change leaves selection mode.
- **Period + scope** (`scope.tsx`): one period shared by Übersicht and Aufgaben, default **"Alle Tage"** (`period = null`; data = last 30 days, both arrows disabled).
  `DateRangePicker` props `allowAll` (adds "Alle Tage" on top of the presets), `maxDate={TODAY}` (future days disabled with tooltip "Zukünftige Tage nicht wählbar",
  presets clamped to today), `dateOnly`; ‹ › step by the preset kind (day / week / month, `shiftRange`). Aufgaben shows **no Standort dropdown** (a Dashboard location
  doesn't apply there); its Gruppen dropdown works like on Übersicht (nothing ticked = "Alle Gruppen" = all tasks).

## Reference project
Earlier work lives in `C:\Users\Pavo\Desktop\New Task Managment`
(`src/design-system/` = Task Card; `src/SophisPetQ22024Copy/styles.css` = the library variable export used by
`scripts/figma/gen-tokens.mjs`). Only bring files over from there when explicitly asked.

## Task detail modal
`organisms/TaskDetailModal.tsx` (+ `molecules/DetailRow`, `HistoryTimeline`): clicking a task (Tasks List / Cards / Calendar, Dashboard attention / Today / Coming up rows) opens it centred. Chips: status · solution type (none with subtasks) · tags · priority; tabs Details / Discussion (n); Subtasks are tickable and add history entries; Discussion takes comments; "Edit task" opens `NewTaskModal mode="edit"` prefilled and Save updates the task (`edits` in `prototype/tasksStore.tsx`, applied with `withEdits`). Dashboard rows are mapped to tasks by `detailTask` / `taskFromAttention|Shift|Upcoming` in `data.ts`. State is prototype-only (lost on reload). "Library task" row is left out until the Library has content.

## Tab Handlungsbedarf
`TasksPage.tsx`: tab next to Status, only overdue tasks (with a due date) of the selected period, grouped by due day oldest to newest (`TaskListByDay` with `foldPast={false}`), red count badge. Status pills are hidden there; search, Typ and Fälligkeit work. In the Status tab overdue tasks sit on their own day (no pinned "Überfällig" section any more).

- Subtasks in the task detail: organism `SubtaskList` (header "Subtasks n of m" + `ProgressBar`, one raised card, 48px rows, resolve icon at the right end by `SubtaskItem.proof`: check → toggles done, photo/attachment → expands molecule `FileDropZone` (drag & drop or "Choose file"; photo accepts images only)). A file marks the subtask done and shows as a chip (name · size · ×); × reopens it. State lives in `tasksStore` (`subState` per task/subtask, files in memory, history entries); `data.ts` `SUBTASK_NAMES` carry a proof per step.

- Master view + task types: a task is solved by the employee as **check**, **attachment** (document) or **camera** (photo) (`TaskProof = "check" | "photo" | "attachment"`, `SOLUTION` in `TaskRow.tsx`), or — since Nov 23 — by filling in a **Formular** (see Formulare below; stored as `NewTaskValues.form`, not a `TaskProof`); tasks with subtasks are normal tasks (no solution icon). The old form submissions are gone. Mock data = German scenarios (Tankstelle + Shop Frankfurt, Restaurants München / Köln, Café & Bar Hamburg; `prototype/data.ts`, locations `frankfurt` · `muenchen` · `hamburg` · `koeln`, location of a row = location of its person). Dashboard "Zuletzt erledigt" (`CompletedTaskList`) replaces the form submissions.
- Files: `TaskRowData.files` / `SubtaskItem.file` (`TaskFile`), mock files in `public/mock/` (PDFs + illustrated photos; generated), assignment in `prototype/mockFiles.ts`. Task detail shows "Fotos" / "Anhänge" (`TaskFiles`, rows in the SP3 "Upload File Row" style) and opens them in `FilePreview` (image / PDF iframe, ←/→, Herunterladen, Esc closes only the viewer). `FileDropZone` follows the SP3 component **"Upload with Drag & Drop"** (2px dashed border/line, radius 2x, padding 8x, "… hier ablegen" · "oder" · tertiary button).

- Subtasks can have several files: `SubtaskItem.files` (`TaskFile[]`), rows are numbered (1, 2 … — green when done) and every file is a small chip under the subtask text (click = `FilePreview` on that file, ←/→ through all files of the subtask); a done photo/attachment row has a "+" to add more; `FileDropZone` takes `multiple` (max 10) and `onFiles`. The first file completes the subtask; the master cannot remove files.
- Task detail has two tabs: **Details** (rows, Beschreibung card, Fotos/Anhänge or numbered Unteraufgaben, equal 64px subtask rows, no add button) and **Verlauf** (history timeline, count badge).

- **Bibliothek** (tab): every task template ever created (`prototype/library.ts`, 31 entries, 4 of them paused; `TaskRowData.library`, `frequency`, `receiver`). Endless list like Status: 15 templates, then the next 15 while scrolling ("Weitere Vorlagen werden geladen …"; select-all = "Alle geladenen auswählen (n)"). Rows = `LibraryRow` / `LibraryList`, same layout as the Status rows (`LIBRARY_GRID` = TASK_GRID columns): title + priority / ↻ schedule + tags · receiver (name on top — person name, shift = ShiftPill + shift name only, group = "Gruppe X"; below in small label: group · location, a group only its location; no shift hours) · **Fällig** = next due date of the template as a neutral `DueDateChip` (`nextDue()` in `library.ts` reads the schedule: daily = today, weekly = next weekday, monthly = next n-th / last day, yearly = next date; one-time = `once` date) · solution icon / subtask count "0/n" (like Status) · **Aktiv switch** (SP3 Switch "Aktiv" / "Pausiert", recurring templates only — one-time templates leave the slot empty; switches at once, toast "Vorlage „…“ pausiert/aktiviert." + Rückgängig, `setPaused` in tasksStore, `TaskRowData.paused`; a paused row fades its data cells and Fällig shows "Pausiert"; not in the template detail yet) · divider · three-dot menu (copy · edit, `TaskRowMenu`) · delete icon (at the far right; starts the same selection mode as on Status: checkboxes, "Alle auswählen (n)" · "n ausgewählt" · Abbrechen · red "n löschen" in place of the view switch, confirmation "Vorlage(n) löschen?" + undo). Status rows keep an empty slot where the menu sits so both lists share the same columns. **A row click expands the template** (no modal): SP3 has no expandable table row, so it is the Table DataGrid Row (Selected fill) + SP3 "Details Item" (caret at the start: down = closed, up = open; content indented 6x; Planar = `--sp-card-filled`). One row is open at a time (`openId` / `renderDetails` on `LibraryList`). Content = organism `LibraryDetails`: subtasks (numbered, proof icon) or "Erledigt per" + Beschreibung | Details (Zuständig, Standort, Wiederholung, Nächste Fälligkeit, Priorität, Erstellt, Kategorien — no Approval in the MVP) | Letzte Ausführungen = molecule `RunHistory` (one 12px square per run in the status colour, ALL runs, wrapping; SP3 Tooltip date · status; click = TaskDetailModal of that run, Vorherige / Nächste walk the runs) + stats ("n von m erledigt · x verpasst · y % pünktlich") + "Aufgabe bearbeiten" (edit dialog) + Link "In Status anzeigen" (Status tab, chip "Vorlage: … ×" right of the search = Status tasks with that title, all pills, Alle Tage; pill counts follow it). Runs are mock, built from the schedule: `libraryRuns()` / `runLabel()` in `library.ts` (paused templates stop 70 days ago, one-time templates in the future have none). No "Form records" button. The template itself no longer opens in the detail modal (a square opens a run, the menu edits the template). Toolbar: search (same rules as Status, AND with the filter) · Filter button `LibraryFilter` ("Filter (n)" + filled funnel when applied, n = ticked shifts/employees + frequencies + states) · view switch. Panel "Filtern nach" (520–540px): tabs Schicht · Mitarbeiter · Häufigkeit · Status (Aktiv / Pausiert — one-time templates drop out when a state is ticked; still to be confirmed with the devs) as a full-width SegmentedControl (`fullWidth`) with a count badge each (`SegmentOption.count`); search field (live, accents ignored; shows only matching branches, all open, match highlighted); Standort → Gruppe → Schicht/Mitarbeiter as ONE indented list in one 320px scroll area (all locations, dividers between them, no cards, no counts on rows; shift rows = ShiftPill · name · hours), tri-state checkboxes at every level; opens with the branches holding ticked items open, else the first Standort + first Gruppe; frequencies Täglich / Wöchentlich / Monatlich / Jährlich; Zurücksetzen (all tabs) · Abbrechen / Esc · Anwenden (disabled until something changed). Within a tab OR, between tabs AND (`matchesLibraryFilter`). While a filter is applied, a row under the toolbar (`LibraryFilterChips`): "n von m Vorlagen" | one chip per ticked shift / person (a ticked Standort / Gruppe lists exactly its shifts / people, nothing from other Standorte; a name that exists more than once gets " · Gruppe", then " · Standort"; frequencies too; after 8 chips "+n weitere" / "Weniger anzeigen"), × removes that choice at once, SP3 Link "Alle zurücksetzen". No drawer / side panel for filtering. Shifts now carry `group` (`SHIFTS` in `data.ts`).

## Entwürfe (Dec 10)
Drafts = tasks started in the New task dialog and saved; **only the title is required**. Model + rows in `prototype/drafts.ts` (`Draft` with `createdAt`, `dueSet`, `tags`; `draftRow()` → TaskRowData; `DRAFT_FREQUENCIES` incl. Einmalig), 15 seed drafts in `tasksStore.tsx` (every case: one-time / daily / weekly / monthly / yearly / no date · person / shift / several people "+n" / nobody · check / photo / file / form / subtasks · priority · description + attachment).
Rows = `LibraryList` / `LibraryRow` like Bibliothek and Status, with `caret={false}`, `meta` ("↻ Täglich · 22:00 · Erstellt 09.12.26, 11:05" in one line under the title, shortens with "…"), no Aktiv switch; missing receiver / date = grey "—"; form solution = `form` icon (`TaskRowData.form`). Row click = continue in the New task dialog; ⋯ menu Fortsetzen only (`TaskAction "continue"`; Kopieren removed Dec 10, not needed); delete icon → the same selection mode, `deleteDrafts` asks "Entwurf löschen?" + undo toast.
Toolbar: search "Entwürfe durchsuchen" (same rules) · `LibraryFilter` with Schicht · Mitarbeiter · Häufigkeit (no Status tab) · view switch Liste / Karten; chips row "n von 15 Entwürfen". Tab count is always grey.

## Status "Verpasst" (missed) — PO rules, Dec 21
`TaskStatus = "done" | "missed" | "open" | "overdue"` (`TaskRow.tsx`; `TASK_STATUS.missed` = "Verpasst", icon `close_circle`, tone warning; `StatKey` includes `missed`).
- **When:** the next instance of a recurring task is generated on its day at the task's start time (= its time; server time Europe/Berlin; not 00:00, not in advance).
  At that moment the previous unresolved instance (open or overdue) becomes missed; until then it stays overdue and can still be completed (→ done late).
  `missedAt` = that start time ("19.12.26, 10:00"); logic in `occurrence()` in `data.ts` and `libraryRuns()` in `library.ts`.
  Paused template: missed at the next *planned* start (`plannedNext`), even though no instance is created. Last instance of an ended series: overdue forever.
  One-time tasks are never missed. "Waiting for approval" never becomes missed (rejection case still open).
- **Final:** missed can't go back to done and can't be set by hand. Partly done work stays visible, read-only (`SubtaskList locked`: progress, green icons, files).
  Missed tasks can be deleted (bulk delete); done tasks can't.
- **History:** "Nicht erledigt · Überfällig seit …" then "Verpasst – automatisch geschlossen (System) · <missedAt> · Start der nächsten Wiederholung"; key facts show "Verpasst – automatisch geschlossen am …".
- **Done late** (`TaskRowData.doneLate`): overdue, then completed before the next instance → row shows "Verspätet erledigt" (clock, warning) under the due chip, tooltip
  "Verspätet erledigt am …"; detail: SP3 Badge Chip "Verspätet" after "Erledigt am …", history "Nicht rechtzeitig erledigt" + "… · verspätet"; Bibliothek run tooltip "(verspätet)". Counts as Erledigt.
- **UI:** pill in the Status tab only (no own tab); rows get a 4px orange bar on the left like the red overdue bar; not in Handlungsbedarf or its red count; own KPI card on Übersicht.
- **Completion rate = done ÷ (done + missed + overdue)** — open never counts: Übersicht donut centre ("x of y due done"), By team (`DUE_KEYS` done · missed · overdue),
  Bibliothek stats ("n von m erledigt (x %) · y verpasst · z % pünktlich").
- **Deleting a template** (Bibliothek) also removes its open + overdue tasks (`deletedTemplates` in `tasksStore`, matched by title); done + missed tasks stay for reports. Undo restores both.

## Task detail (redesign, Nov 9–23)
`TaskDetailModal` on the SP3 Modal: fixed 672px wide, max 800px high (keeps its height when switching tabs). Header = status icon in the status colour + H3 title
+ priority, below "Status · ↻ schedule". Details tab: key-facts strip — Fällig as a Badge Chip in the status colour | **Zuständig** = name, below it
location · group, below that "Erledigt am …" (nothing while open; no "Noch nicht erledigt") · rows Kategorie, Erstellt · Beschreibung · then subtasks as separate
cards or one "Erledigt per" solution card. Footer toolbar: Schließen left, "3 von 24" + Vorherige / Nächste right (walks the tasks in the order the current view shows).
Tasks for several people are split into one task per person; lists show names only (no initials circles), group/location under the receiver.

## Formulare (`FormsList.tsx`, `FormsPage.tsx`, `formsData.ts`)
Sidebar "Formulare" (`tasks/forms` in `PAGES`). Not in SP3 Figma yet — built from SP3 components/tokens.
- **List** (`FormsList`): Breadcrumb Aufgaben Management › Formulare, description, "Neues Formular"; tabs Alle · Veröffentlicht · Entwurf (counts follow the search);
  search like Aufgaben (Enter, min. 3 characters, × clears); table Formular · Felder · Regeln · In Aufgaben · Status (Veröffentlicht / Entwurf chip) · Geändert · actions;
  "Als Aufgabe zuweisen" opens New task with that form as solution type (title + description taken over). Mock forms = `FORMS` in `formsData.ts`.
- **Builder** (`FormsPage`, "one list"): every field is one row — drag · Nr. · title · type (Textbereich / Nummer / Kontrollkästchen) · unit · required · actions.
  Rules sit under their field: "Wenn … dann diese Unteraufgaben erstellen" (Nummer: größer als / kleiner als / außerhalb von – bis; Kontrollkästchen: angehakt /
  nicht angehakt; Textbereich: no rules); a new type starts without rules. Only the open field shows its rules, closed fields a one-line summary. Every change is
  saved as a draft ("Gespeichert hh:mm"); Publish needs a name, every field title, rule values and subtask titles.
- **Bearbeiten / Vorschau** switch: Vorschau = the form in a phone frame (390 × 844), rules fire on the answers, answers aren't saved. The screen inside the frame is a
  **placeholder** until the mobile designers' screens arrive.
- `NewTaskModal`: Solution type menu has a "Formular" section listing the published forms (only without subtasks); chip shows "Formular: <name>" with the `form` icon.

## Not built yet
- **Berichte** — sidebar item exists, no page in `PAGES` (empty content area).
- Karten / Kalender views on Aufgaben (placeholders, see View switch), "Waiting for approval" status, Formulare mobile preview screens.
