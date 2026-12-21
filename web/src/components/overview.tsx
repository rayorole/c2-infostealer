import { Activity, Clock, Database, HardDrive, Server, Terminal, Users } from "lucide-react";
import type { Stats } from "@/types";
import { formatAge, formatBytes, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";

const KIND_TONE: Record<string, string> = {
  credentials: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  cookies: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  autofill: "border-teal-500/40 bg-teal-500/10 text-teal-300",
  sysinfo: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  browserdb: "border-violet-500/40 bg-violet-500/10 text-violet-300",
  file: "border-zinc-500/40 bg-zinc-500/10 text-zinc-300",
  filelist: "border-zinc-500/40 bg-zinc-500/10 text-zinc-300",
  history: "border-blue-500/40 bg-blue-500/10 text-blue-300",
  screenshot: "border-pink-500/40 bg-pink-500/10 text-pink-300",
  clipboard: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
  wifi: "border-orange-500/40 bg-orange-500/10 text-orange-300",
  processes: "border-lime-500/40 bg-lime-500/10 text-lime-300",
};

const STATUS_TONE: Record<string, string> = {
  ok: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  error: "border-red-500/40 bg-red-500/10 text-red-300",
  queued: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  delivered: "border-sky-500/40 bg-sky-500/10 text-sky-300",
};

function formatUptime(sec: number) {
  if (sec < 60) return `${sec}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ${Math.floor((sec % 3600) / 60)}m`;
  return `${Math.floor(sec / 86400)}d ${Math.floor((sec % 86400) / 3600)}h`;
}

export function Overview({ stats, onSelectAgent }: { stats: Stats | null; onSelectAgent: (id: string) => void }) {
  if (!stats) {
    return (
      <div className="grid h-full place-items-center">
        <div className="text-center">
          <Activity className="mx-auto size-6 text-muted-foreground/50" />
          <p className="mt-2 text-sm text-muted-foreground">loading overview…</p>
        </div>
      </div>
    );
  }

  const kinds = Object.entries(stats.loot_by_kind ?? {}).sort((a, b) => b[1] - a[1]);
  const maxKind = Math.max(1, ...kinds.map(([, n]) => n));
  const pending = stats.commands_by_status?.queued ?? 0;
  const errors = stats.commands_by_status?.error ?? 0;
  const done = stats.commands_by_status?.ok ?? 0;

  return (
    <ScrollArea className="h-full">
      <div className="space-y-4 p-4">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold">Overview</h1>
          <Badge variant="secondary" className="font-mono">
            {stats.agents_online}/{stats.agents_total} online
          </Badge>
          <span className="ml-auto font-mono text-[11px] text-muted-foreground">uptime {formatUptime(stats.uptime)}</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={<Users />}
            label="hosts"
            value={`${stats.agents_online} / ${stats.agents_total}`}
            detail={`${stats.agents_total - stats.agents_online} offline`}
          />
          <StatCard
            icon={<Database />}
            label="loot"
            value={String(stats.loot_count)}
            detail={formatBytes(stats.loot_bytes)}
          />
          <StatCard
            icon={<Terminal />}
            label="commands"
            value={String(stats.commands_total)}
            detail={`${done} ok · ${pending} queued · ${errors} error`}
          />
          <StatCard icon={<Server />} label="server uptime" value={formatUptime(stats.uptime)} detail="local time" />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardContent className="p-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                <HardDrive className="size-3" /> loot by kind
              </div>
              {kinds.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">no loot yet</p>}
              <div className="space-y-2">
                {kinds.map(([kind, count]) => (
                  <div key={kind} className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <Badge variant="outline" className={cn("font-mono", KIND_TONE[kind])}>
                        {kind}
                      </Badge>
                      <span className="ml-auto font-mono text-muted-foreground">{count}</span>
                      <span className="w-16 text-right font-mono text-[10px] text-muted-foreground">
                        {formatBytes(stats.loot_by_kind_bytes?.[kind] ?? 0)}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-primary/80"
                        style={{ width: `${Math.max(4, Math.round((count / maxKind) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-3">
              <div className="mb-2 flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
                <Activity className="size-3" /> recent loot
              </div>
              {stats.recent_loot.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">nothing harvested yet</p>}
              <div className="divide-y">
                {stats.recent_loot.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => onSelectAgent(l.agent)}
                    className="flex w-full items-center gap-2 py-1.5 text-left text-xs hover:bg-accent/50"
                  >
                    <Badge variant="outline" className={cn("shrink-0 font-mono", KIND_TONE[l.kind])}>
                      {l.kind}
                    </Badge>
                    <span className="truncate font-mono">{l.path}</span>
                    <span className="ml-auto shrink-0 font-mono text-[10px] text-muted-foreground">
                      {formatBytes(l.size)} · {formatAge(l.ts)}
                    </span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
              <Clock className="size-3" /> recent commands
            </div>
            {stats.recent_commands.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">no commands issued</p>}
            <div className="divide-y">
              {stats.recent_commands.map((c) => (
                <button
                  key={c.id}
                  onClick={() => onSelectAgent(c.agent)}
                  className="flex w-full items-center gap-2 py-1.5 text-left text-xs hover:bg-accent/50"
                >
                  <span className="font-mono text-muted-foreground">#{c.id}</span>
                  <Badge variant="outline" className="font-mono">
                    {c.kind}
                  </Badge>
                  <span className="truncate font-mono text-muted-foreground">{c.args || "—"}</span>
                  <Badge variant="outline" className={cn("ml-auto shrink-0", STATUS_TONE[c.status])}>
                    {c.status}
                  </Badge>
                  <span className="w-10 shrink-0 text-right font-mono text-[10px] text-muted-foreground">{formatAge(c.ts)}</span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </ScrollArea>
  );
}

function StatCard({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return (
    <Card>
      <CardContent className="p-3">
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wide text-muted-foreground">
          <span className="[&_svg]:size-3">{icon}</span>
          {label}
        </div>
        <p className="mt-1 font-mono text-xl font-semibold">{value}</p>
        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}
