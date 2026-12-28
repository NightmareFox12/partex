import type { ReactElement } from "react"

import { ActiveField } from "@/components/form/active-field"
import { FormDialog, type FieldErrors } from "@/components/form/form-dialog"
import { TextField } from "@/components/form/text-field"
import { useSaveWarehouse, type Branch, type Warehouse } from "@/lib/branches"

const nameOf = (data: FormData) => String(data.get("name") ?? "").trim()

/** Agrega un depósito a la sucursal, o edita el que reciba. */
export function WarehouseDialog({
  branch,
  warehouse,
  trigger,
}: {
  branch: Branch
  warehouse?: Warehouse
  trigger: ReactElement
}) {
  const save = useSaveWarehouse(branch.id, warehouse?.id)

  return (
    <FormDialog
      trigger={trigger}
      title={warehouse ? "Editar depósito" : "Nuevo depósito"}
      description={`Sucursal ${branch.name}`}
      success={warehouse ? "Depósito actualizado" : "Depósito agregado"}
      validate={(data): FieldErrors =>
        nameOf(data) ? {} : { name: "Escribe el nombre." }
      }
      onSubmit={(data) =>
        save.mutateAsync({
          name: nameOf(data),
          is_active: !warehouse || data.has("is_active"),
        })
      }
    >
      {(errors) => (
        <>
          <TextField
            id="name"
            name="name"
            label="Nombre"
            placeholder="Mostrador"
            maxLength={80}
            autoComplete="off"
            required
            defaultValue={warehouse?.name}
            error={errors.name}
          />
          {warehouse && (
            <ActiveField
              id="is_active"
              label="Depósito activo"
              hint="Desactívalo si ya no se usa. No se borra, para conservar su historial."
              defaultChecked={warehouse.is_active}
            />
          )}
        </>
      )}
    </FormDialog>
  )
}
