/**
 * Strap visuals shared by the admin and the watch page.
 *
 * Two-piece strap photos (upper piece, lower piece with the holes) and the
 * "watch without strap" image are transparent PNGs on the SAME canvas (e.g.
 * 600x900). Placing the upper piece half a canvas above the watch and the
 * lower piece half a canvas below lines the strap ends up under the lugs.
 */

/** Strap shown as its two pieces side by side, or its single photo. */
export function StrapThumb({ strap, className = "", imgClassName = "" }) {
  if (strap?.image_upper && strap?.image_lower) {
    return (
      <span className={`flex items-center justify-center gap-[6%] ${className}`}>
        <img src={strap.image_upper} alt="" className={`h-full w-[45%] object-contain ${imgClassName}`} loading="lazy" />
        <img src={strap.image_lower} alt="" className={`h-full w-[45%] object-contain ${imgClassName}`} loading="lazy" />
      </span>
    );
  }
  return (
    <span className={`flex items-center justify-center ${className}`}>
      <img src={strap?.image ?? strap?.image_upper} alt="" className={`h-full w-full object-contain ${imgClassName}`} loading="lazy" />
    </span>
  );
}

/** True when a watch head and a strap can be assembled automatically. */
export const canAssemble = (headImg, strap) => Boolean(headImg && strap?.image_upper && strap?.image_lower);

/**
 * The watch head assembled on a two-piece strap. Fills its (square) parent:
 * the full composite is 1 canvas wide and 2 canvases tall; we show its middle
 * part so the watch stays large and the strap runs off the top and bottom.
 */
export function WatchOnStrap({ headImg, strap, alt = "", onClick }) {
  return (
    <div className="relative h-full w-full overflow-hidden" onClick={onClick}>
      {/* composite: height 150% of the frame (shows 2/3 of it), width = height / 3 */}
      <div className="absolute left-1/2 top-[-25%] aspect-[1/3] h-[150%] -translate-x-1/2">
        <img src={strap.image_upper} alt="" className="absolute left-0 top-0 h-1/2 w-full object-contain" />
        <img src={strap.image_lower} alt="" className="absolute left-0 top-1/2 h-1/2 w-full object-contain" />
        {/* the watch head on top so the strap ends tuck under the lugs */}
        <img src={headImg} alt={alt} className="absolute left-0 top-1/4 h-1/2 w-full object-contain" />
      </div>
    </div>
  );
}
