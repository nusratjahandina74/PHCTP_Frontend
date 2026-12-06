import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { CalendarDays, ArrowLeft, Newspaper } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { Badge } from "../../../components/ui/badge";
import { Loading, EmptyState } from "../../components/common.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";

// ---------------------------------------------------------------------------
// News & events list + detail. All content comes from the CMS (NewsEvent).
// ---------------------------------------------------------------------------

export function NewsPage() {
  const { date } = useOrgConfig();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    pub.get("/news")
      .then(({ data }) => setItems(data.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loading label="Loading news…" />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">News & Events</h1>
        <p className="text-muted-foreground mt-1">Updates from across our programmes and branches.</p>
      </div>

      {items.length === 0 ? (
        <EmptyState title="No news yet" message="There are no published news items or events at the moment." />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((n) => (
            <Link key={n._id} to={`/site/news/${n.slug}`}>
              <Card className="h-full flex flex-col overflow-hidden hover:shadow-md transition-shadow">
                {n.image
                  ? <img src={n.image} alt={n.title} className="h-44 w-full object-cover" />
                  : <div className="h-44 w-full bg-primary/10 flex items-center justify-center"><Newspaper className="h-10 w-10 text-primary/50" /></div>}
                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="capitalize">{n.category || "news"}</Badge>
                    <span className="text-xs text-muted-foreground flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {date(n.publishedAt)}</span>
                  </div>
                  <h2 className="font-semibold mt-2 line-clamp-2">{n.title}</h2>
                  {n.excerpt && <p className="text-sm text-muted-foreground mt-2 line-clamp-3 flex-1">{n.excerpt}</p>}
                  <span className="text-sm text-primary mt-3 font-medium">Read more →</span>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function NewsDetailPage() {
  const { slug } = useParams();
  const { date } = useOrgConfig();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    pub.get(`/news/${slug}`)
      .then(({ data }) => setItem(data.item))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <Loading label="Loading article…" />;
  if (error || !item) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-2xl font-bold mb-2">Article not found</h1>
        <Button asChild variant="outline" className="mt-4"><Link to="/site/news"><ArrowLeft className="h-4 w-4" /> All news</Link></Button>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <Link to="/site/news" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
        <ArrowLeft className="h-4 w-4" /> All news
      </Link>
      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="capitalize">{item.category || "news"}</Badge>
        <span className="text-sm text-muted-foreground flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {date(item.publishedAt)}</span>
      </div>
      <h1 className="text-3xl font-bold mt-3">{item.title}</h1>
      {item.excerpt && <p className="text-lg text-muted-foreground mt-3">{item.excerpt}</p>}
      {item.image && <img src={item.image} alt={item.title} className="w-full rounded-xl my-6" />}
      <div className="prose max-w-none text-muted-foreground leading-relaxed whitespace-pre-line">{item.body}</div>
    </article>
  );
}
