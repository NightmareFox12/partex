import { Badge } from "@/components/ui/badge"
import { accentOf } from "@/lib/accents"

export function RoleBadge({
  color,
  children,
}: {
  color: string | null
  children: React.ReactNode
}) {
  return (
    <Badge variant="outline">
      <span
        aria-hidden="true"
        data-accent={accentOf(color)}
        className="size-2 rounded-full bg-primary"
      />
      {children}
    </Badge>
  )
}
