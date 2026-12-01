'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { NavBar } from '@/components/nav-bar';
import { useParticipant } from '@/hooks/use-participant';
import { useGameState } from '@/hooks/use-game-state';
import { supabase, CELL_KEYS, type Card, type Participant } from '@/lib/supabase';
import { buildCellQuestionIds, pickQuestions } from '@/lib/bingo';

export default function JoinPage() {
  const router = useRouter();
  const { saveParticipant } = useParticipant();
  const { gameState } = useGameState();
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const gameStarted = gameState?.status === 'in_progress';
  const gameEnded = gameState?.status === 'ended';

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      toast.error('Please enter a name with at least 2 characters.');
      return;
    }
    if (trimmed.length > 30) {
      toast.error('Name must be 30 characters or fewer.');
      return;
    }
    if (gameEnded) {
      toast.error('This game has ended.');
      return;
    }

    setSubmitting(true);
    try {
      // Insert participant.
      const { data: partData, error: partError } = await supabase
        .from('participants')
        .insert({ name: trimmed })
        .select()
        .single();
      if (partError) throw partError;
      const participant = partData as Participant;

      // Fetch questions and build a card.
      const { data: questions, error: qError } = await supabase
        .from('questions')
        .select('*');
      if (qError) throw qError;
      if (!questions || questions.length < 24) {
        toast.error('Not enough challenges yet. Ask the admin to add more.');
        await supabase.from('participants').delete().eq('id', participant.id);
        setSubmitting(false);
        return;
      }

      const picked = pickQuestions(questions);
      if (!picked) {
        toast.error('Not enough challenges to build a card.');
        setSubmitting(false);
        return;
      }
      const cells = buildCellQuestionIds(picked);
      const cardInsert: Record<string, string | null> = {
        participant_id: participant.id,
      };
      CELL_KEYS.forEach((k, i) => {
        cardInsert[k] = cells[i];
      });

      const { error: cardError } = await supabase.from('cards').insert(cardInsert);
      if (cardError) throw cardError;

      saveParticipant(participant.id);
      toast.success(`Welcome, ${trimmed}! Here's your card.`);
      router.push('/card');
    } catch (err) {
      console.error(err);
      toast.error('Something went wrong joining the game. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-rose-600/20">
      <NavBar />
      <main className="mx-auto max-w-md px-4 pb-16 pt-6">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        <div className="rounded-2xl border border-border bg-zinc-900 p-6 shadow-sm">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-bold">Join the game</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter your name to get your unique bingo card.
            </p>
          </div>

          {gameEnded ? (
            <div className="rounded-xl bg-muted p-4 text-center text-sm text-muted-foreground">
              This game has ended. Thanks for playing!
            </div>
          ) : (
            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label htmlFor="name" className="mb-1.5 block text-sm font-semibold">
                  Your name
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={30}
                  placeholder="Enter name"
                  autoFocus
                  disabled={submitting}
                  className="text-4xl text-center font-bold w-full rounded-xl border border-zinc-800 bg-zinc-800 px-4 py-3  outline-none ring-ring transition focus:ring-2 disabled:opacity-50"
                />
              </div>

              {!gameStarted && gameState && (
                <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs text-warning">
                  The game hasn&apos;t started yet — you can grab your card early.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-rose-600 px-6 py-3.5 text-base font-semibold text-primary-foreground shadow-md transition-transform active:scale-[0.98]"
          >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Building your card...
                  </>
                ) : (
                  <>Get my card</>
                )}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
