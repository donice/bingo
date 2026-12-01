'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase, type GameState } from '@/lib/supabase';

const STORAGE_KEY = 'sm_admin_ok';

export function useAdminAuth() {
  const [authed, setAuthed] = useState(false);
  const [ready, setReady] = useState(false);
  const [gameState, setGameState] = useState<GameState | null>(null);

  const fetchState = useCallback(async () => {
    const { data } = await supabase
      .from('game_state')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (data) setGameState(data as GameState);
  }, []);

  useEffect(() => {
    try {
      setAuthed(localStorage.getItem(STORAGE_KEY) === '1');
    } catch {
      // ignore
    }
    setReady(true);
    fetchState();
  }, [fetchState]);

  const login = useCallback(
    async (code: string): Promise<boolean> => {
      if (!gameState) return false;
      if (code.trim() !== gameState.admin_code) return false;
      try {
        localStorage.setItem(STORAGE_KEY, '1');
      } catch {
        // ignore
      }
      setAuthed(true);
      return true;
    },
    [gameState],
  );

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setAuthed(false);
  }, []);

  return { authed, ready, gameState, login, logout, refresh: fetchState };
}
