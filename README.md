# MongoDB CRUD API – Learning Project (Node.js + Express + Mongoose + Postman)

A small REST API that stores **students** in MongoDB. You test every operation from **Postman**.

---

## 1. What you need installed

| Tool | Why | Check with |
|------|-----|-----------|
| Node.js 18+ | runs the server | `node -v` |
| MongoDB Community Server (local) **or** a free MongoDB Atlas cluster | the database | `mongosh` |
| Postman | to send requests | open the app |

---

## 2. Project structure

```
mongo-crud-app/
├── server.js               # starts Express + connects to MongoDB
├── .env                    # PORT and MONGO_URI
├── package.json
├── models/Student.js       # the data shape (schema)
├── routes/students.js      # the CRUD endpoints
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

## 4. Endpoints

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

## 5. User guide – using Postman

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

## 6. See the data inside MongoDB (optional)

- **MongoDB Compass:** connect to `mongodb://127.0.0.1:27017` → database `learning_db` → collection `students`.
- **mongosh:**
  ```bash
  mongosh
  use learning_db
  db.students.find().pretty()
  ```

---

## 7. Troubleshooting

| Problem | Fix |
|---------|-----|
| `MongoDB connection error: ECONNREFUSED` | MongoDB is not running – start the service, or check `MONGO_URI`. |
| Atlas connection fails | In Atlas → Network Access, add your IP; check the username/password (URL-encode special characters). |
| Body is empty / fields missing | In Postman set Body → raw → **JSON** (not Text). |
| `Invalid ID format` | The `:id` must be the 24-character `_id` from MongoDB. |
| `409 Email already exists` | Email is unique – use a different one. |
| `EADDRINUSE` | Port 3000 is busy – change `PORT` in `.env`. |

---

## 8. Ideas to practise next
- Add a `PATCH` route and compare it with `PUT`.
- Add search: `GET /api/students?name=nimal` using a regex.
- Add authentication (JWT).
- Add another collection (e.g. `courses`) and link them with `ref` / `populate`.
