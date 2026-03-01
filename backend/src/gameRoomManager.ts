import { GameRoom, Player, PlayerID, Question } from "./types";

// Simple in-memory game room store.
// In a real deployment you would likely move this to a database or cache
// (Supabase/Postgres, Redis, etc.) so that multiple server instances can
// share the same state.
export class GameRoomManager {
  private rooms: Map<string, GameRoom> = new Map();

  createRoom(hostPlayer: Omit<Player, "id" | "score">): { room: GameRoom; player: Player } {
    const code = this.generateJoinCode();

    const player: Player = {
      id: this.generatePlayerId(),
      score: 0,
      ...hostPlayer,
    };

    const room: GameRoom = {
      code,
      hostPlayerId: player.id,
      players: { [player.id]: player },
      createdAt: Date.now(),
      currentQuestion: null,
    };

    this.rooms.set(code, room);
    return { room, player };
  }

  joinRoom(code: string, playerInput: Omit<Player, "id" | "score">): { room: GameRoom; player: Player } | null {
    const room = this.rooms.get(code);
    if (!room) return null;

    const player: Player = {
      id: this.generatePlayerId(),
      score: 0,
      ...playerInput,
    };

    room.players[player.id] = player;
    return { room, player };
  }

  getRoom(code: string): GameRoom | undefined {
    return this.rooms.get(code);
  }

  leaveRoom(code: string, playerId: PlayerID): GameRoom | null {
    const room = this.rooms.get(code);
    if (!room) return null;

    delete room.players[playerId];

    // If room is now empty, clean it up.
    if (Object.keys(room.players).length === 0) {
      this.rooms.delete(code);
      return null;
    }

    return room;
  }

  setCurrentQuestion(code: string, question: Question | null): GameRoom | null {
    const room = this.rooms.get(code);
    if (!room) return null;
    room.currentQuestion = question;
    return room;
  }

  private generateJoinCode(): string {
    // Short, human-typable code. Collision risk is low for small numbers of rooms,
    // but in production you would add a retry loop or switch to something like nanoid.
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // avoid ambiguous chars like 0/O/1/I
    let code = "";
    for (let i = 0; i < 4; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (this.rooms.has(code)) {
      return this.generateJoinCode();
    }
    return code;
  }

  private generatePlayerId(): PlayerID {
    return `p_${Math.random().toString(36).slice(2, 10)}`;
  }
}

