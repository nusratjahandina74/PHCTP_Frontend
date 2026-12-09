import { useEffect, useState } from "react";
import { Loading } from "../../components/common.jsx";
import pub from "../../api/publicApi.js";
import { useOrgConfig } from "../../context/OrgConfigContext.jsx";
import { AboutBlock } from "./HomePage.jsx";

// ---------------------------------------------------------------------------
// Dedicated About page (/site/about). Story, mission, vision and leadership
// message plus the multi-image slider (up to 10 images) — all from the CMS
// "About & Slider" tab via GET /api/public/about.
// ---------------------------------------------------------------------------

export default function AboutPage() {
  const { org } = useOrgConfig();
  const [about, setAbout] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    pub.get("/about")
      .then(({ data }) => { if (alive) setAbout(data?.about || {}); })
      .catch(() => { if (alive) setAbout({}); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  if (loading) return <Loading label="Loading…" />;

  // `about` may be null before any content is saved — normalize and use safe
  // optional chaining so the page never throws.
  const safe = about || {};
  const content = (safe.story || safe.missionText || safe.visionText || safe.leadershipMessage || (safe.images?.length || 0))
    ? safe
    : { heading: safe.heading || "About PHCTP", subheading: safe.subheading, story: org?.about };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-10 text-center">
        <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">{content.subheading || "Who we are"}</p>
        <h1 className="text-3xl md:text-4xl font-bold mt-1">{content.heading || "About PHCTP"}</h1>
      </div>
      <AboutBlock about={content} />
    </div>
  );
}
