// Session persistence for rejoining active games
const KEY = "betweenatna:session";
const MAX_AGE_MS = 4 * 60 * 60 * 1000; // 4 hours

export interface SavedSession {
  roomId: string;
  roomCode: string;
  playerNumber: 1 | 2;
  playerName: string;
  partnerName?: string;
  timestamp: number;
}

export const saveSession = (s: Omit<SavedSession, "timestamp">) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...s, timestamp: Date.now() }));
  } catch { /* storage unavailable: ignore */ }
};

export const loadSession = (): SavedSession | null => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as SavedSession;
    if (!s?.roomId || !s?.timestamp) return null;
    if (Date.now() - s.timestamp > MAX_AGE_MS) {
      localStorage.removeItem(KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
};

export const clearSession = () => {
  try { localStorage.removeItem(KEY); } catch { /* storage unavailable: ignore */ }
};

// ---- Device memory: which rooms this device already belongs to ----
const DEVICE_KEY = "betweenatna:devices";
const DEVICE_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface RoomMembership {
  roomId: string;
  roomCode: string;
  playerNumber: 1 | 2;
  playerName: string;
  timestamp: number;
}

type MembershipMap = Record<string, RoomMembership>;

const readMemberships = (): MembershipMap => {
  try {
    const raw = localStorage.getItem(DEVICE_KEY);
    if (!raw) return {};
    const map = JSON.parse(raw) as MembershipMap;
    const now = Date.now();
    const fresh: MembershipMap = {};
    Object.entries(map || {}).forEach(([code, m]) => {
      if (m?.timestamp && now - m.timestamp < DEVICE_MAX_AGE_MS) fresh[code] = m;
    });
    return fresh;
  } catch {
    return {};
  }
};

export const saveRoomMembership = (m: Omit<RoomMembership, "timestamp">) => {
  try {
    const map = readMemberships();
    map[m.roomCode.toUpperCase()] = { ...m, roomCode: m.roomCode.toUpperCase(), timestamp: Date.now() };
    localStorage.setItem(DEVICE_KEY, JSON.stringify(map));
  } catch { /* storage unavailable: ignore */ }
};

export const getRoomMembership = (roomCode: string): RoomMembership | null => {
  if (!roomCode) return null;
  return readMemberships()[roomCode.toUpperCase()] || null;
};


// ---- Invite tokens: guarantee a device always rejoins its original slot ----
const INVITE_KEY = "betweenatna:invites"; // host side: roomCode -> token
const CLAIM_KEY = "betweenatna:claims";   // guest side: `${code}:${token}` -> claim

const readMap = <T,>(key: string): Record<string, T> => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Record<string, T>) : {};
  } catch {
    return {};
  }
};

const writeMap = (key: string, map: Record<string, unknown>) => {
  try { localStorage.setItem(key, JSON.stringify(map)); } catch { /* storage unavailable: ignore */ }
};

const randomToken = () =>
  Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);

/** Stable invite token for a room (created once per device/room, reused for every share). */
export const getOrCreateInviteToken = (roomCode: string): string => {
  const code = (roomCode || "").toUpperCase();
  if (!code) return "";
  const map = readMap<string>(INVITE_KEY);
  if (!map[code]) {
    map[code] = randomToken();
    writeMap(INVITE_KEY, map);
  }
  return map[code];
};

export interface SlotClaim {
  roomCode: string;
  token: string;
  playerNumber: 1 | 2;
  playerName?: string;
  roomId?: string;
  timestamp: number;
}

const claimKey = (roomCode: string, token: string) => `${(roomCode || "").toUpperCase()}:${token}`;

/** Remember that this device owns a given slot in a room, tied to the invite token. */
export const saveSlotClaim = (c: Omit<SlotClaim, "timestamp">) => {
  if (!c.token || !c.roomCode) return;
  const map = readMap<SlotClaim>(CLAIM_KEY);
  const key = claimKey(c.roomCode, c.token);
  map[key] = { ...map[key], ...c, roomCode: c.roomCode.toUpperCase(), timestamp: Date.now() };
  // prune stale claims (24h)
  const now = Date.now();
  Object.keys(map).forEach(k => {
    if (!map[k]?.timestamp || now - map[k].timestamp > DEVICE_MAX_AGE_MS) delete map[k];
  });
  writeMap(CLAIM_KEY, map);
};

export const getSlotClaim = (roomCode: string, token: string): SlotClaim | null => {
  if (!roomCode || !token) return null;
  const c = readMap<SlotClaim>(CLAIM_KEY)[claimKey(roomCode, token)];
  if (!c?.timestamp || Date.now() - c.timestamp > DEVICE_MAX_AGE_MS) return null;
  return c;
};
