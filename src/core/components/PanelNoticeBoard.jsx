import { useEffect, useState } from "react";
import { Megaphone } from "lucide-react";
import { SectionCard, Loading } from "./common.jsx";
import pub from "../api/publicApi.js";
import { useOrgConfig } from "../context/OrgConfigContext.jsx";

// Panel-scoped Notice Board. It fetches ONLY the notices targeted at this panel
// (?panel=public|school|training|medical|donor) — so each portal sees exactly
// the notices the Super Admin addressed to it, and never another panel's.
export default function PanelNoticeBoard({ panel, title = "Notice Board" }) {
  const { date } = useOrgConfig();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    pub.get("/news", { params: { panel } })
      .then((r) => {
        if (!alive) return;
        const list = r.data?.items || [];
        setItems(list.filter((n) => String(n.category || "").toLowerCase() === "notice"));
      })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [panel]);

  return (
    <SectionCard title={title}>
      {loading ? (
        <Loading label="Loading notices…" />
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No notices right now.</p>
      ) : (
        <ul className="divide-y">
          {items.map((n) => (
            <li key={n._id} className="flex items-start gap-3 py-3">
              <div className="h-8 w-8 rounded-lg bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Megaphone className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{n.title}</p>
                {n.excerpt && <p className="text-xs text-muted-foreground line-clamp-2">{n.excerpt}</p>}
                <span className="text-xs text-muted-foreground">{date(n.publishedAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
