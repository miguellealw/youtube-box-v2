import { AnimatedItem } from "@/components/animated-item"
import { ShortCard } from "@/components/short-card"
import { VideoCard } from "@/components/video-card"
import type { Video } from "@/lib/youtube"

/** The "Popular this week", "Shorts" and "Latest" groups of a category feed. */
export function FeedSections({
  popular: visiblePopular,
  shorts: visibleShorts,
  longForm: visibleLongForm,
  cardProps,
}: {
  popular: Video[]
  shorts: Video[]
  longForm: Video[]
  cardProps: (
    video: Video,
  ) => React.ComponentProps<typeof VideoCard> &
    React.ComponentProps<typeof ShortCard>
}) {
  const hasSectionAboveLatest =
    visiblePopular.length > 0 || visibleShorts.length > 0

  return (
    <>
      {visiblePopular.length > 0 && (
        <AnimatedItem>
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
              Popular this week
            </p>
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
              {visiblePopular.map((video) => (
                <AnimatedItem key={video.videoId}>
                  <div className="grid grid-cols-1 flex-none w-64 sm:w-72">
                    <VideoCard {...cardProps(video)} sizes="288px" />
                  </div>
                </AnimatedItem>
              ))}
            </div>
          </div>
        </AnimatedItem>
      )}

      {visibleShorts.length > 0 && (
        <AnimatedItem>
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
              Shorts
            </p>
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
              {visibleShorts.map((video) => (
                <AnimatedItem key={video.videoId}>
                  <div className="flex-none w-36">
                    <ShortCard {...cardProps(video)} />
                  </div>
                </AnimatedItem>
              ))}
            </div>
          </div>
        </AnimatedItem>
      )}

      {visibleLongForm.length > 0 && (
        <AnimatedItem>
          <div>
            {hasSectionAboveLatest && (
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                Latest
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleLongForm.map((video) => (
                <AnimatedItem key={video.videoId}>
                  <div className="grid grid-cols-1">
                    <VideoCard {...cardProps(video)} />
                  </div>
                </AnimatedItem>
              ))}
            </div>
          </div>
        </AnimatedItem>
      )}
    </>
  )
}
