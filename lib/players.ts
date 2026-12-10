import data from '@/players.json';

export type PlayerTicket = {
  code: string;
  path: string;
  date: string;
  quantity: number;
  status: string;
};

export type Player = {
  name: string;
  phone: string;
  email: string;
  tickets: PlayerTicket[];
};

type PlayersFile = {
  event: string;
  total_unique_people: number;
  total_ticket_records: number;
  attendees: Player[];
};

const players = data as PlayersFile;

const playersByCode = new Map<string, Player>();

for (const attendee of players.attendees) {
  for (const ticket of attendee.tickets) {
    playersByCode.set(ticket.code.trim().toUpperCase(), attendee);
  }
}

export function findPlayerByCode(code: string): Player | null {
  const key = code.trim().toUpperCase();
  if (!key) return null;
  return playersByCode.get(key) ?? null;
}

export type QrEntry = {
  name: string;
  code: string;
  path: string;
};

export const eventName: string = players.event;

export const qrEntries: QrEntry[] = players.attendees.flatMap((attendee) =>
  attendee.tickets.map((ticket) => ({
    name: attendee.name,
    code: ticket.code,
    path: ticket.path,
  })),
);

export function chunk<T>(items: T[], size: number): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    pages.push(items.slice(i, i + size));
  }
  return pages;
}
