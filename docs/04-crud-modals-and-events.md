# 04 — Full CRUD Operations, Modals, Validation & Event Delegation (`L352–L707`)

Lines `352–707` of [`public/app.js`](../public/app.js) bring the dashboard to life: opening and closing modals, validating form inputs, performing **Create**, **Read One**, **Update**, and **Delete** requests, and wiring all user events cleanly.

---

## 1. Reusing One Modal for Create & Edit (`L353–L395`)

Instead of writing two separate HTML forms for creating and editing a student, the GUI uses **one modal** (`#student-modal`) controlled by `state.editingId`:

| Function | `state.editingId` | Modal Title | Submit Button | Form Fields |
| :--- | :--- | :--- | :--- | :--- |
| `openCreateModal()` (`L369–L378`) | `null` | `"Add Student"` | `"Create Student"` | Cleared with `els.studentForm.reset()` |
| `openEditModal(student)` (`L380–L395`) | `student._id` | `"Edit Student"` | `"Save Changes"` | Pre-filled with `student.name`, `email`, `age`, `course` |

Both functions:
1. Call `closeAllModals()` (`L353–L357`) first so two modals can never overlap.
2. Call `clearFormError()` (`L364–L367`) so old validation errors don't linger.
3. Call `els.fieldName.focus()` so the user can start typing immediately.

---

## 2. CREATE & UPDATE (`handleFormSubmit()`, `L397–L466`)

### Preventing Page Reload (`L398`)
```js
event.preventDefault();
```
By default, submitting an HTML `<form>` reloads the entire browser page. `event.preventDefault()` stops that so JavaScript can send the request with `fetch()` instead.

### Client-Side Validation vs. Server-Side Validation (`L401–L426`)
`handleFormSubmit()` checks inputs **before** hitting the network:
1. **Name required (`L406–L410`):** `if (!name)` → displays error and focuses `#field-name`.
2. **Valid email (`L412–L416`):** checks `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`.
3. **Optional age (`L418–L426`):** if non-empty, converts to `Number(ageRaw)` and checks `Number.isFinite(parsedAge) && parsedAge >= 1 && parsedAge <= 120` (matching [`models/Student.js`](../models/Student.js)).

**Why validate on the server too?**  
Client-side checks give instant feedback without waiting for a network round-trip, **but** anyone can still send requests with Postman or `curl`. And some rules — like `409 Email already exists` — can only be checked by MongoDB! When the backend returns `400` or `409`, `catch (err)` (`L460–L461`) calls `showFormError(err.message)` and keeps the modal open so the user can fix their input.

### Crucial Difference: Create Payload vs. Edit Payload (`L428–L437`)
```js
const isEditing = Boolean(state.editingId);
const payload = { name, email };

if (isEditing) {
  payload.age = ageRaw === "" ? null : parsedAge;
  payload.course = course;
} else {
  if (ageRaw !== "") payload.age = parsedAge;
  if (course !== "") payload.course = course;
}
```
Why treat empty optional fields differently?
- **On Create (`POST /api/students`):** If the user leaves `age` or `course` blank, we omit those keys so Mongoose doesn't validate `age: null` unnecessarily.
- **On Edit (`PUT /api/students/:id`):** Suppose a student previously had `age: 21` and `course: "Math"`, and the user clears those inputs to remove them. If we omitted `age` and `course`, `findByIdAndUpdate` would keep the old values! Sending `age: null` and `course: ""` explicitly clears them in MongoDB.

### Double-Submit Protection & Refreshing (`L439–L465`)
- Disables **Save** and **Cancel** (`L439–L440`) before `await apiRequest(...)`, and re-enables them inside `finally` (`L463–L464`). That prevents users from accidentally creating duplicate records by double-clicking.
- On **Create**, resets `state.page = 1` (`L454`) because the backend sorts by `createdAt: -1` (newest first) — so the newly created student appears at the top of page 1!
- Closes the modal, calls `await loadStudents()`, and displays a green success toast.

---

## 3. READ ONE (`openViewModal()`, `L468–L542`)

```js
const student = await apiRequest(
  `${API_BASE}/${encodeURIComponent(cleanId)}`
);
```

- **Why fetch again instead of only reading `state.students`?**
  1. `openViewModal(id)` is shared by **both** the table's **View** button *and* the toolbar's **Find by ID** input (`#lookup-form`, `L614–L617`), where the student might not even be on the current page.
  2. Fetching `GET /api/students/:id` guarantees you see the freshest document from MongoDB (including `updatedAt`).
