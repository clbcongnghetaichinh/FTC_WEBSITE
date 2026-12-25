import { cn } from "@/lib/utils"
import type { DungSpotId } from "@/lib/mascot"
import type { DungPose } from "./dung-model"

/**
 * An empty box on the page where Dung stands. Its size sets Dung's size: he stands on its
 * bottom edge, with room above his head for the speech bubble.
 * `face`: -1 turns Dung toward content on his left (the viewer's left), 1 toward the right.
 * `fallback`: shows the 2D drawing here while the 3D model loads, or when 3D can't run.
 */
export function DungSpot({
  id,
  pose,
  face = 0,
  fallback = false,
  className,
}: {
  id: DungSpotId
  pose: DungPose
  face?: -1 | 0 | 1
  fallback?: boolean
  className?: string
}) {
  return (
    <div
      data-dung-spot={id}
      data-dung-pose={pose}
      data-dung-face={face}
      aria-hidden
      className={cn("relative", className)}
    >
      {fallback && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/mascot/dung.webp"
          alt=""
          className="dung-fallback absolute inset-x-0 bottom-0 mx-auto h-[78%] w-auto object-contain"
        />
      )}
    </div>
  )
}
