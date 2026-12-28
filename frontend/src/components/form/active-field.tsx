import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@/components/ui/field"
import { Switch } from "@/components/ui/switch"

/** Interruptor para activar o desactivar un registro (no se borran). */
export function ActiveField({
  id,
  label,
  hint,
  defaultChecked,
}: {
  id: string
  label: string
  hint: string
  defaultChecked: boolean
}) {
  return (
    <Field orientation="horizontal">
      <FieldContent>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>
      </FieldContent>
      <Switch
        id={id}
        name="is_active"
        defaultChecked={defaultChecked}
        aria-describedby={`${id}-hint`}
      />
    </Field>
  )
}
