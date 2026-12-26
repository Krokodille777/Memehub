import type { Meme } from '../api/contracts';
import { useColumnCount } from '../hooks/use-column-count';
import { MAX_CARD_RATIO, MemeCard } from './MemeCard';

const CARD_CHROME = 0.5; // примерная высота подписи и кнопок относительно ширины карточки

// Каждый мем уходит в самую короткую колонку. Уже показанные мемы при догрузке не перескакивают
function toColumns(memes: Meme[], count: number) {
  const columns = Array.from({ length: count }, () => ({ height: 0, memes: [] as Meme[] }));
  for (const meme of memes) {
    const shortest = columns.reduce((min, column) => (column.height < min.height ? column : min));
    shortest.memes.push(meme);
    shortest.height += Math.min(meme.height / meme.width, MAX_CARD_RATIO) + CARD_CHROME;
  }
  return columns.map((column) => column.memes);
}

export function MemeGrid({ memes }: { memes: Meme[] }) {
  const columnCount = useColumnCount();

  return (
    <div className="flex items-start gap-5">
      {toColumns(memes, columnCount).map((column, index) => (
        <div key={index} className="min-w-0 flex-1 space-y-5">
          {column.map((meme) => (
            <MemeCard key={meme.id} meme={meme} />
          ))}
        </div>
      ))}
    </div>
  );
}

const SKELETON_RATIOS = ['3 / 4', '1 / 1', '4 / 5', '4 / 3', '1 / 1', '3 / 4', '4 / 3', '4 / 5'];

export function MemeGridSkeleton() {
  const columnCount = useColumnCount();

  return (
    <div role="status" aria-label="Loading memes" className="flex items-start gap-5">
      {Array.from({ length: columnCount }, (_, column) => (
        <div key={column} className="flex-1 space-y-5">
          {SKELETON_RATIOS.filter((_ratio, index) => index % columnCount === column).map(
            (aspectRatio, index) => (
              <div key={index} style={{ aspectRatio }} className="animate-pulse bg-white" />
            ),
          )}
        </div>
      ))}
    </div>
  );
}
