import { useEffect } from "react"
import { IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { useSlideshowStore } from "@/stores/slideshow-store"

const INTERVAL_MS = 8000

const UNSPLASH = "https://images.unsplash.com/photo-"

const IMAGES = [
  `${UNSPLASH}1609682932589-5ef2bd85980d`,
  `${UNSPLASH}1770400770192-05b8b1cdb8fb`,
  `${UNSPLASH}1785524447956-112830a0810d`,
  `${UNSPLASH}1696841750205-1aab62d90bef`,
  `${UNSPLASH}1768658141771-3a76623cacd7`,
].map((url) => `${url}?q=80&w=1200&auto=format&fit=crop`)

export function LoginSlideshow({ className }: { className?: string }) {
  const {
    index: saved,
    playing,
    next: advance,
    togglePlaying,
  } = useSlideshowStore()
  // Por si se guardó una posición que ya no existe al quitar fotos.
  const current = saved % IMAGES.length

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => advance(IMAGES.length), INTERVAL_MS)
    return () => clearInterval(timer)
  }, [playing, advance])

  // Solo existen la que sale, la visible y la siguiente (ya precargando).
  const previous = (current - 1 + IMAGES.length) % IMAGES.length
  const next = (current + 1) % IMAGES.length

  return (
    <div className={cn("relative overflow-hidden bg-primary", className)}>
      {IMAGES.map(
        (src, index) =>
          [previous, current, next].includes(index) && (
            <img
              key={src}
              src={src}
              alt=""
              draggable={false}
              // "lazy" evita descargarlas en móvil, donde el panel no se ve.
              loading="lazy"
              className={cn(
                "absolute inset-0 size-full object-cover transition-opacity duration-1500 ease-in-out motion-reduce:transition-none",
                index === current ? "opacity-100" : "opacity-0"
              )}
            />
          )
      )}
      <Button
        variant="secondary"
        size="icon-sm"
        className="absolute end-4 bottom-4"
        aria-label={playing ? "Pausar fotos" : "Reanudar fotos"}
        onClick={togglePlaying}
      >
        {playing ? <IconPlayerPause /> : <IconPlayerPlay />}
      </Button>
    </div>
  )
}
