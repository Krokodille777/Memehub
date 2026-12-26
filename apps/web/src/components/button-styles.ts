const base =
  'inline-flex items-center justify-center gap-2 rounded-full px-5 font-semibold transition-colors disabled:opacity-50';

// Классы, а не компонент: так одинаково выглядят и <button>, и <Link>
export const buttonStyles = {
  primary: `${base} h-11 bg-ink text-white hover:bg-chroma-deep`,
  secondary: `${base} h-11 bg-white text-ink hover:bg-line`,
  ghost: `${base} h-11 text-ink hover:bg-ink/10`,
  danger: `${base} h-11 bg-danger text-white hover:bg-ink`,
};
