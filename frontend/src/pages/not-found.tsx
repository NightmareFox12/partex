import { Link } from "react-router"

import { buttonVariants } from "@/components/ui/button"

const PHOTO =
  "https://images.unsplash.com/photo-1771261799195-466eb30d9669?q=80&auto=format&fit=crop"

/** Siempre oscura, sin importar el tema: el texto va sobre una foto negra. */
export function NotFoundPage() {
  return (
    <main className="dark relative isolate grid min-h-svh grid-rows-2 overflow-hidden bg-black px-6 text-center text-foreground">
      {/* El carro está un 0,6 % a la izquierda en la foto: se compensa aquí.
          En vertical se ve completa, con los bordes difuminados. */}
      <img
        src={`${PHOTO}&w=1920`}
        srcSet={`${PHOTO}&w=960 960w, ${PHOTO}&w=1920 1920w, ${PHOTO}&w=2560 2560w`}
        sizes="100vw"
        alt=""
        draggable={false}
        className="absolute inset-0 -z-10 size-full translate-x-[0.6%] scale-[1.015] object-cover portrait:my-auto portrait:aspect-video portrait:h-auto portrait:mask-y-from-70%"
      />
      {/* Las dos mitades se separan según el alto de la foto, para que el
          404 quede entre los faros y el mensaje bajo la línea del capó. */}
      <p className="self-end pb-[max(5.5svh,3.1vw)] font-heading text-7xl leading-none font-semibold sm:text-8xl portrait:pb-[20vw]">
        404
      </p>
      <div className="flex flex-col items-center pt-[max(3svh,1.7vw)] portrait:pt-[22vw]">
        <h1 className="font-heading text-2xl font-semibold sm:text-3xl">
          Te saliste de la vía
        </h1>
        <p className="mt-2 text-muted-foreground">
          Esta página no existe o cambió de dirección.
        </p>
        <Link
          to="/"
          className={buttonVariants({ size: "lg", className: "mt-6" })}
        >
          Volver al inicio
        </Link>
      </div>
    </main>
  )
}
