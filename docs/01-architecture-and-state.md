# 01 — Architecture, State & DOM Caching (`L1–L80`)

In this first lesson, you will learn how [`public/app.js`](../public/app.js) sets up a safe workspace, decides which API URL to call, stores application data in one place, and caches HTML elements so the rest of the file stays clean and fast.

---

## 1. IIFE & `"use strict"` (`L1–L2`, `L707`)

```js
(() => {
  "use strict";
  // ... entire app lives inside here ...
})();
```

### What is an IIFE?
**IIFE** stands for **Immediately Invoked Function Expression** — a function that is defined and run right away:
- `(() => { ... })` defines an anonymous arrow function.
- Adding `()` at the end (`L707`) calls it immediately as soon as the browser loads `app.js`.

### Why use it?
In plain `<script src="./app.js">` files (without ES modules), any top-level `const`, `let`, or `function` goes into the browser's global `window` scope. Wrapping everything inside an IIFE keeps variables like `state`, `els`, and `API_BASE` **private** so they cannot collide with browser extensions or other scripts.

### Why `"use strict";` (`L2`)?
Strict mode tells JavaScript to throw helpful errors for common beginner mistakes instead of silently failing — for example, accidentally assigning to an undeclared variable (`x = 5` without `let`/`const`).

---

## 2. Dynamic `API_BASE` (`L4–L7`)

```js
const API_BASE =
  window.location.protocol === "file:"
    ? "http://localhost:3000/api/students"
    : "/api/students";
```

### How it works
`window.location.protocol` tells you how the HTML page was opened:
- **Served by Express** (normal usage via `http://localhost:3000`): `protocol` is `"http:"`. `API_BASE` becomes the relative path `"/api/students"`.
  - **Why relative paths are great:** If you change `PORT` in `.env` (for example to `5000`), `"/api/students"` automatically talks to `http://localhost:5000/api/students` with zero code changes!
- **Opened directly from disk** (double-clicking `public/index.html`): `protocol` is `"file:"`. Since there is no web server on `file://`, it falls back to `"http://localhost:3000/api/students"`.

---

## 3. Centralized `state` Object (`L9–L18`)

```js
const state = {
  page: 1,
  limit: 10,
  total: 0,
  course: "",
  students: [],
  editingId: null,
  viewingStudent: null,
  deletingStudent: null,
};
```

### Mental Model: "Single Source of Truth"
Instead of storing the current page number inside a hidden HTML element or scattering global variables everywhere, all changing app data lives in **one object (`state`)**. Whenever data changes, we update `state` and re-render the UI from it.

| Property | Type | Initial Value | Purpose |
| :--- | :--- | :--- | :--- |
| `page` | `number` | `1` | Current pagination page sent as `?page=...` to `GET /api/students`. |
| `limit` | `number` | `10` | How many rows to show per page (`5`, `10`, `25`, or `50`). |
| `total` | `number` | `0` | Total matching student documents reported by MongoDB (`result.total`). |
| `course` | `string` | `""` | Active exact-match course filter (`""` means show all courses). |
| `students` | `Array<Object>` | `[]` | The array of student objects currently displayed in the table. |
| `editingId` | `string \| null` | `null` | `null` when creating a new student; holds the `_id` string when editing an existing one. |
| `viewingStudent` | `Object \| null` | `null` | Stores the student currently shown in the **View Details** modal (so its Edit/Delete buttons know who to act on). |
| `deletingStudent` | `Object \| null` | `null` | Stores the student awaiting confirmation in the **Delete** modal. |

---

## 4. DOM Caching in `els` (`L21–L80`)

```js
const els = {
  apiStatus: document.getElementById("api-status"),
  btnAddStudent: document.getElementById("btn-add-student"),
  // ... 50 cached elements total ...
  toastContainer: document.getElementById("toast-container"),
};
```

### Why cache DOM elements once?
1. **No repeated DOM lookups:** Calling `document.getElementById(...)` inside every function is noisy. Looking them up once at startup inside `els` keeps functions short and readable.
2. **Instant typo detection:** All IDs are listed in one place (`L21–L80`), making it easy to verify every JS reference matches an `id="..."` in [`public/index.html`](../public/index.html).
3. **Clear grouping by UI area:**
   - **Header (`L22–L23`)**: `apiStatus`, `btnAddStudent`
   - **Stats Cards (`L25–L28`)**: `statTotal`, `statShowing`, `statPage`, `statFilter`
   - **Toolbar (`L30–L36`)**: `filterForm`, `filterCourse`, `btnClearFilter`, `lookupForm`, `lookupId`, `limitSelect`, `btnRefresh`
   - **Data Card & Table (`L38–L46`)**: `errorBanner`, `errorMessage`, `btnRetry`, `loadingState`, `emptyState`, `emptyMessage`, `btnEmptyAction`, `tableWrapper`, `studentsTbody`
   - **Pagination (`L48–L52`)**: `paginationBar`, `paginationInfo`, `btnPrev`, `paginationPages`, `btnNext`
   - **Create / Edit Modal (`L54–L64`)**: `studentModal`, `studentModalTitle`, `btnCloseStudentModal`, `studentForm`, `formError`, `fieldName`, `fieldEmail`, `fieldAge`, `fieldCourse`, `btnCancelStudent`, `btnSaveStudent`
   - **View Details Modal (`L66–L71`)**: `viewModal`, `btnCloseViewModal`, `viewModalBody`, `btnViewEdit`, `btnViewDelete`, `btnViewClose`
   - **Delete Modal (`L73–L77`)**: `deleteModal`, `btnCloseDeleteModal`, `deleteModalText`, `btnCancelDelete`, `btnConfirmDelete`
   - **Toasts (`L79`)**: `toastContainer`

> **Note:** Look at `btn-copy-id` later on `L526` — that button is created dynamically each time the View modal opens, so it is **not** in `els` at startup; it is queried right after `viewModalBody.innerHTML` is rendered.

---

## Try It Yourself

1. Open your browser DevTools Console while viewing `http://localhost:3000` and type `state` — you will get `ReferenceError: state is not defined`. Why? Because the IIFE keeps `state` private!
2. Change `limit: 10` on `L11` (temporarily) or change the Rows dropdown in the UI to `5` and watch `state.limit` determine how many rows the backend returns.

---

[← Guide Index](./README.md) | [Next: 02 — Helpers, Security (XSS), Toasts & API Wrapper →](./02-helpers-security-and-api.md)
