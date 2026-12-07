# Docker Deployment Guide (Local PC)

This guide explains how to run the **Student Manager** (Node.js + Express + Web GUI + MongoDB) inside Docker on your local computer using **Docker Desktop**.

---

## 1. Architecture Overview

Docker Compose supports two ways to connect to MongoDB:

1. **Default (`docker compose up --build -d`)**: Runs `student-crud-app` using the `MONGO_URI` in your `.env` file (for example, your **MongoDB Atlas** cluster).
2. **Optional Local Database (`--profile local-db`)**: Also starts a local `mongo:7` container (`student-crud-mongo`) with a persistent `mongo_data` volume.

```text
+-------------------+        http://localhost:3000        +------------------------+
|   Your Browser    | ----------------------------------> |   student-crud-app     |
|  (or Postman)     |                                     |  (Node 20 + Express)   |
+-------------------+                                     +------------------------+
                                                                      |
                                            reads MONGO_URI from .env |
                                                                      v
                                   +----------------------------------------------------------+
                                   | MongoDB Atlas (mongodb+srv://...)                        |
                                   |   OR local container: student-crud-mongo (local-db)      |
                                   +----------------------------------------------------------+
```

- **`student-crud-app`** serves the Web GUI (`public/`) and REST API (`/api/students`, `/api/health`) on port `3000`.
- **`student-crud-mongo`** *(optional `--profile local-db`)* runs MongoDB 7 locally inside Docker and persists data in a named Docker volume (`mongo_data`).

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
| [`docker-compose.yml`](../docker-compose.yml) | Runs `app` with `env_file: .env` by default, and defines an optional `mongo` (`mongo:7`) service under `profiles: [local-db]` with `mongo_data:/data/db`. |
| [`.env.example`](../.env.example) | Safe template showing the environment variables (`PORT`, `MONGO_URI`) without committing real passwords. |

### Why `server.js` checks `MONGO_URI.startsWith("mongodb+srv://")`
In [`server.js`](../server.js), `dns.setServers(["8.8.8.8", "1.1.1.1"])` is only enabled when `MONGO_URI` starts with `mongodb+srv://` (MongoDB Atlas). Inside Docker Compose, if you use `mongodb://mongo:27017/learning_db`, Node.js uses Docker's built-in DNS (`127.0.0.11`) to find the `mongo` container. `server.js` also listens on `0.0.0.0` and handles `SIGTERM`/`SIGINT` for clean container shutdowns.

---

## 4. Option 1 (Default): Run with Docker Compose + `.env` (MongoDB Atlas or Custom URI)

Use this option when `.env` already holds your `MONGO_URI` (such as a `mongodb+srv://...` MongoDB Atlas connection string).

### Step 1: Make sure `.env` is configured and port `3000` is free
- Ensure `.env` exists in the project root with your `MONGO_URI` (see [`.env.example`](../.env.example)).
- If `node server.js` is already running on port `3000`, stop it first (or run `PORT=3001 docker compose up --build -d` to expose the container on port `3001`).

### Step 2: Build and start the app container
```bash
docker compose up --build -d
```
- `--build` builds the image from `Dockerfile`.
- `-d` runs the container in detached (background) mode.
- Whenever you edit `MONGO_URI` in `.env` later, re-apply it with:
  ```bash
  docker compose up -d --force-recreate
  ```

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
Press `Ctrl + C` to stop tailing logs (the container keeps running in the background).

### Step 4: Open and verify the app
- **Web GUI:** Open **`http://localhost:3000`** in your browser.
- **Health Check:** Open **`http://localhost:3000/api/health`** → expects `{"status":"ok","message":"API is running. Use /api/students"}`.
- **Students API:** Open **`http://localhost:3000/api/students`** → expects JSON `{ "total": ..., "page": 1, "limit": 10, "data": [...] }`.

---

## 5. Option 2: Optional Local Docker MongoDB (`--profile local-db`) & Single Container Mode

### A. Full offline stack (App + Local MongoDB 7 Container)
If you want to run MongoDB inside Docker with zero cloud dependency:
1. Set `MONGO_URI=mongodb://mongo:27017/learning_db` in `.env` (make sure port `27017` is free on your PC).
2. Start both services using the `local-db` profile:
   ```bash
   docker compose --profile local-db up --build -d
   ```
3. *(Optional)* Inspect the local Docker database:
   - **MongoDB Compass:** connect to `mongodb://127.0.0.1:27017` → database `learning_db` → collection `students`.
   - **mongosh inside the container:**
     ```bash
     docker exec -it student-crud-mongo mongosh learning_db --eval "db.students.find().pretty()"
     ```

### B. Plain `docker build` & `docker run` (without Compose)
If you prefer running a standalone container with `.env`:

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

> **Note:** Never bake `.env` into the image (`COPY .env` is blocked by `.dockerignore`). Always pass secrets at runtime with `--env-file .env` or `env_file` in Compose.

---

## 6. Daily Docker Commands Cheat Sheet

| Task | Command |
| :--- | :--- |
| Start app in background (using `.env`) | `docker compose up -d` |
| Update `.env` and restart container | `docker compose up -d --force-recreate` |
| Rebuild & restart after editing code | `docker compose up --build -d` |
| Start app + local MongoDB container | `docker compose --profile local-db up -d` |
| View live logs (all services) | `docker compose logs -f` |
| View running containers & health | `docker compose ps` |
| Stop containers (keep MongoDB volume) | `docker compose --profile local-db down` |
| Stop containers **and wipe local DB volume** | `docker compose --profile local-db down -v` |

---

## 7. Troubleshooting

| Problem | Cause & Fix |
| :--- | :--- |
| `Cannot connect to the Docker daemon` | Docker Desktop is not started. Open **Docker Desktop**, wait until it says **Running**, and retry. |
| `Bind for 0.0.0.0:3000 failed: port is already allocated` | Another `node server.js` or container is using port `3000`. Stop it, or start Compose on another port: `PORT=3001 docker compose up -d`. |
| `Bind for 0.0.0.0:27017 failed: port is already allocated` | A local MongoDB service (`brew services` / Windows service) is using `27017`. Stop the host MongoDB service before running `docker compose --profile local-db up`. |
| Code changes aren't showing up in Docker | Docker uses the image built earlier. Run `docker compose up --build -d` to rebuild with your latest edits. |
| Atlas connection fails | Verify `MONGO_URI` in `.env` uses `mongodb+srv://...` and that your current public IP is allowed in MongoDB Atlas → Network Access. |

---

[← Back to Main Project README](../README.md) | [Frontend Learning Guide (`app.js`) →](./README.md)
