import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGameRoom } from "@/hooks/useGameRoom";
import { loadSession, saveSession } from "@/lib/session";

const mocks = vi.hoisted(() => ({ from: vi.fn(), removeChannel: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  from: mocks.from,
  channel: () => { const channel = { on: () => channel, subscribe: () => channel }; return channel; },
  removeChannel: mocks.removeChannel,
} }));
vi.mock("@/lib/pairNotebook", () => ({ enterNotebookRoom: vi.fn(), roomMemoryCredential: vi.fn() }));

const session = { roomId: "room-1", roomCode: "ABCDEF", playerNumber: 1 as const, playerName: "mohammed", timestamp: Date.now() };
const room = { id: "room-1", room_code: "ABCDEF", player1_name: "mohammed", player2_name: "samira", phase: "round-result", current_round: 1 };
function query(result: unknown) {
  const chain: any = { select: vi.fn(() => chain), eq: vi.fn(() => chain), neq: vi.fn(() => chain), update: vi.fn(() => chain), maybeSingle: vi.fn().mockResolvedValue(result) };
  mocks.from.mockReturnValue(chain);
  return chain;
}
beforeEach(() => { vi.clearAllMocks(); localStorage.clear(); saveSession(session); });
afterEach(cleanup);

describe("active room recovery", () => {
  it("keeps the saved room on temporary connection failure", async () => {
    query({ data: null, error: new Error("offline") });
    const { result } = renderHook(() => useGameRoom());
    await act(async () => { await expect(result.current.restoreSession(session)).rejects.toThrow("offline"); });
    expect(loadSession()?.roomId).toBe(session.roomId);
    expect(result.current.room).toBeNull();
  });
  it("restores the host's verdict room and original role", async () => {
    query({ data: room, error: null });
    const { result } = renderHook(() => useGameRoom());
    await act(async () => { await result.current.restoreSession(session); });
    expect(result.current.room?.phase).toBe("round-result");
    expect(result.current.playerNumber).toBe(1);
    expect(result.current.isRoomActive()).toBe(true);
  });
  it("restores the guest without turning them into the host", async () => {
    query({ data: room, error: null });
    const { result } = renderHook(() => useGameRoom());
    await act(async () => { await result.current.restoreSession({ ...session, playerNumber: 2, playerName: "samira" }); });
    expect(result.current.playerNumber).toBe(2);
    expect(result.current.room?.id).toBe(session.roomId);
  });
  it("does not reattach a cancelled restoration", async () => {
    query({ data: room, error: null });
    const { result } = renderHook(() => useGameRoom());
    await act(async () => { await result.current.restoreSession(session, () => false); });
    expect(result.current.room).toBeNull();
    expect(result.current.isRoomActive()).toBe(false);
  });
  it("rejects a different player's session before attaching the room", async () => {
    query({ data: room, error: null });
    const { result } = renderHook(() => useGameRoom());
    await act(async () => { await expect(result.current.restoreSession({ ...session, playerName: "other" })).rejects.toThrow("mismatch"); });
    expect(result.current.room).toBeNull();
  });
  it("prevents late continuation from reopening a departed room", async () => {
    query({ data: room, error: null });
    const { result } = renderHook(() => useGameRoom());
    await act(async () => { await result.current.restoreSession(session); });
    const chain = query({ data: null, error: null });
    await act(async () => { await expect(result.current.updateRoom({ phase: "answering" })).rejects.toThrow("This game has ended"); });
    expect(chain.neq).toHaveBeenCalledWith("phase", "abandoned");
    act(() => result.current.leaveRoom());
    expect(result.current.isRoomActive()).toBe(false);
    expect(loadSession()).toBeNull();
  });
});