import { GoalProgress } from '../types/goals';

export type GoalDirection = 'up' | 'down';

/**
 * Compute progress toward a goal as a percentage.
 *
 * Can exceed 100 when the target is beaten, so over-achievement is visible
 * (e.g. a 39.8-min run against an under-40-min target reads 100.5%).
 *
 * - 'up' (default): higher is better. e.g. lift more, run further.
 *     pct = latest / target * 100
 * - 'down': lower is better. e.g. faster time, lighter weight.
 *     pct = target / latest * 100 — at target = 100%, below = over 100%.
 */
export function computeProgressPercentage(
  latest: number,
  target: number,
  direction: GoalDirection = 'up'
): number {
  if (target <= 0) return 0;
  if (direction === 'down') {
    if (latest <= 0) return 0; // no entries yet
    return (target / latest) * 100;
  }
  // up
  return (latest / target) * 100;
}

/**
 * Is the latest progress entry a new personal best?
 * - up: latest is strictly greater than every prior entry
 * - down: latest is strictly less than every prior entry
 */
export function isPersonalBest(
  progress: GoalProgress[],
  direction: GoalDirection = 'up'
): boolean {
  if (progress.length < 2) return false;
  const latest = progress[progress.length - 1].currentValue;
  const priorValues = progress.slice(0, -1).map(p => p.currentValue);
  if (direction === 'down') {
    return latest < Math.min(...priorValues);
  }
  return latest > Math.max(...priorValues);
}

/** Whether the goal has been achieved at the latest entry. */
export function isGoalAchieved(
  latest: number,
  target: number,
  direction: GoalDirection = 'up'
): boolean {
  if (target <= 0) return false;
  return direction === 'down' ? latest > 0 && latest <= target : latest >= target;
}
