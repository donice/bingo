"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Sparkles, Trophy, Users, Zap } from "lucide-react";
import { GoBack } from "@/components/go-back";
import { useParticipant } from "@/hooks/use-participant";
import { useGameState } from "@/hooks/use-game-state";
import { supabase } from "@/lib/supabase";
import Image from "next/image";

export default function Home() {
  const { participantId, ready } = useParticipant();
  const { gameState, loading } = useGameState();
  const [hasCard, setHasCard] = useState(false);

  useEffect(() => {
    if (!participantId) {
      setHasCard(false);
      return;
    }
    supabase
      .from("cards")
      .select("id")
      .eq("participant_id", participantId)
      .maybeSingle()
      .then(({ data }) => setHasCard(!!data));
  }, [participantId]);

  const gameStarted = gameState?.status === "in_progress";
  const gameEnded = gameState?.status === "ended";

  const joinHref = hasCard ? "/games/bingo/card" : "/games/bingo/join";
  const joinLabel = hasCard ? "Go to my card" : "Join game";

  return (
    <div className="min-h-screen bg-purple-600/20">
      <main className="mx-auto max-w-md px-4 pb-16">
        <div className="pt-6">
          <GoBack />
        </div>
        {/* Hero */}
        <section className="text-left">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-black uppercase border-[3px] border-black leading-widest rotate-3">
            Jurassic
          </span>
          <h1 className="text-4xl font-extrabold tracking-normal sm:text-5xl text-purple-950/110">
            Meet new people, complete challenges, and shout BINGO!
          </h1>

          <div className="mt-4 drop-shadow-2xl">
            <Image
              src={
                "https://ejjaovwzmilwwylnfmqt.supabase.co/storage/v1/object/public/bingo-photos/8482103c-b40f-4bda-911b-81b21d4669e1/posterBingo.png"
              }
              alt={""}
              className="w-full h-auto"
              width={100}
              height={100}
            />
          </div>
        </section>

        {ready && !loading && (
          <div className="mt-2 flex justify-center">
            {gameEnded ? (
              <span className="rounded-full bg-muted px-4 py-1.5 text-sm font-medium text-muted-foreground">
                Game ended — thanks for playing!
              </span>
            ) : gameStarted ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-4 py-1.5 text-sm font-semibold text-success">
                <span className="h-2 w-2 animate-pulse rounded-full bg-success" />
                Game in progress
              </span>
            ) : (
              <span className="rounded-full bg-warning/15 px-4 py-1.5 text-sm font-medium text-warning">
                Waiting for the game to start
              </span>
            )}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3">
          <Link
            href={joinHref}
            className="inline-flex items-center justify-center gap-2 rounded-full border-4 border-yellow-600 bg-yellow-400 px-6 py-3.5 text-yellow-900 text-base font-bold text-primary-foreground shadow-md transition-transform active:scale-[0.98]"
          >
            {joinLabel}
          </Link>
          <Link
            href="/games/bingo/leaderboard"
            className="inline-flex items-center justify-center gap-2 rounded-full border-4 border-gray-700 bg-black px-6 py-3.5 text-sm font-bold text-white transition-colors hover:bg-muted"
          >Leaderboard
          </Link>
        </div>

      </main>
    </div>
  );
}

function Step({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <div>
        <h3 className="text-sm font-bold">{title}</h3>
        <p className="mt-0.5 text-sm text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}
