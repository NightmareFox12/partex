import type { ReactElement } from "react"

import { ActiveField } from "@/components/form/active-field"
import { FormDialog } from "@/components/form/form-dialog"
import { PasswordField } from "@/components/form/password-field"
import { TextField } from "@/components/form/text-field"
import {
  AssignmentsField,
  readAssignments,
} from "@/components/users/assignments-field"
import {
  isEmail,
  PASSWORD_HINT,
  passwordError,
  text,
  type FieldErrors,
} from "@/lib/form"
import { useSaveUser, type User } from "@/lib/users"

/** Crea un usuario, o edita el que reciba. */
export function UserDialog({
  user,
  trigger,
}: {
  user?: User
  trigger: ReactElement
}) {
  const save = useSaveUser(user?.id)

  function validate(data: FormData) {
    const errors: FieldErrors = {}
    if (!text(data, "full_name")) errors.full_name = "Escribe el nombre."
    if (!isEmail(text(data, "email")))
      errors.email = "Escribe un correo válido, como nombre@tienda.com."
    const password = !user && passwordError(data)
    if (password) errors.password = password
    if (!user?.is_self) {
      const assignments = readAssignments(data)
      if (
        assignments.length === 0 ||
        assignments.some(({ role_id }) => !role_id || role_id === "null")
      )
        errors.assignments = "Elige un rol en cada fila."
    }
    return errors
  }

  return (
    <FormDialog
      trigger={trigger}
      title={user ? "Editar usuario" : "Nuevo usuario"}
      description={
        user
          ? "Los cambios de rol valen de inmediato."
          : "Entrará con este correo y esta contraseña."
      }
      success={user ? "Usuario actualizado" : "Usuario creado"}
      validate={validate}
      onSubmit={(data) =>
        save.mutateAsync({
          full_name: text(data, "full_name"),
          email: text(data, "email"),
          phone: text(data, "phone"),
          is_active: !user || user.is_self || data.has("is_active"),
          ...(!user && { password: String(data.get("password")) }),
          assignments: user?.is_self
            ? user.assignments.map(({ role_id, branch_id }) => ({
                role_id,
                branch_id,
              }))
            : readAssignments(data),
        })
      }
    >
      {(errors) => (
        <>
          <TextField
            id="full_name"
            name="full_name"
            label="Nombre"
            maxLength={80}
            autoComplete="off"
            required
            defaultValue={user?.full_name}
            error={errors.full_name}
          />
          <TextField
            id="email"
            name="email"
            type="email"
            label="Correo electrónico"
            placeholder="nombre@tienda.com"
            maxLength={254}
            autoComplete="off"
            required
            defaultValue={user?.email}
            error={errors.email}
          />
          <TextField
            id="phone"
            name="phone"
            type="tel"
            label="Teléfono"
            placeholder="0412-555-0101"
            maxLength={30}
            autoComplete="off"
            defaultValue={user?.phone ?? ""}
            error={errors.phone}
          />
          {!user && (
            <PasswordField
              hint={PASSWORD_HINT}
              autoComplete="new-password"
              error={errors.password}
            />
          )}
          {user?.is_self ? (
            <p className="text-muted-foreground">
              No puedes cambiar tus propios roles ni desactivarte. Pídeselo a
              otro administrador.
            </p>
          ) : (
            <AssignmentsField
              current={user?.assignments}
              error={errors.assignments}
            />
          )}
          {user && !user.is_self && (
            <ActiveField
              id="is_active"
              label="Usuario activo"
              hint="Si lo desactivas, sale del sistema y no puede volver a entrar. Su historial se conserva."
              defaultChecked={user.is_active}
            />
          )}
        </>
      )}
    </FormDialog>
  )
}
