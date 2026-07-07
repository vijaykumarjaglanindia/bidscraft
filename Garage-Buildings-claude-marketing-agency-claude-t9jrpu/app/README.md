# Marketing Autopilot — Dashboard

A React + Vite + TypeScript single-page app: the operator "flight deck" for the
Claude Marketing Agency engine. It replaces the old vanilla-HTML dashboard and
talks to the same Express API in `../saas`.

From here you can:

- **Connect** with an admin token (validated against `GET /roles`, stored in
  `localStorage` so a refresh keeps you connected; **Disconnect** clears it).
- **Manage clients** — list, create (name, website, context JSON, configured),
  select, pause/resume, and edit context.
- **Run a role** on demand (can take minutes) and open the resulting report.
- **Upload ad-platform CSV datasets** (multipart) for the data-driven roles.
- **Read reports** rendered from Markdown to safe React elements (with a Raw
  view and token-usage summary).
- **Approve / reject / execute** queued actions (human-in-the-loop), with
  colour-coded status pills.
- **Manage schedules** — add, toggle, and edit cron expressions.

## Security note

All server- and model-generated content is rendered as JSX text nodes / React
elements. The app never uses `dangerouslySetInnerHTML`, which closes the
stored-XSS vector present in the old `innerHTML`-based dashboard.

## Requirements

- Node 18+ (developed on Node 22).
- The **saas API must be running** (default `http://localhost:3000`) and must
  allow CORS from the dev/preview origin (default `http://localhost:5173`). If
  you see "Network error" on Connect, that's almost always a CORS or
  wrong-`VITE_API_BASE` issue, or the API being down.

## Environment

Configuration is read from Vite env vars (see `.env.example`):

| Variable        | Default                     | Purpose                       |
| --------------- | --------------------------- | ----------------------------- |
| `VITE_API_BASE` | `http://localhost:3000/api` | Base URL of the saas Express API. |

Copy `.env.example` to `.env` (or `.env.local`) and adjust as needed:

```sh
cp .env.example .env
```

The admin token is **not** an env var — you enter it on the Connect screen and
it is kept in `localStorage`.

## Develop

```sh
npm install
npm run dev      # Vite dev server on http://localhost:5173
```

## Build & preview

```sh
npm run build    # runs `tsc && vite build` → dist/
npm run preview  # serve the production build locally
```

## Project layout

```
src/
  api.ts                 Typed API client (auth header, JSON parse, error throw)
  types.ts               Shared API types
  App.tsx                Shell: token gate, layout, top bar
  lib/
    format.ts            Date / JSON / usage formatting helpers
    markdown.tsx         Safe Markdown → React element renderer
    useTheme.ts          Light / dark / system theme (data-theme on <html>)
  components/
    Connect.tsx          Connect screen (token validation)
    Sidebar.tsx          Client list + New client form
    ClientPanel.tsx      Per-client orchestrator
    RunRoles.tsx         Run-a-role buttons
    UploadDataset.tsx    Multipart CSV upload
    ReportsSection.tsx   Reports table + viewer
    ReportView.tsx       Single report (Markdown / Raw)
    ActionsSection.tsx   Action queue (approve / reject / execute)
    SchedulesSection.tsx Schedules (add / toggle / edit cron)
    EditClient.tsx       Client settings editor
    ui.tsx               Small shared UI primitives
  styles/global.css      Design system (CSS custom properties, light + dark)
```
