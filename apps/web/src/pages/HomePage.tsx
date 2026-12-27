import { Link } from 'react-router';
import { Cat } from '../components/Cat';

export function HomePage() {
  return (
    <section className="flex flex-1 flex-col items-center overflow-hidden px-4 pb-10 text-center">
      <title>Memehub</title>
      {/* Девиз и картинка вместе складываются в мем: верхний текст, кот, нижний текст */}
      <div className="flex w-full flex-1 flex-col items-center justify-center">
        <h1 className="contents">
          <span className="meme-text relative z-1 text-[clamp(4.2rem,min(15vw,18vh),13rem)]">
            Nobody asked.
          </span>{' '}
          <span className="meme-text relative z-1 order-last -mt-[0.7em] text-[clamp(4.2rem,min(15vw,18vh),13rem)]">
            Post it anyway.
          </span>
        </h1>
        <Cat className="-mt-[2vh] h-[clamp(14rem,48vh,34rem)]" />
      </div>
      <p className="mt-6 max-w-lg text-xl leading-snug font-medium">
        Make memes, vote on other people’s and download the ones worth sending to the group chat.
      </p>
      <Link
        to="/memes"
        className="bg-ink hover:text-ink mt-6 inline-flex h-16 items-center rounded-full px-10 text-2xl font-bold text-white transition-colors hover:bg-white"
      >
        See the memes
      </Link>
    </section>
  );
}
