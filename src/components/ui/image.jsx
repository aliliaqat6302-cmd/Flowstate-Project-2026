import * as React from "react"
import { cn } from "@/lib/utils"

// A local, inline SVG placeholder — no external host involved, unlike the
// original component which fell back to an image hosted on wixstatic.com.
const FALLBACK_IMAGE_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' fill='%23e2e8f0'/%3E%3Cpath d='M30 65l15-18 12 14 8-10 15 14z' fill='%2394a3b8'/%3E%3Ccircle cx='38' cy='38' r='7' fill='%2394a3b8'/%3E%3C/svg%3E"

/**
 * Simple image component with a graceful fallback when `src` is missing or
 * fails to load. No external CDN/media-transform dependency — just a plain
 * <img>, object-fit controlled via `fittingType`.
 */
const Image = React.forwardRef(({ src, fittingType = "fill", className, ...props }, ref) => {
  const [imgSrc, setImgSrc] = React.useState(src)

  React.useEffect(() => {
    setImgSrc(src)
  }, [src])

  return (
    <img
      ref={ref}
      src={imgSrc || FALLBACK_IMAGE_URL}
      onError={() => setImgSrc(FALLBACK_IMAGE_URL)}
      className={cn(fittingType === "fit" ? "object-contain" : "object-cover", className)}
      {...props}
    />
  )
})
Image.displayName = "Image"

export { Image }
