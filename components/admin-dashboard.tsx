'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Loader2,
  LogOut,
  Pencil,
  Play,
  Plus,
  Square,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  supabase,
  cardCells,
  photoUrl,
  type Card,
  type GameState,
  type Mark,
  type Participant,
  type Question,
} from '@/lib/supabase';
import { clearAllPhotos } from '@/lib/photo';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type Tab = 'game' | 'questions' | 'participants' | 'leaderboard' | 'proofs';

export default function AdminDashboard() {
  const { logout, refresh } = useAdminAuth();
  const [tab, setTab] = useState<Tab>('game');

  return (
    <div className="min-h-screen bg-muted/30">
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bingo-gradient text-white text-xs font-bold">
              A
            </span>
            <span className="text-sm font-bold">Admin Dashboard</span>
          </div>
          <button
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pb-20 pt-4">
        {/* Tabs */}
        <div className="mb-4 flex gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1">
          {(
            [
              { id: 'game', label: 'Game' },
              { id: 'questions', label: 'Questions' },
              { id: 'participants', label: 'Players' },
              { id: 'leaderboard', label: 'Leaderboard' },
              { id: 'proofs', label: 'Proofs' },
            ] as { id: Tab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={[
                'flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                tab === t.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              ].join(' ')}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'game' && <GameTab refresh={refresh} />}
        {tab === 'questions' && <QuestionsTab />}
        {tab === 'participants' && <ParticipantsTab />}
        {tab === 'leaderboard' && <LeaderboardTab />}
        {tab === 'proofs' && <ProofsTab />}
      </main>
    </div>
  );
}

/* ---------- Game tab ---------- */

function GameTab({
  refresh,
}: {
  refresh: () => Promise<void>;
}) {
  const { gameState } = useAdminAuth();
  const [newCode, setNewCode] = useState('');
  const [busy, setBusy] = useState(false);

  if (!gameState) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  async function setStatus(status: GameState['status']) {
    setBusy(true);
    const { error } = await supabase
      .from('game_state')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', 1);
    setBusy(false);
    if (error) {
      toast.error('Could not update game status.');
    } else {
      toast.success(
        status === 'in_progress'
          ? 'Game started!'
          : status === 'ended'
            ? 'Game ended.'
            : 'Game reset to not started.',
      );
      await refresh();
    }
  }

  async function updateCode(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newCode.trim();
    if (trimmed.length < 4) {
      toast.error('Code must be at least 4 characters.');
      return;
    }
    setBusy(true);
    const { error } = await supabase
      .from('game_state')
      .update({ admin_code: trimmed, updated_at: new Date().toISOString() })
      .eq('id', 1);
    setBusy(false);
    if (error) {
      toast.error('Could not update admin code.');
    } else {
      toast.success('Admin code updated.');
      setNewCode('');
      await refresh();
    }
  }

  const status = gameState.status;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
          Game status
        </h2>
        <div className="mt-3 flex items-center gap-2">
          <span
            className={[
              'inline-flex h-3 w-3 rounded-full',
              status === 'in_progress'
                ? 'animate-pulse bg-success'
                : status === 'ended'
                  ? 'bg-destructive'
                  : 'bg-muted-foreground',
            ].join(' ')}
          />
          <span className="text-lg font-bold capitalize">
            {status === 'in_progress'
              ? 'In progress'
              : status === 'ended'
                ? 'Ended'
                : 'Not started'}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {status !== 'in_progress' && (
            <button
              onClick={() => setStatus('in_progress')}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-success px-4 py-3 text-sm font-semibold text-success-foreground transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              Start game
            </button>
          )}
          {status === 'in_progress' && (
            <button
              onClick={() => setStatus('ended')}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-destructive px-4 py-3 text-sm font-semibold text-destructive-foreground transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              <Square className="h-4 w-4" />
              End game
            </button>
          )}
          {status === 'ended' && (
            <button
              onClick={() => setStatus('not_started')}
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-sm font-semibold transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              Reset to not started
            </button>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">
          Admin code
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Current code: <span className="font-mono font-bold">{gameState.admin_code}</span>
        </p>
        <form onSubmit={updateCode} className="mt-3 flex gap-2">
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            placeholder="New admin code"
            className="flex-1 rounded-xl border border-input bg-background px-4 py-2.5 text-sm outline-none ring-ring transition focus:ring-2"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            Update
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-warning/30 bg-warning/10 p-5">
        <h2 className="text-sm font-bold text-warning">Reset all data</h2>
        <p className="mt-1 text-sm text-warning/80">
          This permanently deletes all participants, cards, and marks. Questions are
          kept. Use only between events.
        </p>
        <ResetDataButton />
      </div>
    </div>
  );
}

function ResetDataButton() {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function doReset() {
    setBusy(true);
    // marks + cards cascade-delete with participants; delete participants.
    const { error } = await supabase.from('participants').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    setBusy(false);
    setConfirming(false);
    if (error) {
      toast.error('Could not reset data.');
    } else {
      await clearAllPhotos();
      toast.success('All participant data cleared.');
    }
  }

  if (!confirming) {
    return (
      <button
        onClick={() => setConfirming(true)}
        className="mt-3 inline-flex items-center gap-2 rounded-xl border border-warning bg-card px-4 py-2.5 text-sm font-semibold text-warning"
      >
        <Trash2 className="h-4 w-4" />
        Reset all data
      </button>
    );
  }

  return (
    <div className="mt-3 flex gap-2">
      <button
        onClick={doReset}
        disabled={busy}
        className="inline-flex items-center gap-2 rounded-xl bg-destructive px-4 py-2.5 text-sm font-semibold text-destructive-foreground disabled:opacity-50"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        Confirm reset
      </button>
      <button
        onClick={() => setConfirming(false)}
        className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-semibold"
      >
        Cancel
      </button>
    </div>
  );
}

/* ---------- Questions tab ---------- */

function QuestionsTab() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [newText, setNewText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('questions')
      .select('*')
      .order('created_at', { ascending: true });
    setQuestions((data as Question[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newText.trim();
    if (trimmed.length < 3) {
      toast.error('Challenge must be at least 3 characters.');
      return;
    }
    if (trimmed.length > 140) {
      toast.error('Challenge must be 140 characters or fewer.');
      return;
    }
    setAdding(true);
    const { error } = await supabase.from('questions').insert({ text: trimmed });
    setAdding(false);
    if (error) {
      toast.error('Could not add challenge.');
    } else {
      toast.success('Challenge added.');
      setNewText('');
      await load();
    }
  }

  async function deleteQuestion(id: string) {
    const { error } = await supabase.from('questions').delete().eq('id', id);
    if (error) {
      toast.error('Could not delete challenge.');
    } else {
      toast.success('Challenge deleted.');
      await load();
    }
  }

  async function saveEdit(id: string) {
    const trimmed = editText.trim();
    if (trimmed.length < 3) {
      toast.error('Challenge must be at least 3 characters.');
      return;
    }
    const { error } = await supabase.from('questions').update({ text: trimmed }).eq('id', id);
    if (error) {
      toast.error('Could not save changes.');
    } else {
      toast.success('Challenge updated.');
      setEditingId(null);
      await load();
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4">
        <form onSubmit={addQuestion} className="flex gap-2">
          <input
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Add a new challenge..."
            maxLength={140}
            className="flex-1 rounded-xl border border-input bg-background px-4 py-2.5 text-sm outline-none ring-ring transition focus:ring-2"
          />
          <button
            type="submit"
            disabled={adding}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </form>
        <p className="mt-2 text-xs text-muted-foreground">
          {questions.length} challenge{questions.length === 1 ? '' : 's'} · need at least 24
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-2">
          {questions.map((q, i) => (
            <div
              key={q.id}
              className="flex items-start gap-3 rounded-xl border border-border bg-card p-3"
            >
              <span className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold text-muted-foreground">
                {i + 1}
              </span>
              {editingId === q.id ? (
                <div className="flex-1 space-y-2">
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                    rows={2}
                    className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none ring-ring transition focus:ring-2"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => saveEdit(q.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Save
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold"
                    >
                      <X className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="flex-1 text-sm">{q.text}</p>
                  <div className="flex flex-shrink-0 gap-1">
                    <button
                      onClick={() => {
                        setEditingId(q.id);
                        setEditText(q.text);
                      }}
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteQuestion(q.id)}
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </>
              )}
            </div>
          ))}
          {questions.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No challenges yet. Add some above.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Participants tab ---------- */

function ParticipantsTab() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('participants')
      .select('*')
      .order('created_at', { ascending: true });
    setParticipants((data as Participant[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const channel = supabase
      .channel('admin_participants')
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

  async function removeParticipant(id: string) {
    const { error } = await supabase.from('participants').delete().eq('id', id);
    if (error) {
      toast.error('Could not remove player.');
    } else {
      toast.success('Player removed.');
      await load();
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-muted-foreground">
        <Users className="h-4 w-4" />
        {participants.length} player{participants.length === 1 ? '' : 's'}
      </div>
      {participants.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No players have joined yet.
        </p>
      ) : (
        participants.map((p) => (
          <div
            key={p.id}
            className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
              {p.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold">{p.name}</p>
              <p className="text-xs text-muted-foreground">
                Joined {new Date(p.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
            {p.bingo && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-bold uppercase text-success">
                <Trophy className="h-3 w-3" />
                Bingo
              </span>
            )}
            <button
              onClick={() => removeParticipant(p.id)}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))
      )}
    </div>
  );
}

/* ---------- Leaderboard tab ---------- */

type LbRow = { participant: Participant; markedCount: number };

function LeaderboardTab() {
  const [rows, setRows] = useState<LbRow[]>([]);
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
    const cardByP = new Map(
      (cards ?? []).map((c) => [(c as { participant_id: string }).participant_id, c]),
    );
    const { data: marks } = await supabase.from('marks').select('card_id, cell_index');
    const marksByCard = new Map<string, number>();
    (marks ?? []).forEach((m) => {
      const mc = m as { card_id: string; cell_index: number };
      marksByCard.set(mc.card_id, (marksByCard.get(mc.card_id) ?? 0) + 1);
    });

    const built: LbRow[] = (participants as Participant[]).map((p) => {
      const card = cardByP.get(p.id) as { id: string } | undefined;
      const count = card ? (marksByCard.get(card.id) ?? 0) + 1 : 1;
      return { participant: p, markedCount: count };
    });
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
      .channel('admin_leaderboard')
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

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        No players yet.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {rows.map((row, i) => {
        const pct = Math.round((row.markedCount / 25) * 100);
        return (
          <div
            key={row.participant.id}
            className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
          >
            <span
              className={[
                'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-sm font-bold',
                i === 0
                  ? 'bg-warning/15 text-warning'
                  : 'bg-muted text-muted-foreground',
              ].join(' ')}
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-bold">{row.participant.name}</span>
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
                    className="h-full rounded-full bingo-gradient"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-xs font-medium text-muted-foreground">
                  {row.markedCount}/25
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Proofs tab ---------- */

type Proof = { cellIndex: number; url: string; text: string };
type ProofRow = { participant: Participant; proofs: Proof[] };

function ProofsTab() {
  const [rows, setRows] = useState<ProofRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<
    { url: string; name: string; text: string } | null
  >(null);

  const load = useCallback(async () => {
    setLoading(true);
    const [participantsRes, cardsRes, marksRes, questionsRes] = await Promise.all([
      supabase.from('participants').select('*').order('created_at', { ascending: true }),
      supabase.from('cards').select('*'),
      supabase
        .from('marks')
        .select('card_id, cell_index, photo_path')
        .not('photo_path', 'is', null),
      supabase.from('questions').select('id, text'),
    ]);

    const participants = (participantsRes.data ?? []) as Participant[];
    const cards = (cardsRes.data ?? []) as Card[];
    const cardByP = new Map(cards.map((c) => [c.participant_id, c.id]));
    const cellsByCard = new Map(cards.map((c) => [c.id, cardCells(c)]));
    const questionText = new Map(
      ((questionsRes.data ?? []) as Question[]).map((q) => [q.id, q.text]),
    );

    const proofsByCard = new Map<string, Proof[]>();
    ((marksRes.data ?? []) as Pick<Mark, 'card_id' | 'cell_index' | 'photo_path'>[]).forEach(
      (m) => {
        if (!m.photo_path) return;
        const url = photoUrl(m.photo_path);
        if (!url) return;
        const qId = cellsByCard.get(m.card_id)?.[m.cell_index];
        const list = proofsByCard.get(m.card_id) ?? [];
        list.push({
          cellIndex: m.cell_index,
          url,
          text: qId ? questionText.get(qId) ?? '' : '',
        });
        proofsByCard.set(m.card_id, list);
      },
    );

    const built: ProofRow[] = [];
    participants.forEach((p) => {
      const cardId = cardByP.get(p.id);
      const proofs = cardId ? (proofsByCard.get(cardId) ?? []) : [];
      if (proofs.length) {
        proofs.sort((a, b) => a.cellIndex - b.cellIndex);
        built.push({ participant: p, proofs });
      }
    });

    setRows(built);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
    const channel = supabase
      .channel('admin_proofs')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'marks' },
        () => load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-8 text-center">
        <Camera className="mx-auto mb-2 h-7 w-7 text-muted-foreground" />
        <p className="text-sm font-semibold">No photo proofs yet</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Photos players submit while marking squares show up here.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {rows.map((row) => (
          <div
            key={row.participant.id}
            className="rounded-2xl border border-border bg-card p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-sm font-bold">{row.participant.name}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
                <Camera className="h-3 w-3" />
                {row.proofs.length}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {row.proofs.map((proof) => (
                <button
                  key={proof.cellIndex}
                  onClick={() =>
                    setPreview({
                      url: proof.url,
                      name: row.participant.name,
                      text: proof.text,
                    })
                  }
                  className="relative aspect-square overflow-hidden rounded-lg border border-border bg-muted transition-transform active:scale-95"
                  title={proof.text}
                >
                  <img
                    src={proof.url}
                    alt={proof.text}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  <span className="absolute bottom-0.5 right-0.5 rounded bg-black/60 px-1 text-[9px] font-bold text-white">
                    {proof.cellIndex + 1}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Dialog open={preview !== null} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{preview?.name}</DialogTitle>
          </DialogHeader>
          {preview && (
            <>
              <img
                src={preview.url}
                alt={preview.text}
                className="max-h-[60vh] w-full rounded-xl border border-border object-contain"
              />
              <p className="text-sm font-medium text-foreground">{preview.text}</p>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
