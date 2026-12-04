# 03 — Rendering, UI States, Pagination & Data Loading (`L209–L350`)

Lines `209–350` of [`public/app.js`](../public/app.js) handle the **Read All** flow (`GET /api/students`): updating the 4 summary cards, showing loading/error/empty states cleanly, drawing the table rows, and calculating pagination buttons.

---

## 1. Updating the Summary Cards (`updateStats()`, `L210–L216`)

```js
function updateStats() {
  const totalPages = Math.max(1, Math.ceil(state.total / state.limit));
  els.statTotal.textContent = String(state.total);
  els.statShowing.textContent = String(state.students.length);
  els.statPage.textContent = `${state.page} / ${totalPages}`;
  els.statFilter.textContent = state.course ? state.course : "All courses";
}
```

- `Math.ceil(state.total / state.limit)` rounds up so `21` students with `limit = 10` gives `3` pages (`10 + 10 + 1`).
- `Math.max(1, ...)` ensures that when `state.total === 0`, the card still displays `"1 / 1"` instead of `"1 / 0"`.

---

## 2. Table & Smart Empty States (`renderTable()`, `L218–L290`)

### Two Distinct Empty States (`L219–L233`)
When `state.students.length === 0`, we hide the table and pagination bar and show `#empty-state`, adapting the message and button to the reason:
1. **Filter returned zero matches (`state.course` is non-empty):**
   - Message: `No students match the course "<course>".`
   - Action button: `"Clear Filter"` (clicking resets the filter instead of opening the Add modal).
2. **Database collection is empty (`state.course` is `""`):**
   - Message: `"Get started by adding your first student record."`
   - Action button: `"+ Add Student"`.

### Building Table Rows with `.map(...).join("")` (`L239–L288`)
When there *are* students:
1. Every field (`_id`, `name`, `email`, `course`, `age`, `createdAt`) is passed through `escapeHtml(...)`.
2. Optional fields (`course`, `age`) render a muted dash (`—`) if missing. Notice `L250`:
   ```js
   student.age !== undefined && student.age !== null && student.age !== ""
   ```
   Using explicit checks instead of `if (student.age)` avoids treating `0` as falsy.
3. Each row's action buttons carry **`data-action`** and **`data-id`** attributes (`L272–L280`):
   ```html
   <button type="button" class="btn btn-sm btn-ghost" data-action="view" data-id="${id}">View</button>
   <button type="button" class="btn btn-sm btn-secondary" data-action="edit" data-id="${id}">Edit</button>
   <button type="button" class="btn btn-sm btn-danger" data-action="delete" data-id="${id}">Delete</button>
   ```
   We'll see in [Guide 04](./04-crud-modals-and-events.md) how **event delegation** reads `btn.dataset.action` and `btn.dataset.id`.
4. `.join("")` turns the array of row strings into one HTML string, inserted in a single `els.studentsTbody.innerHTML = rowsHtml;` update (`L288`).

---

## 3. Pagination Math & Sliding Window (`renderPagination()`, `L292–L316`)

```js
const totalPages = Math.max(1, Math.ceil(state.total / state.limit));
const start = (state.page - 1) * state.limit + 1;
const end = Math.min(state.total, start + state.students.length - 1);

els.paginationInfo.textContent = `Showing ${start}–${end} of ${state.total}`;
els.btnPrev.disabled = state.page <= 1;
els.btnNext.disabled = state.page >= totalPages;
```

### Example with real numbers
Suppose `total = 25`, `limit = 10`, and `state.page = 2` (so `students.length = 10`):
- `totalPages = Math.ceil(25 / 10) = 3`
- `start = (2 - 1) * 10 + 1 = 11`
- `end = Math.min(25, 11 + 10 - 1) = 20`
- Result: `"Showing 11–20 of 25"`, both **Previous** and **Next** enabled.

On **page 3** (`students.length = 5`):
- `start = 21`, `end = Math.min(25, 21 + 5 - 1) = 25`
- Result: `"Showing 21–25 of 25"`, **Next** is `disabled = true`.

### 5-Button Sliding Window (`L301–L315`)
If a database has 50 pages, drawing 50 page buttons would break the layout. Instead, we show at most `maxButtons = 5` numbered buttons centered around `state.page`:
```js
const maxButtons = 5;
let firstPage = Math.max(1, state.page - Math.floor(maxButtons / 2));
let lastPage = Math.min(totalPages, firstPage + maxButtons - 1);
if (lastPage - firstPage + 1 < maxButtons) {
  firstPage = Math.max(1, lastPage - maxButtons + 1);
}
```
- If `totalPages = 10` and `state.page = 6`: `firstPage = 4`, `lastPage = 8` → buttons `4  5  [6]  7  8`.
- If `state.page = 10`: `lastPage` hits `10`, and the `if` adjustment shifts `firstPage` back to `6` → buttons `6  7  8  9  [10]`.

---

## 4. Loading Data & UI States (`loadStudents()`, `L319–L350`)

```js
async function loadStudents() {
  els.errorBanner.hidden = true;
  els.loadingState.hidden = false;
  els.tableWrapper.hidden = true;
  els.emptyState.hidden = true;
  els.paginationBar.hidden = true;

  try {
    const params = new URLSearchParams({
      page: String(state.page),
      limit: String(state.limit),
    });
    if (state.course) {
      params.set("course", state.course);
    }

    const result = await apiRequest(`${API_BASE}?${params.toString()}`);
    state.total = Number(result.total) || 0;
    state.page = Number(result.page) || 1;
    state.limit = Number(result.limit) || state.limit;
    state.students = Array.isArray(result.data) ? result.data : [];

    updateStats();
    renderTable();
  } catch (err) {
    els.errorMessage.textContent = err.message;
    els.errorBanner.hidden = false;
    updateStats();
  } finally {
    els.loadingState.hidden = true;
  }
}
```

### Three Important Patterns Here

1. **Mutually exclusive UI states (`L320–L324`):**  
   Before fetching, we reset the card so only `#loading-state` is visible — you never accidentally see old error banners alongside a loading spinner.
2. **Safe query strings with `URLSearchParams` (`L327–L333`):**  
   If you filter by `"Computer Science"`, manual string concatenation like `"?course=" + state.course` leaves a raw space in the URL. `URLSearchParams` automatically encodes it as `page=1&limit=10&course=Computer+Science`, which Express decodes back to `"Computer Science"` in `req.query.course`.
3. **Why `finally` (`L347–L349`)?**  
   Whether `apiRequest()` succeeds (`try`) or fails (`catch`), `els.loadingState.hidden = true` **must** run so the spinner never stays stuck on screen forever.

---

## Try It Yourself

1. Set the **Rows** dropdown to `5`, then inspect the **Network** tab in Browser DevTools — you will see requests like `/api/students?page=1&limit=5`.
2. Enter `"Computer Science"` in the course filter box and submit — watch `?course=Computer+Science` appear in the request URL and notice the **Active Filter** stat card update.

---

[← Previous: 02 — Helpers, Security & API](./02-helpers-security-and-api.md) | [Guide Index](./README.md) | [Next: 04 — Full CRUD, Modals & Events →](./04-crud-modals-and-events.md)
