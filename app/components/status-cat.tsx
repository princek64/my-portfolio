/**
 * My cat, playing with a rope, beside the status line.
 *
 * It's a short clip cut out of a video of him: the carpet and wall are gone, it's
 * in black and white like the photos, and the rope he's playing with stays. It
 * plays forward and then back, so the loop has no jump, and fades where the video
 * cut him off. An animated WebP, since that keeps the see-through background in
 * every browser. With reduced motion it's one still frame.
 *
 * A thin outline (a drop shadow in the text colour) keeps his white paws from
 * disappearing into a white page. It's decoration, so it's hidden from screen readers.
 */
export function StatusCat({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`status-cat inline-flex shrink-0 ${className}`}>
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet="/cats/play-still.webp" />
        {/* An animated image: next/image would turn it into a still one. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/cats/play.webp"
          alt=""
          width={72}
          height={76}
          decoding="async"
          fetchPriority="low"
          className="block h-[76px] w-[72px] [filter:drop-shadow(0_0_0.6px_rgba(0,0,0,0.55))] dark:[filter:drop-shadow(0_0_0.6px_rgba(255,255,255,0.5))]"
        />
      </picture>
    </span>
  );
}
