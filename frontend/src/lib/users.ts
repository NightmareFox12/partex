import { useQuery } from "@tanstack/react-query"

import { useSave } from "@/hooks/use-save"
import { api } from "@/lib/api"

export type UserAssignment = {
  role_id: string
  role: string
  theme_color: string | null
  /** null = el rol vale en todas las sucursales. */
  branch_id: string | null
  branch_name: string | null
}

export type User = {
  id: string
  full_name: string
  email: string
  phone: string | null
  is_active: boolean
  assignments: UserAssignment[]
  is_self: boolean
  can_manage: boolean
}

export type UserInput = Pick<
  User,
  "full_name" | "email" | "phone" | "is_active"
> & {
  /** Solo al crear. */
  password?: string
  assignments: Pick<UserAssignment, "role_id" | "branch_id">[]
}

/** Lo que quien está usando la app puede asignar. */
export type UserOptions = {
  roles: {
    id: string
    name: string
    all_branches: boolean
    branch_ids: string[]
  }[]
  branches: { id: string; name: string }[]
}

export const useUsers = () =>
  useQuery({ queryKey: ["users"], queryFn: () => api<User[]>("/users") })

export const useUserOptions = () =>
  useQuery({
    queryKey: ["users", "options"],
    queryFn: () => api<UserOptions>("/users/options"),
  })

/** Crea el usuario, o lo edita si recibe su id. */
export const useSaveUser = (id?: string) =>
  useSave((body: UserInput) =>
    id
      ? api(`/users/${id}`, { method: "PUT", body })
      : api("/users", { method: "POST", body })
  )

export const useSetPassword = (id: string) =>
  useSave((password: string) =>
    api(`/users/${id}/password`, { method: "PUT", body: { password } })
  )
