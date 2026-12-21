import { useMemo, useState } from "react";
import { ArrowUpDown, Copy, Eye, EyeOff, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

const SECRET_COL = /^(password|value|secret|token|key_material|password_value)$/i;

function parseTsv(text: string) {
  const lines = text.split(/\r?\n/).filter((l) => l.length > 0 && !l.startsWith("#"));
  if (lines.length === 0) return { headers: [] as string[], rows: [] as string[][] };
  const headers = lines[0].split("\t");
  const rows = lines.slice(1).map((l) => l.split("\t"));
  return { headers, rows };
}

export function TsvTable({ text, onFlash }: { text: string; onFlash?: (msg: string) => void }) {
  const parsed = useMemo(() => parseTsv(text), [text]);
  const [query, setQuery] = useState("");
  const [hideSecrets, setHideSecrets] = useState(true);
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [copied, setCopied] = useState<number | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);

  const displayed = useMemo(() => {
    const q = query.trim().toLowerCase();
    let rows = parsed.rows.map((r, idx) => ({ r, idx }));
    if (q) rows = rows.filter(({ r }) => r.some((c) => c.toLowerCase().includes(q)));
    if (sortCol !== null) {
      const dir = sortAsc ? 1 : -1;
      rows = [...rows].sort((a, b) => {
        const av = a.r[sortCol] ?? "";
        const bv = b.r[sortCol] ?? "";
        const an = Number(av);
        const bn = Number(bv);
        if (!Number.isNaN(an) && !Number.isNaN(bn) && av !== "" && bv !== "") return (an - bn) * dir;
        return av.localeCompare(bv) * dir;
      });
    }
    return rows;
  }, [parsed.rows, query, sortCol, sortAsc]);

  const limit = 1000;
  const visibleRows = displayed.slice(0, limit);

  const mask = (col: number, value: string) => {
    if (!hideSecrets || !SECRET_COL.test(parsed.headers[col] ?? "")) return value;
    if (!value) return "";
    return "••••••••";
  };

  const copyText = async (s: string, label: string) => {
    try {
      await navigator.clipboard.writeText(s);
      onFlash?.(label);
    } catch {
      onFlash?.("clipboard unavailable");
    }
  };

  if (parsed.headers.length === 0) {
    return <pre className="max-h-[54vh] overflow-auto rounded-md border bg-background/60 p-3 font-mono text-[11px]">{text}</pre>;
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`filter ${parsed.rows.length} rows`}
            className="h-7 pl-7 text-xs"
          />
        </div>
        <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => setHideSecrets((v) => !v)}>
          {hideSecrets ? <Eye /> : <EyeOff />}
          {hideSecrets ? "Show secrets" : "Hide secrets"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-7 text-[11px]"
          onClick={() => {
            const body = displayed.map(({ r }) => r.join("\t")).join("\n");
            void copyText([parsed.headers.join("\t"), body].join("\n"), "table copied");
            setCopiedAll(true);
            window.setTimeout(() => setCopiedAll(false), 1500);
          }}
        >
          <Copy /> {copiedAll ? "Copied" : "Copy table"}
        </Button>
      </div>
      <div className="max-h-[54vh] overflow-auto rounded-md border">
        <Table className="font-mono text-[11px]">
          <TableHeader className="sticky top-0 z-10 bg-card">
            <TableRow>
              {parsed.headers.map((h, i) => (
                <TableHead key={i} className="whitespace-nowrap">
                  <button
                    className="inline-flex items-center gap-1 hover:text-foreground"
                    onClick={() => {
                      if (sortCol === i) {
                        if (sortAsc) setSortAsc(false);
                        else {
                          setSortCol(null);
                          setSortAsc(true);
                        }
                      } else {
                        setSortCol(i);
                        setSortAsc(true);
                      }
                    }}
                  >
                    {h}
                    <ArrowUpDown className={cn("size-3", sortCol === i ? "text-primary" : "opacity-40")} />
                  </button>
                </TableHead>
              ))}
              <TableHead className="w-8" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.map(({ r, idx }) => (
              <TableRow key={idx}>
                {parsed.headers.map((_, col) => (
                  <TableCell key={col} className="max-w-[28rem] truncate whitespace-nowrap">
                    <span title={r[col] ?? ""}>{mask(col, r[col] ?? "")}</span>
                  </TableCell>
                ))}
                <TableCell className="w-8">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-5"
                    title="Copy row"
                    onClick={() => {
                      void copyText(r.join("\t"), "row copied");
                      setCopied(idx);
                      window.setTimeout(() => setCopied(null), 1200);
                    }}
                  >
                    <Copy className={cn("size-3", copied === idx && "text-primary")} />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {visibleRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={parsed.headers.length + 1} className="py-6 text-center text-muted-foreground">
                  no matching rows
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>
          {displayed.length} rows{query && ` matched of ${parsed.rows.length}`}
          {displayed.length > limit && ` · showing first ${limit}`}
        </span>
        <span>{parsed.headers.length} columns</span>
      </div>
    </div>
  );
}
