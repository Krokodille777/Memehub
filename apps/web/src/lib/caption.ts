import { MAX_IMAGE_SIZE } from '@memehub/shared';

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const MAX_WIDTH = 1080; // бэкенд всё равно уменьшит картинку до этой ширины
const MAX_HEIGHT = 8000;
const MAX_LINES = 3;
const FONT = '"Sofia Sans Extra Condensed Variable", Impact, sans-serif';

const fontOf = (size: number) => `900 ${size}px ${FONT}`;

export interface PickedImage {
  file: File;
  // null у анимации: холст сохранил бы только первый кадр, поэтому её отправляем как есть
  bitmap: ImageBitmap | null;
}

async function isAnimated(file: File) {
  if (file.type === 'image/gif') return true;
  if (file.type !== 'image/webp') return false;
  // У анимированного WebP в начале файла стоит блок ANIM
  const head = new Uint8Array(await file.slice(0, 64).arrayBuffer());
  return String.fromCharCode(...head).includes('ANIM');
}

// Бросает Error с текстом для пользователя
export async function readImage(file: File): Promise<PickedImage> {
  if (!IMAGE_TYPES.includes(file.type)) {
    throw new Error('Choose a JPEG, PNG, WebP or GIF image.');
  }
  if (await isAnimated(file)) {
    if (file.size > MAX_IMAGE_SIZE) {
      throw new Error(`Animations can be at most ${MAX_IMAGE_SIZE / 1024 / 1024} MB.`);
    }
    return { file, bitmap: null };
  }
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("This image can't be opened. Try another file.");
  });
  return { file, bitmap };
}

function wrap(context: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines.at(-1);
    if (last !== undefined && context.measureText(`${last} ${word}`).width <= maxWidth) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  return lines;
}

// Уменьшает шрифт, пока текст не уместится по ширине в три строки
function fitText(context: CanvasRenderingContext2D, text: string, width: number, height: number) {
  const maxWidth = width * 0.94;
  const minSize = Math.max(12, width / 24);
  let size = Math.max(minSize, Math.min(width / 6, height / 5));

  for (;;) {
    context.font = fontOf(size);
    const lines = wrap(context, text, maxWidth);
    const fits =
      lines.length <= MAX_LINES &&
      lines.every((line) => context.measureText(line).width <= maxWidth);
    if (fits || size <= minSize) return { lines, size, maxWidth };
    size = Math.max(minSize, size * 0.92);
  }
}

export async function drawMeme(
  canvas: HTMLCanvasElement,
  bitmap: ImageBitmap,
  topText: string,
  bottomText: string,
  isCurrent: () => boolean = () => true,
) {
  // Холст не ждёт веб-шрифт сам. Текст передаём, чтобы загрузилась и кириллица
  await document.fonts.load(fontOf(40), topText + bottomText + 'A').catch(() => []);
  if (!isCurrent()) return;

  const scale = Math.min(1, MAX_WIDTH / bitmap.width, MAX_HEIGHT / bitmap.height);
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const { width, height } = canvas;

  const context = canvas.getContext('2d');
  if (!context) return;
  context.fillStyle = 'white'; // в JPEG нет прозрачности
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);

  // Обычные русские формы букв вместо болгарских. В типах TypeScript этого свойства ещё нет
  Object.assign(context, { lang: 'ru' });
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.lineJoin = 'round';
  context.fillStyle = 'white';
  context.strokeStyle = 'black';

  for (const [text, position] of [
    [topText, 'top'],
    [bottomText, 'bottom'],
  ] as const) {
    const content = text.trim().toUpperCase();
    if (!content) continue;
    const { lines, size, maxWidth } = fitText(context, content, width, height);
    const lineHeight = size * 0.92;
    const firstBaseline =
      position === 'top' ? size * 1.02 : height - size * 0.25 - lineHeight * (lines.length - 1);

    context.lineWidth = size * 0.14;
    lines.forEach((line, index) => {
      const y = firstBaseline + index * lineHeight;
      context.strokeText(line, width / 2, y, maxWidth);
      context.fillText(line, width / 2, y, maxWidth);
    });
  }
}

// Файл для отправки: оригинал, если его не меняли и он проходит по размеру
export async function exportMeme(image: PickedImage, topText: string, bottomText: string) {
  const { file, bitmap } = image;
  const hasText = Boolean(topText.trim() || bottomText.trim());
  if (!bitmap || (!hasText && file.size <= MAX_IMAGE_SIZE)) return file;

  const canvas = document.createElement('canvas');
  await drawMeme(canvas, bitmap, topText, bottomText);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.92),
  );
  if (!blob || blob.size > MAX_IMAGE_SIZE) {
    throw new Error('This image is too large. Try a smaller one.');
  }
  return blob;
}
