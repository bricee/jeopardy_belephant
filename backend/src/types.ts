export type PlayerID = string;

export interface Player {
  id: PlayerID;
  socketId: string;
  nickname: string;
  score: number;
}

export interface Question {
  id: string;
  text: string;
}

export interface GameRoom {
  code: string;
  hostPlayerId: PlayerID;
  players: Record<PlayerID, Player>;
  createdAt: number;
  currentQuestion: Question | null;
}

