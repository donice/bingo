'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Lock, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminAuth } from '@/hooks/use-admin-auth';

export default function AdminGate() {
  const { login, gameState } = useAdminAuth();
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const ok = await login(code);
    setSubmitting(false);
    if (!ok) {
      toast.error('Incorrect admin code.');
    } else {
      toast.success('Welcome, admin.');
    }
  }

  return (
    <div className="min-h-screen">
      <main className="mx-auto max-w-md px-4 pb-16 pt-10">
        <Link
          href="/"
          className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back home
        </Link>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold">Admin access</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter the admin code to manage the game.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="code" className="mb-1.5 block text-sm font-semibold">
                Admin code
              </label>
              <input
                id="code"
                type="password"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                autoFocus
                disabled={submitting || !gameState}
                className="w-full rounded-xl border border-input bg-background px-4 py-3 text-base outline-none ring-ring transition focus:ring-2 disabled:opacity-50"
                placeholder="Enter code"
              />
            </div>
            <button
              type="submit"
              disabled={submitting || !gameState}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-base font-semibold text-primary-foreground shadow-md transition-transform active:scale-[0.98] disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Checking...
                </>
              ) : (
                <>Enter admin</>
              )}
            </button>
          </form>

          <p className="mt-4 rounded-lg bg-muted px-3 py-2 text-center text-xs text-muted-foreground">
            Default code is <span className="font-mono font-bold">strangersmeet</span> —
            change it from the Game tab once inside.
          </p>
        </div>
      </main>
    </div>
  );
}
