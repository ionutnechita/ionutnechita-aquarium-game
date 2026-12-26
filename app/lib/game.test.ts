import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AI_FISH_COUNT,
  PLAYER_START_SIZE,
  SAFE_SPAWN_DISTANCE,
  createInitialGameState,
  isGamePaused,
  isTouching,
  moveAiFish,
  movePlayerTowardsTarget,
  PLAYER_MAX_SPEED,
  setPlayerTarget,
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
    // Nothing to swim to until the first mouse move or touch
    expect(initial.playerTarget).toBeUndefined();
    expect(stepGame(initial, WIDTH, HEIGHT).playerFish).toMatchObject({ x: WIDTH / 2, y: HEIGHT / 2 });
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

describe('setPlayerTarget', () => {
  it('remembers where the player should swim without moving the fish', () => {
    const before = state(fish({ x: 100, y: 100, speed: PLAYER_MAX_SPEED }), []);

    const after = setPlayerTarget(before, 300, 150);

    expect(after.playerTarget).toEqual({ x: 300, y: 150 });
    expect(after.playerFish).toBe(before.playerFish);
  });

  it('ignores a pointer that moved less than a pixel', () => {
    const before = setPlayerTarget(state(fish({ x: 100, y: 100 }), []), 300, 150);

    expect(setPlayerTarget(before, 300.5, 149.5)).toBe(before);
    expect(setPlayerTarget(before, 301, 150)).not.toBe(before);
  });
});

describe('movePlayerTowardsTarget', () => {
  const player = fish({ x: 100, y: 100, speed: PLAYER_MAX_SPEED, direction: 1 });

  it('stays put while there is no target', () => {
    expect(movePlayerTowardsTarget(player, undefined, WIDTH, HEIGHT)).toBe(player);
  });

  it('swims one step of its speed towards the target and faces it', () => {
    const moved = movePlayerTowardsTarget(player, { x: 100, y: 400 }, WIDTH, HEIGHT);

    expect(moved.x).toBeCloseTo(100);
    expect(moved.y).toBeCloseTo(100 + PLAYER_MAX_SPEED);
    expect(moved.direction).toBeCloseTo(Math.PI / 2);
  });

  it('covers a diagonal at the same speed', () => {
    const moved = movePlayerTowardsTarget(player, { x: 400, y: 500 }, WIDTH, HEIGHT);

    expect(Math.hypot(moved.x - player.x, moved.y - player.y)).toBeCloseTo(PLAYER_MAX_SPEED);
    expect(moved.direction).toBeCloseTo(Math.atan2(400, 300));
  });

  it('stops on the target instead of overshooting it', () => {
    const moved = movePlayerTowardsTarget(player, { x: 103, y: 100 }, WIDTH, HEIGHT);

    expect(moved).toMatchObject({ x: 103, y: 100 });
    expect(movePlayerTowardsTarget(moved, { x: 103, y: 100 }, WIDTH, HEIGHT)).toBe(moved);
  });

  it('keeps its heading for the last pixel, so it does not twitch at the pointer', () => {
    const moved = movePlayerTowardsTarget(player, { x: 99, y: 100 }, WIDTH, HEIGHT);

    expect(moved.x).toBe(99);
    expect(moved.direction).toBe(1);
  });

  it('never leaves the tank for a target outside it', () => {
    let current = fish({ x: 10, y: 10, speed: PLAYER_MAX_SPEED });
    for (let frame = 0; frame < 100; frame++) {
      current = movePlayerTowardsTarget(current, { x: -500, y: HEIGHT + 500 }, WIDTH, HEIGHT);
      expect(current.x).toBeGreaterThanOrEqual(0);
      expect(current.y).toBeLessThanOrEqual(HEIGHT);
    }
    expect(current.x).toBeCloseTo(0, 0);
    expect(current.y).toBeCloseTo(HEIGHT, 0);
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

  it('does not teleport the player to a far pointer: a big fish there cannot end the game at once', () => {
    freezeRandom();
    // A phone-sized tank: the first touch lands on a bigger fish across the tank
    const start = state(
      fish({ id: 0, x: 160, y: 240, size: 20, speed: PLAYER_MAX_SPEED }),
      [fish({ id: 1, x: 40, y: 60, size: 30 })]
    );

    const after = stepGame(setPlayerTarget(start, 40, 60), 320, 480);

    expect(after.gameOver).toBe(false);
    expect(Math.hypot(after.playerFish.x - 160, after.playerFish.y - 240)).toBeCloseTo(PLAYER_MAX_SPEED);
  });

  it('brings the player to the pointer frame by frame and keeps the target', () => {
    freezeRandom();
    let current = setPlayerTarget(state(fish({ id: 0, x: 160, y: 240, speed: PLAYER_MAX_SPEED }), [fish({ id: 1, x: 300, y: 460, size: 25 })]), 40, 240);

    const xs: number[] = [];
    for (let frame = 0; frame < 15; frame++) {
      current = stepGame(current, 320, 480);
      xs.push(current.playerFish.x);
    }

    expect(xs.slice(0, 3)).toEqual([152, 144, 136]);
    expect(xs.at(-1)).toBe(40);
    expect(current.playerTarget).toEqual({ x: 40, y: 240 });
    expect(Math.cos(current.playerFish.direction)).toBeCloseTo(-1);
  });

  it('lets the player reach and eat a smaller fish by swimming to it', () => {
    freezeRandom();
    let current = setPlayerTarget(state(fish({ id: 0, x: 100, y: 100, size: 20, speed: PLAYER_MAX_SPEED }), [fish({ id: 1, x: 160, y: 100, size: 10 }), fish({ id: 2, x: 700, y: 500, size: 10 })]), 160, 100);

    for (let frame = 0; frame < 10 && current.score === 0; frame++) {
      current = stepGame(current, WIDTH, HEIGHT);
    }

    expect(current.score).toBe(1);
    expect(current.aiFishes.map(f => f.id)).toEqual([2]);
  });

  it('brings the player back inside a tank that became smaller, even with nowhere to swim to', () => {
    freezeRandom();
    // Turning a phone or resizing the window: the fish was at a spot that no longer exists
    const stranded = state(fish({ id: 0, x: 700, y: 500 }), [fish({ id: 1, x: 10, y: 10, size: 5 })]);

    const next = stepGame(stranded, 300, 200);

    expect(next.playerFish.x).toBe(300);
    expect(next.playerFish.y).toBe(200);
    expect(stepGame(next, 300, 200).playerFish).toEqual(next.playerFish);
  });

  it('does nothing once the game is over', () => {
    const finished = { ...state(fish(), [fish({ speed: 2 })]), gameOver: true };

    expect(stepGame(finished, WIDTH, HEIGHT)).toBe(finished);
  });
});

describe('isGamePaused', () => {
  const playing = { start: false, help: false, pageHidden: false };

  it('runs only while no dialog is open and the page can be seen', () => {
    expect(isGamePaused(playing)).toBe(false);
  });

  it('stands still behind the start dialog and behind the help dialog', () => {
    expect(isGamePaused({ ...playing, start: true })).toBe(true);
    expect(isGamePaused({ ...playing, help: true })).toBe(true);
    expect(isGamePaused({ ...playing, start: true, help: true })).toBe(true);
  });

  it('stands still while the page is hidden, in another tab or behind a minimised window', () => {
    expect(isGamePaused({ ...playing, pageHidden: true })).toBe(true);
  });
});
