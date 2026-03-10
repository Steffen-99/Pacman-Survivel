
export type Point = {
  x: number;
  y: number;
};

export type Obstacle = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PlayerRole = 'PREY' | 'HUNTER';

export type Player = {
  id: number;
  x: number;
  y: number;
  color: string;
  isAlive: boolean;
  isAI: boolean;
  role: PlayerRole;
  score: number;
  radius: number;
  angle: number;
  mouthOpen: number;
  spawnGraceTime?: number; // Time in seconds where player can pass through walls
  stationaryTime?: number; // Time spent in the same spot
  lastX?: number;
  lastY?: number;
  lastAnchorX?: number;
  lastAnchorY?: number;
  fireTrailCooldown?: number; // Rate limit for fire trail damage
  // AI State
  stuckFrames?: number;
  avoidanceBias?: number; // -1 for left, 1 for right
};

export type FireTrail = {
  id: number;
  x: number;
  y: number;
  ownerId: number;
  life: number;
};

export type GameMode = 'SURVIVAL' | 'INFECTION';

export type GameState = 'MENU' | 'CONFIG' | 'PLAYING' | 'GAMEOVER' | 'LEVEL_COMPLETE';

export type PlayerConfig = {
  id: number;
  color: string;
  label: string;
  keys: {
    up: string;
    down: string;
    left: string;
    right: string;
  };
};

export const ARENA_SIZE = 600;
export const PLAYER_RADIUS = 12;
export const HUNTER_RADIUS = 25;
export const PREY_SPEED = 3.2;
export const HUNTER_SPEED = 3.8;
export const INFECTION_SPEED_BOOST = 1.2;
export const ROUND_TIME = 60;
export const MAX_LEVELS = 5;

export const PLAYER_CONFIGS: PlayerConfig[] = [
  { id: 1, color: '#ef4444', label: 'Player 1 (Arrows)', keys: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' } },
  { id: 2, color: '#3b82f6', label: 'Player 2 (WASD)', keys: { up: 'w', down: 's', left: 'a', right: 'd' } },
  { id: 3, color: '#10b981', label: 'Player 3 (UJKH)', keys: { up: 'u', down: 'j', left: 'h', right: 'k' } },
  { id: 4, color: '#f59e0b', label: 'Player 4 (TÖÄL)', keys: { up: 't', down: 'ö', left: 'l', right: 'ä' } },
  { id: 5, color: '#a855f7', label: 'Player 5 (Numpad)', keys: { up: '8', down: '5', left: '4', right: '6' } },
];
