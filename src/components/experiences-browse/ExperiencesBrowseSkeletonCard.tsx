import { EXPERIENCE_BROWSE_COMPACT_CARD_ASPECT } from "@/components/experiences-browse/experiencesBrowseConstants";

export function ExperiencesBrowseSkeletonCard({ compact = false }: { compact?: boolean }) {
  return (
    <div className="animate-pulse">
      <div
        className={`${compact ? EXPERIENCE_BROWSE_COMPACT_CARD_ASPECT : "aspect-[4/5]"} overflow-hidden rounded-2xl bg-surface-container`}
      />
      <div className="space-y-2 px-1 pt-2 pb-1 sm:px-2 sm:pt-2.5">
        <div className="h-4 w-4/5 rounded bg-black/10" />
        <div className="h-3 w-1/2 rounded bg-black/10" />
        <div className="h-4 w-1/3 rounded bg-black/10" />
      </div>
    </div>
  );
}
