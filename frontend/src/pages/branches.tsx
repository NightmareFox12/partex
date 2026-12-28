import { IconPlus } from "@tabler/icons-react"

import { BranchCard } from "@/components/branches/branch-card"
import { BranchDialog } from "@/components/branches/branch-dialog"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useBranches } from "@/lib/branches"
import { hasPermission, type Session } from "@/lib/session"

export default function BranchesPage({ session }: { session: Session }) {
  const { data: branches, error, isFetching, refetch } = useBranches()
  // Crear exige el permiso en todas las sucursales, no solo en una.
  const canCreate = hasPermission(session, "branches.manage", null)

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-semibold">Sucursales</h1>
        {canCreate && (
          <BranchDialog
            trigger={
              <Button>
                <IconPlus data-icon="inline-start" />
                Nueva sucursal
              </Button>
            }
          />
        )}
      </div>

      {branches ? (
        branches.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {branches.map((branch) => (
              <BranchCard
                key={branch.id}
                branch={branch}
                canManage={hasPermission(session, "branches.manage", branch.id)}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-1 rounded-xl border border-dashed p-8 text-center">
            <p className="font-medium">Aún no hay sucursales</p>
            <p className="text-muted-foreground">
              {canCreate
                ? "Crea la primera y luego agrégale sus depósitos."
                : "Cuando se cree una, aparecerá aquí."}
            </p>
          </div>
        )
      ) : error ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p>No se pudieron cargar las sucursales. {error.message}</p>
          <Button
            variant="outline"
            disabled={isFetching}
            onClick={() => refetch()}
          >
            Reintentar
          </Button>
        </div>
      ) : (
        <div
          role="status"
          aria-label="Cargando sucursales"
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          {[0, 1, 2].map((item) => (
            <Skeleton key={item} className="h-52 rounded-xl" />
          ))}
        </div>
      )}
    </div>
  )
}
