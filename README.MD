# Jeopardy Belephant

Jeopardy Belephant is a multiplayer browser-based trivia game that mixes **Jeopardy**-style questions with **White Elephant** chaos.

- **Frontend**: Next.js (React) + `socket.io-client`
- **Backend**: Node.js + Express + Socket.io (TypeScript)
- **Database/Auth**: Supabase (planned; not wired in yet)
- **Transport**: WebSockets via Socket.io, with the **server as the single source of truth** for game state.

This repo is structured as a small monorepo with separate `frontend` and `backend` projects.

---

## Project Structure

- `backend/` – Node.js + Express + Socket.io server
  - Creates and manages game rooms
  - Generates short join codes
  - Tracks players and current question in memory
  - Broadcasts questions and answers to all clients in a room

- `frontend/` – Next.js app (React)
  - UI to create/join rooms with a short code
  - Shows list of players in the room
  - Starts a demo question and streams all submitted answers live

---

## Getting Started

### Prerequisites

- **Node.js** 18+ (recommended)
- **npm** (or yarn/pnpm if you prefer – update commands accordingly)

### 1. Install dependencies

From the repo root, install for both projects:

cd backend
npm install

cd ../frontend
npm install



2. Run the backend (Socket.io + Express)
In one terminal:
cd backend
npm run dev
The backend will start on http://localhost:4000.
You can verify it with:
curl http://localhost:4000/health
You should see JSON like:
{ "status": "ok" }
3. Run the frontend (Next.js dev server)
In a second terminal:
cd frontend
npm run dev
By default, Next will start on http://localhost:3000.
Open your browser to http://localhost:3000 and you should see the Joepardy Belephant UI.