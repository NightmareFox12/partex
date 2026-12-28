import { useState } from "react"

import { Checkbox } from "@/components/ui/checkbox"
import {
  Field,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import type { Permission } from "@/lib/roles"

// El módulo es la primera parte del permiso: "sales.create" → "sales".
const MODULES: Record<string, string> = {
  dashboard: "Panel",
  sales: "Ventas",
  cash: "Caja",
  reservations: "Reservas",
  parts: "Repuestos",
  inventory: "Inventario",
  rates: "Tasas",
  branches: "Sucursales",
  users: "Usuarios",
  roles: "Roles",
}

const moduleOf = (key: string) => key.split(".")[0]
const isView = (key: string) => key.endsWith(".view")

export function PermissionsField({
  permissions,
  defaultValue,
  disabled,
  error,
}: {
  permissions: Permission[]
  defaultValue: string[]
  disabled: boolean
  error?: string
}) {
  const [selected, setSelected] = useState(() => new Set(defaultValue))
  const modules = [
    ...new Set([
      ...Object.keys(MODULES),
      ...permissions.map(({ key }) => moduleOf(key)),
    ]),
  ]

  // Sin "ver" no se puede abrir la pantalla: marcar otra acción lo incluye, y
  // quitarlo quita el resto del módulo.
  function toggle(key: string, checked: boolean) {
    const next = new Set(selected)
    const module = moduleOf(key)
    const view = permissions.find((item) => item.key === `${module}.view`)
    if (checked) {
      next.add(key)
      if (view?.can_give) next.add(view.key)
    } else {
      next.delete(key)
      if (key === view?.key) {
        for (const item of selected) {
          if (moduleOf(item) === module) next.delete(item)
        }
      }
    }
    setSelected(next)
  }

  return (
    <FieldSet
      id="permissions"
      tabIndex={-1}
      aria-describedby={error ? "permissions-error" : undefined}
      className="gap-4 outline-none"
    >
      <FieldLegend variant="label">
        Permisos <span className="text-destructive">*</span>
      </FieldLegend>
      <FieldError id="permissions-error">{error}</FieldError>
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        {modules.map((module) => {
          const items = permissions
            .filter(({ key }) => moduleOf(key) === module)
            .sort((a, b) => Number(isView(b.key)) - Number(isView(a.key)))
          if (items.length === 0) return null
          return (
            <div
              key={module}
              role="group"
              aria-label={MODULES[module] ?? module}
              className="flex flex-col gap-2"
            >
              <p className="text-muted-foreground">
                {MODULES[module] ?? module}
              </p>
              {items.map(({ key, description, can_give }) => (
                <Field
                  key={key}
                  orientation="horizontal"
                  className="items-start gap-2"
                >
                  <Checkbox
                    id={key}
                    name="permissions"
                    value={key}
                    className="mt-0.5"
                    disabled={disabled || !can_give}
                    checked={selected.has(key)}
                    onCheckedChange={(checked) => toggle(key, checked)}
                  />
                  <FieldLabel htmlFor={key} className="font-normal">
                    {description}
                  </FieldLabel>
                </Field>
              ))}
            </div>
          )
        })}
      </div>
    </FieldSet>
  )
}
