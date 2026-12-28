import { useState, type ReactElement } from "react"

import { FormDialog } from "@/components/form/form-dialog"
import { TextField } from "@/components/form/text-field"
import { AccentField } from "@/components/roles/accent-field"
import { PermissionsField } from "@/components/roles/permissions-field"
import { accentOf } from "@/lib/accents"
import { text, type FieldErrors } from "@/lib/form"
import { useSaveRole, type Permission, type Role } from "@/lib/roles"

function RoleFields({
  initial,
  locked,
  permissions,
  errors,
}: {
  initial?: Role
  /** Rol del sistema: solo se cambia el color. */
  locked: boolean
  permissions: Permission[]
  errors: FieldErrors
}) {
  const [name, setName] = useState(initial?.name ?? "")
  const [color, setColor] = useState(initial?.theme_color ?? null)

  return (
    <>
      <TextField
        id="name"
        name="name"
        label="Nombre"
        placeholder="Supervisor"
        maxLength={40}
        autoComplete="off"
        required
        disabled={locked}
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={errors.name}
      />
      <TextField
        id="description"
        name="description"
        label="Descripción"
        maxLength={120}
        autoComplete="off"
        disabled={locked}
        defaultValue={initial?.description ?? ""}
        error={errors.description}
      />
      <AccentField
        value={color}
        onChange={setColor}
        roleName={name}
        error={errors.theme_color}
      />
      <PermissionsField
        permissions={permissions}
        defaultValue={initial?.permissions ?? []}
        disabled={locked}
        error={errors.permissions}
      />
    </>
  )
}

/** Crea un rol, edita uno (`role`) o parte de una copia (`cloneOf`). */
export function RoleDialog({
  role,
  cloneOf,
  permissions,
  trigger,
}: {
  role?: Role
  cloneOf?: Role
  permissions: Permission[]
  trigger: ReactElement
}) {
  const save = useSaveRole(role?.id)
  const locked = role?.is_system ?? false

  return (
    <FormDialog
      size="lg"
      trigger={trigger}
      title={
        role
          ? `Editar rol ${role.name}`
          : cloneOf
            ? `Clonar rol ${cloneOf.name}`
            : "Nuevo rol"
      }
      description={
        locked
          ? "Este rol siempre tiene todos los permisos. Solo puedes cambiar su color."
          : role
            ? "Los cambios valen de inmediato para todos los que lo tienen."
            : cloneOf
              ? "Es una copia: el rol original no cambia."
              : "Marca lo que podrá hacer quien lo tenga."
      }
      success={role ? "Rol actualizado" : "Rol creado"}
      validate={(data) => {
        const errors: FieldErrors = {}
        if (locked) return errors
        if (!text(data, "name")) errors.name = "Escribe el nombre."
        if (!data.has("permissions"))
          errors.permissions = "Marca al menos un permiso."
        return errors
      }}
      onSubmit={(data) => {
        const color = accentOf(text(data, "theme_color"))
        return save.mutateAsync({
          name: role && locked ? role.name : text(data, "name"),
          description: text(data, "description"),
          theme_color: color === "none" ? null : color,
          permissions:
            role && locked
              ? role.permissions
              : data.getAll("permissions").map(String),
        })
      }}
    >
      {(errors) => (
        <RoleFields
          initial={
            role ??
            (cloneOf && { ...cloneOf, name: `Copia de ${cloneOf.name}` })
          }
          locked={locked}
          permissions={permissions}
          errors={errors}
        />
      )}
    </FormDialog>
  )
}
