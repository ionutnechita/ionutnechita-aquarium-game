import { describe, expect, it } from 'vitest';
import { FishProps } from './types';
import { calculateDistance, canEat, isFacingLeft } from './utils';

const fish = (overrides: Partial<FishProps> = {}): FishProps => ({
  x: 0,
  y: 0,
  size: 20,
  direction: 0,
  color: '#fff',
  ...overrides,
});

describe('calculateDistance', () => {
  it('measures the straight line between two fish', () => {
    expect(calculateDistance(fish({ x: 0, y: 0 }), fish({ x: 3, y: 4 }))).toBe(5);
  });

  it('is symmetric', () => {
    const a = fish({ x: 10, y: -2 });
    const b = fish({ x: -7, y: 5 });
    expect(calculateDistance(a, b)).toBe(calculateDistance(b, a));
  });
});

describe('canEat', () => {
  it('requires the predator to be more than 20% bigger', () => {
    expect(canEat(fish({ size: 25 }), fish({ size: 20 }))).toBe(true);
    expect(canEat(fish({ size: 24 }), fish({ size: 20 }))).toBe(false);
    expect(canEat(fish({ size: 23 }), fish({ size: 20 }))).toBe(false);
  });

  it('never lets equal or smaller fish eat', () => {
    expect(canEat(fish({ size: 20 }), fish({ size: 20 }))).toBe(false);
    expect(canEat(fish({ size: 10 }), fish({ size: 20 }))).toBe(false);
  });
});

describe('isFacingLeft', () => {
  it('is false for headings in the right half-plane', () => {
    expect(isFacingLeft(0)).toBe(false);
    expect(isFacingLeft(Math.PI / 4)).toBe(false);
    expect(isFacingLeft(-Math.PI / 4)).toBe(false);
  });

  it('is true for headings in the left half-plane, whatever the angle range', () => {
    expect(isFacingLeft(Math.PI)).toBe(true);
    expect(isFacingLeft((3 * Math.PI) / 4)).toBe(true);
    expect(isFacingLeft((-3 * Math.PI) / 4)).toBe(true);
    expect(isFacingLeft(Math.PI + 2 * Math.PI)).toBe(true);
  });
});
