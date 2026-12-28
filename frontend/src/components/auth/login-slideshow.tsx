import { useEffect, useState } from "react"
import { IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"

const INTERVAL_MS = 8000

const FREE = "https://images.unsplash.com/photo-"
// Unsplash+ es de pago: hace falta licencia para publicarlas.
const PLUS = "https://plus.unsplash.com/premium_photo-"

const IMAGES = [
  `${FREE}1609682932589-5ef2bd85980d`,
  `${FREE}1770400770192-05b8b1cdb8fb`,
  `${FREE}1785524447956-112830a0810d`,
  `${PLUS}1677009541467-5a717c4e9dca`,
  `${FREE}1696841750205-1aab62d90bef`,
  `${FREE}1768658141771-3a76623cacd7`,
  `${PLUS}1695016595053-254e4a7a1f29`,
].map((url) => `${url}?q=80&w=1200&auto=format&fit=crop`)

export function LoginSlideshow({ className }: { className?: string }) {
  const [current, setCurrent] = useState(0)
  // Quien pide menos movimiento en su sistema empieza con la foto fija.
  const [playing, setPlaying] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(
      () => setCurrent((index) => (index + 1) % IMAGES.length),
      INTERVAL_MS
    )
    return () => clearInterval(timer)
  }, [playing])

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
        onClick={() => setPlaying(!playing)}
      >
        {playing ? <IconPlayerPause /> : <IconPlayerPlay />}
      </Button>
    </div>
  )
}
