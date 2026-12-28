import { useQuery } from "@tanstack/react-query"

import { useSave } from "@/hooks/use-save"
import { api } from "@/lib/api"

export type Role = {
  id: string
  name: string
  description: string | null
  theme_color: string | null
  /** De los del sistema solo se cambia el color. */
  is_system: boolean
  permissions: string[]
  user_count: number
  can_manage: boolean
}

export type Permission = { key: string; description: string; can_give: boolean }

export type RoleInput = Pick<
  Role,
  "name" | "description" | "theme_color" | "permissions"
>

export const useRoles = () =>
  useQuery({
    queryKey: ["roles"],
    queryFn: () => api<{ roles: Role[]; permissions: Permission[] }>("/roles"),
  })

/** Crea el rol, o lo edita si recibe su id. */
export const useSaveRole = (id?: string) =>
  useSave((body: RoleInput) =>
    id
      ? api(`/roles/${id}`, { method: "PUT", body })
      : api("/roles", { method: "POST", body })
  )

export const useDeleteRole = () =>
  useSave((id: string) => api(`/roles/${id}`, { method: "DELETE" }))
