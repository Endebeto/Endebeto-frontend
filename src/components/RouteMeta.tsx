import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";
import { DEFAULT_DESCRIPTION, metaForPath } from "@/lib/routeMeta";

/**
 * P2-23: per-route <title>, description and robots. Pages can still render
 * their own <Helmet> (e.g. ExperienceDetail); the deeper one wins.
 * The rules live in `lib/routeMeta.ts`.
 */
export function RouteMeta() {
  const { pathname } = useLocation();
  const meta = metaForPath(pathname);
  return (
    <Helmet>
      <title>{meta.title}</title>
      <meta name="description" content={meta.description ?? DEFAULT_DESCRIPTION} />
      {meta.noindex && <meta name="robots" content="noindex, nofollow" />}
    </Helmet>
  );
}
