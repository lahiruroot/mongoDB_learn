# Docker Deployment Guide (Local PC)

This guide explains how to run the **Student Manager** (Node.js + Express + Web GUI + MongoDB) inside Docker on your local computer using **Docker Desktop**.

---

## 1. Architecture Overview

When you run the recommended Docker Compose setup, Docker starts two isolated containers connected on a private internal network:

```text
+-------------------+        http://localhost:3000        +------------------------+
|   Your Browser    | ----------------------------------> |   student-crud-app     |
|  (or Postman)     |                                     |  (Node 20 + Express)   |
+-------------------+                                     +------------------------+
                                                                      |
                                                       mongodb://mongo:27017/learning_db
                                                                      |
                                                                      v
+-------------------+        localhost:27017              +------------------------+
|  MongoDB Compass  | ----------------------------------> |  student-crud-mongo    |
|  (optional)       |                                     |  (MongoDB 7 Server)    |
+-------------------+                                     +------------------------+
                                                                      |
                                                                      v
                                                          +------------------------+
                                                          |  mongo_data (Volume)   |
                                                          |  persists DB on disk   |
                                                          +------------------------+
```

- **`student-crud-app`** serves the Web GUI (`public/`) and REST API (`/api/students`, `/api/health`) on port `3000`.
- **`student-crud-mongo`** runs MongoDB 7 locally inside Docker and persists data in a named Docker volume (`mongo_data`) so your student records survive container restarts.

---

## 2. Prerequisites (Confirm Docker Desktop Is Running)

1. Open the **Docker Desktop** application on your PC and wait until its status says **Running**.
2. Open a terminal inside the project root (`mongoDB_learn`) and verify Docker works:
   ```bash
   docker --version
   docker compose version
   docker info
   ```
   - If `docker info` prints an error like *Cannot connect to the Docker daemon*, start Docker Desktop first and wait ~15–30 seconds.

---

## 3. What Each Docker File Does

| File | Purpose |
| :--- | :--- |
| [`Dockerfile`](../Dockerfile) | Recipe to package the Node.js 20 app (`node:20-alpine`), install production dependencies (`npm ci --omit=dev`), copy `server.js`, `models/`, `routes/`, `public/`, run as non-root `node` user, and define a `/api/health` healthcheck. |
| [`.dockerignore`](../.dockerignore) | Prevents copying `node_modules/`, `.env`, `.git/`, `docs/`, and logs into the image so builds stay fast and secrets stay out of the image. |
| [`docker-compose.yml`](../docker-compose.yml) | Orchestrates both `mongo` (`mongo:7`) and `app` together, waits for MongoDB to pass its `mongosh` ping healthcheck before starting Node.js, and maps `mongo_data:/data/db`. |
| [`.env.example`](../.env.example) | Safe template showing the environment variables (`PORT`, `MONGO_URI`) without committing real passwords. |

### Why `server.js` checks `MONGO_URI.startsWith("mongodb+srv://")`
In [`server.js`](../server.js), `dns.setServers(["8.8.8.8", "1.1.1.1"])` is only enabled when `MONGO_URI` starts with `mongodb+srv://` (MongoDB Atlas). Inside Docker Compose, `MONGO_URI` is `mongodb://mongo:27017/learning_db`, so Node.js must use Docker's built-in DNS (`127.0.0.11`) to find the `mongo` container. `server.js` also listens on `0.0.0.0` and handles `SIGTERM`/`SIGINT` for clean container shutdowns.

---

## 4. Option 1 (Recommended): Full Local Stack with Docker Compose

Use this option to run **both** the Express app + Web GUI and a local MongoDB database completely offline on your PC.

### Step 1: Make sure port `3000` and `27017` are free
If you currently have `npm start` (`node server.js`) or a local MongoDB service running on port `3000` or `27017`, stop them first so Docker can bind those ports (or run `PORT=3001 docker compose up --build -d` to use port `3001` for the web app).

### Step 2: Build and start the containers
```bash
docker compose up --build -d
```
- `--build` builds the image from `Dockerfile`.
- `-d` runs the containers in detached (background) mode.

### Step 3: Check container status and logs
```bash
docker compose ps
docker compose logs -f app
```
In `docker compose logs`, you should see:
```text
Connected to MongoDB
Server running at http://localhost:3000
```
Press `Ctrl + C` to stop tailing logs (containers keep running in the background).

### Step 4: Open and verify the app
- **Web GUI:** Open **`http://localhost:3000`** in your browser.
- **Health Check:** Open **`http://localhost:3000/api/health`** → expects `{"status":"ok","message":"API is running. Use /api/students"}`.
- **Students API:** Open **`http://localhost:3000/api/students`** → expects JSON `{ "total": ..., "page": 1, "limit": 10, "data": [...] }`.

### Step 5: Inspect the Docker MongoDB database (optional)
- **MongoDB Compass:** Connect to `mongodb://127.0.0.1:27017` → database `learning_db` → collection `students`.
- **mongosh inside the container:**
  ```bash
  docker exec -it student-crud-mongo mongosh learning_db --eval "db.students.find().pretty()"
  ```

---

## 5. Option 2: App Container Only + MongoDB Atlas (`.env`)

If you prefer to keep using your cloud **MongoDB Atlas** database defined in `.env` and only containerize the Node.js application:

1. Build the Docker image:
   ```bash
   docker build -t mongo-crud-app .
   ```
2. Run the container passing your local `.env` file:
   ```bash
   docker run -d --name student-crud-app -p 3000:3000 --env-file .env mongo-crud-app
   ```
3. Check logs and open `http://localhost:3000`:
   ```bash
   docker logs -f student-crud-app
   ```
4. Stop and remove when finished:
   ```bash
   docker rm -f student-crud-app
   ```

> **Note:** Never bake `.env` into the image (`COPY .env` is blocked by `.dockerignore`). Always pass secrets at runtime with `--env-file .env`.

---

## 6. Daily Docker Commands Cheat Sheet

| Task | Command |
| :--- | :--- |
| Start stack in background | `docker compose up -d` |
| Rebuild & restart after editing code | `docker compose up --build -d` |
| View live logs (all services) | `docker compose logs -f` |
| View running containers & health | `docker compose ps` |
| Stop containers (keep MongoDB data) | `docker compose down` |
| Stop containers **and wipe DB volume** | `docker compose down -v` |

---

## 7. Troubleshooting

| Problem | Cause & Fix |
| :--- | :--- |
| `Cannot connect to the Docker daemon` | Docker Desktop is not started. Open **Docker Desktop**, wait until it says **Running**, and retry. |
| `Bind for 0.0.0.0:3000 failed: port is already allocated` | Another `node server.js` or container is using port `3000`. Stop it, or start Compose on another port: `PORT=3001 docker compose up -d`. |
| `Bind for 0.0.0.0:27017 failed: port is already allocated` | A local MongoDB service (`brew services` / Windows service) is using `27017`. Stop the host MongoDB service before running `docker compose up`. |
| Code changes aren't showing up in Docker | Docker uses the image built earlier. Run `docker compose up --build -d` to rebuild with your latest edits. |
| Atlas connection fails in Option 2 | Verify `MONGO_URI` in `.env` uses `mongodb+srv://...` and that your current public IP is allowed in MongoDB Atlas → Network Access. |

---

[← Back to Main Project README](../README.md) | [Frontend Learning Guide (`app.js`) →](./README.md)
