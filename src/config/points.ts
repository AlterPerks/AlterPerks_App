export const TIME_WINDOWS = {
  PEAK_MORNING: { start: '07:30', end: '09:30' },
  PEAK_EVENING: { start: '16:00', end: '19:00' },
  SHOULDER_MORNING: { start: '09:30', end: '10:00' },
  SHOULDER_EVENING: { start: '15:00', end: '16:00' },
  OFF_PEAK: { start: '10:00', end: '15:00' },
} as const;

export const POINTS_CONFIG = {
  BASE_POINTS: 50,
  MULTIPLIERS: {
    PEAK: 0,
    SHOULDER: 1.0,
    OFF_PEAK: 1.5,
    SUPER_OFF_PEAK: 2.0,
  },
  STREAK_BONUSES: {
    3: 1.1,
    7: 1.25,
    14: 1.5,
    30: 2.0,
  } as Record<number, number>,
} as const;

export const CO2_EMISSIONS = {
  CAR_PER_KM: 170,
  TUBE_PER_KM: 30,
  SAVINGS_PER_KM: 140,
} as const;
