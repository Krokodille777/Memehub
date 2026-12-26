const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const compactNumber = new Intl.NumberFormat('en', { notation: 'compact' });

const UNITS = [
  ['year', 31_536_000],
  ['month', 2_592_000],
  ['week', 604_800],
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
] as const;

export function timeAgo(iso: string) {
  const seconds = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  for (const [unit, size] of UNITS) {
    if (seconds >= size) return relativeTime.format(-Math.floor(seconds / size), unit);
  }
  return 'just now';
}

export const formatCount = (value: number) => compactNumber.format(value);

// Язык пользовательского текста для атрибута lang: от него зависят форма кириллических букв
// в шрифте и произношение в скринридере
export function textLang(text: string) {
  if (/[іїєґ]/i.test(text)) return 'uk';
  return /\p{Script=Cyrillic}/u.test(text) ? 'ru' : undefined;
}

// Буквы любого алфавита остаются, а символы, запрещённые в именах файлов, — нет
export function downloadName(title: string) {
  const name = title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return `${name || 'meme'}.webp`;
}
