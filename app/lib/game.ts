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
// Viteza maximă a jucătorului, în pixeli pe cadru (peștii AI au între 0.5 și 2)
export const PLAYER_MAX_SPEED = 8;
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
    speed: PLAYER_MAX_SPEED,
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

// Jocul stă pe loc cât timp e deschis un dialog, cel de start sau cel de
// ajutor: altfel peștii ar înota mai departe în spatele lui și jucătorul ar
// putea fi mâncat în timp ce citește. La fel cât timp pagina nu se vede (alt
// tab, fereastră minimizată): browserul rărește cronometrele unei pagini
// ascunse, dar nu le oprește, deci jocul ar merge mai departe nevăzut. Jocul
// avansează cadru cu cadru, nu după ceas, așa că apoi continuă exact de unde
// a rămas.
export function isGamePaused(state: { start: boolean; help: boolean; pageHidden: boolean }): boolean {
  return state.start || state.help || state.pageHidden;
}

// Stabilește punctul spre care înoată jucătorul. Peștele nu sare acolo: se
// apropie cadru cu cadru în stepGame, cu viteza lui. Altfel prima atingere pe
// ecran l-ar muta instantaneu oriunde, de obicei peste un pește mai mare.
export function setPlayerTarget(state: GameState, x: number, y: number): GameState {
  const target = state.playerTarget;

  // Evităm actualizările mici pentru a reduce numărul de re-randări
  if (target && Math.abs(x - target.x) < 1 && Math.abs(y - target.y) < 1) {
    return state;
  }

  return { ...state, playerTarget: { x, y } };
}

// Mută jucătorul cu un pas spre țintă, cel mult cu viteza lui, fără să o
// depășească și fără să iasă din acvariu
export function movePlayerTowardsTarget(
  player: FishProps,
  target: { x: number; y: number } | undefined,
  width: number,
  height: number
): FishProps {
  // Acvariul se poate micșora în timpul jocului (fereastră redimensionată,
  // telefon rotit): un pește rămas în afara lui este adus înapoi la margine,
  // chiar dacă nu are încă o țintă, altfel ar rămâne acolo, nevăzut
  const x = Math.max(0, Math.min(width, player.x));
  const y = Math.max(0, Math.min(height, player.y));
  if (x !== player.x || y !== player.y) {
    player = { ...player, x, y };
  }

  if (!target) return player;

  const dx = Math.max(0, Math.min(width, target.x)) - player.x;
  const dy = Math.max(0, Math.min(height, target.y)) - player.y;
  const distance = Math.hypot(dx, dy);

  // Ajuns la țintă: rămâne pe loc, orientat cum era
  if (distance < 0.5) return player;

  const step = Math.min(player.speed ?? 0, distance);
  if (step <= 0) return player;

  return {
    ...player,
    x: Math.max(0, Math.min(width, player.x + (dx / distance) * step)),
    y: Math.max(0, Math.min(height, player.y + (dy / distance) * step)),
    // Foarte aproape de țintă direcția ar tremura la fiecare pixel de mișcare
    direction: distance < 2 ? player.direction : Math.atan2(dy, dx)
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

// Avansează jocul cu un cadru: mișcă jucătorul și peștii AI și rezolvă cine pe cine mănâncă
export function stepGame(state: GameState, width: number, height: number): GameState {
  if (state.gameOver) return state;

  const player = movePlayerTowardsTarget(state.playerFish, state.playerTarget, width, height);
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
    ...state,
    playerFish: { ...player, size: playerSize },
    aiFishes: remainingFishes,
    score,
    gameOver: playerEaten || remainingFishes.length === 0
  };
}
