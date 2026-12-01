import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const supabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) as string;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY/PUBLISHABLE_KEY',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: { persistSession: false },
});

export const PHOTOS_BUCKET = 'bingo-photos';

export function photoPath(cardId: string, cellIndex: number): string {
  return `${cardId}/${cellIndex}.jpg`;
}

export function photoUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return supabase.storage.from(PHOTOS_BUCKET).getPublicUrl(path).data.publicUrl;
}

export type Question = {
  id: string;
  text: string;
  created_at: string;
};

export type Participant = {
  id: string;
  name: string;
  bingo: boolean;
  bingo_at: string | null;
  created_at: string;
};

export type Card = {
  id: string;
  participant_id: string;
  cell0: string | null;
  cell1: string | null;
  cell2: string | null;
  cell3: string | null;
  cell4: string | null;
  cell5: string | null;
  cell6: string | null;
  cell7: string | null;
  cell8: string | null;
  cell9: string | null;
  cell10: string | null;
  cell11: string | null;
  cell12: string | null;
  cell13: string | null;
  cell14: string | null;
  cell15: string | null;
  cell16: string | null;
  cell17: string | null;
  cell18: string | null;
  cell19: string | null;
  cell20: string | null;
  cell21: string | null;
  cell22: string | null;
  cell23: string | null;
  cell24: string | null;
  created_at: string;
};

export type Mark = {
  id: string;
  card_id: string;
  cell_index: number;
  photo_path: string | null;
  marked_at: string;
};

export type GameState = {
  id: number;
  status: 'not_started' | 'in_progress' | 'ended';
  admin_code: string;
  updated_at: string;
};

export const CELL_KEYS = [
  'cell0', 'cell1', 'cell2', 'cell3', 'cell4',
  'cell5', 'cell6', 'cell7', 'cell8', 'cell9',
  'cell10', 'cell11', 'cell12', 'cell13', 'cell14',
  'cell15', 'cell16', 'cell17', 'cell18', 'cell19',
  'cell20', 'cell21', 'cell22', 'cell23', 'cell24',
] as const;

export type CellKey = (typeof CELL_KEYS)[number];

export const FREE_INDEX = 12;

export function cardCells(card: Card): (string | null)[] {
  return CELL_KEYS.map((k) => card[k]);
}
