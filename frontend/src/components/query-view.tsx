import type { UseQueryResult } from "@tanstack/react-query"
import type { ReactNode } from "react"

import { Button } from "@/components/ui/button"

/** Carga, error con reintento, o los datos. */
export function QueryView<T>({
  query,
  name,
  loading,
  children,
}: {
  query: UseQueryResult<T>
  /** Con artículo, como "las sucursales". */
  name: string
  loading: ReactNode
  children: (data: T) => ReactNode
}) {
  const { data, error, isFetching, refetch } = query
  if (data !== undefined) return children(data)
  if (!error) {
    return (
      <div role="status" aria-label={`Cargando ${name}`}>
        {loading}
      </div>
    )
  }
  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <p>
        No se pudieron cargar {name}. {error.message}
      </p>
      <Button
        type="button"
        variant="outline"
        disabled={isFetching}
        onClick={() => refetch()}
      >
        Reintentar
      </Button>
    </div>
  )
}
