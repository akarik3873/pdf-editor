# PDF Editor — Implementation Plan

## Overview
A web-based PDF editor/viewer with a React (JavaScript) frontend and a Node.js/Express (JavaScript) backend, using Supabase for storage, auth, and annotation persistence.

The UI mimics the mobile PDF annotation app shown in image 1 (dark top/bottom chrome, annotation toolbar with 7 tools), and adapts image 2's horizontal stack behavior so PDFs scroll horizontally across the viewport (smooth free scrolling).

---

## Tech Stack

### Frontend (`/client`)
- **React** (JavaScript, via Vite)
- **react-pdf** — PDF rendering (wraps PDF.js)
- **@supabase/supabase-js** — direct Supabase access for auth + storage signed URLs
- **React Router** — routing between library / viewer
- **CSS Modules** (plain CSS, no Tailwind) to match the polished dark UI

### Backend (`/server`)
- **Node.js + Express** (JavaScript)
- **@supabase/supabase-js** — server-side Supabase client (service role)
- **multer** — handle PDF uploads before streaming to Supabase Storage
- **cors**, **dotenv**, **morgan**

### Backend-as-a-service
- **Supabase** — keys left blank in `.env` for the user to fill in
  - **Storage**: `pdfs` bucket for uploaded PDF files
  - **Database tables**: `documents`, `annotations`
  - **Auth**: email/password sign-in

---

## Repo Structure

```
pdf-editor/
├── plan.md
├── package.json              # root workspaces
├── .gitignore
├── .env.example
├── client/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── supabaseClient.js
│       ├── api.js                     # wraps express endpoints
│       ├── components/
│       │   ├── TopBar.jsx             # back arrow, "Annotate" dropdown, kebab menu
│       │   ├── AnnotationToolbar.jsx  # 7-tool toolbar (image 1)
│       │   ├── BottomNav.jsx          # 5 icons (grid, search, AI NEW, book, news)
│       │   ├── PdfViewer.jsx          # react-pdf renderer
│       │   ├── HorizontalPdfScroller.jsx  # horizontal free-scroll page container
│       │   ├── PageIndicator.jsx      # "4 of 21" badge
│       │   └── Library.jsx            # list/upload PDFs
│       ├── tools/
│       │   ├── useAnnotationTool.js   # current tool state + handlers
│       │   └── toolTypes.js           # select|highlight|underline|strike|text|pen|eraser
│       └── styles/
│           ├── global.css
│           ├── TopBar.css
│           ├── AnnotationToolbar.css
│           ├── BottomNav.css
│           └── PdfViewer.css
├── server/
│   ├── package.json
│   ├── index.js
│   ├── supabase.js                    # server-side client
│   └── routes/
│       ├── documents.js               # list/upload/download PDFs
│       └── annotations.js             # CRUD annotations
```

---

## UI Design (matching image 1 + image 2)

### Top chrome (dark / near-black)
- **Left**: `<` back arrow
- **Center**: "Annotate" pill with up/down chevrons (mode switcher)
- **Right**: horizontal kebab (⋯) menu

### Annotation toolbar (just below top chrome)
Seven buttons left-to-right, each ~40x40, separated by vertical divider before undo:
1. **Selection** — dashed rectangle outline
2. **Highlight** — yellow-filled "A" (active by default, yellow pill)
3. **Underline** — "A" with red underline
4. **Strikethrough** — "A" with red strikethrough
5. **Text box** — blue "T" in a rounded blue square
6. **Pen / Ink** — red fountain-pen icon
7. **Eraser** — yellow eraser icon
   Plus a disabled undo arrow on the far right.

### Main viewport — horizontal PDF scroller
- Unlike image 1's vertical layout, pages render horizontally side-by-side.
- Free/smooth horizontal scroll (user's choice) — trackpad/touch swipe moves across pages.
- Each page rendered at fit-height with horizontal margins (like image 2's stacked card look, but laid out along the X axis).
- Page indicator ("4 of 21") pinned bottom-right.
- Dark page gutter between pages; white PDF pages.

### Bottom nav (dark bar, image 1)
5 icons evenly spaced: grid ▦, magnifier 🔍, **AI (center, prominent "NEW" badge with gradient)**, open-book 📖, newspaper 🗞. Center button highlighted as primary.

### Library route (separate screen, matches overall theme)
- List of uploaded PDFs with thumbnail + title
- "Upload PDF" button (multipart → `/api/documents`)
- Click a doc → `/viewer/:id`

---

## Data Model (Supabase)

### `documents` table
| column | type | notes |
|---|---|---|
| id | uuid pk | default gen_random_uuid() |
| user_id | uuid | fk → auth.users |
| title | text | |
| storage_path | text | e.g. `{user_id}/{id}.pdf` |
| page_count | int | optional, filled by client after load |
| created_at | timestamptz | default now() |

### `annotations` table
| column | type | notes |
|---|---|---|
| id | uuid pk | |
| document_id | uuid | fk → documents |
| user_id | uuid | fk → auth.users |
| page | int | 1-indexed |
| tool | text | highlight/underline/strike/text/pen |
| color | text | |
| data | jsonb | rect / path / text payload |
| created_at | timestamptz | |

### Storage
- Bucket: `pdfs` (private; access via signed URLs issued by backend)

---

## Backend API (Express)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | health check |
| GET | `/api/documents` | list current user's docs |
| POST | `/api/documents` | upload PDF (multer) → Supabase Storage → insert row |
| GET | `/api/documents/:id` | get metadata + signed URL |
| DELETE | `/api/documents/:id` | remove file + row |
| GET | `/api/documents/:id/annotations` | list annotations |
| POST | `/api/documents/:id/annotations` | create annotation |
| PATCH | `/api/annotations/:id` | update annotation |
| DELETE | `/api/annotations/:id` | delete annotation |

Auth: client forwards its Supabase JWT in `Authorization: Bearer ...`; server verifies with Supabase and extracts `user_id`.

---

## Environment (`.env.example`)

```
# Server
PORT=5000

# Supabase — fill in later
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Client (Vite-prefixed)
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_API_BASE_URL=http://localhost:5000
```

---

## Implementation Steps

1. **Scaffold repo** — root `package.json` with `client` + `server` workspaces; `.gitignore`; `.env.example`.
2. **Server** — Express app, Supabase client, routes for documents + annotations, multer upload, JWT middleware.
3. **Client scaffold** — Vite + React (JS), install `react-pdf`, `@supabase/supabase-js`, `react-router-dom`.
4. **Global styles** — dark theme variables, font stack.
5. **TopBar + AnnotationToolbar + BottomNav** — pixel-close to image 1.
6. **PdfViewer + HorizontalPdfScroller** — render pages horizontally with free scroll, page indicator.
7. **Tool state** — `useAnnotationTool` hook; wire toolbar buttons to active-tool state (rendering of actual annotation shapes is stubbed initially — highlight overlay works end-to-end first).
8. **Library route** — upload + list docs from Express.
9. **Auth** — Supabase email/password sign-in screen gating the app.
10. **Annotation persistence** — save highlights to `annotations` table; reload on open.
11. **Polish** — loading states, empty states, error toasts.

---

## Scope Notes / Out of Scope (v1)
- PDF export with baked-in annotations (could use `pdf-lib` later).
- Real-time multi-user collab.
- Mobile-specific gestures beyond basic touch swipe.
- The "AI NEW" bottom-nav button is visual-only in v1 (no AI backend yet).
