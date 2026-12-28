import type { ReactElement } from "react"

import { FormDialog } from "@/components/form/form-dialog"
import { PasswordField } from "@/components/form/password-field"
import { PASSWORD_HINT, passwordError, type FieldErrors } from "@/lib/form"
import { useSetPassword, type User } from "@/lib/users"

export function PasswordDialog({
  user,
  trigger,
}: {
  user: User
  trigger: ReactElement
}) {
  const save = useSetPassword(user.id)

  return (
    <FormDialog
      trigger={trigger}
      title="Cambiar contraseña"
      description={
        user.is_self
          ? "Se cerrará tu sesión y tendrás que entrar con la nueva."
          : `Se cerrarán las sesiones abiertas de ${user.full_name}.`
      }
      success="Contraseña cambiada"
      validate={(data): FieldErrors => {
        const error = passwordError(data)
        return error ? { password: error } : {}
      }}
      onSubmit={(data) => save.mutateAsync(String(data.get("password")))}
    >
      {(errors) => (
        <PasswordField
          label="Contraseña nueva"
          hint={PASSWORD_HINT}
          autoComplete="new-password"
          error={errors.password}
        />
      )}
    </FormDialog>
  )
}
