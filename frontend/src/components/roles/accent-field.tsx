import { IconBuildingStore, IconUsers } from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import { FieldError, FieldLegend, FieldSet } from "@/components/ui/field"
import { ACCENTS, accentOf } from "@/lib/accents"

/** Color del rol, con una vista previa de cómo se verá la app. */
export function AccentField({
  value,
  onChange,
  roleName,
  error,
}: {
  value: string | null
  onChange: (color: string | null) => void
  roleName: string
  error?: string
}) {
  const accent = accentOf(value)

  return (
    <FieldSet className="gap-3">
      <FieldLegend variant="label">Color</FieldLegend>
      <div className="flex flex-wrap gap-2">
        {[{ id: "none", label: "Normal" }, ...ACCENTS].map((item) => (
          <label
            key={item.id}
            data-accent={item.id}
            className="flex cursor-pointer items-center gap-2 rounded-md border bg-background py-1.5 ps-2 pe-3 has-checked:border-primary has-checked:ring-1 has-checked:ring-primary has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
          >
            <input
              type="radio"
              name="theme_color"
              value={item.id}
              checked={accent === item.id}
              onChange={() => onChange(item.id === "none" ? null : item.id)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className="size-4 rounded-full bg-primary"
            />
            {item.label}
          </label>
        ))}
      </div>
      <FieldError id="theme_color-error">{error}</FieldError>

      <div
        aria-hidden="true"
        data-accent={accent}
        className="flex overflow-hidden rounded-lg border bg-background text-xs text-foreground"
      >
        <div className="flex w-32 flex-col gap-1 border-e border-sidebar-border bg-sidebar p-2 text-sidebar-foreground">
          <p className="px-1 pb-1 font-heading text-sm font-semibold">Partex</p>
          <p className="flex items-center gap-1.5 rounded-md bg-sidebar-accent p-1.5 text-sidebar-accent-foreground">
            <IconBuildingStore className="size-3.5" /> Sucursales
          </p>
          <p className="flex items-center gap-1.5 p-1.5">
            <IconUsers className="size-3.5" /> Usuarios
          </p>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="border-b bg-sidebar p-2">
            <Badge className="max-w-full">
              <span className="truncate">{roleName || "Rol nuevo"}</span>
            </Badge>
          </div>
          <div className="flex flex-1 items-center justify-center p-3">
            <span className="rounded-md bg-primary px-3 py-1.5 font-medium text-primary-foreground">
              Nueva sucursal
            </span>
          </div>
        </div>
      </div>
    </FieldSet>
  )
}
