import { Link } from "react-router"

import { buttonVariants } from "@/components/ui/button"

const PHOTO =
  "https://images.unsplash.com/photo-1771261799195-466eb30d9669?q=80&auto=format&fit=crop"

/** Siempre oscura, sin importar el tema: el texto va sobre una foto negra. */
export function NotFoundPage() {
  return (
    <main className="dark relative isolate flex min-h-svh flex-col items-center justify-between gap-64 overflow-hidden bg-black px-6 py-12 text-center text-foreground">
      {/* En vertical se ve completa para no cortar los faros. */}
      <img
        src={`${PHOTO}&w=1920`}
        srcSet={`${PHOTO}&w=960 960w, ${PHOTO}&w=1920 1920w, ${PHOTO}&w=2560 2560w`}
        sizes="100vw"
        alt=""
        className="absolute inset-0 -z-10 size-full object-cover portrait:object-contain"
      />
      <div>
        <p className="font-heading text-7xl font-semibold sm:text-8xl">404</p>
        <h1 className="mt-2 font-heading text-2xl font-semibold sm:text-3xl">
          Te saliste de la vía
        </h1>
      </div>
      <div className="flex flex-col items-center gap-4">
        <p className="text-muted-foreground">
          Esta página no existe o cambió de dirección.
        </p>
        <Link to="/" className={buttonVariants({ size: "lg" })}>
          Volver al inicio
        </Link>
      </div>
    </main>
  )
}
