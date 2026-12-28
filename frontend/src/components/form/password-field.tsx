import { IconEye, IconEyeOff } from "@tabler/icons-react"
import { useState } from "react"

import { Required } from "@/components/form/required"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"

/** Contraseña obligatoria, con botón para verla. */
export function PasswordField({
  label = "Contraseña",
  hint,
  error,
  autoComplete,
  className,
}: {
  label?: string
  hint?: string
  error?: string
  autoComplete: "current-password" | "new-password"
  className?: string
}) {
  const [visible, setVisible] = useState(false)

  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor="password">
        {label} <Required />
      </FieldLabel>
      <InputGroup className={className}>
        <InputGroupInput
          id="password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          required
          aria-invalid={!!error}
          aria-describedby={error ? "password-error" : hint && "password-hint"}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <IconEyeOff /> : <IconEye />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {hint && !error && (
        <FieldDescription id="password-hint">{hint}</FieldDescription>
      )}
      <FieldError id="password-error">{error}</FieldError>
    </Field>
  )
}
