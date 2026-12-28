import { useState, type ReactElement } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useDeleteRole, type Role } from "@/lib/roles"

export function DeleteRoleDialog({
  role,
  trigger,
}: {
  role: Role
  trigger: ReactElement
}) {
  const [open, setOpen] = useState(false)
  const remove = useDeleteRole()
  const inUse = role.user_count > 0

  async function handleDelete() {
    try {
      await remove.mutateAsync(role.id)
      setOpen(false)
      toast.success("Rol eliminado")
    } catch (error) {
      toast.error("No se pudo eliminar", {
        description: (error as Error).message,
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Eliminar rol {role.name}</DialogTitle>
          <DialogDescription>
            {inUse
              ? "Hay usuarios con este rol. Asígnales otro antes de eliminarlo."
              : "Nadie lo está usando. Esta acción no se puede deshacer."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            {inUse ? "Entendido" : "Cancelar"}
          </DialogClose>
          {!inUse && (
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={handleDelete}
            >
              {remove.isPending ? "Eliminando…" : "Eliminar"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
