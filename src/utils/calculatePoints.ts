import { POINTS_CONFIG } from '@/config/points';

export interface PointsResult {
  basePoints: number;
  timeMultiplier: number;
  streakMultiplier: number;
  totalPoints: number;
  isPeak: boolean;
}

export function calculatePoints(departureTime: Date, currentStreak: number): PointsResult {
  const timeMultiplier = getTimeMultiplier(departureTime);
  const streakMultiplier = getStreakMultiplier(currentStreak);
  const basePoints = POINTS_CONFIG.BASE_POINTS;
  const totalPoints = Math.round(basePoints * timeMultiplier * streakMultiplier);

  return {
    basePoints,
    timeMultiplier,
    streakMultiplier,
    totalPoints,
    isPeak: timeMultiplier === 0,
  };
}

function getTimeMultiplier(date: Date): number {
  const time = date.getHours() + date.getMinutes() / 60;
  const day = date.getDay();
  const isWeekend = day === 0 || day === 6;

  if (isWeekend) return POINTS_CONFIG.MULTIPLIERS.SUPER_OFF_PEAK;

  if (time >= 7.5 && time < 9.5) return POINTS_CONFIG.MULTIPLIERS.PEAK;
  if (time >= 9.5 && time < 10)  return POINTS_CONFIG.MULTIPLIERS.SHOULDER;
  if (time >= 10  && time < 15)  return POINTS_CONFIG.MULTIPLIERS.OFF_PEAK;
  if (time >= 15  && time < 16)  return POINTS_CONFIG.MULTIPLIERS.SHOULDER;
  if (time >= 16  && time < 19)  return POINTS_CONFIG.MULTIPLIERS.PEAK;

  return POINTS_CONFIG.MULTIPLIERS.SUPER_OFF_PEAK;
}

function getStreakMultiplier(streak: number): number {
  const b = POINTS_CONFIG.STREAK_BONUSES;
  if (streak >= 30) return b[30];
  if (streak >= 14) return b[14];
  if (streak >= 7)  return b[7];
  if (streak >= 3)  return b[3];
  return 1.0;
}
