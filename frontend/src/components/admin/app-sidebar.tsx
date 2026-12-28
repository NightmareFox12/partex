import {
  IconCalendarCheck,
  IconCashRegister,
  IconEngine,
  IconLogout,
  IconPackages,
} from "@tabler/icons-react"
import { NavLink, useLocation } from "react-router"

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { allowedPages } from "@/lib/pages"
import type { Session } from "@/lib/session"

const UPCOMING = [
  { label: "Repuestos", icon: IconEngine },
  { label: "Inventario", icon: IconPackages },
  { label: "Caja", icon: IconCashRegister },
  { label: "Reservas", icon: IconCalendarCheck },
]

export function AppSidebar({
  session,
  onLogout,
}: {
  session: Session
  onLogout: () => void
}) {
  const { pathname } = useLocation()
  const pages = allowedPages(session)

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center border-b px-4 group-data-[collapsible=icon]:px-2">
        <p className="font-heading text-lg font-semibold group-data-[collapsible=icon]:text-center">
          P<span className="group-data-[collapsible=icon]:sr-only">artex</span>
        </p>
      </SidebarHeader>
      <SidebarContent>
        {pages.length > 0 && (
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {pages.map((page) => (
                  <SidebarMenuItem key={page.path}>
                    <SidebarMenuButton
                      isActive={pathname === page.path}
                      render={<NavLink to={page.path} end />}
                      tooltip={page.label}
                    >
                      <page.icon />
                      <span>{page.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
        <SidebarGroup>
          <SidebarGroupLabel>Próximamente</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {UPCOMING.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton disabled>
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Cerrar sesión"
              onClick={onLogout}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive active:bg-destructive/10 active:text-destructive"
            >
              <IconLogout />
              <span>Cerrar sesión</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
