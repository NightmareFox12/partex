import { Suspense, type CSSProperties } from "react"
import { Outlet } from "react-router"

import { AccountMenu } from "@/components/admin/account-menu"
import { AppSidebar } from "@/components/admin/app-sidebar"
import { Badge } from "@/components/ui/badge"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { roleNames, sessionAccent, type Session } from "@/lib/session"

/** Marco de la app interna: cada ruta de /app se dibuja en el Outlet. */
export function AppLayout({
  session,
  onLogout,
}: {
  session: Session
  onLogout: () => void
}) {
  return (
    <SidebarProvider style={{ "--sidebar-width": "14rem" } as CSSProperties}>
      <AppSidebar session={session} onLogout={onLogout} />
      <SidebarInset className="min-w-0">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4 in-data-accent:bg-sidebar">
          <SidebarTrigger aria-label="Mostrar u ocultar el menú" />
          <Badge variant={sessionAccent(session) ? "default" : "secondary"}>
            {roleNames(session) || "Sin rol"}
          </Badge>
          <div className="ms-auto">
            <AccountMenu session={session} onLogout={onLogout} />
          </div>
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
