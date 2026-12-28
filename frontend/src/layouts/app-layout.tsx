import { Suspense } from "react"
import { Outlet } from "react-router"

import { AccountMenu } from "@/components/admin/account-menu"
import { AppSidebar } from "@/components/admin/app-sidebar"
import { Badge } from "@/components/ui/badge"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"

/** Marco de la app interna: cada ruta de /app se dibuja en el Outlet. */
export function AppLayout({ onLogout }: { onLogout: () => void }) {
  return (
    <SidebarProvider>
      <AppSidebar onLogout={onLogout} />
      <SidebarInset className="min-w-0">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
          <SidebarTrigger aria-label="Mostrar u ocultar el menú" />
          <Badge variant="secondary">Admin</Badge>
          <Badge variant="outline" className="ms-auto">
            Datos de ejemplo
          </Badge>
          <AccountMenu onLogout={onLogout} />
        </header>
        <Suspense
          fallback={
            <p role="status" className="p-6 text-muted-foreground">
              Cargando…
            </p>
          }
        >
          <Outlet />
        </Suspense>
      </SidebarInset>
    </SidebarProvider>
  )
}
