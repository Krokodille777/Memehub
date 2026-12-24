// Запрашиваем из БД limit + 1 запись: лишняя показывает, есть ли следующая страница
export function toPage<T extends { id: number }>(rows: T[], limit: number) {
  const items = rows.slice(0, limit);
  const hasMore = rows.length > limit;

  return { items, nextCursor: hasMore ? (items.at(-1)?.id ?? null) : null };
}
