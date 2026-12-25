import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AI_FISH_COUNT,
  PLAYER_START_SIZE,
  SAFE_SPAWN_DISTANCE,
  createInitialGameState,
  isTouching,
  moveAiFish,
  movePlayer,
  stepGame,
} from './game';
import { FishProps, GameState } from './types';

const WIDTH = 800;
const HEIGHT = 600;

const fish = (overrides: Partial<FishProps> = {}): FishProps => ({
  id: 1,
  x: 0,
  y: 0,
  size: 20,
  speed: 0,
  direction: 0,
  color: '#fff',
  ...overrides,
});

const state = (playerFish: FishProps, aiFishes: FishProps[]): GameState => ({
  playerFish,
  aiFishes,
  score: 0,
  gameOver: false,
});

// Math.random() >= 0.02 keeps AI fish from randomly changing direction
const freezeRandom = (value = 0.5) => vi.spyOn(Math, 'random').mockReturnValue(value);

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createInitialGameState', () => {
  it('puts the player in the middle with a fresh score', () => {
    const initial = createInitialGameState(WIDTH, HEIGHT);

    expect(initial.playerFish).toMatchObject({ x: WIDTH / 2, y: HEIGHT / 2, size: PLAYER_START_SIZE, isPlayer: true });
    expect(initial.score).toBe(0);
    expect(initial.gameOver).toBe(false);
  });

  it('spawns every AI fish inside the tank with a unique id', () => {
    const { aiFishes } = createInitialGameState(WIDTH, HEIGHT);

    expect(aiFishes).toHaveLength(AI_FISH_COUNT);
    expect(new Set(aiFishes.map(f => f.id)).size).toBe(AI_FISH_COUNT);
    for (const f of aiFishes) {
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(f.x).toBeLessThanOrEqual(WIDTH);
      expect(f.y).toBeGreaterThanOrEqual(0);
      expect(f.y).toBeLessThanOrEqual(HEIGHT);
    }
  });

  it('keeps AI fish away from the player so the game cannot end on the first frame', () => {
    for (let run = 0; run < 20; run++) {
      const initial = createInitialGameState(WIDTH, HEIGHT);

      for (const f of initial.aiFishes) {
        expect(Math.hypot(f.x - initial.playerFish.x, f.y - initial.playerFish.y)).toBeGreaterThanOrEqual(SAFE_SPAWN_DISTANCE);
      }
      expect(stepGame(initial, WIDTH, HEIGHT).gameOver).toBe(false);
    }
  });
});

describe('isTouching', () => {
  it('compares the distance with the average of the two sizes', () => {
    expect(isTouching(fish({ x: 0, size: 20 }), fish({ x: 14, size: 10 }))).toBe(true);
    expect(isTouching(fish({ x: 0, size: 20 }), fish({ x: 15, size: 10 }))).toBe(false);
  });
});

describe('movePlayer', () => {
  it('moves the player and turns it towards the target', () => {
    const before = state(fish({ x: 100, y: 100 }), []);

    const after = movePlayer(before, 100, 150);

    expect(after.playerFish).toMatchObject({ x: 100, y: 150 });
    expect(after.playerFish.direction).toBeCloseTo(Math.PI / 2);
  });

  it('ignores moves shorter than two pixels', () => {
    const before = state(fish({ x: 100, y: 100 }), []);

    expect(movePlayer(before, 101, 99)).toBe(before);
  });
});

describe('moveAiFish', () => {
  it('advances along its heading by its speed', () => {
    freezeRandom();

    const moved = moveAiFish(fish({ x: 100, y: 100, speed: 2, direction: 0 }), WIDTH, HEIGHT);

    expect(moved).toMatchObject({ x: 102, y: 100, direction: 0 });
  });

  it('bounces off the side walls and stays inside the tank', () => {
    freezeRandom();

    const moved = moveAiFish(fish({ x: WIDTH - 1, y: 100, speed: 2, direction: 0 }), WIDTH, HEIGHT);

    expect(moved.x).toBe(WIDTH);
    expect(Math.cos(moved.direction)).toBeCloseTo(-1);
  });

  it('bounces off the top and bottom walls', () => {
    freezeRandom();

    const moved = moveAiFish(fish({ x: 100, y: 1, speed: 2, direction: -Math.PI / 2 }), WIDTH, HEIGHT);

    expect(moved.y).toBe(0);
    expect(Math.sin(moved.direction)).toBeCloseTo(1);
  });
});

describe('stepGame', () => {
  it('lets the player eat a smaller fish it touches, growing by 10% of the prey', () => {
    freezeRandom();
    const prey = fish({ id: 1, x: 105, y: 100, size: 10 });
    const bystander = fish({ id: 2, x: 500, y: 500, size: 10 });

    const after = stepGame(state(fish({ id: 0, x: 100, y: 100, size: 20 }), [prey, bystander]), WIDTH, HEIGHT);

    expect(after.aiFishes.map(f => f.id)).toEqual([2]);
    expect(after.score).toBe(1);
    expect(after.playerFish.size).toBe(21);
    expect(after.gameOver).toBe(false);
  });

  it('leaves fish alone when they are close in size', () => {
    freezeRandom();
    const rival = fish({ id: 1, x: 105, y: 100, size: 20 });

    const after = stepGame(state(fish({ id: 0, x: 100, y: 100, size: 20 }), [rival]), WIDTH, HEIGHT);

    expect(after.aiFishes).toHaveLength(1);
    expect(after.score).toBe(0);
    expect(after.gameOver).toBe(false);
  });

  it('ends the game when a bigger fish touches the player', () => {
    freezeRandom();
    const predator = fish({ id: 1, x: 110, y: 100, size: 30 });

    const after = stepGame(state(fish({ id: 0, x: 100, y: 100, size: 20 }), [predator]), WIDTH, HEIGHT);

    expect(after.gameOver).toBe(true);
    expect(after.aiFishes).toHaveLength(1);
  });

  it('does not end the game for a bigger fish that is out of reach', () => {
    freezeRandom();
    const predator = fish({ id: 1, x: 400, y: 100, size: 30 });

    const after = stepGame(state(fish({ id: 0, x: 100, y: 100, size: 20 }), [predator]), WIDTH, HEIGHT);

    expect(after.gameOver).toBe(false);
  });

  it('ends the game as a win once the last fish is eaten', () => {
    freezeRandom();
    const prey = fish({ id: 1, x: 100, y: 100, size: 10 });

    const after = stepGame(state(fish({ id: 0, x: 100, y: 100, size: 20 }), [prey]), WIDTH, HEIGHT);

    expect(after.aiFishes).toHaveLength(0);
    expect(after.gameOver).toBe(true);
  });

  it('does nothing once the game is over', () => {
    const finished = { ...state(fish(), [fish({ speed: 2 })]), gameOver: true };

    expect(stepGame(finished, WIDTH, HEIGHT)).toBe(finished);
  });
});
