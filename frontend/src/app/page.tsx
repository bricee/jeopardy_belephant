"use client";

import { useEffect, useMemo, useState } from "react";
import { io, Socket } from "socket.io-client";

type Player = {
  id: string;
  nickname: string;
  score: number;
};

type Question = {
  id: string;
  text: string;
};

type Answer = {
  playerId: string;
  nickname: string;
  answer: string;
};

// In dev we point to your local backend on port 4000.
// Later we can make this configurable via environment variables.
const BACKEND_URL = "http://localhost:4000";

export default function HomePage() {
  const [socket, setSocket] = useState<Socket | null>(null);

  const [nickname, setNickname] = useState("");
  const [roomCodeInput, setRoomCodeInput] = useState("");

  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [selfPlayer, setSelfPlayer] = useState<Player | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);

  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [answerInput, setAnswerInput] = useState("");
  const [answers, setAnswers] = useState<Answer[]>([]);

  const [status, setStatus] = useState<string>("");

  // Create a single Socket.io connection for this page.
  useEffect(() => {
    const s = io(BACKEND_URL, {
      transports: ["websocket"],
    });

    setSocket(s);
    setStatus("Connecting to game server...");

    s.on("connect", () => {
      setStatus("Connected to game server.");
    });

    s.on("disconnect", () => {
      setStatus("Disconnected from game server.");
    });

    s.on("errorMessage", (payload: { message: string }) => {
      setStatus(payload.message);
    });

    s.on(
      "roomCreated",
      (payload: { roomCode: string; player: Player; players: Player[] }) => {
        setRoomCode(payload.roomCode);
        setSelfPlayer(payload.player);
        setPlayers(payload.players);
        setCurrentQuestion(null);
        setAnswers([]);
        setStatus(`Room created. Share code ${payload.roomCode} with your friends.`);
      }
    );

    s.on(
      "roomJoined",
      (payload: { roomCode: string; player: Player; players: Player[]; currentQuestion: Question | null }) => {
        setRoomCode(payload.roomCode);
        setSelfPlayer(payload.player);
        setPlayers(payload.players);
        setCurrentQuestion(payload.currentQuestion);
        setAnswers([]);
        setStatus(`Joined room ${payload.roomCode}.`);
      }
    );

    s.on("playerJoined", (payload: { player: Player; players: Player[] }) => {
      setPlayers(payload.players);
      setStatus(`${payload.player.nickname} joined the room.`);
    });

    s.on("questionStarted", (payload: { roomCode: string; question: Question }) => {
      setRoomCode(payload.roomCode);
      setCurrentQuestion(payload.question);
      setAnswers([]);
      setStatus("New question started!");
    });

    s.on("answerSubmitted", (payload: Answer & { roomCode: string }) => {
      setAnswers((prev) => [...prev, payload]);
    });

    return () => {
      s.disconnect();
    };
  }, []);

  const isInRoom = useMemo(() => !!roomCode && !!selfPlayer, [roomCode, selfPlayer]);

  const handleCreateRoom = () => {
    if (!socket) return;
    const safeNickname = nickname.trim() || "Host";
    socket.emit("createRoom", { nickname: safeNickname });
  };

  const handleJoinRoom = () => {
    if (!socket) return;
    const safeNickname = nickname.trim() || "Guest";
    const code = roomCodeInput.trim().toUpperCase();
    if (!code) {
      setStatus("Please enter a room code.");
      return;
    }
    socket.emit("joinRoom", { roomCode: code, nickname: safeNickname });
  };

  const handleStartNextQuestion = () => {
    if (!socket || !roomCode) return;
    socket.emit("startNextQuestion", { roomCode });
  };

  const handleSubmitAnswer = () => {
    if (!socket || !roomCode || !selfPlayer) return;
    const trimmed = answerInput.trim();
    if (!trimmed) return;
    socket.emit("submitAnswer", {
      roomCode,
      playerId: selfPlayer.id,
      answer: trimmed,
    });
    setAnswerInput("");
  };

  return (
    <main>
      <div className="card">
        <div className="section">
          <div className="title">Joepardy Belephant</div>
          <div className="subtitle">
            Multiplayer Jeopardy + White Elephant experiment. Create a room or join with a code.
          </div>
          <div className="field-row">
            <input
              type="text"
              placeholder="Your nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          </div>
          <div className="status">{status}</div>
        </div>

        <div className="section">
          <div className="section-title">Room</div>
          <div className="field-row">
            <button onClick={handleCreateRoom} disabled={!socket}>
              Create room
            </button>
          </div>
          <div className="field-row">
            <input
              type="text"
              placeholder="Enter room code"
              value={roomCodeInput}
              onChange={(e) => setRoomCodeInput(e.target.value)}
            />
            <button onClick={handleJoinRoom} disabled={!socket}>
              Join room
            </button>
          </div>
          {isInRoom && (
            <div className="pill">
              Room code:
              <span className="pill-code">{roomCode}</span>
            </div>
          )}
        </div>

        <div className="section">
          <div className="section-title">Players in room</div>
          {isInRoom ? (
            <div className="players">
              {players.map((p) => (
                <div key={p.id} className="player-tag">
                  {p.nickname}
                  {selfPlayer?.id === p.id ? " (you)" : ""}
                </div>
              ))}
            </div>
          ) : (
            <div className="status">Create or join a room to see players.</div>
          )}
        </div>

        <div className="section">
          <div className="section-title">Question & answers (demo)</div>
          {isInRoom ? (
            <>
              <div className="field-row">
                <button onClick={handleStartNextQuestion} disabled={!socket || !roomCode}>
                  Start next question
                </button>
              </div>
              {currentQuestion && (
                <div className="question-box">
                  <div style={{ fontSize: "0.8rem", textTransform: "uppercase", color: "#93c5fd" }}>
                    Question
                  </div>
                  <div style={{ marginTop: "0.25rem" }}>{currentQuestion.text}</div>
                </div>
              )}
              {currentQuestion && (
                <>
                  <div className="field-row" style={{ marginTop: "0.75rem" }}>
                    <input
                      type="text"
                      placeholder="Type your answer"
                      value={answerInput}
                      onChange={(e) => setAnswerInput(e.target.value)}
                    />
                    <button onClick={handleSubmitAnswer} disabled={!answerInput.trim()}>
                      Submit
                    </button>
                  </div>
                  <div className="answers-list">
                    {answers.map((a, idx) => (
                      <div key={`${a.playerId}-${idx}`} className="answer-row">
                        <span>{a.nickname}:</span> {a.answer || "<no answer>"}
                      </div>
                    ))}
                  </div>
                </>
              )}
              {!currentQuestion && (
                <div className="status">
                  No active question. Start one to see it here and submit answers.
                </div>
              )}
            </>
          ) : (
            <div className="status">Join a room to start a question round.</div>
          )}
        </div>
      </div>
    </main>
  );
}

