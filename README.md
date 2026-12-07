# MongoDB CRUD App – Learning Project (Node.js + Express + Mongoose + Web GUI)

A small REST API and vanilla HTML/CSS/JavaScript dashboard that stores **students** in MongoDB. You can manage records from the built-in **Web GUI** (`http://localhost:3000`) or test every endpoint directly from **Postman**.

---

## 1. What you need installed

| Tool | Why | Check with |
|------|-----|-----------|
| Node.js 18+ | runs the server (or use Docker instead) | `node -v` |
| MongoDB Community Server (local) **or** a free MongoDB Atlas cluster | the database | `mongosh` |
| Docker Desktop *(optional)* | run app + MongoDB in local containers | `docker --version` |
| Postman | to send requests | open the app |

---

## 2. Project structure

```
mongo-crud-app/
├── server.js               # starts Express, serves public/ & connects to MongoDB
├── Dockerfile              # builds the production Node 20 container image
├── .dockerignore           # excludes node_modules, .env, .git, docs from image
├── docker-compose.yml      # runs app + MongoDB 7 together on local PC
├── .env                    # PORT and MONGO_URI (ignored by Git)
├── .env.example            # safe environment variable template
├── .gitignore              # keeps .env, node_modules, logs out of Git
├── package.json
├── models/Student.js       # the data shape (schema)
├── routes/students.js      # the CRUD endpoints
├── public/                 # vanilla HTML/CSS/JS frontend GUI
│   ├── index.html          # dashboard, table, and modals
│   ├── styles.css          # responsive UI styling
│   └── app.js              # client-side state, fetch() calls & CRUD logic
├── docs/                   # beginner guides & Docker deployment docs
│   ├── README.md
│   ├── 01-architecture-and-state.md
│   ├── 02-helpers-security-and-api.md
│   ├── 03-rendering-and-pagination.md
│   ├── 04-crud-modals-and-events.md
│   └── docker-deployment.md
└── postman_collection.json # import this into Postman
```

---

## 3. Setup steps

1. Open a terminal inside the `mongo-crud-app` folder.
2. Install packages:
   ```bash
   npm install
   ```
3. Make sure MongoDB is running.
   - **Local:** start the MongoDB service (Windows: Services → MongoDB Server → Start; Mac: `brew services start mongodb-community`; Linux: `sudo systemctl start mongod`).
   - **Atlas (cloud):** copy your connection string and put it in `.env`:
     ```
     MONGO_URI=mongodb+srv://sayumikithma_db_user:Zr6eg5bqnEYpTOta@cluster0.1qoksft.mongodb.net/
     ```
4. Start the server:
   ```bash
   npm start
   ```
   You should see:
   ```
   Connected to MongoDB
   Server running at http://localhost:3000
   ```

---

## 4. Run with Docker (Local PC)

If you have **Docker Desktop** installed, you can run the app container using the `MONGO_URI` from your `.env` file:

```bash
docker compose up --build -d
```

Then open **`http://localhost:3000`** in your browser. If you update `.env`, run `docker compose up -d --force-recreate` to apply it, or `docker compose down` to stop. (To also run a local MongoDB 7 container instead of Atlas, set `MONGO_URI=mongodb://mongo:27017/learning_db` in `.env` and run `docker compose --profile local-db up --build -d`.)

For full step-by-step instructions, daily commands, and troubleshooting, see the **[Docker Deployment Guide](./docs/docker-deployment.md)**.

---

## 5. Endpoints

Base URL: `http://localhost:3000`

| Operation | Method | URL | Body |
|-----------|--------|-----|------|
| **C**reate | POST | `/api/students` | JSON (see below) |
| **R**ead all | GET | `/api/students` | – |
| **R**ead one | GET | `/api/students/:id` | – |
| **U**pdate | PUT | `/api/students/:id` | JSON (only fields to change) |
| **D**elete | DELETE | `/api/students/:id` | – |

Extra options for *Read all*: `?page=1&limit=10` and `?course=Computer Science`.

### Sample body (Create)
```json
{
  "name": "Nimal Perera",
  "email": "nimal@example.com",
  "age": 21,
  "course": "Computer Science"
}
```

### Status codes you will see
| Code | Meaning |
|------|---------|
| 200 | OK (read / update / delete) |
| 201 | Created |
| 400 | Bad request (validation error or bad ID) |
| 404 | Not found |
| 409 | Duplicate email |
| 500 | Server error |

---

## 6. Web GUI & Beginner Learning Guides (`app.js`)

