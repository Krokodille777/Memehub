// Поиск без учёта регистра Prisma выполняет через ILIKE, где % и _ — спецсимволы.
// Экранируем их, чтобы искать сами символы: иначе my_name совпало бы с myXname
export function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, '\\$&');
}
