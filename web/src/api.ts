import type { Agent, AgentDetail, CommandLog, Loot, Stats } from "./types";

export class AuthError extends Error {}

let token = "";

export function setToken(t: string) {
  token = t;
}

function headers(extra: Record<string, string> = {}) {
  return token ? { Authorization: `Bearer ${token}`, ...extra } : extra;
}

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, { ...init, headers: headers(init.headers as Record<string, string>) });
  if (res.status === 401) throw new AuthError("unauthorized");
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  agents: () => req<{ agents: Agent[] }>("/agents"),
  agent: (id: string) => req<AgentDetail>(`/agents/${id}`),
  deleteAgent: (id: string) => req<void>(`/agents/${id}`, { method: "DELETE" }),
  command: (id: string, kind: string, args: string) =>
    req<CommandLog>(`/agents/${id}/command`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, args }),
    }),
  loot: (id: number) => req<{ loot: Loot; text: string }>(`/loot/${id}`),
  stats: () => req<Stats>("/stats"),
  health: () => req<{ ok: boolean; ts: number }>("/health"),
};

export async function downloadLoot(item: Loot) {
  const res = await fetch(`/api/loot/${item.id}/raw`, { headers: headers() });
  if (!res.ok) throw new Error(`download failed: ${res.status}`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = item.path.split("/").pop() || `loot-${item.id}`;
  a.click();
  URL.revokeObjectURL(url);
}
