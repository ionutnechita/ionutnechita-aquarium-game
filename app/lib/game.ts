// /lib/game.ts - Regulile jocului, ca funcții pure (fără React)
import { FishProps, GameState } from './types';
import {
  calculateDistance,
  canEat,
  getRandomColor,
  getRandomDirection,
  getRandomPosition,
  getRandomSize,
  getRandomSpeed
} from './utils';

export const AI_FISH_COUNT = 30;
export const PLAYER_START_SIZE = 20;
// Raza din jurul jucătorului în care nu apar pești AI la începutul jocului
export const SAFE_SPAWN_DISTANCE = 120;
const MAX_SPAWN_ATTEMPTS = 20;

// Doi pești se ating când distanța dintre centre e mai mică decât media mărimilor
export function isTouching(fish1: FishProps, fish2: FishProps) {
  return calculateDistance(fish1, fish2) < (fish1.size + fish2.size) / 2;
}

// Alege o poziție de pornire pentru un pește AI, departe de jucător: altfel un
// pește mai mare poate apărea peste el și jocul se termină din primul cadru
function getSpawnPosition(playerFish: FishProps, width: number, height: number) {
  // În acvariile mici raza se micșorează ca să rămână loc pentru pești
  const safeDistance = Math.min(SAFE_SPAWN_DISTANCE, Math.min(width, height) / 3);
  let position = getRandomPosition(width, height);

  for (let attempt = 1; attempt < MAX_SPAWN_ATTEMPTS; attempt++) {
    if (Math.hypot(position.x - playerFish.x, position.y - playerFish.y) >= safeDistance) break;
    position = getRandomPosition(width, height);
  }

  return position;
}

// Starea de început: jucătorul în centru și peștii AI împrăștiați prin acvariu
export function createInitialGameState(width: number, height: number): GameState {
  const playerFish: FishProps = {
    id: 0,
    x: width / 2,
    y: height / 2,
    size: PLAYER_START_SIZE,
    speed: 2,
    color: '#FF4757',
    direction: 0,
    isPlayer: true
  };

  const aiFishes: FishProps[] = Array.from({ length: AI_FISH_COUNT }, (_, i) => ({
    id: i + 1,
    ...getSpawnPosition(playerFish, width, height),
    size: getRandomSize(),
    speed: getRandomSpeed(),
    color: getRandomColor(),
    direction: getRandomDirection(),
    isPlayer: false
  }));

  return {
    playerFish,
    aiFishes,
    score: 0,
    gameOver: false
  };
}

// Mută jucătorul la (x, y) și îl orientează spre direcția de mers
export function movePlayer(state: GameState, x: number, y: number): GameState {
  const dx = x - state.playerFish.x;
  const dy = y - state.playerFish.y;

  // Evităm actualizările mici pentru a reduce numărul de re-randări
  if (Math.abs(dx) < 2 && Math.abs(dy) < 2) {
    return state;
  }

  return {
    ...state,
    playerFish: {
      ...state.playerFish,
      x,
      y,
      direction: Math.atan2(dy, dx)
    }
  };
}

// Mută un pește AI cu un pas, cu ricoșeu din marginile acvariului
export function moveAiFish(fish: FishProps, width: number, height: number): FishProps {
  let newX = fish.x + Math.cos(fish.direction) * (fish.speed ?? 0);
  let newY = fish.y + Math.sin(fish.direction) * (fish.speed ?? 0);
  let newDirection = fish.direction;

  // Verificăm coliziunea cu marginile și schimbăm direcția dacă e necesar
  if (newX < 0 || newX > width) {
    newDirection = Math.PI - newDirection;
    newX = Math.max(0, Math.min(width, newX));
  }
  if (newY < 0 || newY > height) {
    newDirection = -newDirection;
    newY = Math.max(0, Math.min(height, newY));
  }

  // Ocazional schimbăm direcția pentru a face mișcarea mai naturală
  if (Math.random() < 0.02) {
    newDirection = getRandomDirection();
  }

  return {
    ...fish,
    x: newX,
    y: newY,
    direction: newDirection
  };
}

// Avansează jocul cu un cadru: mișcă peștii AI și rezolvă cine pe cine mănâncă
export function stepGame(state: GameState, width: number, height: number): GameState {
  if (state.gameOver) return state;

  const player = state.playerFish;
  const movedAiFishes = state.aiFishes.map(fish => moveAiFish(fish, width, height));

  // Verificăm dacă jucătorul poate mânca vreun pește
  let score = state.score;
  let playerSize = player.size;
  const remainingFishes = movedAiFishes.filter(fish => {
    if (isTouching(player, fish) && canEat(player, fish)) {
      // Jucătorul mănâncă peștele și crește
      score += 1;
      playerSize += fish.size * 0.1; // Creștere proporțională cu mărimea prăzii
      return false;
    }
    return true;
  });

  // Verificăm dacă vreun pește AI poate mânca jucătorul
  const playerEaten = movedAiFishes.some(fish => isTouching(fish, player) && canEat(fish, player));

  return {
    playerFish: { ...player, size: playerSize },
    aiFishes: remainingFishes,
    score,
    gameOver: playerEaten || remainingFishes.length === 0
  };
}
