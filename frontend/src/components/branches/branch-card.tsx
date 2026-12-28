import {
  IconBuildingWarehouse,
  IconMapPin,
  IconPencil,
  IconPhone,
  IconPlus,
} from "@tabler/icons-react"

import { BranchDialog } from "@/components/branches/branch-dialog"
import { WarehouseDialog } from "@/components/branches/warehouse-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Branch } from "@/lib/branches"

export function BranchCard({
  branch,
  canManage,
}: {
  branch: Branch
  canManage: boolean
}) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex min-w-0 flex-wrap items-center gap-2">
          <h2 className="text-base wrap-anywhere">{branch.name}</h2>
          <Badge variant="outline">{branch.code}</Badge>
          {!branch.is_active && <Badge variant="secondary">Inactiva</Badge>}
        </CardTitle>
        {canManage && (
          <CardAction>
            <BranchDialog
              branch={branch}
              trigger={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Editar sucursal ${branch.name}`}
                >
                  <IconPencil />
                </Button>
              }
            />
          </CardAction>
        )}
      </CardHeader>
      <CardContent className="gap-4">
        {(branch.address || branch.phone) && (
          <ul className="flex flex-col gap-1 text-muted-foreground">
            {branch.address && (
              <li className="flex gap-2">
                <IconMapPin className="mt-0.5 size-4 shrink-0" />
                <span className="sr-only">Dirección:</span>
                <span className="wrap-anywhere">{branch.address}</span>
              </li>
            )}
            {branch.phone && (
              <li className="flex gap-2">
                <IconPhone className="mt-0.5 size-4 shrink-0" />
                <span className="sr-only">Teléfono:</span>
                {branch.phone}
              </li>
            )}
          </ul>
        )}

        <section
          aria-label={`Depósitos de ${branch.name}`}
          className="flex flex-col gap-1 border-t pt-3"
        >
          <div className="flex min-h-8 items-center justify-between gap-2">
            <h3 className="font-medium">Depósitos</h3>
            {canManage && (
              <WarehouseDialog
                branch={branch}
                trigger={
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Agregar depósito a ${branch.name}`}
                  >
                    <IconPlus data-icon="inline-start" />
                    Agregar
                  </Button>
                }
              />
            )}
          </div>
          {branch.warehouses.length === 0 ? (
            <p className="text-muted-foreground">Aún no tiene depósitos.</p>
          ) : (
            <ul>
              {branch.warehouses.map((warehouse) => (
                <li
                  key={warehouse.id}
                  className="flex min-h-9 items-center gap-2"
                >
                  <IconBuildingWarehouse className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 wrap-anywhere">
                    {warehouse.name}
                  </span>
                  {!warehouse.is_active && (
                    <Badge variant="secondary">Inactivo</Badge>
                  )}
                  {canManage && (
                    <WarehouseDialog
                      branch={branch}
                      warehouse={warehouse}
                      trigger={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="ms-auto"
                          aria-label={`Editar depósito ${warehouse.name} de ${branch.name}`}
                        >
                          <IconPencil />
                        </Button>
                      }
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </CardContent>
    </Card>
  )
}
