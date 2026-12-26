export type MemoryCredential = { playerId: string; token: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PREFIX = "betweenatna:identity:";

/** Slots refer to people on this browser, NOT host/guest positions. */
export function getPlayerIdentity(slot: 1 | 2 = 1): MemoryCredential | null {
  try {
    const stored = JSON.parse(localStorage.getItem(PREFIX + slot) || "null");
    if (stored && UUID.test(stored.playerId) && /^[0-9a-f]{64}$/.test(stored.token)) return stored;
    const identity = { playerId: crypto.randomUUID(), token: [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("") };
    localStorage.setItem(PREFIX + slot, JSON.stringify(identity));
    return identity;
  } catch { return null; }
}

export function rememberRoomIdentity(roomId: string, playerNumber: 1 | 2, identity: MemoryCredential) {
  try { localStorage.setItem(`${PREFIX}room:${roomId}:${playerNumber}`, identity.playerId); } catch { /* optional memory */ }
}

export function getRoomIdentity(roomId: string | undefined, playerNumber: 1 | 2): MemoryCredential | null {
  if (!roomId) return null;
  try {
    const id = localStorage.getItem(`${PREFIX}room:${roomId}:${playerNumber}`);
    for (const slot of [1, 2] as const) {
      const raw = JSON.parse(localStorage.getItem(PREFIX + slot) || "null") as MemoryCredential | null;
      if (raw?.playerId === id && /^[0-9a-f]{64}$/.test(raw.token)) return raw;
    }
  } catch { /* optional memory */ }
  return null;
}