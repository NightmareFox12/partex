import {
  IconBuildingStore,
  IconLayoutDashboard,
  IconPalette,
  IconUsers,
} from "@tabler/icons-react"

import { hasPermission, type Session } from "@/lib/session"

/** Pantallas de la app, en el orden del menú. */
const PAGES = [
  {
    label: "Panel",
    path: "/app",
    permission: "dashboard.view",
    icon: IconLayoutDashboard,
  },
  {
    label: "Sucursales",
    path: "/app/branches",
    permission: "branches.view",
    icon: IconBuildingStore,
  },
  {
    label: "Usuarios",
    path: "/app/users",
    permission: "users.view",
    icon: IconUsers,
  },
  {
    label: "Roles",
    path: "/app/roles",
    permission: "roles.manage",
    // Un rol vale para toda la empresa: exige el permiso en todas las sucursales.
    everywhere: true,
    icon: IconPalette,
  },
]

export const allowedPages = (session: Session) =>
  PAGES.filter((page) =>
    hasPermission(session, page.permission, page.everywhere ? null : undefined)
  )
