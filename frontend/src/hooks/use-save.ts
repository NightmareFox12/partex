import { useMutation, useQueryClient } from "@tanstack/react-query"

/** Guarda algo en la API y vuelve a pedir lo que está en pantalla. */
export function useSave<T>(save: (input: T) => Promise<unknown>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: save,
    onSuccess: () => queryClient.invalidateQueries(),
  })
}
