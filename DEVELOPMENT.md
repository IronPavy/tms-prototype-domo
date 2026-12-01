# Development handoff — Aufgaben Management prototype

Local copy of https://github.com/IronPavy/tms-prototype-domo (`main`, last push 2026-11-26).
All feature branches (`dashboard`, `tasks`, `forms`, `reports`) are fully merged into `main` — nothing is missing.

> Read this first, then `CLAUDE.md` (the detailed component/screen spec — Claude Code loads it automatically) and `docs/`.

## 1. Run it

Requirements: Node.js 20+ (this machine: Node 26, npm 11).

```powershell
npm install
npm run dev          # http://localhost:5174  (also launch config "aufgaben-management" in .claude/launch.json)
npm run typecheck    # tsc --noEmit
npm run build        # typecheck + vite build → dist/
```

Routes: `/` = prototype (Dashboard / Aufgaben / Formulare via sidebar), `/styleguide` = tokens, icons, components.
Deploy: Vercel (`vercel.json`, SPA rewrite to `index.html`).

Status on 2026-12-01: install ✓, typecheck ✓, build ✓, dev server ✓, no console errors on Übersicht / Aufgaben / Formulare.

## 2. What is still needed on this machine

- **Git is not installed** and this folder is **not a git repo** (it was downloaded as a ZIP). To keep committing/pushing:
  ```powershell
  winget install --id Git.Git -e
  ```
  then, in this folder (keeps your files, links them to GitHub history):
  ```powershell
  git init -b main
  git remote add origin https://github.com/IronPavy/tms-prototype-domo.git
  git fetch origin
  git reset --mixed origin/main
  ```
  `git status` should then show no changes except this `DEVELOPMENT.md`.
- **Figma MCP** (for reading Sophi's Pet 3 / icons / screens) needs to be authorized in Claude Code (`/mcp` in a `claude` terminal session). Files are listed in `CLAUDE.md` → Design system.
- **Reference project** `C:\Users\Pavo\Desktop\New Task Managment` mentioned in `CLAUDE.md` does **not** exist on this machine. Only needed if you want to bring over old Task Card files or re-run the SP2 token export.
- Python is not installed — not needed for this project.

## 3. Stack & layout (short)

Vite 6 · React 18 · TypeScript 5.6 · Tailwind v4 · react-router 7 · Roboto. `@/` = `src/`.

```
src/
  main.tsx, Router.tsx          entry + routes
  prototype/                    screens + mock data (no backend, state lost on reload)
    PrototypePage.tsx           sidebar id → page map (PAGES) — add new screens here
    DashboardPage.tsx           "Übersicht"
    TasksPage.tsx               "Aufgaben" (Status / Handlungsbedarf / Bibliothek / Entwürfe tabs)
    FormsPage.tsx, FormsList.tsx, formsData.ts   "Formulare" (list, builder, preview)
    data.ts, library.ts, mockFiles.ts           mock data
    scope.tsx                   header Group/Location scope filter
    tasksStore.tsx              in-memory created tasks, drafts, edits, subtask state, toasts
  design-system/                Sophi's Pet 3 tokens, icons, atoms/molecules/organisms/templates
    sophis-pet.css              GENERATED tokens (scripts/figma/gen-tokens.mjs)
    tms.css                     project-only --tms-* tokens
  styleguide/StyleguidePage.tsx
scripts/figma/                  token + icon generators
docs/                           SP3 migration notes, submarine sizing, mockups
public/mock/                    mock PDFs + illustrated photos
```

Rules (from `CLAUDE.md`): use the matching SP3 component + tokens first; never hard-code hex/px (use `--sp-*` or add a commented `--tms-*`); icons only via `<Icon name>` from the Sophis icon set.

## 4. What has been done (from 46 commits, 2026-10-21 → 2026-11-26)

**Foundation (Oct 21)** — prototype on Sophi's Pet 3: app shell (SP3 header + side menu), styleguide, generated tokens + 627 icons.

**Übersicht / Dashboard** — KPI StatCards (Alle, Erledigt, Offen, Überfällig, **Verpasst**), Kritische Aufgaben, Completion donut + bar chart, Today shifts, Zuletzt erledigt, By team, Coming up; shared filter state; header scope filters (groups/locations).

**Aufgaben / Tasks**
- Tabs Status · Handlungsbedarf (overdue only, grouped by due day) · Bibliothek · Entwürfe.
- Status filter pills, Typ (Alle / Einmalig / Wiederkehrend), Fälligkeit filter, search (hint below field), sticky toolbar + scroll-to-top.
- View switch **Liste / Karten / Kalender** (Nov 26) — the switch is done; Karten and Kalender still show a placeholder until their own user stories.
- Date picker: "Alle Tage" default, future days disabled, week/month arrow steps (Nov 23).
- Groups: no location dropdown on Aufgaben; all groups preselected, at least one stays selected.
- Task list: newest day first, 3 tags + "+N" pill, extra employees/shifts as "+N" with tooltip, selection mode + **bulk delete**.
- New task status **"Verpasst" (Missed)** for recurring tasks (Nov 26).

**New task / edit** — NewTaskModal (recipient picker Mitarbeiter/Schicht tree, due date + recurrence modal, subtasks, solution type check / photo / attachment / **Formular**), drafts, toast with Undo/View, edit mode.

**Task detail** — redesigned modal: Details / Verlauf tabs, Zuständig shows location + group, numbered subtasks with solution-type icons, multiple files per subtask, file chips, FilePreview (image/PDF), multi-person tasks split.

**Bibliothek** — 16 task templates, LibraryFilter (Schicht / Mitarbeiter / Häufigkeit trees), row menu copy/edit/delete with confirmation.

**Formulare** (Nov 16–23) — list screen (tabs Alle / Veröffentlicht / Entwurf, search, breadcrumb), form builder (one list with rules and subtasks), Bearbeiten / Vorschau switch with phone-frame preview (placeholder until mobile designs arrive), "Als Aufgabe zuweisen" → New task with Formular solution type.

## 5. Open points / where to continue

- **Berichte (Reports)** — sidebar item exists but no page is mapped in `PAGES` (blank content). A `reports` branch exists on GitHub but contains nothing beyond `main`.
- **"Waiting for approval" status** — explicitly out of MVP, planned "in about a month" (per `CLAUDE.md`).
- **Formulare mobile preview** — placeholder screen until the mobile designs arrive.
- **Library tab in task detail** — "Library task" row left out until the Library has content.
- **Figma screens** still on SP2 — SP3 isn't a published library for the Foundation file yet (`docs/sp3-migration.md` → Open points); header search field and scrollbar have no SP3 mapping.
- **Karten / Kalender views** on Aufgaben — the switch exists, the views are placeholders (`TaskCardGrid` / `TaskCalendar` components already exist).
- `CLAUDE.md` was brought up to date on 2026-12-01 (Verpasst, view switch, bulk delete, period/scope, task detail redesign, Formulare). Keep updating it with each feature.
- Bundle is a single 1.26 MB JS chunk (Vite warns) — fine for a prototype; code-split only if load time matters.
- All state is in memory (no backend/persistence) by design.

## 6. Typical workflow for a new feature

1. Find the matching SP3 component in Figma (Sophis Pet 3 file) and its tokens/states.
2. Build/extend it in `src/design-system/…`, export via `src/design-system/index.ts`, show it on `/styleguide`.
3. Wire it into the screen in `src/prototype/…`; mock data in `data.ts`; new pages go into `PAGES` in `PrototypePage.tsx`.
4. `npm run typecheck`, check in the browser, update `CLAUDE.md` with the new component/screen, commit + push.
