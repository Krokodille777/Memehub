import { createMemeSchema } from '@memehub/shared';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { toPage } from '../src/lib/pagination.js';
import { escapeLike } from '../src/lib/sql.js';
import { processImage } from '../src/services/image.service.js';

const parseTags = (tags: string) =>
  createMemeSchema.safeParse({ title: 'Meme', categoryId: '1', tags });

describe('теги', () => {
  it('приводит к нижнему регистру, убирает пробелы и повторы', () => {
    expect(parseTags(' Cats, funny ,cats,, ').data?.tags).toEqual(['cats', 'funny']);
  });

  it('убирает решётку, которую интерфейс добавляет сам', () => {
    expect(parseTags('#cats, ##IT, #').data?.tags).toEqual(['cats', 'it']);
  });

  it('не принимает больше пяти тегов', () => {
    expect(parseTags('a,b,c,d,e').success).toBe(true);
    expect(parseTags('a,b,c,d,e,f').success).toBe(false);
  });
});

describe('toPage', () => {
  const rows = [{ id: 7 }, { id: 5 }, { id: 3 }];

  it('отдаёт курсор, если есть лишняя запись', () => {
    expect(toPage(rows, 2)).toEqual({ items: [{ id: 7 }, { id: 5 }], nextCursor: 5 });
  });

  it('на последней странице курсора нет', () => {
    expect(toPage(rows, 3).nextCursor).toBeNull();
    expect(toPage([], 3)).toEqual({ items: [], nextCursor: null });
  });
});

it('escapeLike экранирует спецсимволы LIKE', () => {
  expect(escapeLike('100%_a\\b')).toBe('100\\%\\_a\\\\b');
});

describe('processImage', () => {
  it('уменьшает картинку, переводит в WebP и удаляет EXIF', async () => {
    const photo = await sharp({
      create: { width: 2000, height: 1000, channels: 3, background: 'red' },
    })
      .withExif({ IFD0: { Copyright: 'secret' } })
      .jpeg()
      .toBuffer();
    expect((await sharp(photo).metadata()).exif).toBeDefined();

    const { data, width, height } = await processImage(photo);
    const metadata = await sharp(data).metadata();
    expect({ width, height }).toEqual({ width: 1080, height: 540 });
    expect(metadata.format).toBe('webp');
    expect(metadata.exif).toBeUndefined();
  });

  it('не принимает текст под видом картинки', async () => {
    await expect(processImage(Buffer.from('not an image'))).rejects.toMatchObject({
      statusCode: 400,
    });
  });
});
