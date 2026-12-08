import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Inbox, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { cn } from "../../lib/utils";
import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "../../components/ui/dialog";

// ---------------------------------------------------------------------------
// Shared building blocks reused by every P3 portal page. Keeping them here
// means the four portals render consistently without duplicating markup.
// ---------------------------------------------------------------------------

// Re-exported so portal pages can pull every primitive — including toasts —
// from this single module.
export { useToast } from "./toast.jsx";

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
      <div className="min-w-0">
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="sm:ml-auto flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SectionCard({ title, description, actions, className, bodyClassName, children }) {
  return (
    <Card className={className}>
      {(title || actions) && (
        <div className="flex items-center gap-3 border-b px-5 py-3">
          <div className="min-w-0">
            {title && <h3 className="font-semibold truncate">{title}</h3>}
            {description && <p className="text-xs text-muted-foreground truncate">{description}</p>}
          </div>
          {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </Card>
  );
}

export function StatCard({ label, value, hint, icon: Icon, accent = "text-primary" }) {
  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
            <Icon className={cn("h-5 w-5", accent)} />
          </div>
        )}
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
          <div className="text-2xl font-bold">{value}</div>
          {hint && <div className="text-xs text-muted-foreground truncate">{hint}</div>}
        </div>
      </div>
    </Card>
  );
}

export function Tabs({ tabs = [], value, onChange }) {
  return (
    <div className="flex flex-wrap gap-1 border-b mb-4">
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          onClick={() => onChange(t.value)}
          className={cn(
            "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors",
            value === t.value ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Spinner({ className }) {
  return <Loader2 className={cn("h-5 w-5 animate-spin text-muted-foreground", className)} />;
}

export function Loading({ label = "Loading…" }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
      <Spinner /> {label}
    </div>
  );
}

export function EmptyState({ title = "Nothing here yet", message, icon: Icon = Inbox, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12">
      <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
        <Icon className="h-6 w-6 text-muted-foreground" />
      </div>
      <p className="font-medium">{title}</p>
      {message && <p className="text-sm text-muted-foreground max-w-sm mt-1">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function DataTable({ columns, rows = [], loading, empty, getRowKey, onRowClick, className, pageSize = 0 }) {
  // Optional client-side pagination. When `pageSize` > 0 and the list is longer
  // than one page, the table shows one page at a time with its own
  // Prev / Next + numbered pager so no dashboard view scrolls endlessly.
  const [page, setPage] = useState(1);
  useEffect(() => { setPage(1); }, [rows.length, pageSize]);

  if (loading) return <Loading />;
  if (!rows.length) return empty || <EmptyState />;

  const pages = pageSize > 0 ? Math.max(1, Math.ceil(rows.length / pageSize)) : 1;
  const current = Math.min(page, pages);
  const visible = pageSize > 0 ? rows.slice((current - 1) * pageSize, current * pageSize) : rows;

  return (
    <div>
      <div className={cn("relative w-full overflow-auto rounded-lg border", className)}>
        <table className="w-full caption-bottom text-sm">
          <thead className="bg-muted/50">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className={cn("h-10 px-3 text-left align-middle font-medium text-muted-foreground whitespace-nowrap", col.headerClassName)}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, i) => (
              <tr
                key={getRowKey ? getRowKey(row) : (row._id || row.id || i)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn("border-t transition-colors", onRowClick && "cursor-pointer hover:bg-muted/50")}
              >
                {columns.map((col) => (
                  <td key={col.key} className={cn("p-3 align-middle", col.className)}>
                    {col.render ? col.render(row) : (row[col.key] ?? "—")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pageSize > 0 && pages > 1 && (
        <Pagination page={current} pages={pages} total={rows.length} onPage={setPage} />
      )}
    </div>
  );
}

// Build a compact, windowed list of page numbers around the active page
// (1 … 4 5 [6] 7 8 … 20) so the pager stays small even with many pages.
const pageWindow = (page, pages) => {
  const wanted = new Set([1, pages, page, page - 1, page + 1]);
  const nums = [...wanted].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out = [];
  let prev = 0;
  for (const n of nums) {
    if (prev && n - prev > 1) out.push("…");
    out.push(n);
    prev = n;
  }
  return out;
};

export function Pagination({ page = 1, pages = 1, total = 0, onPage }) {
  if (!total) return null;
  if (pages <= 1) {
    return (
      <div className="mt-4 text-xs text-muted-foreground">
        {total} record{total === 1 ? "" : "s"}
      </div>
    );
  }
  const items = pageWindow(page, pages);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4 text-sm">
      <span className="text-xs text-muted-foreground">
        Page {page} of {pages} · {total} record{total === 1 ? "" : "s"}
      </span>
      <div className="flex items-center gap-1 flex-wrap">
        <Button variant="outline" size="sm" className="h-8" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft className="h-4 w-4" /> Prev
        </Button>
        {items.map((it, i) =>
          it === "…" ? (
            <span key={`gap-${i}`} className="px-1.5 text-muted-foreground select-none">…</span>
          ) : (
            <Button
              key={it}
              variant={it === page ? "default" : "outline"}
              size="sm"
              className="h-8 min-w-8 px-2"
              onClick={() => onPage(it)}
            >
              {it}
            </Button>
          ),
        )}
        <Button variant="outline" size="sm" className="h-8" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function SearchBar({ value, onChange, placeholder = "Search…", children, onSubmit }) {
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => { e.preventDefault(); onSubmit && onSubmit(); }}
    >
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="pl-8 w-full sm:w-64" />
      </div>
      {children}
    </form>
  );
}

export function FormField({ label, hint, required, className, children }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label className="text-sm font-medium leading-none">
          {label} {required && <span className="text-destructive">*</span>}
        </label>
      )}
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Modal({ open, onClose, title, description, children, footer, size = "lg" }) {
  const width = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-2xl", xl: "max-w-4xl" }[size] || "max-w-2xl";
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose?.()}>
      <DialogContent className={cn(width, "max-h-[90vh] overflow-y-auto")}>
        <DialogHeader>
          {title && <DialogTitle>{title}</DialogTitle>}
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
        >
          {children}
        </motion.div>
        {footer && <div className="flex justify-end gap-2 border-t pt-4">{footer}</div>}
      </DialogContent>
    </Dialog>
  );
}

export function StatusBadge({ status }) {
  const s = String(status || "").toLowerCase();
  const variant =
    ["active", "confirmed", "approved", "completed", "paid", "issued", "published", "present", "verified"].includes(s)
      ? "success"
      : ["pending", "new", "reviewing", "draft", "partial", "unpaid", "late"].includes(s)
        ? "warning"
        : ["inactive", "cancelled", "rejected", "suspended", "absent", "expired", "failed"].includes(s)
          ? "destructive"
          : "secondary";
  return <Badge variant={variant} className="capitalize">{status || "—"}</Badge>;
}

export function money(cfg, amount) {
  return cfg?.money ? cfg.money(amount) : `৳ ${Number(amount || 0).toLocaleString("en-US")}`;
}

// Native <select> wrapper (the shadcn ui/select is Radix-based and needs
// controlled value/onValueChange). Portals use this plain version when a
// native, uncontrolled select is enough.
export function Select({ className, children, ...props }) {
  return (
    <select
      className={cn(
        "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ className, ...props }) {
  return (
    <textarea
      className={cn(
        "flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
