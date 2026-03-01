import express from "express";
import http from "http";
import cors from "cors";
import { Server as SocketIOServer } from "socket.io";
import { GameRoomManager } from "./gameRoomManager";
import { Question } from "./types";

const PORT = process.env.PORT || 4000;

const app = express();
app.use(
  cors({
    origin: "*", // For development you can allow all origins. Lock this down later.
  })
);
app.use(express.json());

// Simple health check endpoint so you can curl the server
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

const httpServer = http.createServer(app);

const io = new SocketIOServer(httpServer, {
  cors: {
    origin: "*", // In dev, allow all. In prod, set to your frontend origin.
    methods: ["GET", "POST"],
  },
});

const rooms = new GameRoomManager();

// For now we hard-code a tiny "question bank" to demonstrate the flow.
// Later you can fetch questions from Supabase or another data source.
const demoQuestions: Question[] = [
  { id: "q1", text: "In Joepardy Belephant, what is your favorite gift and why?" },
  { id: "q2", text: "Name a trivia category you would crush everyone in." },
];

io.on("connection", (socket) => {
  console.log(`Client connected: ${socket.id}`);

  // When a host wants to create a new room.
  socket.on("createRoom", ({ nickname }: { nickname: string }) => {
    const trimmedNickname = nickname?.trim() || "Host";

    const { room, player } = rooms.createRoom({
      socketId: socket.id,
      nickname: trimmedNickname,
    });

    socket.join(room.code);

    socket.emit("roomCreated", {
      roomCode: room.code,
      player,
      players: Object.values(room.players),
    });

    console.log(`Room ${room.code} created by ${player.nickname} (${socket.id})`);
  });

  // When a guest joins an existing room by code.
  socket.on("joinRoom", ({ roomCode, nickname }: { roomCode: string; nickname: string }) => {
    const code = roomCode?.toUpperCase().trim();
    const trimmedNickname = nickname?.trim() || "Guest";

    const result = rooms.joinRoom(code, {
      socketId: socket.id,
      nickname: trimmedNickname,
    });

    if (!result) {
      socket.emit("errorMessage", { message: "Room not found." });
      return;
    }

    const { room, player } = result;
    socket.join(room.code);

    // Tell the joining player about the room and current state.
    socket.emit("roomJoined", {
      roomCode: room.code,
      player,
      players: Object.values(room.players),
      currentQuestion: room.currentQuestion,
    });

    // Broadcast to everyone else in the room that a new player has joined.
    socket.to(room.code).emit("playerJoined", {
      player,
      players: Object.values(room.players),
    });

    console.log(`Player ${player.nickname} joined room ${room.code} (${socket.id})`);
  });

  // Basic "question/answer" round trip:
  // - A client (typically the host) asks the server to start the next question.
  // - Server selects a question and broadcasts it to the room.
  socket.on("startNextQuestion", ({ roomCode }: { roomCode: string }) => {
    const room = rooms.getRoom(roomCode);
    if (!room) {
      socket.emit("errorMessage", { message: "Room not found." });
      return;
    }

    // For now we just pick a random question from the demo list.
    const question = demoQuestions[Math.floor(Math.random() * demoQuestions.length)];
    rooms.setCurrentQuestion(roomCode, question);

    io.to(roomCode).emit("questionStarted", {
      roomCode,
      question,
    });

    console.log(`Question ${question.id} started in room ${roomCode}`);
  });

  // When a player submits an answer, the server receives it and broadcasts it
  // to everyone in the room. Later, you can add validation, scoring, timing, etc.
  socket.on(
    "submitAnswer",
    ({ roomCode, playerId, answer }: { roomCode: string; playerId: string; answer: string }) => {
      const room = rooms.getRoom(roomCode);
      if (!room) {
        socket.emit("errorMessage", { message: "Room not found." });
        return;
      }

      const player = room.players[playerId];
      if (!player) {
        socket.emit("errorMessage", { message: "Player not found in this room." });
        return;
      }

      const trimmedAnswer = answer?.trim() || "";

      // Broadcast the answer to everybody in the room.
      io.to(roomCode).emit("answerSubmitted", {
        roomCode,
        playerId: player.id,
        nickname: player.nickname,
        answer: trimmedAnswer,
      });

      console.log(
        `Answer from ${player.nickname} in room ${roomCode}: ${trimmedAnswer || "<empty answer>"}`
      );
    }
  );

  // Handle disconnects: attempt to remove the player from any room they were in.
  socket.on("disconnect", () => {
    console.log(`Client disconnected: ${socket.id}`);
    // In this first pass we keep it simple and don't search through all rooms
    // to remove the player. In a later iteration you can maintain an index
    // (socketId -> { roomCode, playerId }) to cleanly remove them.
  });
});

httpServer.listen(PORT, () => {
  console.log(`Joepardy Belephant backend listening on port ${PORT}`);
});

