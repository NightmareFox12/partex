import { IconKey, IconPencil, IconPlus } from "@tabler/icons-react"

import { QueryView } from "@/components/query-view"
import { RoleBadge } from "@/components/roles/role-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { PasswordDialog } from "@/components/users/password-dialog"
import { UserDialog } from "@/components/users/user-dialog"
import { hasPermission, type Session } from "@/lib/session"
import { useUsers, type User } from "@/lib/users"

function UserRow({ user }: { user: User }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
      <div className="min-w-0 flex-1 basis-56">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-medium wrap-anywhere">{user.full_name}</span>
          {user.is_self && <Badge variant="secondary">Tú</Badge>}
          {!user.is_active && <Badge variant="secondary">Inactivo</Badge>}
        </p>
        <p className="text-sm wrap-anywhere text-muted-foreground">
          {user.email}
          {user.phone && ` · ${user.phone}`}
        </p>
      </div>
      <ul
        aria-label={`Roles de ${user.full_name}`}
        className="flex flex-1 basis-56 flex-wrap gap-1"
      >
        {user.assignments.map((item) => (
          <li key={`${item.role_id}-${item.branch_id}`}>
            <RoleBadge color={item.theme_color}>
              {item.role} · {item.branch_name ?? "Todas"}
            </RoleBadge>
          </li>
        ))}
      </ul>
      {/* Ancho fijo: las filas sin botones quedan alineadas con las demás. */}
      <div className="flex w-18 justify-end gap-1">
        {user.can_manage && (
          <>
            <PasswordDialog
              user={user}
              trigger={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Cambiar contraseña de ${user.full_name}`}
                >
                  <IconKey />
                </Button>
              }
            />
            <UserDialog
              user={user}
              trigger={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Editar usuario ${user.full_name}`}
                >
                  <IconPencil />
                </Button>
              }
            />
          </>
        )}
      </div>
    </li>
  )
}

export default function UsersPage({ session }: { session: Session }) {
  const users = useUsers()

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-semibold">Usuarios</h1>
        {hasPermission(session, "users.manage") && (
          <UserDialog
            trigger={
              <Button>
                <IconPlus data-icon="inline-start" />
                Nuevo usuario
              </Button>
            }
          />
        )}
      </div>

      <QueryView
        query={users}
        name="los usuarios"
        loading={<Skeleton className="h-80 rounded-xl" />}
      >
        {(list) => (
          <ul
            aria-label="Usuarios"
            className="divide-y rounded-xl border bg-card"
          >
            {list.map((user) => (
              <UserRow key={user.id} user={user} />
            ))}
          </ul>
        )}
      </QueryView>
    </div>
  )
}
