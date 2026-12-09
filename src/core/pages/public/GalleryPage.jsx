import { useEffect, useState } from "react";
import { Loading } from "../../components/common.jsx";
import pub from "../../api/publicApi.js";
import { GalleryGrid } from "./HomePage.jsx";

// ---------------------------------------------------------------------------
// Dedicated Gallery page (/site/gallery). A clean 4-column grid of photo cards
// (image + heading + paragraph), each clickable for a lightbox view. Every item
// is managed from the CMS "Gallery" tab via GET /api/public/gallery.
// ---------------------------------------------------------------------------

export default function GalleryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    pub.get("/gallery")
      .then(({ data }) => { if (alive) setItems(data?.items || []); })
      .catch(() => {})
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  if (loading) return <Loading label="Loading gallery…" />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-10 text-center">
        <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">Moments &amp; memories</p>
        <h1 className="text-3xl md:text-4xl font-bold mt-1">Gallery</h1>
      </div>
      <GalleryGrid items={items} limit={0} />
    </div>
  );
}