After running `npm start`, open **`http://localhost:3000`** in your browser to use the built-in Student Manager GUI:

- **Create (`POST`):** Click **+ Add Student** to open the validated form modal.
- **Read All (`GET`):** View paginated students, change rows per page (`5` / `10` / `25` / `50`), and filter by exact course name.
- **Read One (`GET /:id`):** Click **View** on any row or search with a 24-character Student ID using **Find by ID** (includes one-click ID copy).
- **Update (`PUT /:id`):** Click **Edit** on a row or inside the View modal to update fields or clear optional values.
- **Delete (`DELETE /:id`):** Click **Delete** and confirm in the confirmation modal.
- **Health Check:** `GET /api/health` returns JSON `{ "status": "ok", ... }`.

### Learn how `public/app.js` works (Step-by-Step Guides)

New to frontend JavaScript? Read the beginner guides in [`docs/`](./docs/README.md) to see how every line of [`public/app.js`](./public/app.js) works:

- **[Frontend Learning Guide Index](./docs/README.md)** — big-picture data flow diagram and full line-by-line code map.
- **[01 — Architecture, State & DOM Caching](./docs/01-architecture-and-state.md)** (`L1–L80`) — IIFE & `"use strict"`, `API_BASE`, single-source-of-truth `state`, and caching DOM elements in `els`.
- **[02 — Helpers, Security (XSS), Toasts & API Wrapper](./docs/02-helpers-security-and-api.md)** (`L82–L207`) — escaping HTML to block XSS, avatars, date formatting, toasts, and `apiRequest()`.
- **[03 — Rendering, UI States, Pagination & Data Loading](./docs/03-rendering-and-pagination.md)** (`L209–L350`) — stats cards, empty states, `URLSearchParams`, and sliding-window pagination.
- **[04 — Full CRUD Operations, Modals, Validation & Event Delegation](./docs/04-crud-modals-and-events.md)** (`L352–L707`) — Create/Edit payloads, validation, Read One, Delete edge cases, and event delegation.

---

## 7. User guide – using Postman

### A. Import the ready-made collection (easiest)
1. Postman → **Import** → choose `postman_collection.json`.
2. You will get a collection **"Mongo CRUD Learning - Students"** with 5 requests.
3. Run them **in this order**:
   1. **Create student (POST)** – click **Send**. The returned `_id` is saved automatically into the `studentId` variable.
   2. **Get all students (GET)** – see your record in the list.
   3. **Get one student (GET)** – uses the saved `studentId`.
   4. **Update student (PUT)** – changes age and course.
   5. **Delete student (DELETE)** – removes it. Run *Get one* again to see a `404`.

### B. Or build requests manually
**Create**
1. New request → method **POST** → URL `http://localhost:3000/api/students`
2. **Body** tab → **raw** → choose **JSON** (right side dropdown).
3. Paste the sample body → **Send** → expect `201 Created`. Copy the `_id`.

**Read all** – method **GET** → `http://localhost:3000/api/students` → Send.

**Read one** – **GET** → `http://localhost:3000/api/students/<paste _id>` → Send.

**Update** – **PUT** → `http://localhost:3000/api/students/<_id>` → Body (raw, JSON):
```json
{ "age": 22, "course": "Software Engineering" }
```

**Delete** – **DELETE** → `http://localhost:3000/api/students/<_id>` → Send.

---

## 8. See the data inside MongoDB (optional)

- **MongoDB Compass:** connect to `mongodb://127.0.0.1:27017` → database `learning_db` → collection `students`.
- **mongosh:**
  ```bash
  mongosh
  use learning_db
  db.students.find().pretty()
  ```

---

## 9. Troubleshooting

| Problem | Fix |
|---------|-----|
| `MongoDB connection error: ECONNREFUSED` | MongoDB is not running – start the service, or check `MONGO_URI`. |
| Atlas connection fails | In Atlas → Network Access, add your IP; check the username/password (URL-encode special characters). |
| Body is empty / fields missing | In Postman set Body → raw → **JSON** (not Text). |
| `Invalid ID format` | The `:id` must be the 24-character `_id` from MongoDB. |
| `409 Email already exists` | Email is unique – use a different one. |
| `EADDRINUSE` | Port 3000 is busy – change `PORT` in `.env`. |

---

## 10. Ideas to practise next
- Add a `PATCH` route and compare it with `PUT`.
- Add search: `GET /api/students?name=nimal` using a regex.
- Add authentication (JWT).
- Add another collection (e.g. `courses`) and link them with `ref` / `populate`.
