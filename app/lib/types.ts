// /lib/types.ts - Definirea tipurilor pentru joc
export interface GameState {
  playerFish: FishProps;
  aiFishes: FishProps[];
  score: number;
  gameOver: boolean;
  // Punctul spre care înoată jucătorul (ultima poziție a mouse-ului sau a
  // degetului); lipsește până la prima mișcare
  playerTarget?: { x: number; y: number };
}

export interface FishProps {
  id?: string | number;
  x: number;
  y: number;
  size: number;
  speed?: number;
  direction: number;
  color: string;
  type?: string;
  isPlayer?: boolean;
}

export interface BubbleProps {
  x: number;
  y: number;
  size: number;
  speed: number;
}