- **`encodeURIComponent(cleanId)`:** Prevents characters like `/` or `?` pasted into the ID input from breaking the URL path (if someone pastes bad text, Express `validateId` cleanly responds `400 Invalid ID format` and `showToast(err.message, "error")` notifies the user).
- **Clipboard Copy (`L526–L536`):** Wires the dynamically rendered `#btn-copy-id` button to `navigator.clipboard.writeText(student._id)`.
- **Quick Transitions (`L674–L683`):** Saves `state.viewingStudent = student` (`L480`) so clicking **Edit** or **Delete** inside the View modal seamlessly switches to the Edit or Delete modal for that same student.

---

## 4. DELETE (`openDeleteModal()` & `confirmDelete()`, `L544–L580`)

### Custom Confirmation Modal vs. `window.confirm()`
`openDeleteModal(student)` (`L544–L552`) displays the student's **name** and **email** inside a styled dialog (escaped with `escapeHtml()`) and focuses the Delete button.

### Handling the Last-Item-on-Page Edge Case (`L566–L568`)
```js
if (state.students.length === 1 && state.page > 1) {
  state.page -= 1;
}
```
Imagine you are viewing **Page 2** and there is only **1** student left on that page. If you delete that student and reload Page 2, you would land on an empty Page 2 even though Page 1 still has 10 students! Decrementing `state.page -= 1` before calling `loadStudents()` smoothly returns the user to Page 1.

---

## 5. Event Listeners & Event Delegation (`L582–L707`)

### What is Event Delegation? (`L640–L664`)
Inside `renderTable()`, there can be 10, 25, or 50 rows — each with **View**, **Edit**, and **Delete** buttons (up to 150 buttons!) that get replaced every time the page reloads.

Instead of attaching 150 separate `addEventListener("click", ...)` callbacks every time the table renders, we attach **one listener** to the parent `<tbody>` (`L650–L664`):

```js
els.studentsTbody.addEventListener("click", (event) => {
  const btn = event.target.closest("button[data-action]");
  if (!btn) return;

  const { action, id } = btn.dataset;
  const student = state.students.find((item) => item._id === id);

  if (action === "view") {
    openViewModal(id);
  } else if (action === "edit" && student) {
    openEditModal(student);
  } else if (action === "delete" && student) {
    openDeleteModal(student);
  }
});
```

- **How it works:** When you click a button, the click event *bubbles* up to `<tbody>`. `event.target.closest("button[data-action]")` finds the clicked button (or returns `null` if you clicked an empty cell). Then `btn.dataset` reads `data-action` and `data-id`.
- The exact same pattern is used for the numbered page buttons on `els.paginationPages` (`L640–L648`).

### Modal UX Polish (`L690–L703`)
- **Click outside to close (`L691–L697`):** Clicking the dark overlay (`event.target === modal`, not the inner `.modal-dialog`) calls `closeAllModals()`.
- **Keyboard support (`L699–L703`):** Pressing `Escape` closes any open modal.

### Startup (`L706`)
```js
// Initial load
loadStudents();
```
The very last line inside the IIFE triggers the initial `GET /api/students` request as soon as the script runs.

---

## Summary of All 5 CRUD Routes Used by `app.js`

| CRUD Operation | UI Trigger | Function in `app.js` | HTTP Request |
| :--- | :--- | :--- | :--- |
| **Create** | `+ Add Student` → Submit | `handleFormSubmit()` | `POST /api/students` |
| **Read All** | Page load, Filter, Pagination, Refresh | `loadStudents()` | `GET /api/students?page=&limit=&course=` |
| **Read One** | Row `View` button or `Find by ID` form | `openViewModal(id)` | `GET /api/students/:id` |
| **Update** | Row `Edit` (or View → `Edit`) → Submit | `handleFormSubmit()` | `PUT /api/students/:id` |
| **Delete** | Row `Delete` (or View → `Delete`) → Confirm | `confirmDelete()` | `DELETE /api/students/:id` |

---

## Try It Yourself

1. Open the **Add Student** modal, submit with an empty name, and see the client-side error. Next, enter an email that already exists in your database — watch the server's `409 Email already exists` message appear inside `#form-error`.
2. Click **View** on any student, click **Copy** next to their ID, paste it into the **Find by ID** box, and press Enter.
3. Try pasting an invalid ID like `123` into **Find by ID** — watch the error toast display `"Invalid ID format"` from `routes/students.js`.

---

[← Previous: 03 — Rendering & Pagination](./03-rendering-and-pagination.md) | [Guide Index](./README.md) | [Main Project README →](../README.md)
