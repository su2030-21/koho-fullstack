# Koho Full-Stack Live Quiz App

A complete local multiplayer quiz application built from the uploaded Koho/Kehoo frontend fixes.

## Stack

- Frontend: React 18, Vite, React Router
- Backend: Node.js, Express
- Real-time multiplayer: Socket.IO
- Database: MongoDB localhost with Mongoose

## Included features

- Starter quizzes automatically inserted into MongoDB
- Custom quiz creation, editing, and deletion
- Six-digit live game rooms
- Host lobby with connected-player list
- Real-time questions and countdown timers
- One answer per player per question
- Speed-based scoring
- Live answer counts and leaderboards
- Player reconnection during a running room
- Completed game history saved to MongoDB
- Responsive host and player interfaces

## Requirements

- Node.js 20 or newer
- npm
- MongoDB Community Server running locally, or Docker Desktop
- VS Code

## 1. Open the project

Extract the ZIP, open the `koho-fullstack` folder in VS Code, and open a terminal in the project root.

## 2. Start MongoDB

### Option A: Installed MongoDB Community Server on Windows

MongoDB usually runs as a Windows service. Check it in PowerShell:

```powershell
Get-Service MongoDB
Start-Service MongoDB
```

If the service is already running, `Start-Service` is not required.

### Option B: Docker Desktop

From the project root:

```powershell
docker compose up -d
```

This exposes MongoDB at `mongodb://127.0.0.1:27017`.

## 3. Create environment files

In the `server` folder, copy `.env.example` to `.env`:

```powershell
Copy-Item server\.env.example server\.env
```

In the `client` folder:

```powershell
Copy-Item client\.env.example client\.env
```

Default server environment:

```env
PORT=3001
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/koho
```

## 4. Install dependencies

Run from the project root:

```powershell
npm run setup
```

## 5. Run frontend and backend

```powershell
npm run dev
```

Open:

- Frontend: `http://localhost:5173`
- Backend health: `http://localhost:3001/api/health`

The server automatically inserts three starter quizzes when the `koho` database is empty.

## Run with two VS Code terminals

Backend terminal:

```powershell
cd server
npm install
npm run dev
```

Frontend terminal:

```powershell
cd client
npm install
npm run dev
```

## Test multiplayer

1. Open `http://localhost:5173/quizzes`.
2. Select **Host live** on a quiz.
3. Keep the host page open and copy the six-digit room code.
4. Open an Incognito window or another browser.
5. Open `http://localhost:5173/join`.
6. Enter the code and a player name.
7. Start the game from the host screen.
8. Answer on the player screen and continue questions from the host screen.
9. Open **History** after the final leaderboard to confirm MongoDB persistence.

## MongoDB data

Database name: `koho`

Collections:

- `quizzes`
- `gamesessions`

To inspect them in MongoDB Compass, connect with:

```text
mongodb://127.0.0.1:27017
```

## Common errors

### MongoDB connection refused

Start MongoDB or run:

```powershell
docker compose up -d
```

### `npm` is not recognized

Install Node.js LTS, restart VS Code, then verify:

```powershell
node --version
npm --version
```

### Port 3001 or 5173 is busy

Find the process:

```powershell
netstat -ano | findstr :3001
netstat -ano | findstr :5173
```

Stop it using its PID:

```powershell
taskkill /PID YOUR_PID /F
```
