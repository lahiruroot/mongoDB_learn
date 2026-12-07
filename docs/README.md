# Frontend Learning Guide — Understanding `public/app.js`

Welcome! This guide breaks down every part of [`public/app.js`](../public/app.js) (707 lines of vanilla JavaScript — zero frameworks or libraries) so a beginner can understand **how a real browser GUI talks to an Express + MongoDB REST API** and implements full **CRUD** (**C**reate, **R**ead, **U**pdate, **D**elete).

---

## How the App Works (Big Picture)

Every user action in the browser follows one predictable loop:

```text
+---------------+      1. Click / Submit      +-------------------+
|  index.html   | --------------------------> |  Event Listeners  |
|  (User UI)    |                             |   (app.js)        |
+---------------+                             +-------------------+
        ^                                               |
        | 6. Update DOM                                 | 2. Call fetch()
        |    (renderTable, updateStats,                 v
        |     modals, toasts)                 +-------------------+
+---------------+                             |   apiRequest()    |
|     state     | <-- 5. Save data/page ----- |  /api/students    |
|  (in memory)  |                             +-------------------+
+---------------+                                       |
                                                        | 3. HTTP JSON
                                                        v
+---------------+      4. Mongoose Query      +-------------------+
|    MongoDB    | <-------------------------> | Express Backend   |
| (Student DB)  |                             | routes/students.js|
+---------------+                             +-------------------+
```

Instead of reloading the page on every action, `app.js`:
1. Captures user events (`submit`, `click`, `change`, `keydown`).
2. Sends JSON requests asynchronously using `fetch()`.
3. Keeps the current page, filter, and list of students inside a single `state` object.
4. Updates only the parts of the HTML DOM that changed.

---

## Code Map (`public/app.js`)

| Line Range | Section | What It Does | Guide |
| :--- | :--- | :--- | :--- |
| `L1–L80` | **Wrapper, Config, State & DOM Cache** | Wraps code in an IIFE with `"use strict"`, picks `API_BASE`, defines `state`, and caches 50 DOM elements in `els`. | [01 — Architecture, State & DOM Caching](./01-architecture-and-state.md) |
| `L82–L207` | **Helpers, Security & API Wrapper** | Escapes HTML (`escapeHtml`), builds avatars/dates, controls the status pill & toasts, and wraps `fetch()` in `apiRequest()`. | [02 — Helpers, Security (XSS), Toasts & API Wrapper](./02-helpers-security-and-api.md) |
| `L209–L350` | **Rendering, Pagination & Data Loading** | Updates summary cards (`updateStats`), renders rows or empty states (`renderTable`), draws page buttons (`renderPagination`), and loads lists (`loadStudents`). | [03 — Rendering, UI States, Pagination & Data Loading](./03-rendering-and-pagination.md) |
| `L352–L580` | **Modals & CRUD Handlers** | Opens Create/Edit/View/Delete modals, validates inputs, sends `POST`/`PUT`/`GET :id`/`DELETE`, and copies IDs. | [04 — Full CRUD Operations, Modals, Validation & Event Delegation](./04-crud-modals-and-events.md) |
| `L582–L707` | **Event Listeners & Startup** | Attaches form/button handlers, uses event delegation on the table & pagination, handles `Escape`/backdrop close, and runs `loadStudents()`. | [04 — Full CRUD Operations, Modals, Validation & Event Delegation](./04-crud-modals-and-events.md) |

---

## Learning Path (Read in Order)

1. **[01 — Architecture, State & DOM Caching](./01-architecture-and-state.md)** (`L1–L80`)  
   Learn why the file starts with `(() => { "use strict"; ... })()`, how `API_BASE` works both on Express and `file://`, and how `state` + `els` organize the app.
2. **[02 — Helpers, Security (XSS), Toasts & API Wrapper](./02-helpers-security-and-api.md)** (`L82–L207`)  
   Learn how `escapeHtml` prevents XSS attacks, how `Intl.DateTimeFormat` formats dates, how toast notifications are created in JS, and why `fetch()` needs `if (!response.ok)` inside `apiRequest()`.
3. **[03 — Rendering, UI States, Pagination & Data Loading](./03-rendering-and-pagination.md)** (`L209–L350`)  
   Learn how loading/error/empty/table states work together, how `URLSearchParams` safely builds query strings, and how the 5-button pagination window is calculated.
4. **[04 — Full CRUD Operations, Modals, Validation & Event Delegation](./04-crud-modals-and-events.md)** (`L352–L707`)  
   Walk through Create (`POST`), Read One (`GET /:id`), Update (`PUT`), Delete (`DELETE`), client-side vs server-side validation, and event delegation.

---

## Deployment

- **[Docker Deployment Guide](./docker-deployment.md)** — Step-by-step guide to running the app and MongoDB locally with Docker Desktop (`docker compose up --build -d`) or connecting the container to MongoDB Atlas.

---

[← Back to Main Project README](../README.md)
