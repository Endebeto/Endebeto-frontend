import { experiencesService, type Experience } from "@/services/experiences.service";
import { hostQueryKeys } from "@/lib/hostQueryKeys";
import { normalizeApiList } from "@/lib/normalizeApiList";

/**
 * U-M9: `GET /experiences/mine` defaults to 50 per page and caps `limit` at
 * 100 (backend `parsePagination` maxLimit), so a single call silently cut
 * hosts off at 50 listings. This pages through until every listing is loaded.
 */
export const MY_EXPERIENCES_PAGE_SIZE = 100;
/** Safety stop: 50 pages × 100 = 5,000 listings. */
const MAX_PAGES = 50;

export async function fetchAllMyExperiences(): Promise<Experience[]> {
  const all: Experience[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await experiencesService.getMyExperiences({
      page,
      limit: MY_EXPERIENCES_PAGE_SIZE,
    });
    const { items, total } = normalizeApiList<Experience>(res.data);
    all.push(...items);
    const done =
      items.length < MY_EXPERIENCES_PAGE_SIZE || (total > 0 && all.length >= total);
    if (done) break;
  }
  return all;
}

/**
 * Shared query for every host page that lists the host's own experiences.
 * All of them use the same key, so they must share this query function.
 */
export const myExperiencesQuery = () => ({
  queryKey: hostQueryKeys.experiences.list(),
  queryFn: fetchAllMyExperiences,
});
