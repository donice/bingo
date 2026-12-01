'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Loader2,
  PartyPopper,
  RefreshCw,
  Star,
  Trash2,
  Trophy,
} from 'lucide-react';
import { toast } from 'sonner';
import { NavBar } from '@/components/nav-bar';
import { useParticipant } from '@/hooks/use-participant';
import { useGameState } from '@/hooks/use-game-state';
import {
  supabase,
  cardCells,
  photoPath,
  photoUrl,
  PHOTOS_BUCKET,
  type Card,
  type Mark,
  type Participant,
  type Question,
  FREE_INDEX,
} from '@/lib/supabase';
import { compressImage } from '@/lib/photo';
import {
  getCompletedLines,
  GRID_SIZE,
  hasBingo,
  markedSet,
  progressPercent,
} from '@/lib/bingo';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function CardPage() {
  const { participantId, ready } = useParticipant();
  const { gameState, loading: gameStateLoading, refresh: refreshGameState } = useGameState();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [participant, setParticipant] = useState<Participant | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const [questionMap, setQuestionMap] = useState<Map<string, string>>(new Map());
  const [marks, setMarks] = useState<Set<number>>(new Set([FREE_INDEX]));
  const [photoPaths, setPhotoPaths] = useState<Map<number, string>>(new Map());
  const [detailIndex, setDetailIndex] = useState<number | null>(null);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingIndexRef = useRef<number | null>(null);
  const celebratedRef = useRef(false);

  const loadData = useCallback(async () => {
    if (!participantId) return;
    setLoading(true);
    setLoadError(false);
    try {
      const { data: part, error: partErr } = await supabase
        .from('participants')
        .select('*')
        .eq('id', participantId)
        .maybeSingle();
      if (partErr) throw partErr;
      if (!part) {
        setParticipant(null);
        setCard(null);
        setPhotoPaths(new Map());
        setLoading(false);
        return;
      }
      setParticipant(part as Participant);
      // Already celebrated in a previous session — don't re-fire confetti
      // or overwrite bingo_at on reload.
      if ((part as Participant).bingo) {
        celebratedRef.current = true;
      }

      const { data: cardRow, error: cardErr } = await supabase
        .from('cards')
        .select('*')
        .eq('participant_id', participantId)
        .maybeSingle();
      if (cardErr) throw cardErr;
      if (!cardRow) {
        setCard(null);
        setLoading(false);
        return;
      }
      setCard(cardRow as Card);

      // Fetch question texts for this card.
      const cellQs = cardCells(cardRow as Card).filter((id): id is string => !!id);
      if (cellQs.length) {
        const { data: qs, error: qErr } = await supabase
          .from('questions')
          .select('id, text')
          .in('id', cellQs);
        if (qErr) throw qErr;
        const map = new Map<string, string>();
        (qs as Question[] | null)?.forEach((q) => map.set(q.id, q.text));
        setQuestionMap(map);
      }

      // Fetch marks (with proof photo paths).
      const { data: markRows, error: markErr } = await supabase
        .from('marks')
        .select('cell_index, photo_path')
        .eq('card_id', (cardRow as Card).id);
      if (markErr) throw markErr;
      const rows = (markRows as Mark[] | null) ?? [];
      setMarks(markedSet(rows.map((m) => m.cell_index)));
      setPhotoPaths(
        new Map(
          rows
            .filter((m): m is Mark & { photo_path: string } => !!m.photo_path)
            .map((m) => [m.cell_index, m.photo_path]),
        ),
      );
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoadError(true);
      setLoading(false);
    }
  }, [participantId]);

  useEffect(() => {
    if (ready) loadData();
  }, [ready, loadData]);

  // Realtime marks subscription.
  useEffect(() => {
    if (!card) return;
    const channel = supabase
      .channel(`card_${card.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'marks', filter: `card_id=eq.${card.id}` },
        (payload) => {
          const newMark = payload.new as Mark;
          setMarks((prev) => new Set(prev).add(newMark.cell_index));
          setPhotoPaths((prev) => {
            if (!newMark.photo_path) return prev;
            const next = new Map(prev);
            next.set(newMark.cell_index, newMark.photo_path);
            return next;
          });
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'marks', filter: `card_id=eq.${card.id}` },
        (payload) => {
          const upd = payload.new as Mark;
          setPhotoPaths((prev) => {
            const next = new Map(prev);
            if (upd.photo_path) next.set(upd.cell_index, upd.photo_path);
            else next.delete(upd.cell_index);
            return next;
          });
        },
      )
      .on(
        'postgres_changes',
        { event: 'DELETE', schema: 'public', table: 'marks', filter: `card_id=eq.${card.id}` },
        (payload) => {
          const oldMark = payload.old as Mark;
          setMarks((prev) => {
            const next = new Set(prev);
            next.delete(oldMark.cell_index);
            return next;
          });
          setPhotoPaths((prev) => {
            const next = new Map(prev);
            next.delete(oldMark.cell_index);
            return next;
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [card]);

  const bingo = useMemo(() => hasBingo(marks), [marks]);
  const completedLines = useMemo(
    () => (bingo ? getCompletedLines(marks) : []),
    [bingo, marks],
  );
  const winCells = useMemo(() => new Set(completedLines.flat()), [completedLines]);

  // Detect a NEW bingo and persist + celebrate. celebratedRef guards against
  // re-firing on reload (it is set during loadData when participant.bingo
  // is already true in the DB).
  useEffect(() => {
    if (bingo && !celebratedRef.current && participantId) {
      celebratedRef.current = true;
      fireConfetti();
      supabase
        .from('participants')
        .update({ bingo: true, bingo_at: new Date().toISOString() })
        .eq('id', participantId)
        .then(({ error }) => {
          if (error) console.error(error);
        });
      toast.success('BINGO! You completed a line!', { duration: 6000 });
    }
  }, [bingo, participantId]);

  const markingLocked = gameState?.status !== 'in_progress';

  function openCamera(index: number) {
    if (markingLocked) return;
    pendingIndexRef.current = index;
    fileInputRef.current?.click();
  }

  function onFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const index = pendingIndexRef.current;
    e.target.value = '';
    pendingIndexRef.current = null;
    if (!file || index === null) return;
    void capturePhoto(index, file);
  }

  // Marking a square = snapping a photo. Upload to Storage, then upsert the
  // mark row with the storage path so the card can render it.
  async function capturePhoto(index: number, file: File) {
    if (!card) return;
    setUploadingIndex(index);
    try {
      const blob = await compressImage(file);
      if (!blob) {
        toast.error("That image couldn't be read — try another photo.");
        return;
      }

      const path = photoPath(card.id, index);
      const { error: uploadErr } = await supabase.storage
        .from(PHOTOS_BUCKET)
        .upload(path, blob, { contentType: 'image/jpeg', upsert: true });
      if (uploadErr) throw uploadErr;

      const { error: markErr } = await supabase
        .from('marks')
        .upsert({ card_id: card.id, cell_index: index, photo_path: path }, {
          onConflict: 'card_id,cell_index',
        });
      if (markErr && markErr.code !== '23505') throw markErr;

      const next = new Set(marks).add(index);
      setMarks(next);
      const nextPhotos = new Map(photoPaths);
      nextPhotos.set(index, path);
      setPhotoPaths(nextPhotos);
      setDetailIndex(null);
      toast.success('Photo saved — square marked complete.');
    } catch (err) {
      console.error(err);
      toast.error("Couldn't save your photo. Check your connection and retry.");
    } finally {
      setUploadingIndex(null);
    }
  }

  async function unmarkCell(index: number) {
    if (!card) return;
    const wasBingo = bingo;
    const existingPath = photoPaths.get(index) ?? photoPath(card.id, index);

    const next = new Set(marks);
    next.delete(index);
    setMarks(next);
    const nextPhotos = new Map(photoPaths);
    nextPhotos.delete(index);
    setPhotoPaths(nextPhotos);

    const { error } = await supabase
      .from('marks')
      .delete()
      .eq('card_id', card.id)
      .eq('cell_index', index);
    if (error) {
      setMarks((prev) => new Set(prev).add(index));
      toast.error('Could not unmark that square.');
      return;
    }

    // Best-effort: drop the proof photo once the mark is gone.
    await supabase.storage.from(PHOTOS_BUCKET).remove([existingPath]);

    // If unmarking broke the win, clear bingo so the leaderboard stays honest.
    if (wasBingo && !hasBingo(next)) {
      celebratedRef.current = false;
      setParticipant((p) => (p ? { ...p, bingo: false, bingo_at: null } : p));
      const { error: bingoErr } = await supabase
        .from('participants')
        .update({ bingo: false, bingo_at: null })
        .eq('id', participantId);
      if (bingoErr) console.error(bingoErr);
    }
  }

  if (!ready || loading) {
    return (
      <div className="min-h-screen">
        <NavBar />
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen">
        <NavBar />
        <main className="mx-auto max-w-md px-4 pt-10 text-center">
          <div className="rounded-2xl border border-border bg-card p-8">
            <AlertCircle className="mx-auto mb-2 h-8 w-8 text-destructive" />
            <p className="text-base font-semibold">Couldn&apos;t load your card</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Check your connection and try again.
            </p>
            <button
              onClick={() => loadData()}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (!participantId || !participant || !card) {
    return (
      <div className="min-h-screen">
        <NavBar />
        <main className="mx-auto max-w-md px-4 pt-10 text-center">
          <div className="rounded-2xl border border-border bg-card p-8">
            <p className="text-base font-semibold">You haven&apos;t joined yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Join the game to get your own bingo card.
            </p>
            <Link
              href="/join"
              className="mt-4 inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
            >
              Join game
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const cells = cardCells(card);
  const markedCount = marks.size;
  const pct = progressPercent(markedCount);

  const detailMarked = detailIndex !== null && marks.has(detailIndex);
  const detailPhoto =
    detailIndex !== null ? photoUrl(photoPaths.get(detailIndex)) : null;
  const detailText =
    detailIndex !== null && detailIndex !== FREE_INDEX
      ? questionMap.get(cells[detailIndex] ?? '') ?? ''
      : '';
  const detailBusy = detailIndex !== null && uploadingIndex === detailIndex;

  return (
    <div className="min-h-screen bg-purple-600/20">
      <NavBar />
      <main className="mx-auto max-w-md px-4 pb-20 pt-4">
        <Link
          href="/"
          className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        {/* Header */}
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
              Player
            </p>
            <h1 className="text-4xl font-bold">{participant.name}</h1>
          </div>
          <Link
            href="/leaderboard"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-xs font-bold text-foreground hover:bg-secondary border-4 border-black"
          >
            <Trophy className="h-4 w-4" />
            Leaderboard
          </Link>
        </div>

        {/* Game status cues */}
        {!gameStateLoading && gameState?.status === 'not_started' && (
          <div className="mb-4 rounded-xl bg-warning/10 p-3 text-sm font-medium text-warning">
            Waiting for the game to start — you can read challenges now, marking
            unlocks when the admin starts the game.
          </div>
        )}
        {!gameStateLoading && gameState?.status === 'ended' && (
          <div className="mb-4 rounded-xl bg-muted p-3 text-sm font-medium text-muted-foreground">
            The game has ended — marking is locked.
          </div>
        )}
        {!gameStateLoading && !gameState && (
          <div className="mb-4 flex items-center justify-between gap-2 rounded-xl bg-destructive/10 p-3 text-sm font-medium text-destructive">
            <span>Couldn&apos;t load game status.</span>
            <button
              onClick={() => refreshGameState()}
              className="rounded-lg bg-destructive/10 px-2.5 py-1 text-xs font-bold hover:bg-destructive/20"
            >
              Retry
            </button>
          </div>
        )}

        {/* Progress */}
        <div className="mb-4 rounded-xl border border-border bg-card p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
            <span className="text-muted-foreground">
              {markedCount} / 25 squares
            </span>
            <span className={bingo ? 'text-success' : 'text-rose-900'}>{pct}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bingo-gradient transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Bingo banner */}
        {bingo && (
          <div className="mb-4 flex items-center gap-2 rounded-xl bg-success/15 p-3 text-success animate-slide-up">
            <PartyPopper className="h-5 w-5 animate-bingo" />
            <p className="text-sm font-bold">
              {completedLines.length > 1
                ? `BINGO! ${completedLines.length} lines completed!`
                : 'BINGO! You completed a line!'}
            </p>
          </div>
        )}

        {/* Grid */}
        <div
          className="grid border-4 border-black"
          style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}
        >
          {cells.map((qId, i) => {
            const isFree = i === FREE_INDEX;
            const marked = marks.has(i);
            const onWinLine = winCells.has(i);
            const text = isFree ? 'FREE' : questionMap.get(qId ?? '') ?? '?';
            const photoSrc = photoUrl(photoPaths.get(i));
            const uploading = uploadingIndex === i;
            return (
              <button
                key={i}
                onClick={() => {
                  if (!isFree) setDetailIndex(i);
                }}
                disabled={isFree}
                className={[
                  'relative flex aspect-square items-center justify-center overflow-hidden border p-1 text-center transition-all active:scale-95',
                  isFree
                    ? 'border-accent bg-accent text-accent-foreground cursor-default'
                    : marked
                      ? [
                          'border-primary text-primary-foreground shadow-sm',
                          photoSrc ? '' : 'bg-primary',
                          onWinLine ? 'ring-2 ring-success' : '',
                        ].join(' ')
                      : 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-muted',
                ].join(' ')}
              >
                {photoSrc && (
                  <>
                    <img
                      src={photoSrc}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                      loading="lazy"
                    />
                    <span aria-hidden className="absolute inset-0 bg-black/50" />
                  </>
                )}
                {uploading && (
                  <span className="absolute inset-0 z-10 flex items-center justify-center bg-black/50">
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                  </span>
                )}
                {marked && !isFree && (
                  <span className="absolute right-1 top-1 z-10 text-success-foreground drop-shadow-sm">
                    <Star className="h-3 w-3 fill-current" />
                  </span>
                )}
                <span
                  className={[
                    'relative z-[1] line-clamp-4 leading-tight',
                    photoSrc ? 'text-[9px] font-semibold text-white drop-shadow-sm' : '',
                    isFree ? 'text-[11px] font-extrabold tracking-wide' : '',
                    !photoSrc && !isFree ? 'text-[9px] font-medium' : '',
                  ].join(' ')}
                >
                  {text}
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          Tap a square, then snap a photo with the person to mark it complete.
          Complete any row, column, or diagonal to win.
        </p>
      </main>

      {/* Challenge detail */}
      <Dialog
        open={detailIndex !== null}
        onOpenChange={(open) => {
          if (!open) setDetailIndex(null);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Challenge</DialogTitle>
            <DialogDescription className="text-base leading-snug text-foreground">
              {detailText}
            </DialogDescription>
          </DialogHeader>

          {detailPhoto && (
            <img
              src={detailPhoto}
              alt="Proof photo"
              className="h-44 w-full rounded-xl border border-border object-cover"
            />
          )}

          <div
            className={[
              'rounded-lg px-2 py-2 text-xs ',
              detailMarked
                ? 'bg-success/15 text-success'
                : 'bg-muted text-muted-foreground',
            ].join(' ')}
          >
            {detailMarked
              ? detailPhoto
                ? 'Marked complete — photo proof attached'
                : 'Marked complete'
              : 'Not marked yet, Snap a photo with the person to mark it'}
          </div>

          {markingLocked && (
            <p className="rounded-lg bg-warning/10 px-3 py-2 text-xs font-medium text-warning">
              {gameState?.status === 'ended'
                ? 'The game has ended — marking is locked.'
                : "Marking unlocks when the game starts."}
            </p>
          )}

          <DialogFooter className="gap-2 sm:justify-between">
            <button
              onClick={() => setDetailIndex(null)}
              className="rounded-full border-4 border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted"
            >
              Close
            </button>
            <div className="flex gap-2">
              {detailMarked && (
                <button
                  disabled={markingLocked || detailBusy}
                  onClick={() => {
                    const i = detailIndex;
                    setDetailIndex(null);
                    if (i !== null) void unmarkCell(i);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Undo
                </button>
              )}
              <button
                disabled={markingLocked || detailBusy}
                onClick={() => {
                  if (detailIndex !== null) openCamera(detailIndex);
                }}
                className={[
                  'w-full inline-flex items-center justify-center gap-2 rounded-full border-4 border-yellow-600 bg-yellow-400 px-6 py-3.5 text-yellow-900 text-base font-bold text-primary-foreground shadow-md transition-transform active:scale-[0.98]',
                  markingLocked || detailBusy
                    ? 'cursor-not-allowed bg-muted text-muted-foreground'
                    : 'bg-primary text-primary-foreground shadow-md',
                ].join(' ')}
              >
                {detailBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : detailMarked ? (
                  <>
                    <Camera className="h-4 w-4" />
                    Replace photo
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4" />
                    Snap photo to mark
                  </>
                )}
              </button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onFilePicked}
      />
    </div>
  );
}

function fireConfetti() {
  const colors = ['#16a37b', '#f97316', '#3b82f6', '#facc15', '#ec4899'];
  for (let i = 0; i < 60; i++) {
    const el = document.createElement('div');
    el.className = 'confetti';
    el.style.left = Math.random() * 100 + 'vw';
    el.style.background = colors[Math.floor(Math.random() * colors.length)];
    el.style.animationDelay = Math.random() * 0.5 + 's';
    el.style.animationDuration = 2 + Math.random() * 2 + 's';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 5000);
  }
}
