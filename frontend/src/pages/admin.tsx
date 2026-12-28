import { IconLogout } from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

/** Destino provisional del login; aquí van el sidebar y las gráficas. */
export function AdminPage({ onLogout }: { onLogout: () => void }) {
  return (
    <div className="min-h-svh">
      <header className="flex items-center gap-3 border-b px-6 py-3">
        <p className="font-heading text-lg font-semibold">Partex</p>
        <Badge variant="secondary">Admin</Badge>
        <Button variant="ghost" className="ms-auto" onClick={onLogout}>
          <IconLogout data-icon="inline-start" />
          Cerrar sesión
        </Button>
      </header>
      <main className="p-6">
        <h1 className="font-heading text-2xl font-semibold">
          Panel de administración
        </h1>
        <p className="mt-2 text-muted-foreground">
          Aquí irán las gráficas de ejemplo.
        </p>
      </main>
    </div>
  )
}
