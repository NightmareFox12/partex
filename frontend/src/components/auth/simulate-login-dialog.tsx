import {
  IconBuildingWarehouse,
  IconCashRegister,
  IconShieldCheck,
  IconUserCog,
  IconUsers,
} from "@tabler/icons-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import type { RoleId } from "@/lib/session"

const ROLES = [
  {
    id: "admin",
    name: "Admin",
    description: "Acceso completo a todas las sucursales",
    icon: IconShieldCheck,
    ready: true,
  },
  {
    id: "cajero",
    name: "Cajero",
    description: "Cobros, tickets y cierre de caja",
    icon: IconCashRegister,
    ready: false,
  },
  {
    id: "almacenista",
    name: "Almacenista",
    description: "Recepción, conteos y traslados",
    icon: IconBuildingWarehouse,
    ready: false,
  },
  {
    id: "mostrador",
    name: "Mostrador",
    description: "Consulta de piezas y reservas",
    icon: IconUsers,
    ready: false,
  },
] as const

export function SimulateLoginDialog({
  onSelect,
}: {
  onSelect: (role: RoleId) => void
}) {
  return (
    <Dialog>
      <DialogTrigger
        render={<Button type="button" variant="outline" size="lg" />}
      >
        <IconUserCog data-icon="inline-start" />
        Simular Login
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Simular Login</DialogTitle>
          <DialogDescription>
            Entra con un rol sin usar contraseña. Solo aparece en desarrollo.
          </DialogDescription>
        </DialogHeader>
        <ul className="flex flex-col gap-2">
          {ROLES.map((role) => (
            <li key={role.id}>
              <Button
                variant="outline"
                disabled={!role.ready}
                onClick={() => onSelect(role.id)}
                className="h-auto w-full justify-start gap-3 p-3 text-start whitespace-normal"
              >
                <role.icon className="size-5" />
                <span className="flex flex-1 flex-col">
                  <span>{role.name}</span>
                  <span className="font-normal text-muted-foreground">
                    {role.description}
                  </span>
                </span>
                {!role.ready && (
                  <span className="text-xs font-normal">Próximamente</span>
                )}
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
