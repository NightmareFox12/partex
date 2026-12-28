import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { api } from "@/lib/api"

export type Warehouse = { id: string; name: string; is_active: boolean }

export type Branch = {
  id: string
  code: string
  name: string
  address: string | null
  phone: string | null
  is_active: boolean
  warehouses: Warehouse[]
}

export type BranchInput = Omit<Branch, "id" | "warehouses">
export type WarehouseInput = Omit<Warehouse, "id">

const KEY = ["branches"]

export const useBranches = () =>
  useQuery({ queryKey: KEY, queryFn: () => api<Branch[]>("/branches") })

function useSave<T>(save: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: save,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }),
  })
}

/** Crea la sucursal, o la edita si recibe su id. */
export const useSaveBranch = (id?: string) =>
  useSave((body: BranchInput) =>
    id
      ? api(`/branches/${id}`, { method: "PUT", body })
      : api("/branches", { method: "POST", body })
  )

/** Crea un depósito en la sucursal, o lo edita si recibe su id. */
export const useSaveWarehouse = (branchId: string, id?: string) =>
  useSave((body: WarehouseInput) =>
    id
      ? api(`/warehouses/${id}`, { method: "PUT", body })
      : api(`/branches/${branchId}/warehouses`, { method: "POST", body })
  )
