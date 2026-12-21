import { useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUp,
  Camera,
  Clipboard,
  Cookie,
  Database,
  Eye,
  File,
  FileArchive,
  FileText,
  Folder,
  FolderOpen,
  Globe,
  HardDrive,
  History,
  KeyRound,
  List,
  Search,
  Wifi,
} from "lucide-react";
import type { Loot } from "@/types";
import { formatBytes, formatAge, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";

type Dir = { dirs: Map<string, Dir>; files: Loot[] };

function buildTree(loot: Loot[]): Dir {
  const root: Dir = { dirs: new Map(), files: [] };
  for (const item of loot) {
    const parts = item.path.split("/").filter(Boolean);
    let node = root;
    for (const part of parts.slice(0, -1)) {
      let next = node.dirs.get(part);
      if (!next) {
        next = { dirs: new Map(), files: [] };
        node.dirs.set(part, next);
      }
      node = next;
    }
    node.files.push({ ...item, path: parts.slice(-1)[0] ?? item.path });
  }
  return root;
}

function nodeAt(root: Dir, path: string[]): Dir | null {
  let node = root;
  for (const seg of path) {
    const next = node.dirs.get(seg);
    if (!next) return null;
    node = next;
  }
  return node;
}

function iconFor(loot: Loot, name: string) {
  if (loot.kind === "credentials") return <KeyRound className="size-3.5 text-emerald-400" />;
  if (loot.kind === "cookies") return <Cookie className="size-3.5 text-amber-400" />;
  if (loot.kind === "autofill") return <Database className="size-3.5 text-teal-400" />;
  if (loot.kind === "sysinfo") return <HardDrive className="size-3.5 text-sky-400" />;
  if (loot.kind === "browserdb") return <Globe className="size-3.5 text-violet-400" />;
  if (loot.kind === "history") return <History className="size-3.5 text-blue-400" />;
  if (loot.kind === "screenshot") return <Camera className="size-3.5 text-pink-400" />;
  if (loot.kind === "clipboard") return <Clipboard className="size-3.5 text-cyan-400" />;
  if (loot.kind === "wifi") return <Wifi className="size-3.5 text-orange-400" />;
  if (loot.kind === "processes") return <List className="size-3.5 text-lime-400" />;
  if (/\.(tsv|csv|txt|log|json|sql|conf|env)$/i.test(name)) return <FileText className="size-3.5 text-zinc-400" />;
  if (/\.(zip|gz|tar|7z|rar)$/i.test(name)) return <FileArchive className="size-3.5 text-orange-400" />;
  return <File className="size-3.5 text-zinc-400" />;
}

const kindBadge: Record<string, string> = {
  credentials: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  cookies: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  autofill: "border-teal-500/40 bg-teal-500/10 text-teal-300",
  sysinfo: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  browserdb: "border-violet-500/40 bg-violet-500/10 text-violet-300",
  filelist: "border-zinc-500/40 bg-zinc-500/10 text-zinc-300",
  file: "border-zinc-500/40 bg-zinc-500/10 text-zinc-300",
  history: "border-blue-500/40 bg-blue-500/10 text-blue-300",
  screenshot: "border-pink-500/40 bg-pink-500/10 text-pink-300",
  clipboard: "border-cyan-500/40 bg-cyan-500/10 text-cyan-300",
  wifi: "border-orange-500/40 bg-orange-500/10 text-orange-300",
  processes: "border-lime-500/40 bg-lime-500/10 text-lime-300",
};

export function Explorer({
  loot,
  onPreview,
  onDownload,
}: {
  loot: Loot[];
  onPreview: (l: Loot) => void;
  onDownload: (l: Loot) => void;
}) {
  const [path, setPath] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const tree = useMemo(() => buildTree(loot), [loot]);

  const dir = nodeAt(tree, path) ?? tree;
  const dirs = [...dir.dirs.keys()].sort((a, b) => a.localeCompare(b));
  const files = [...dir.files].sort((a, b) => a.path.localeCompare(b.path));

  const q = query.trim().toLowerCase();
  const hits = q ? loot.filter((l) => l.path.toLowerCase().includes(q)) : [];

  return (
    <div className="flex min-h-0 flex-col rounded-xl border bg-card">
      <div className="flex items-center gap-2 border-b p-2">
        <Button variant="ghost" size="icon" className="size-7" disabled={path.length === 0} onClick={() => setPath(path.slice(0, -1))}>
          <ArrowUp />
        </Button>
        <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto font-mono text-xs">
          <button className="shrink-0 rounded px-1 py-0.5 text-muted-foreground hover:bg-accent" onClick={() => setPath([])}>
            /
          </button>
          {path.map((seg, i) => (
            <span key={i} className="flex shrink-0 items-center gap-0.5">
              <button className="rounded px-1 py-0.5 hover:bg-accent" onClick={() => setPath(path.slice(0, i + 1))}>
                {seg}
              </button>
              <span className="text-muted-foreground">/</span>
            </span>
          ))}
          {path.length === 0 && <span className="px-1 text-muted-foreground">agent root</span>}
        </div>
        <div className="relative ml-auto w-56 shrink-0">
          <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="search all loot" className="h-7 pl-7 text-xs" />
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        {q ? (
          <div className="divide-y">
            {hits.length === 0 && <p className="p-6 text-center text-xs text-muted-foreground">no matches for “{query}”</p>}
            {hits.map((l) => (
              <FileRow key={l.id} loot={l} name={l.path} onPreview={onPreview} onDownload={onDownload} />
            ))}
          </div>
        ) : (
          <div className="divide-y">
            {dirs.length === 0 && files.length === 0 && (
              <p className="p-6 text-center text-xs text-muted-foreground">empty directory</p>
            )}
            {dirs.map((name) => (
              <button
                key={name}
                onClick={() => setPath([...path, name])}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs hover:bg-accent/60"
              >
                <FolderOpen className="size-3.5 shrink-0 text-amber-300/80" />
                <span className="truncate font-mono">{name}</span>
                <span className="ml-auto text-[10px] text-muted-foreground">{dir.dirs.get(name)!.files.length + dir.dirs.get(name)!.dirs.size} items</span>
              </button>
            ))}
            {files.map((l) => (
              <FileRow key={l.id} loot={l} name={l.path} onPreview={onPreview} onDownload={onDownload} />
            ))}
          </div>
        )}
      </ScrollArea>

      <div className="flex items-center gap-2 border-t px-3 py-1.5 text-[11px] text-muted-foreground">
        <Folder className="size-3" />
        {dirs.length} folders · {files.length} files{q && ` · ${hits.length} matches`}
      </div>
    </div>
  );
}

function FileRow({
  loot,
  name,
  onPreview,
  onDownload,
}: {
  loot: Loot;
  name: string;
  onPreview: (l: Loot) => void;
  onDownload: (l: Loot) => void;
}) {
  return (
    <div className="group flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-accent/60">
      {iconFor(loot, name)}
      <button className="min-w-0 flex-1 truncate text-left font-mono" onClick={() => onPreview(loot)} title={name}>
        {name}
      </button>
      <Badge variant="outline" className={cn("hidden shrink-0 font-mono sm:inline-flex", kindBadge[loot.kind])}>
        {loot.kind}
      </Badge>
      <span className="w-16 shrink-0 text-right text-[10px] text-muted-foreground">{formatBytes(loot.size)}</span>
      <span className="w-10 shrink-0 text-right text-[10px] text-muted-foreground">{formatAge(loot.ts)}</span>
      <Button variant="ghost" size="icon" className="size-6 opacity-0 group-hover:opacity-100" onClick={() => onPreview(loot)}>
        <Eye />
      </Button>
      <Button variant="ghost" size="icon" className="size-6" onClick={() => onDownload(loot)}>
        <ArrowDownToLine />
      </Button>
    </div>
  );
}
