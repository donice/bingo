'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Gamepad2 } from 'lucide-react';
import { GoBack } from '@/components/go-back';
import { findPlayerByCode } from '@/lib/players';

const games = [
  {
    slug: 'bingo',
    name: 'Human Bingo',
    description: 'Meet new people, complete challenges, and shout BINGO!',
  },
];

function GamesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const code = searchParams.get('code') ?? '';
  const player = findPlayerByCode(code);
  const [entry, setEntry] = useState('');

  // function handleLookup(e: React.FormEvent) {
  //   e.preventDefault();
  //   const next = entry.trim().toUpperCase();
  //   if (!next) return;
  //   router.push(`/?code=${encodeURIComponent(next)}`);
  // }

  return (
    <div className="min-h-screen bg-purple-600/20">
      <main className="mx-auto max-w-md px-4 pb-16 pt-6">
        <GoBack directLink="/" />
        <h1 className="text-4xl font-extrabold tracking-normal sm:text-5xl text-purple-950">
          {player ? <>Hello {player.name}</> : 'Hello'}
        </h1>


        {/* {!player && (
          <form onSubmit={handleLookup} className="mt-4 flex gap-2">
            <input
              type="text"
              value={entry}
              onChange={(e) => setEntry(e.target.value)}
              maxLength={12}
              placeholder="Enter your code"
              aria-label="Enter your code"
              className="w-full rounded-xl border-4 border-black bg-white px-4 py-2.5 text-sm font-bold uppercase tracking-widest outline-none focus:ring-2 focus:ring-purple-600"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl border-4 border-black bg-purple-600 px-4 py-2.5 text-sm font-bold text-white transition-transform active:scale-[0.98]"
            >
              Go
            </button>
          </form>
        )} */}

        {code && !player && (
          <p className="mt-3 rounded-xl border-4 border-black bg-white px-4 py-2.5 text-sm font-medium text-red-600">
            That code doesn&apos;t match anyone. Check it and try again.
          </p>
        )}

        <ul className="mt-8 space-y-3">
          {games.map((game) => (
            <li key={game.slug}>
              <Link
                href={`/${game.slug}`}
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

export default function GamesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-purple-600/20">
          <main className="mx-auto max-w-md px-4 pb-16 pt-6" />
        </div>
      }
    >
      <GamesContent />
    </Suspense>
  );
}
