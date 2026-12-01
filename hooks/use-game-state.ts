'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase, type GameState } from '@/lib/supabase';

export function useGameState() {
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchState = useCallback(async () => {
    const { data, error } = await supabase
      .from('game_state')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (!error && data) setGameState(data as GameState);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchState();

    const channel = supabase
      .channel('game_state_changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_state' },
        () => fetchState(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchState]);

  return { gameState, loading, refresh: fetchState };
}
