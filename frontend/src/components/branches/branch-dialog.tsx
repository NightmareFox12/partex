import type { ReactElement } from "react"

import { ActiveField } from "@/components/form/active-field"
import { FormDialog, type FieldErrors } from "@/components/form/form-dialog"
import { TextField } from "@/components/form/text-field"
import { useSaveBranch, type Branch } from "@/lib/branches"

const text = (data: FormData, name: string) =>
  String(data.get(name) ?? "").trim()

function validate(data: FormData) {
  const errors: FieldErrors = {}
  if (!/^[a-z0-9-]{2,10}$/i.test(text(data, "code")))
    errors.code = "Usa de 2 a 10 letras sin acentos, números o guiones."
  if (!text(data, "name")) errors.name = "Escribe el nombre."
  return errors
}

/** Crea una sucursal, o edita la que reciba. */
export function BranchDialog({
  branch,
  trigger,
}: {
  branch?: Branch
  trigger: ReactElement
}) {
  const save = useSaveBranch(branch?.id)

  return (
    <FormDialog
      trigger={trigger}
      title={branch ? "Editar sucursal" : "Nueva sucursal"}
      description={
        branch
          ? "Los cambios se ven de inmediato en todo el sistema."
          : "Después podrás agregarle sus depósitos."
      }
      success={branch ? "Sucursal actualizada" : "Sucursal creada"}
      validate={validate}
      onSubmit={(data) =>
        save.mutateAsync({
          code: text(data, "code"),
          name: text(data, "name"),
          address: text(data, "address"),
          phone: text(data, "phone"),
          is_active: !branch || data.has("is_active"),
        })
      }
    >
      {(errors) => (
        <>
          <TextField
            id="name"
            name="name"
            label="Nombre"
            placeholder="Centro"
            maxLength={80}
            autoComplete="off"
            required
            defaultValue={branch?.name}
            error={errors.name}
          />
          <TextField
            id="code"
            name="code"
            label="Código"
            placeholder="CCS-01"
            hint="Corto y único. Identifica a la sucursal en listas y documentos."
            maxLength={10}
            autoComplete="off"
            className="uppercase placeholder:normal-case"
            required
            defaultValue={branch?.code}
            error={errors.code}
          />
          <TextField
            id="address"
            name="address"
            label="Dirección"
            maxLength={200}
            autoComplete="off"
            defaultValue={branch?.address ?? ""}
            error={errors.address}
          />
          <TextField
            id="phone"
            name="phone"
            type="tel"
            label="Teléfono"
            placeholder="0212-555-0101"
            maxLength={30}
            autoComplete="off"
            defaultValue={branch?.phone ?? ""}
            error={errors.phone}
          />
          {branch && (
            <ActiveField
              id="is_active"
              label="Sucursal activa"
              hint="Desactívala si cerró. No se borra, para conservar su historial."
              defaultChecked={branch.is_active}
            />
          )}
        </>
      )}
    </FormDialog>
  )
}
