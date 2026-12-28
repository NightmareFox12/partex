import { IconCopy, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react"

import { QueryView } from "@/components/query-view"
import { DeleteRoleDialog } from "@/components/roles/delete-role-dialog"
import { RoleDialog } from "@/components/roles/role-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { accentOf } from "@/lib/accents"
import { useRoles, type Permission, type Role } from "@/lib/roles"

const count = (total: number, one: string, many: string) =>
  `${total} ${total === 1 ? one : many}`

function RoleRow({
  role,
  permissions,
}: {
  role: Role
  permissions: Permission[]
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
      <div className="flex min-w-0 flex-1 basis-56 gap-3">
        <span
          aria-hidden="true"
          data-accent={accentOf(role.theme_color)}
          className="mt-1 size-4 shrink-0 rounded-full bg-primary"
        />
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 font-medium">
            <span className="wrap-anywhere">{role.name}</span>
            {role.is_system && <Badge variant="secondary">Del sistema</Badge>}
          </h2>
          {role.description && (
            <p className="text-sm wrap-anywhere text-muted-foreground">
              {role.description}
            </p>
          )}
        </div>
      </div>
      <p className="flex-1 basis-48 text-sm text-muted-foreground">
        {count(role.permissions.length, "permiso", "permisos")} ·{" "}
        {count(role.user_count, "usuario", "usuarios")}
      </p>
      <div className="flex w-28 justify-end gap-1">
        {role.can_manage && (
          <>
            <RoleDialog
              cloneOf={role}
              permissions={permissions}
              trigger={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Clonar rol ${role.name}`}
                >
                  <IconCopy />
                </Button>
              }
            />
            <RoleDialog
              role={role}
              permissions={permissions}
              trigger={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Editar rol ${role.name}`}
                >
                  <IconPencil />
                </Button>
              }
            />
            {!role.is_system && (
              <DeleteRoleDialog
                role={role}
                trigger={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Eliminar rol ${role.name}`}
                  >
                    <IconTrash />
                  </Button>
                }
              />
            )}
          </>
        )}
      </div>
    </li>
  )
}

export default function RolesPage() {
  const query = useRoles()

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-semibold">Roles</h1>
        {query.data && (
          <RoleDialog
            permissions={query.data.permissions}
            trigger={
              <Button>
                <IconPlus data-icon="inline-start" />
                Nuevo rol
              </Button>
            }
          />
        )}
      </div>

      <QueryView
        query={query}
        name="los roles"
        loading={<Skeleton className="h-80 rounded-xl" />}
      >
        {({ roles, permissions }) => (
          <ul aria-label="Roles" className="divide-y rounded-xl border bg-card">
            {roles.map((role) => (
              <RoleRow key={role.id} role={role} permissions={permissions} />
            ))}
          </ul>
        )}
      </QueryView>
    </div>
  )
}
