import Link from 'next/link';
import { Gamepad2 } from 'lucide-react';
import { GoBack } from '@/components/go-back';

const games = [
  {
    slug: 'bingo',
    name: 'Human Bingo',
    description: 'Meet new people, complete challenges, and shout BINGO!',
  },
];

export default function GamesPage() {
  return (
    <div className="min-h-screen bg-purple-600/20">
      <main className="mx-auto max-w-md px-4 pb-16 pt-6">
        <GoBack fallback="/" />
        <h1 className="text-4xl font-extrabold tracking-normal sm:text-5xl text-purple-950/110">
          Hello
        </h1>
        <p className="mt-2 text-sm font-medium text-muted-foreground">
          Pick a game to play.
        </p>

        <ul className="mt-8 space-y-3">
          {games.map((game) => (
            <li key={game.slug}>
              <Link
                href={`/games/${game.slug}`}
                className="flex items-start gap-3 rounded-2xl border-4 border-black bg-white p-4 shadow-md transition-transform active:scale-[0.98]"
              >
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Gamepad2 className="h-5 w-5" />
                </span>
                <span>
                  <span className="block text-sm font-bold">{game.name}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {game.description}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
