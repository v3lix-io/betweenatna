import { supabase } from "@/integrations/supabase/client";
import { getPlayerIdentity, getRoomIdentity, rememberRoomIdentity, type MemoryCredential } from "./playerIdentity";

export async function enterNotebookRoom(body: Record<string, unknown>) {
  const credential = getPlayerIdentity(1);
  if (!credential) return null;
  const { data, error } = await supabase.functions.invoke("memory-room", { body: { ...body, credential } });
  if (error) {
    if (error.context instanceof Response && error.context.status === 409) throw new Error("Room unavailable");
    return null; // Optional service failures never prevent legacy gameplay.
  }
  if (!data?.room || ![1, 2].includes(data.playerNumber)) return null;
  rememberRoomIdentity(data.room.id, data.playerNumber, credential);
  return data;
}

export function roomMemoryCredential(roomId: string | undefined, playerNumber: 1 | 2): MemoryCredential | null {
  return getRoomIdentity(roomId, playerNumber);
}