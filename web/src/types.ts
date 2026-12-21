export type SysInfo = {
  host: string;
  user: string;
  domain?: string;
  os: string;
  arch: string;
  ips: string[] | null;
  interval: number;
  version?: string;
};

export type Agent = {
  id: string;
  info: SysInfo;
  first_seen: number;
  last_seen: number;
  online: boolean;
  sleep: number;
  pending: number;
  loot: number;
};

export type Loot = {
  id: number;
  agent: string;
  path: string;
  kind: string;
  size: number;
  sha256: string;
  ts: number;
};

export type CommandLog = {
  id: number;
  agent: string;
  kind: string;
  args: string;
  status: string;
  output: string;
  ts: number;
  attempts?: number;
  delivered_at?: number;
  exit_code?: number;
};

export type Stats = {
  agents_total: number;
  agents_online: number;
  loot_count: number;
  loot_bytes: number;
  loot_by_kind: Record<string, number>;
  loot_by_kind_bytes: Record<string, number>;
  commands_total: number;
  commands_by_status: Record<string, number>;
  recent_loot: Loot[];
  recent_commands: CommandLog[];
  uptime: number;
};

export type AgentDetail = {
  id: string;
  info: SysInfo;
  first_seen: number;
  last_seen: number;
  online: boolean;
  sleep: number;
  loot: Loot[];
  commands: CommandLog[];
};
