# 02 — Helpers, Security (XSS), Toasts & API Wrapper (`L82–L207`)

Lines `82–207` of [`public/app.js`](../public/app.js) contain reusable helper functions used across the whole GUI: escaping untrusted text, building initials and avatar colors, formatting dates, showing status/toast notifications, and talking to the REST API safely with `fetch()`.

---

## 1. XSS Security with `escapeHtml()` (`L83–L90`)

```js
function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
```

### Why is this critical?
Later, `renderTable()` and `openViewModal()` build HTML strings using `innerHTML`. Whenever you insert user-supplied data (like a student's `name` or `course`) into `innerHTML`, you must escape it first to prevent **Cross-Site Scripting (XSS)**.

**Concrete attack example:**
Suppose someone creates a student whose `course` is:
```html
<img src=x onerror=alert(1)>
```
- **Without `escapeHtml()`:** The browser parses `<img ...>` as real HTML and executes `alert(1)` (or steals data!).
- **With `escapeHtml()`:** `<` becomes `&lt;` and `>` becomes `&gt;`, so the browser safely displays the literal text `<img src=x onerror=alert(1)>` without running any script.

### Line-by-line details
- **`value ?? ""`** (*nullish coalescing*): If `value` is `null` or `undefined`, turn it into `""` instead of the text `"null"` or `"undefined"`. (Numbers like `0` or `21` are kept as-is and converted via `String(...)`).
- **Why 5 replacements (`&`, `<`, `>`, `"`, `'`)?**
  - `&` goes **first** so we don't double-escape the `&` inside `&lt;`.
  - `<` and `>` neutralize HTML tags.
  - `"` and `'` neutralize HTML attributes (important because we write `data-id="${id}"`).

---

## 2. Formatting Helpers (`L92–L133`)

### `getInitials(name)` (`L92–L100`)
```js
function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
```
- `.trim()` removes leading/trailing spaces.
- `.split(/\s+/)` splits on *any* amount of whitespace (so `"Nimal   Perera"` still splits cleanly into `["Nimal", "Perera"]`).
- `.filter(Boolean)` removes empty strings (for example if `name` was `""`).
- **3 cases:**
  - Empty → `"?"`
  - Single word (e.g., `"Nimal"`) → `"NI"` (first 2 letters)
  - Multiple words (e.g., `"Nimal Bandara Perera"`) → `"NP"` (first letter of first + last word)

### `getAvatarClass(name)` (`L102–L109`)
```js
function getAvatarClass(name) {
  let hash = 0;
  const str = String(name || "");
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return `avatar-${hash % 6}`;
}
```
- Loops over each character of `name` and computes a simple **deterministic hash**:
  - `hash * 31 + str.charCodeAt(i)` mixes character codes into an integer.
  - `>>> 0` forces an unsigned 32-bit integer (always `>= 0`).
  - `hash % 6` maps the result to `0, 1, 2, 3, 4, or 5`, matching `.avatar-0` through `.avatar-5` in [`public/styles.css`](../public/styles.css).
- Because it is deterministic, `"Nimal Perera"` always gets the same avatar color every time the page reloads.

### `formatDate()` & `formatDateTime()` (`L111–L133`)
- Both guard against missing (`if (!iso) return "—"`) or invalid dates (`if (Number.isNaN(date.getTime())) return "—"`).
- Uses the browser's built-in **`Intl.DateTimeFormat(undefined, ...)`**:
  - Passing `undefined` as the first argument automatically uses the visitor's local language/region settings.
  - `formatDate()` shows `"Dec 3, 2026"` for the table; `formatDateTime()` adds hours and minutes for the View Details modal.

---

## 3. UI Feedback Helpers (`L135–L170`)

### `setApiStatus(online)` (`L135–L145`)
Updates the header pill (`#api-status`):
- Removes all three state classes (`status-checking`, `status-online`, `status-offline`).
- Adds either `status-online` (`"Connected"`) or `status-offline` (`"Offline"`).

### `showToast(message, type = "success")` (`L147–L170`)
Creates temporary pop-up notifications in the bottom-right corner (`#toast-container`):
- Uses `document.createElement(...)` instead of `innerHTML`, and sets `textSpan.textContent = message` (which automatically escapes any special characters!).
- Attaches a click listener to `closeBtn` (`×`) so users can dismiss early.
- Schedules automatic removal after `3500` ms (`3.5` seconds) via `window.setTimeout(removeToast, 3500)`.

---

## 4. Centralized Fetch Wrapper: `apiRequest()` (`L172–L207`)

Instead of repeating `fetch(...)`, headers, JSON parsing, and error checking in 5 different places, every API call goes through `apiRequest(url, options = {})`:

```js
async function apiRequest(url, options = {}) {
  const config = {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  };

  let response;
  try {
    response = await fetch(url, config);
  } catch (_networkErr) {
    setApiStatus(false);
    throw new Error("Could not reach the backend server. Is it running?");
  }

  setApiStatus(true);

  let data = null;
  try {
    data = await response.json();
  } catch (_parseErr) {
    data = null;
  }

  if (!response.ok) {
    const msg =
      (data && data.message) || `Request failed with status ${response.status}`;
    const err = new Error(msg);
    err.status = response.status;
    throw err;
  }

  return data;
}
```

### Key Beginner Lessons Here

1. **`fetch()` does NOT reject on HTTP errors (`400`, `404`, `409`, `500`)!**  
   `fetch()` only enters `catch (_networkErr)` (`L184`) when the network itself fails (for instance, if `node server.js` is stopped). When the server replies with `409 Email already exists`, `fetch()` *succeeds* and sets `response.ok = false`. That is why `L198–L204` manually checks `if (!response.ok)` and throws an `Error` with `data.message`.
2. **Updating connection status automatically:**
   - Network failure → `setApiStatus(false)` (`Offline`).
   - Any HTTP response received from Express → `setApiStatus(true)` (`Connected`).
3. **Defensive JSON parsing (`L191–L196`):**  
   Wrapping `await response.json()` in its own `try/catch` prevents a crash if the server ever returns an empty body or plain text error page.
4. **Object spread (`...options`) for default headers (`L173–L179`):**  
   Automatically sets `"Content-Type": "application/json"` so Express's `express.json()` middleware parses `POST` and `PUT` request bodies properly, while still allowing custom headers to override it.

---

## Try It Yourself

1. Stop `node server.js` and click **Refresh** in the GUI. Observe `apiRequest()` catch the network error, turn the header pill red (`Offline`), and display `"Could not reach the backend server. Is it running?"`.
2. Start the server again and click **Retry** — the pill turns green (`Connected`).

---

[← Previous: 01 — Architecture & State](./01-architecture-and-state.md) | [Guide Index](./README.md) | [Next: 03 — Rendering & Pagination →](./03-rendering-and-pagination.md)
