import { Link } from "react-router"

import { buttonVariants } from "@/components/ui/button"

export function NotFoundPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-heading text-3xl font-semibold">
        Esta página no existe
      </h1>
      <p className="text-muted-foreground">
        Revisa la dirección o vuelve al inicio.
      </p>
      <Link to="/" className={buttonVariants()}>
        Volver al inicio
      </Link>
    </main>
  )
}
