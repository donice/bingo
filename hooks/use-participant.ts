'use client';

import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'sm_participant_id';

export function useParticipant() {
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) setParticipantId(stored);
    } catch {
      // ignore
    }
    setReady(true);
  }, []);

  const saveParticipant = useCallback((id: string) => {
    try {
      localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // ignore
    }
    setParticipantId(id);
  }, []);

  const clearParticipant = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setParticipantId(null);
  }, []);

  return { participantId, ready, saveParticipant, clearParticipant };
}
