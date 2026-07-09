import { computeProgressPercentage, isGoalAchieved } from '../utils/progress';

describe('computeProgressPercentage', () => {
  describe('up direction (higher is better)', () => {
    it('returns proportional progress below target', () => {
      expect(computeProgressPercentage(50, 100, 'up')).toBe(50);
    });

    it('returns 100 at target', () => {
      expect(computeProgressPercentage(100, 100, 'up')).toBe(100);
    });

    it('exceeds 100 when target is beaten', () => {
      expect(computeProgressPercentage(110, 100, 'up')).toBeCloseTo(110);
    });

    it('defaults to up when direction is omitted', () => {
      expect(computeProgressPercentage(50, 100)).toBe(50);
    });

    it('returns 0 for non-positive target', () => {
      expect(computeProgressPercentage(50, 0, 'up')).toBe(0);
    });
  });

  describe('down direction (lower is better)', () => {
    it('returns 100 exactly at target', () => {
      expect(computeProgressPercentage(40, 40, 'down')).toBe(100);
    });

    it('exceeds 100 when beating the target — 39.8 min vs under-40 target', () => {
      const pct = computeProgressPercentage(39.8, 40, 'down');
      expect(pct).toBeGreaterThan(100);
      expect(pct).toBeCloseTo(100.5, 1);
    });

    it('returns under 100 when above target', () => {
      expect(computeProgressPercentage(50, 40, 'down')).toBeCloseTo(80);
    });

    it('returns 0 when there are no entries yet', () => {
      expect(computeProgressPercentage(0, 40, 'down')).toBe(0);
    });

    it('returns 0 for non-positive target', () => {
      expect(computeProgressPercentage(39, 0, 'down')).toBe(0);
    });
  });
});

describe('isGoalAchieved', () => {
  it('down goal is achieved at or below target', () => {
    expect(isGoalAchieved(39.8, 40, 'down')).toBe(true);
    expect(isGoalAchieved(40, 40, 'down')).toBe(true);
    expect(isGoalAchieved(40.2, 40, 'down')).toBe(false);
  });

  it('up goal is achieved at or above target', () => {
    expect(isGoalAchieved(100, 100, 'up')).toBe(true);
    expect(isGoalAchieved(99, 100, 'up')).toBe(false);
  });
});
