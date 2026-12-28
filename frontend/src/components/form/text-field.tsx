import { Required } from "@/components/form/required"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"

/** Campo de texto con label, ayuda y error. */
export function TextField({
  label,
  hint,
  error,
  required,
  ...props
}: Omit<React.ComponentProps<typeof Input>, "id"> & {
  id: string
  label: string
  hint?: string
  error?: string
}) {
  const { id } = props
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>
        {label} {required && <Required />}
      </FieldLabel>
      <Input
        required={required}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : hint && `${id}-hint`}
        {...props}
      />
      {hint && !error && (
        <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </Field>
  )
}
