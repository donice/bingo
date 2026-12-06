'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Camera, Crown, Loader2, Medal, Trophy, Users } from 'lucide-react';
import { GoBack } from '@/components/go-back';
import { useParticipant } from '@/hooks/use-participant';
import { supabase, type Mark, type Participant } from '@/lib/supabase';

type Row = {
  participant: Participant;
  markedCount: number;
  photoCount: number;
};

export default function LeaderboardPage() {
  const { participantId } = useParticipant();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: participants } = await supabase
      .from('participants')
      .select('*')
      .order('created_at', { ascending: true });
    if (!participants) {
      setLoading(false);
      return;
    }

    const { data: cards } = await supabase.from('cards').select('id, participant_id');
    const cardByParticipant = new Map(
      (cards ?? []).map((c) => [(c as { participant_id: string }).participant_id, c]),
    );

    const { data: marks } = await supabase
      .from('marks')
      .select('card_id, cell_index, photo_path');
    const marksByCard = new Map<string, number>();
    const photosByCard = new Map<string, number>();
    (marks ?? []).forEach((raw) => {
      const m = raw as Pick<Mark, 'card_id' | 'cell_index' | 'photo_path'>;
      marksByCard.set(m.card_id, (marksByCard.get(m.card_id) ?? 0) + 1);
      if (m.photo_path) {
        photosByCard.set(m.card_id, (photosByCard.get(m.card_id) ?? 0) + 1);
      }
    });

    const built: Row[] = (participants as Participant[]).map((p) => {
      const card = cardByParticipant.get(p.id) as { id: string } | undefined;
      // +1 for the free space; cardless players have no card, so count 0.
      const count = card ? (marksByCard.get(card.id) ?? 0) + 1 : 0;
      const photos = card ? (photosByCard.get(card.id) ?? 0) : 0;
      return { participant: p, markedCount: count, photoCount: photos };
    });

    // Rank: bingo first (earliest bingo_at first), then by marked count desc.
    built.sort((a, b) => {
      if (a.participant.bingo && b.participant.bingo) {
        const ta = a.participant.bingo_at ? new Date(a.participant.bingo_at).getTime() : 0;
        const tb = b.participant.bingo_at ? new Date(b.participant.bingo_at).getTime() : 0;
        return ta - tb;
      }
      if (a.participant.bingo) return -1;
      if (b.participant.bingo) return 1;
      return b.markedCount - a.markedCount;
    });

    setRows(built);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();

    const channel = supabase
      .channel('leaderboard_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'marks' },
        () => load(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'participants' },
        () => load(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  return (
    <div className="min-h-screen">
      <main className="mx-auto max-w-md px-4 pb-20 pt-6">
        <GoBack fallback="/games/bingo" />
        <div className="mb-6 text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-warning/15 text-warning">
            <Trophy className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold">Leaderboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            See who&apos;s leading the way.
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card p-8 text-center">
            <Users className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-semibold">No players yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Be the first to join the game!
            </p>
            <Link
              href="/games/bingo/join"
              className="mt-4 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              Join game
            </Link>
          </div>
        ) : (
          <div className="space-y-2">
            {rows.map((row, i) => {
              const isYou = row.participant.id === participantId;
              const rank = i + 1;
              const pct = Math.round((row.markedCount / 25) * 100);
              return (
                <div
                  key={row.participant.id}
                  className={[
                    'flex items-center gap-3 rounded-xl border bg-card p-3 transition-all',
                    isYou ? 'border-primary ring-1 ring-primary/30' : 'border-border',
                  ].join(' ')}
                >
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg text-sm font-bold">
                    {rank === 1 ? (
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-warning/15 text-warning">
                        <Crown className="h-5 w-5" />
                      </span>
                    ) : rank === 2 ? (
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <Medal className="h-5 w-5" />
                      </span>
                    ) : rank === 3 ? (
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/15 text-accent">
                        <Medal className="h-5 w-5" />
                      </span>
                    ) : (
                      <span className="text-muted-foreground">{rank}</span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold">
                        {row.participant.name}
                      </span>
                      {isYou && (
                        <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary">
                          You
                        </span>
                      )}
                      {row.participant.bingo && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-success/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-success">
                          <Trophy className="h-3 w-3" />
                          Bingo
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bingo-gradient transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                        <Camera className="h-3 w-3" />
                        {row.photoCount}
                      </span>
                      <span className="text-xs font-medium text-muted-foreground">
                        {row.markedCount}/25
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
