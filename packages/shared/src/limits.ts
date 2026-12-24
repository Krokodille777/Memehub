// points — сколько действий разрешено, duration — за сколько секунд
export const RATE_LIMITS = {
  global: { points: 300, duration: 60 },
  register: { points: 10, duration: 60 * 60 },
  login: { points: 5, duration: 15 * 60 },
  memePost: { points: 5, duration: 60 },
  comment: { points: 10, duration: 60 },
  vote: { points: 60, duration: 60 },
  report: { points: 10, duration: 60 },
} as const;
