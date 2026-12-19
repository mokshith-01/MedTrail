import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";
import { Image } from "@/components/ui/image";

/**
 * Official Meditrail logo.
 *
 * Renders the uploaded logo artwork exactly as supplied: original pixels,
 * proportions and colours on its own white ground. The artwork is a 16:9 canvas
 * with the lockup centred inside it; the crop below only trims that surrounding
 * white margin with CSS, so the mark itself is never altered. `size` is the
 * height of the visible lockup.
 */
const ART = { w: 2688, h: 1512 };
const CROP = { x: 378, y: 454, w: 1932, h: 606 };

export default function Logo({ size = 30, dark = false, showWordmark = true, className }) {
  if (!BRAND.logoUrl) {
    return (
      <span className={cn("inline-flex items-center gap-3", className)}>
        {showWordmark ? (
          <span
            className="wordmark leading-none"
            style={{ fontSize: size * 0.62, color: dark ? "#FFFFFF" : BRAND.palette.teal }}
          >
            {BRAND.name}
          </span>
        ) : (
          <span className="sr-only">{BRAND.displayName}</span>
        )}
      </span>
    );
  }

  const scale = size / CROP.h;
  const platePad = dark ? Math.max(3, Math.round(size * 0.2)) : 0;

  return (
    <span
      className={cn("inline-flex shrink-0 items-center", className)}
      style={{
        padding: platePad,
        borderRadius: dark ? Math.round(size * 0.26) : 0,
        background: dark ? "#FFFFFF" : undefined,
      }}
    >
      <span
        className="relative block overflow-hidden"
        style={{ width: Math.ceil(CROP.w * scale), height: size }}
      >
        <Image
          src={BRAND.logoUrl}
          alt={BRAND.displayName}
          fittingType="fill"
          className="absolute block max-w-none object-cover"
          style={{
            left: Math.floor(-CROP.x * scale),
            top: Math.floor(-CROP.y * scale),
            width: Math.ceil(ART.w * scale),
            height: Math.ceil(ART.h * scale),
          }}
        />
      </span>
    </span>
  );
}